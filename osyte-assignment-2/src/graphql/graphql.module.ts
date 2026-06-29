import { Module } from '@nestjs/common';
import { GqlLoomResolverFactory } from './gql-loom.resolver';
import { AssetLoader, ValuationLoader } from './loaders/dataloader.service';
import { ValuationModule } from '../valuation/valuation.module';
import { HierarchyModule } from '../hierarchy/hierarchy.module';
import { HoldingService } from '../holding/holding.service';

@Module({
  imports: [ValuationModule, HierarchyModule],
  providers: [
    GqlLoomResolverFactory,
    AssetLoader,
    ValuationLoader,
    HoldingService,
  ],
  exports: [GqlLoomResolverFactory, AssetLoader, ValuationLoader],
})
export class GraphqlLoomModule {}
