import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { CapitalCallSagaOrchestrator } from './saga/capital-call-saga.orchestrator';
import { CapitalCallRequest } from '@osyte/shared';

@Controller('capital-calls')
export class CapitalCallController {
  constructor(private orchestrator: CapitalCallSagaOrchestrator) {}

  @Post()
  async initiate(@Body() body: CapitalCallRequest) {
    try {
      return await this.orchestrator.execute(body);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      try {
        const parsed = JSON.parse(message);
        return parsed;
      } catch {
        return { error: message };
      }
    }
  }

  @Get()
  list(@Query('status') status?: string) {
    return this.orchestrator.listCalls(status);
  }
}
