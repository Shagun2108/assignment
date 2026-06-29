import { Injectable, Inject } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { DRIZZLE, DrizzleDB } from '../database/drizzle.module';
import { holdings } from '../database/schema';
import {
  CreateHoldingInputSchema,
  UpdateAllocationInputSchema,
} from '../graphql/loom-schemas';

@Injectable()
export class HoldingService {
  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {}

  async createHolding(input: unknown) {
    const dto = CreateHoldingInputSchema.parse(input);
    const id = randomUUID();
    await this.db.insert(holdings).values({
      id,
      portfolioId: dto.portfolioId,
      assetId: dto.assetId,
      quantity: dto.quantity,
      costBasis: dto.costBasis,
      weight: dto.weight,
    });
    const [row] = await this.db.select().from(holdings).where(eq(holdings.id, id));
    return this.enrichHolding(row);
  }

  async updateAllocation(input: unknown) {
    const dto = UpdateAllocationInputSchema.parse(input);
    await this.db
      .update(holdings)
      .set({ weight: dto.weight })
      .where(eq(holdings.id, dto.holdingId));
    const [row] = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.id, dto.holdingId));
    return this.enrichHolding(row);
  }

  enrichHolding(holding: typeof holdings.$inferSelect) {
    const marketValue = holding.quantity * holding.costBasis;
    return {
      ...holding,
      unrealizedPnl: marketValue - holding.costBasis * holding.quantity,
    };
  }
}
