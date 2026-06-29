import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { DrizzleModule, DRIZZLE, DrizzleDB } from './database/drizzle.module';
import { PlanConfigModule } from './config/plan-config.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { MetaModule } from './meta/meta.module';
import { AuthModule } from './auth/auth.module';
import { clientAccounts, portfolios } from './database/schema';

@Module({
  imports: [DrizzleModule, PlanConfigModule, AuthModule, PortfolioModule, MetaModule],
})
export class AppModule implements OnModuleInit {
  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {}

  async onModuleInit() {
    await this.seedIfEmpty();
  }

  private async seedIfEmpty() {
    const existing = await this.db.select().from(clientAccounts);
    if (existing.length > 0) return;

    const now = new Date().toISOString();

    await this.db.insert(clientAccounts).values([
      { id: 'acc-basic-001', name: 'Smith Family Office', tier: 'basic', createdAt: now },
      { id: 'acc-pro-001', name: 'Meridian OCIO', tier: 'professional', createdAt: now },
      { id: 'acc-inst-001', name: 'Atlas Institutional', tier: 'institutional', createdAt: now },
    ]);

    await this.db.insert(portfolios).values([
      {
        id: 'pf-001',
        name: 'Core Equity',
        clientAccountId: 'acc-basic-001',
        assetClassFocus: 'equity',
        targetAllocation: 60,
        currency: 'USD',
        inceptionDate: '2024-01-15',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'pf-002',
        name: 'Private Markets',
        clientAccountId: 'acc-pro-001',
        assetClassFocus: 'private',
        targetAllocation: 25,
        currency: 'USD',
        inceptionDate: '2023-06-01',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'pf-003',
        name: 'Global Multi-Asset',
        clientAccountId: 'acc-inst-001',
        assetClassFocus: 'multi_asset',
        targetAllocation: 100,
        currency: 'EUR',
        inceptionDate: '2022-03-10',
        createdAt: now,
        updatedAt: now,
      },
    ]);
  }
}
