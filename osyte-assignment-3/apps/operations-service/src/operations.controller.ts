import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { randomUUID } from 'crypto';
import { InvestorContext } from '@osyte/shared';

const tasks = new Map<string, { investorId: string; fundName: string; amount: number }>();

// Set SIMULATE_OPS_FAILURE=true to test saga compensation
const simulateFailure = process.env.SIMULATE_OPS_FAILURE === 'true';

@Controller()
export class OperationsController {
  @MessagePattern('notify_operations')
  notifyOperations(@Payload() data: { fundName: string; amount: number }) {
    const investorId = InvestorContext.getInvestorId();

    if (simulateFailure) {
      throw new Error('Operations notification failed (simulated)');
    }

    const taskId = randomUUID();
    tasks.set(taskId, { investorId, fundName: data.fundName, amount: data.amount });
    return { taskId, investorId };
  }

  @MessagePattern('cancel_operations_task')
  cancelTask(@Payload() data: { taskId: string }) {
    tasks.delete(data.taskId);
    return { cancelled: true, investorId: InvestorContext.getInvestorId() };
  }
}
