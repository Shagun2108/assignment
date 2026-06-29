import { Module } from '@nestjs/common';
import { PortfolioController } from './portfolio.controller';
import { PortfolioService } from './portfolio.service';
import { PlanFeatureGuard } from '../common/guards/plan-feature.guard';

@Module({
  controllers: [PortfolioController],
  providers: [PortfolioService, PlanFeatureGuard],
})
export class PortfolioModule {}
