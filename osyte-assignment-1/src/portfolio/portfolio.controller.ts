import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PortfolioService } from './portfolio.service';
import {
  CreatePortfolioSchema,
  UpdatePortfolioSchema,
} from './portfolio.schema';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { RequireFeature } from '../common/decorators/require-feature.decorator';
import { PlanFeatureGuard } from '../common/guards/plan-feature.guard';
import { AccountTier } from '../config/plan-config.schema';

@Controller('portfolios')
@UseGuards(AuthGuard('jwt'))
export class PortfolioController {
  constructor(private portfolioService: PortfolioService) {}

  @Get()
  findAll() {
    return this.portfolioService.findAll();
  }


  // N+1 problem 
  @Get('debug/n-plus-one')
  findAllNPlusOne() {
    return this.portfolioService.findAllWithNPlusOne();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.portfolioService.findOne(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(CreatePortfolioSchema)) body: unknown,
    @Req() req: { user: { accountTier: AccountTier } },
  ) {
    return this.portfolioService.create(
      body as Parameters<PortfolioService['create']>[0],
      req.user.accountTier,
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePortfolioSchema)) body: unknown,
  ) {
    return this.portfolioService.update(
      id,
      body as Parameters<PortfolioService['update']>[1],
    );
  }

  @Post(':id/rebalance')
  @UseGuards(PlanFeatureGuard)
  @RequireFeature('rebalancing')
  @HttpCode(HttpStatus.NOT_IMPLEMENTED)
  rebalance(@Param('id') id: string) {
    return this.portfolioService.rebalance(id);
  }
}
