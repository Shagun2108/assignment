import DataLoader from 'dataloader';
import { Asset, Valuation } from '../src/database/schema';

/**
 * Test harness that mirrors AssetLoader + ValuationLoader batch behavior
 * with a mocked Drizzle layer to assert query counts.
 */
describe('DataLoader batching', () => {
  let assetQueryCount: number;
  let valuationQueryCount: number;

  const mockAssets: Asset[] = Array.from({ length: 10 }, (_, i) => ({
    id: `asset-${i}`,
    name: `Asset ${i}`,
    assetType: 'etf' as const,
    classificationPath: 'Public/Equities',
    internalRating: 'A',
    currency: 'USD',
  }));

  const mockValuations: Valuation[] = Array.from({ length: 10 }, (_, i) => ({
    id: `val-${i}`,
    assetId: `asset-${i}`,
    nav: 100 + i,
    valuationDate: '2025-06-20',
    createdAt: new Date().toISOString(),
  }));

  const assetLoader = new DataLoader<string, Asset | null>(async (ids) => {
    assetQueryCount++;
    const map = new Map(mockAssets.map((a) => [a.id, a]));
    return ids.map((id) => map.get(id) ?? null);
  });

  const valuationLoader = new DataLoader<string, Valuation | null>(async (ids) => {
    valuationQueryCount++;
    const map = new Map(mockValuations.map((v) => [v.assetId, v]));
    return ids.map((id) => map.get(id) ?? null);
  });

  beforeEach(() => {
    assetQueryCount = 0;
    valuationQueryCount = 0;
  });

  it('fetches holdings for 5 portfolios × 10 holdings with exactly 1 asset + 1 valuation query', async () => {
    const portfolioCount = 5;
    const holdingsPerPortfolio = 10;

    const allHoldings: { portfolioId: string; assetId: string }[] = [];
    for (let p = 0; p < portfolioCount; p++) {
      for (let h = 0; h < holdingsPerPortfolio; h++) {
        allHoldings.push({
          portfolioId: `port-${p}`,
          assetId: `asset-${h}`,
        });
      }
    }

    // Simulate GraphQL resolver tree: portfolios → holdings → asset → currentValuation
    await Promise.all(
      allHoldings.map(async (holding) => {
        const asset = await assetLoader.load(holding.assetId);
        if (asset) {
          await valuationLoader.load(asset.id);
        }
      }),
    );

    expect(allHoldings).toHaveLength(50);
    expect(assetQueryCount).toBe(1);
    expect(valuationQueryCount).toBe(1);
  });
});
