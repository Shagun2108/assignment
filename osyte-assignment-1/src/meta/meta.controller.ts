import { Controller, Get } from '@nestjs/common';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { CreatePortfolioSchema } from '../portfolio/portfolio.schema';

@Controller('meta/schema')
export class MetaController {
  @Get('portfolio')
  getPortfolioSchema() {
    return zodToJsonSchema(CreatePortfolioSchema as any, {
      name: 'CreatePortfolio',
      $refStrategy: 'none',
    });
  }
}
