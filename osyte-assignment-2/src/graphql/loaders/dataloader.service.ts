import DataLoader from 'dataloader';
import { Inject, Injectable } from '@nestjs/common';
import { eq, inArray, desc } from 'drizzle-orm';
import { DRIZZLE, DrizzleDB } from '../../database/drizzle.module';
import { assets, valuations, Asset, Valuation } from '../../database/schema';

@Injectable()
export class AssetLoader {
  private loader: DataLoader<string, Asset | null>;

  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {
    this.loader = new DataLoader<string, Asset | null>(async (assetIds: readonly string[]) => {
      const rows: Asset[] = await this.db
        .select()
        .from(assets)
        .where(inArray(assets.id, Array.from(assetIds)));
      const map = new Map(rows.map((a) => [a.id, a]));
      return Array.from(assetIds).map((id) => map.get(id) ?? null);
    }, { cache: true });
  }

  load(assetId: string) {
    return this.loader.load(assetId);
  }

  /** Exposed for tests — triggers batch fn directly */
  async batchLoad(assetIds: string[]): Promise<(Asset | null)[]> {
    return this.loader.loadMany(assetIds) as Promise<(Asset | null)[]>;
  }
}

@Injectable()
export class ValuationLoader {
  private loader: DataLoader<string, Valuation | null>;

  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {
    this.loader = new DataLoader<string, Valuation | null>(async (assetIds: readonly string[]) => {
      const rows: Valuation[] = await this.db
        .select()
        .from(valuations)
        .where(inArray(valuations.assetId, Array.from(assetIds)))
        .orderBy(desc(valuations.valuationDate));

      const latestByAsset = new Map<string, Valuation>();
      for (const row of rows) {
        if (!latestByAsset.has(row.assetId)) {
          latestByAsset.set(row.assetId, row);
        }
      }

      return Array.from(assetIds).map((id) => latestByAsset.get(id) ?? null);
    }, { cache: true });
  }

  load(assetId: string) {
    return this.loader.load(assetId);
  }

  async batchLoad(assetIds: string[]): Promise<(Valuation | null)[]> {
    return this.loader.loadMany(assetIds) as Promise<(Valuation | null)[]>;
  }
}
