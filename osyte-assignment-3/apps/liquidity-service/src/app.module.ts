import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LiquidityController } from './liquidity.controller';
import { InvestorContextInterceptor } from '@osyte/shared';

@Module({
  controllers: [LiquidityController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: InvestorContextInterceptor },
  ],
})
export class AppModule {}
