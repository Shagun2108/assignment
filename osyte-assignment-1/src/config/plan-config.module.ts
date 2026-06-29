import { Module, Global } from '@nestjs/common';
import { PlanConfigService } from './plan-config.service';

@Global()
@Module({
  providers: [PlanConfigService],
  exports: [PlanConfigService],
})
export class PlanConfigModule {}
