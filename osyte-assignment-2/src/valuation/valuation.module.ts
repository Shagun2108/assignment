import { Module } from '@nestjs/common';
import { PubSub } from 'graphql-subscriptions';
import { ValuationService, PUB_SUB } from './valuation.service';
import { ValuationController } from './valuation.controller';

@Module({
  controllers: [ValuationController],
  providers: [
    ValuationService,
    { provide: PUB_SUB, useValue: new PubSub() },
  ],
  exports: [ValuationService, PUB_SUB],
})
export class ValuationModule {}
