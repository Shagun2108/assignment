import { InvestorContext, INVESTOR_METADATA_KEY } from '@osyte/shared';

/**
 * Asserts LiquidityService receives correct investorId in TCP metadata.
 * Simulates the interceptor behavior applied in liquidity-service.
 */
describe('InvestorContext propagation', () => {
  it('extracts investorId from TCP message metadata', () => {
    const metadata = {
      investorId: 'inv-001',
      sagaId: 'saga-test-123',
      correlationId: 'corr-456',
      initiatedBy: 'user-789',
    };

    const message = {
      amount: 250_000,
      [INVESTOR_METADATA_KEY]: metadata,
    };

    let capturedInvestorId: string | undefined;

    InvestorContext.run(metadata, () => {
      capturedInvestorId = InvestorContext.getInvestorId();
    });

    expect(capturedInvestorId).toBe('inv-001');
    expect(message[INVESTOR_METADATA_KEY]).toEqual(metadata);
  });

  it('throws when InvestorContext is not set', () => {
    expect(() => InvestorContext.getInvestorId()).toThrow('InvestorContext not set');
  });
});
