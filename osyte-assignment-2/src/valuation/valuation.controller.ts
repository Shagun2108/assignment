import { Controller, Post, Body } from '@nestjs/common';
import { ValuationService } from './valuation.service';

@Controller('valuations')
export class ValuationController {
  constructor(private valuationService: ValuationService) {}

  @Post()
  create(@Body() body: { assetId: string; nav: number; valuationDate?: string }) {
    return this.valuationService.createValuation(
      body.assetId,
      body.nav,
      body.valuationDate,
    );
  }
}
