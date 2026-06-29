import { Injectable, Inject, Logger } from '@nestjs/common';
import { eq, and, lt, or } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import * as schema from '../database/schema';
import { sagaStates, commitments } from '../database/schema';
import { ServiceRegistry } from '../registry/service-registry';
import { CapitalCallRequest, SagaStatus, InvestorMetadata } from '@osyte/shared';

export const DRIZZLE = Symbol('DRIZZLE');

interface SagaStep {
  name: string;
  execute: () => Promise<void>;
  compensate?: () => Promise<void>;
}

@Injectable()
export class CapitalCallSagaOrchestrator {
  private readonly logger = new Logger(CapitalCallSagaOrchestrator.name);

  constructor(
    @Inject(DRIZZLE) private db: BetterSQLite3Database<typeof schema>,
    private registry: ServiceRegistry,
  ) {}

  async execute(request: CapitalCallRequest) {
    const sagaId = randomUUID();
    const correlationId = randomUUID();
    const now = new Date().toISOString();

    const metadata: InvestorMetadata = {
      investorId: request.investorId,
      sagaId,
      correlationId,
      initiatedBy: request.initiatedBy,
    };

    await this.db.insert(sagaStates).values({
      sagaId,
      callId: request.callId,
      investorId: request.investorId,
      fundName: request.fundName,
      amount: request.amount,
      currentStep: 0,
      status: 'INITIATED',
      createdAt: now,
      updatedAt: now,
    });

    let reservationId: string | undefined;
    let operationsTaskId: string | undefined;
    let commitmentId: string | undefined;

    const completedSteps: SagaStep[] = [];

    const steps: SagaStep[] = [
      {
        name: 'ValidateLiquidity',
        execute: async () => {
          await this.registry.send(
            'liquidity',
            'validate_liquidity',
            { amount: request.amount },
            metadata,
          );
          await this.updateSaga(sagaId, 1, 'STEP_1_COMPLETE');
        },
      },
      {
        name: 'ReserveCash',
        execute: async () => {
          const result = await this.registry.send<{ reservationId: string }>(
            'liquidity',
            'reserve_cash',
            { amount: request.amount },
            metadata,
          );
          reservationId = result.reservationId;
          await this.updateSaga(sagaId, 2, 'STEP_2_COMPLETE');
        },
        compensate: async () => {
          if (reservationId) {
            await this.registry.send(
              'liquidity',
              'release_cash_reservation',
              { reservationId },
              metadata,
            );
          }
        },
      },
      {
        name: 'NotifyOperations',
        execute: async () => {
          const result = await this.registry.send<{ taskId: string }>(
            'operations',
            'notify_operations',
            { fundName: request.fundName, amount: request.amount },
            metadata,
          );
          operationsTaskId = result.taskId;
          await this.updateSaga(sagaId, 3, 'STEP_3_COMPLETE');
        },
        compensate: async () => {
          if (operationsTaskId) {
            await this.registry.send(
              'operations',
              'cancel_operations_task',
              { taskId: operationsTaskId },
              metadata,
            );
          }
        },
      },
      {
        name: 'RecordCommitment',
        execute: async () => {
          commitmentId = randomUUID();
          const ts = new Date().toISOString();
          await this.db.insert(commitments).values({
            id: commitmentId,
            sagaId,
            callId: request.callId,
            investorId: request.investorId,
            fundName: request.fundName,
            amount: request.amount,
            createdAt: ts,
          });
          await this.updateSaga(sagaId, 4, 'CONFIRMED');
        },
        compensate: async () => {
          if (commitmentId) {
            await this.db.delete(commitments).where(eq(commitments.id, commitmentId));
          }
        },
      },
    ];

    try {
      for (const step of steps) {
        await step.execute();
        completedSteps.push(step);
      }
      return { sagaId, status: 'CONFIRMED' as SagaStatus };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      await this.updateSaga(sagaId, completedSteps.length, 'COMPENSATING', reason);

      for (const step of [...completedSteps].reverse()) {
        if (step.compensate) {
          try {
            await step.compensate();
          } catch (compErr) {
            this.logger.error(`Compensation failed for ${step.name}`, compErr);
          }
        }
      }

      await this.updateSaga(sagaId, completedSteps.length, 'COMPENSATED', reason);
      throw err;
    }
  }

  async compensateSaga(sagaId: string) {
    const [saga] = await this.db
      .select()
      .from(sagaStates)
      .where(eq(sagaStates.sagaId, sagaId));

    if (!saga) return;

    const metadata: InvestorMetadata = {
      investorId: saga.investorId,
      sagaId,
      correlationId: randomUUID(),
      initiatedBy: 'recovery-job',
    };

    await this.updateSaga(sagaId, saga.currentStep, 'COMPENSATING', 'Recovery timeout');

    if (saga.currentStep >= 2) {
      await this.registry.send(
        'liquidity',
        'release_cash_reservation',
        { reservationId: `recovery-${sagaId}` },
        metadata,
      );
    }

    await this.updateSaga(sagaId, saga.currentStep, 'COMPENSATED', 'Recovery timeout');
  }

  async findStuckSagas(olderThanMs: number) {
    const cutoff = new Date(Date.now() - olderThanMs).toISOString();
    return this.db
      .select()
      .from(sagaStates)
      .where(
        and(
          or(
            eq(sagaStates.status, 'INITIATED'),
            eq(sagaStates.status, 'STEP_1_COMPLETE'),
            eq(sagaStates.status, 'STEP_2_COMPLETE'),
            eq(sagaStates.status, 'STEP_3_COMPLETE'),
          ),
          lt(sagaStates.updatedAt, cutoff),
        ),
      );
  }

  async listCalls(status?: string) {
    if (status === 'IN_PROGRESS') {
      return this.db
        .select()
        .from(sagaStates)
        .where(
          or(
            eq(sagaStates.status, 'INITIATED'),
            eq(sagaStates.status, 'STEP_1_COMPLETE'),
            eq(sagaStates.status, 'STEP_2_COMPLETE'),
            eq(sagaStates.status, 'STEP_3_COMPLETE'),
            eq(sagaStates.status, 'COMPENSATING'),
          ),
        );
    }
    return this.db.select().from(sagaStates);
  }

  private async updateSaga(
    sagaId: string,
    step: number,
    status: SagaStatus,
    failureReason?: string,
  ) {
    await this.db
      .update(sagaStates)
      .set({
        currentStep: step,
        status,
        failureReason: failureReason ?? null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(sagaStates.sagaId, sagaId));
  }
}

export function createDrizzleProvider() {
  return {
    provide: DRIZZLE,
    useFactory: () => {
      const dbPath = path.join(process.cwd(), 'data', 'capital-calls.db');
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const sqlite = new Database(dbPath);
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS saga_states (
          saga_id TEXT PRIMARY KEY, call_id TEXT, investor_id TEXT, fund_name TEXT,
          amount REAL, current_step INTEGER, status TEXT, failure_reason TEXT,
          created_at TEXT, updated_at TEXT
        );
        CREATE TABLE IF NOT EXISTS commitments (
          id TEXT PRIMARY KEY, saga_id TEXT, call_id TEXT, investor_id TEXT,
          fund_name TEXT, amount REAL, created_at TEXT
        );
      `);
      return drizzle(sqlite, { schema });
    },
  };
}
