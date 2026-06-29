import { Module, Global } from '@nestjs/common';
import { GraphqlConfigService } from './graphql-config.service';

@Global()
@Module({
  providers: [GraphqlConfigService],
  exports: [GraphqlConfigService],
})
export class GraphqlConfigModule {}
