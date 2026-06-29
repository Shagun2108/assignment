import { Injectable, Inject, Logger } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import { PubSub } from 'graphql-subscriptions';
import { randomUUID } from 'crypto';
import { DRIZZLE, DrizzleDB } from '../database/drizzle.module';
import { assets, holdings, portfolios, valuations } from '../database/schema';
import { NavUpdatedPayloadSchema } from '../graphql/loom-schemas';

export const PUB_SUB = 'PUB_SUB';
export const NAV_UPDATED = 'NAV_UPDATED';

@Injectable()
export class ValuationService {
  private readonly logger = new Logger(ValuationService.name);

  constructor(
    @Inject(DRIZZLE) private db: DrizzleDB,
    @Inject(PUB_SUB) private pubSub: PubSub,
  ) {}

  async createValuation(assetId: string, nav: number, valuationDate?: string) {
    const date = valuationDate ?? new Date().toISOString().split('T')[0];
    const now = new Date().toISOString();

    await this.db.insert(valuations).values({
      id: randomUUID(),
      assetId,
      nav,
      valuationDate: date,
      createdAt: now,
    });

    const affectedHoldings = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.assetId, assetId));

    const portfolioIds = [...new Set(affectedHoldings.map((h) => h.portfolioId))];

    for (const portfolioId of portfolioIds) {
      const portfolioHoldings = affectedHoldings.filter(
        (h) => h.portfolioId === portfolioId,
      );
      const estimatedPortfolioImpact = portfolioHoldings.reduce(
        (sum, h) => sum + h.quantity * nav,
        0,
      );

      const payload = {
        portfolioId,
        assetId,
        newNav: nav,
        estimatedPortfolioImpact,
        timestamp: now,
      };

      const validated = NavUpdatedPayloadSchema.safeParse(payload);
      if (!validated.success) {
        this.logger.warn(
          `Dropping malformed NAV payload for portfolio ${portfolioId}: ${validated.error.message}`,
        );
        continue;
      }

      await this.pubSub.publish(NAV_UPDATED, {
        navUpdated: validated.data,
      });
    }

    return { assetId, nav, valuationDate: date };
  }

  async getPortfolios() {
    return this.db.select().from(portfolios);
  }

  async getHoldingsByPortfolio(portfolioId: string) {
    return this.db
      .select()
      .from(holdings)
      .where(eq(holdings.portfolioId, portfolioId));
  }

  async getAssetPathsForPortfolio(portfolioId: string): Promise<string[]> {
    const portfolioHoldings = await this.getHoldingsByPortfolio(portfolioId);
    const assetIds = portfolioHoldings.map((h) => h.assetId);
    if (assetIds.length === 0) return [];

    const assetRows = await this.db
      .select()
      .from(assets)
      .where(inArray(assets.id, assetIds));

    return Array.from(new Set(assetRows.map((a:any) => a.classificationPath)));
  }
}
