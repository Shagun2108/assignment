import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { DrizzleModule, DRIZZLE, DrizzleDB } from './database/drizzle.module';
import { GraphqlConfigModule } from './config/graphql-config.module';
import { GraphqlLoomModule } from './graphql/graphql.module';
import { GqlLoomResolverFactory } from './graphql/gql-loom.resolver';
import { AssetLoader, ValuationLoader } from './graphql/loaders/dataloader.service';
import { ValuationModule } from './valuation/valuation.module';
import { portfolios, assets, holdings, valuations } from './database/schema';

@Module({
  imports: [
    DrizzleModule,
    GraphqlConfigModule,
    ValuationModule,
    GraphqlLoomModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      imports: [GraphqlLoomModule],
      inject: [GqlLoomResolverFactory, AssetLoader, ValuationLoader],
      driver: ApolloDriver,
      useFactory: (factory: GqlLoomResolverFactory, assetLoader: AssetLoader, valuationLoader: ValuationLoader) => ({
        schema: factory.buildSchema(),
        context: ({ req }: { req: { headers?: Record<string, string> } }) => {
          const role = (req?.headers?.['x-role'] as string) ?? 'viewer';
          return { 
            role,
            assetLoader,
            valuationLoader,
          };
        },
        subscriptions: {
          'graphql-ws': {
            onConnect: (context: any) => {
              const role = (context.connectionParams?.['x-role'] as string) ?? 'viewer';
              return { 
                role,
                assetLoader,
                valuationLoader,
              };
            },
          },
        },
      }),
    }),
  ],
})
export class AppModule implements OnModuleInit {
  constructor(@Inject(DRIZZLE) private db: DrizzleDB) {}

  async onModuleInit() {
    await this.seedIfEmpty();
  }

  private async seedIfEmpty() {
    const existing = await this.db.select().from(portfolios);
    if (existing.length > 0) return;

    const now = new Date().toISOString();

    await this.db.insert(portfolios).values([
      { id: 'port-001', name: 'Family Office Core', currency: 'USD' },
      { id: 'port-002', name: 'Alternatives Sleeve', currency: 'USD' },
    ]);

    await this.db.insert(assets).values([
      {
        id: 'asset-001',
        name: 'Vanguard Total Stock',
        assetType: 'etf',
        classificationPath: 'Public Markets/Equities/US Large Cap',
        internalRating: 'A',
        currency: 'USD',
      },
      {
        id: 'asset-002',
        name: 'KKR Americas XII',
        assetType: 'private_equity',
        classificationPath: 'Alternatives/Private Markets/Private Equity/Buyout',
        internalRating: 'B+',
        currency: 'USD',
      },
      {
        id: 'asset-003',
        name: 'Sequoia Venture Fund',
        assetType: 'private_equity',
        classificationPath: 'Alternatives/Private Markets/Private Equity/Venture Capital',
        internalRating: 'A-',
        currency: 'USD',
      },
    ]);

    await this.db.insert(holdings).values([
      { id: 'h-001', portfolioId: 'port-001', assetId: 'asset-001', quantity: 1000, costBasis: 250, weight: 0.4 },
      { id: 'h-002', portfolioId: 'port-001', assetId: 'asset-002', quantity: 50, costBasis: 10000, weight: 0.35 },
      { id: 'h-003', portfolioId: 'port-002', assetId: 'asset-003', quantity: 25, costBasis: 50000, weight: 0.6 },
    ]);

    await this.db.insert(valuations).values([
      { id: 'val-001', assetId: 'asset-001', nav: 275.5, valuationDate: '2025-06-20', createdAt: now },
      { id: 'val-002', assetId: 'asset-002', nav: 11200, valuationDate: '2025-06-15', createdAt: now },
      { id: 'val-003', assetId: 'asset-003', nav: 52000, valuationDate: '2025-06-10', createdAt: now },
    ]);
  }
}
