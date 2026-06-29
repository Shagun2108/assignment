import { Controller, Get } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { randomUUID } from 'crypto';
import { InvestorContext, INVESTOR_METADATA_KEY } from '@osyte/shared';

interface LiquidityAccount {
  investorId: string;
  availableAmount: number;
  reservedAmount: number;
  lastUpdated: string;
}

const accounts = new Map<string, LiquidityAccount>([
  [
    'inv-001',
    { investorId: 'inv-001', availableAmount: 5_000_000, reservedAmount: 0, lastUpdated: new Date().toISOString() },
  ],
  [
    'inv-002',
    { investorId: 'inv-002', availableAmount: 50_000, reservedAmount: 0, lastUpdated: new Date().toISOString() },
  ],
]);

const reservations = new Map<string, { investorId: string; amount: number }>();

@Controller()
export class LiquidityController {
  @MessagePattern('validate_liquidity')
  validateLiquidity(@Payload() data: { amount: number; [INVESTOR_METADATA_KEY]?: unknown }) {
    const investorId = InvestorContext.getInvestorId();
    const account = accounts.get(investorId);
    if (!account || account.availableAmount < data.amount) {
      throw new Error(`Insufficient liquidity for investor ${investorId}`);
    }
    return { valid: true, investorId };
  }

  @MessagePattern('reserve_cash')
  reserveCash(@Payload() data: { amount: number }) {
    const investorId = InvestorContext.getInvestorId();
    const account = accounts.get(investorId);
    if (!account) throw new Error('Account not found');

    account.availableAmount -= data.amount;
    account.reservedAmount += data.amount;
    account.lastUpdated = new Date().toISOString();

    const reservationId = randomUUID();
    reservations.set(reservationId, { investorId, amount: data.amount });
    return { reservationId, investorId };
  }

  @MessagePattern('release_cash_reservation')
  releaseCash(@Payload() data: { reservationId: string }) {
    const investorId = InvestorContext.getInvestorId();
    const reservation = reservations.get(data.reservationId);
    if (reservation) {
      const account = accounts.get(reservation.investorId);
      if (account) {
        account.availableAmount += reservation.amount;
        account.reservedAmount -= reservation.amount;
        account.lastUpdated = new Date().toISOString();
      }
      reservations.delete(data.reservationId);
    }
    return { released: true, investorId };
  }

  @Get('liquidity/summary')
  getSummary() {
    return Array.from(accounts.values());
  }
}
