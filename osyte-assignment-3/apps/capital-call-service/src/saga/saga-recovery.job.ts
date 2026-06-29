import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { CapitalCallSagaOrchestrator } from './capital-call-saga.orchestrator';

@Injectable()
export class SagaRecoveryJob {
  private readonly logger = new Logger(SagaRecoveryJob.name);

  constructor(private orchestrator: CapitalCallSagaOrchestrator) {}

  @Cron('*/20 * * * * *')
  async recoverStuckSagas() {
    const stuck = await this.orchestrator.findStuckSagas(60_000);
    for (const saga of stuck) {
      this.logger.warn(`Recovering stuck saga ${saga.sagaId} (status: ${saga.status})`);
      await this.orchestrator.compensateSaga(saga.sagaId);
    }
  }
}
