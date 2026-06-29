import { Injectable } from '@nestjs/common';
import { GraphQLSchema, GraphQLObjectType, GraphQLField, GraphQLString, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLFloat, GraphQLEnumType } from 'graphql';
import { z } from 'zod';
import { ValuationService, NAV_UPDATED, PUB_SUB } from '../valuation/valuation.service';
import { AssetLoader, ValuationLoader } from './loaders/dataloader.service';
import { AssetHierarchyService } from '../hierarchy/asset-hierarchy.service';
import { HoldingService } from '../holding/holding.service';
import { GraphqlConfigService } from '../config/graphql-config.service';
import { stripRestrictedFields } from './plugins/field-visibility.plugin';
import {
  PortfolioSchema,
  AssetSchema,
  ValuationSchema,
  HoldingSchema,
  HierarchyNodeSchema,
  CreateHoldingInputSchema,
  UpdateAllocationInputSchema,
  NavUpdatedPayloadSchema,
  AssetTypeSchema,
} from './loom-schemas';
import { assetTypeEnum, UserRole } from '../common/schemas';
import { PubSub } from 'graphql-subscriptions';
import { Inject } from '@nestjs/common';

export interface GraphQLContext {
  role: UserRole;
  assetLoader: AssetLoader;
  valuationLoader: ValuationLoader;
}

@Injectable()
export class GqlLoomResolverFactory {
  constructor(
    private valuationService: ValuationService,
    private holdingService: HoldingService,
    private hierarchyService: AssetHierarchyService,
    private graphqlConfig: GraphqlConfigService,
    private assetLoader: AssetLoader,
    private valuationLoader: ValuationLoader,
    @Inject(PUB_SUB) private pubSub: PubSub,
  ) {}

