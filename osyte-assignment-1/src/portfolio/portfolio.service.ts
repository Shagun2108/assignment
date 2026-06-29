import { Injectable, Inject } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { DRIZZLE, DrizzleDB } from '../database/drizzle.module';
import { clientAccounts, portfolios, ClientAccount } from '../database/schema';
import { CreatePortfolioDto, UpdatePortfolioDto } from './portfolio.schema';
import { PlanConfigService } from '../config/plan-config.service';
import { AccountTier } from '../config/plan-config.schema';

export interface PortfolioWithAccount {
  id: string;
  name: string;
  clientAccountId: string;
  assetClassFocus: string;
  targetAllocation: number;
  currency: string;
  inceptionDate: string;
  createdAt: string;
  updatedAt: string;
  clientAccount: {
    name: string;
    tier: AccountTier;
  };
}

@Injectable()
export class PortfolioService {
  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    private planConfig: PlanConfigService,
  ) {}

  async create(dto: CreatePortfolioDto, accountTier: AccountTier) {
    const account = await this.db.query.clientAccounts.findFirst({
      where: eq(clientAccounts.id, dto.clientAccountId),
    });

    if (!account) {
      throw new Error(`Client account ${dto.clientAccountId} not found`);
    }

    const tier = account.tier as AccountTier;
    const existing = await this.db
      .select()
      .from(portfolios)
      .where(eq(portfolios.clientAccountId, dto.clientAccountId));

    const limit = this.planConfig.getPortfolioLimit(tier);
    if (existing.length >= limit) {
      throw new Error(
        `Portfolio limit of ${limit} reached for ${tier} plan`,
      );
    }

    const now = new Date().toISOString();
    const id = randomUUID();

    await this.db.insert(portfolios).values({
      id,
      ...dto,
      createdAt: now,
      updatedAt: now,
    });

    return this.findOne(id);
  }

  async findOne(id: string) {
    const rows = await this.findAllBatched();
    return rows.find((p) => p.id === id) ?? null;
  }

  /**
   * Fixed implementation: single batched query for all accounts, joined in memory.
   */
  async findAllBatched(): Promise<PortfolioWithAccount[]> {
    const allPortfolios = await this.db.select().from(portfolios);

    if (allPortfolios.length === 0) {
      return [];
    }

    const accountIds = [...new Set(allPortfolios.map((p) => p.clientAccountId))];

    const accounts = await this.db
      .select()
      .from(clientAccounts)
      .where(inArray(clientAccounts.id, accountIds));

    const accountMap = new Map<string, ClientAccount>(
      accounts.map((a) => [a.id, a]),
    );

    return allPortfolios.map((portfolio) => {
      const account = accountMap.get(portfolio.clientAccountId);
      return {
        ...portfolio,
        clientAccount: {
          name: account?.name ?? 'Unknown',
          tier: (account?.tier ?? 'basic') as AccountTier,
        },
      };
    });
  }

  /**
   * BUG: N+1 — separate Drizzle query per portfolio inside a loop.
   * Kept for reviewer before/after comparison. Do not use in production.
   */
  async findAllWithNPlusOne(): Promise<PortfolioWithAccount[]> {
    const allPortfolios = await this.db.select().from(portfolios);
    const results: PortfolioWithAccount[] = [];

    for (const portfolio of allPortfolios) {
      // BUG: N+1 — one query per portfolio to fetch its client account
      const [account] = await this.db
        .select()
        .from(clientAccounts)
        .where(eq(clientAccounts.id, portfolio.clientAccountId));

      results.push({
        ...portfolio,
        clientAccount: {
          name: account?.name ?? 'Unknown',
          tier: (account?.tier ?? 'basic') as AccountTier,
        },
      });
    }

    return results;
  }

  async findAll(): Promise<PortfolioWithAccount[]> {
    return this.findAllBatched();
  }

  async update(id: string, dto: UpdatePortfolioDto) {
    const now = new Date().toISOString();
    await this.db
      .update(portfolios)
      .set({ ...dto, updatedAt: now })
      .where(eq(portfolios.id, id));
    return this.findOne(id);
  }

  rebalance(_id: string) {
    return {
      status: 'not_implemented',
      message: 'Rebalancing engine coming soon',
    };
  }
}
