import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { CapitalCallController } from './capital-call.controller';
import {
  CapitalCallSagaOrchestrator,
  createDrizzleProvider,
} from './saga/capital-call-saga.orchestrator';
import { SagaRecoveryJob } from './saga/saga-recovery.job';
import { ServicesConfigService } from './config/services-config.service';
import { ServiceRegistry } from './registry/service-registry';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [CapitalCallController],
  providers: [
    createDrizzleProvider(),
    ServicesConfigService,
    ServiceRegistry,
    CapitalCallSagaOrchestrator,
    SagaRecoveryJob,
  ],
})
export class AppModule {}
