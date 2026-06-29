import { Module } from '@nestjs/common';
import { AssetHierarchyService } from './asset-hierarchy.service';

@Module({
  providers: [AssetHierarchyService],
  exports: [AssetHierarchyService],
})
export class HierarchyModule {}