  buildSchema(): GraphQLSchema {
    // Define GraphQL Enums from Zod
    const AssetTypeEnum = new GraphQLEnumType({
      name: 'AssetType',
      values: Object.fromEntries(assetTypeEnum.map(t => [t, { value: t }])),
    });

    // Define GraphQL Object Types
    const ValuationType = new GraphQLObjectType({
      name: 'Valuation',
      fields: () => ({
        id: { type: new GraphQLNonNull(GraphQLID) },
        assetId: { type: new GraphQLNonNull(GraphQLID) },
        nav: { type: new GraphQLNonNull(GraphQLFloat) },
        valuationDate: { type: new GraphQLNonNull(GraphQLString) },
      }),
    });

    const AssetType = new GraphQLObjectType({
      name: 'Asset',
      fields: () => ({
        id: { type: new GraphQLNonNull(GraphQLID) },
        name: { type: new GraphQLNonNull(GraphQLString) },
        assetType: { type: new GraphQLNonNull(AssetTypeEnum) },
        classificationPath: { type: new GraphQLNonNull(GraphQLString) },
        internalRating: { type: GraphQLString },
        currency: { type: new GraphQLNonNull(GraphQLString) },
        currentValuation: {
          type: ValuationType,
          resolve: async (asset, _args, ctx: GraphQLContext) => {
            return ctx.valuationLoader.load(asset.id);
          },
        },
      }),
    });

    const HoldingType = new GraphQLObjectType({
      name: 'Holding',
      fields: () => ({
        id: { type: new GraphQLNonNull(GraphQLID) },
        portfolioId: { type: new GraphQLNonNull(GraphQLID) },
        assetId: { type: new GraphQLNonNull(GraphQLID) },
        quantity: { type: new GraphQLNonNull(GraphQLFloat) },
        costBasis: { type: new GraphQLNonNull(GraphQLFloat) },
        weight: { type: new GraphQLNonNull(GraphQLFloat) },
        unrealizedPnl: { type: GraphQLFloat },
        asset: {
          type: new GraphQLNonNull(AssetType),
          resolve: async (holding, _args, ctx: GraphQLContext) => {
            const asset = await ctx.assetLoader.load(holding.assetId);
            if (!asset) return null;
            return stripRestrictedFields(
              asset as unknown as Record<string, unknown>,
              'Asset',
              ctx.role,
              this.graphqlConfig,
            );
          },
        },
      }),
    });

    const PortfolioType = new GraphQLObjectType({
      name: 'Portfolio',
      fields: () => ({
        id: { type: new GraphQLNonNull(GraphQLID) },
        name: { type: new GraphQLNonNull(GraphQLString) },
        currency: { type: new GraphQLNonNull(GraphQLString) },
        holdings: {
          type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(HoldingType))),
          resolve: async (portfolio, _args, ctx: GraphQLContext) => {
            const rows = await this.valuationService.getHoldingsByPortfolio(portfolio.id);
            return rows.map((h) => {
              const enriched = this.holdingService.enrichHolding(h);
              return stripRestrictedFields(
                enriched as unknown as Record<string, unknown>,
                'Holding',
                ctx.role,
                this.graphqlConfig,
              );
            });
          },
        },
      }),
    });

    const HierarchyNodeType: GraphQLObjectType = new GraphQLObjectType({
      name: 'HierarchyNode',
      fields: () => ({
        name: { type: new GraphQLNonNull(GraphQLString) },
        path: { type: new GraphQLNonNull(GraphQLString) },
        children: {
          type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(HierarchyNodeType))),
        },
      }),
    });

    const CreateHoldingInputType = new GraphQLObjectType({
      name: 'CreateHoldingInput',
      fields: () => ({
        portfolioId: { type: new GraphQLNonNull(GraphQLID) },
        assetId: { type: new GraphQLNonNull(GraphQLID) },
        quantity: { type: new GraphQLNonNull(GraphQLFloat) },
        costBasis: { type: new GraphQLNonNull(GraphQLFloat) },
        weight: { type: new GraphQLNonNull(GraphQLFloat) },
      }),
    });

    const NavUpdatedPayloadType = new GraphQLObjectType({
      name: 'NavUpdatedPayload',
      fields: () => ({
        portfolioId: { type: new GraphQLNonNull(GraphQLID) },
        assetId: { type: new GraphQLNonNull(GraphQLID) },
        newNav: { type: new GraphQLNonNull(GraphQLFloat) },
        estimatedPortfolioImpact: { type: new GraphQLNonNull(GraphQLFloat) },
        timestamp: { type: new GraphQLNonNull(GraphQLString) },
      }),
    });

    const QueryType = new GraphQLObjectType({
      name: 'Query',
      fields: () => ({
        portfolios: {
          type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PortfolioType))),
          resolve: async () => this.valuationService.getPortfolios(),
        },
        assetClassHierarchy: {
          type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(HierarchyNodeType))),
          args: {
            portfolioId: { type: new GraphQLNonNull(GraphQLID) },
          },
          resolve: async (_root, args: { portfolioId: string }) => {
            const paths = await this.valuationService.getAssetPathsForPortfolio(args.portfolioId);
            return this.hierarchyService.buildHierarchyTree(paths);
          },
        },
      }),
    });

    const MutationType = new GraphQLObjectType({
      name: 'Mutation',
      fields: () => ({
        createHolding: {
          type: new GraphQLNonNull(HoldingType),
          args: {
            input: { type: new GraphQLNonNull(GraphQLString) },
          },
          resolve: async (_root, args: { input: unknown }, ctx: GraphQLContext) => {
            const validated = CreateHoldingInputSchema.parse(args.input);
            const holding = await this.holdingService.createHolding(validated);
            return stripRestrictedFields(
              holding as unknown as Record<string, unknown>,
              'Holding',
              ctx.role,
              this.graphqlConfig,
            );
          },
        },
        updateAllocation: {
          type: new GraphQLNonNull(HoldingType),
          args: {
            input: { type: new GraphQLNonNull(GraphQLString) },
          },
          resolve: async (_root, args: { input: unknown }, ctx: GraphQLContext) => {
            const validated = UpdateAllocationInputSchema.parse(args.input);
            const holding = await this.holdingService.updateAllocation(validated);
            return stripRestrictedFields(
              holding as unknown as Record<string, unknown>,
              'Holding',
              ctx.role,
              this.graphqlConfig,
            );
          },
        },
      }),
    });

    const SubscriptionType = new GraphQLObjectType({
      name: 'Subscription',
      fields: () => ({
        navUpdated: {
          type: new GraphQLNonNull(NavUpdatedPayloadType),
          args: {
            portfolioId: { type: new GraphQLNonNull(GraphQLID) },
          },
          subscribe: (_root: unknown, args: { portfolioId: string }) => {
            return this.pubSub.asyncIterator([NAV_UPDATED]);
          },
          resolve: (payload: { navUpdated?: unknown; portfolioId?: string }, args: { portfolioId: string }) => {
            const navPayload = (payload as any)?.navUpdated || payload;
            if (navPayload?.portfolioId !== args.portfolioId) {
              return null;
            }
            return navPayload;
          },
        },
      }),
    });

    return new GraphQLSchema({
      query: QueryType,
      mutation: MutationType,
      subscription: SubscriptionType,
    });
  }
}
