import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { OperationsController } from './operations.controller';
import { InvestorContextInterceptor } from '@osyte/shared';

@Module({
  controllers: [OperationsController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: InvestorContextInterceptor },
  ],
})
export class AppModule {}
