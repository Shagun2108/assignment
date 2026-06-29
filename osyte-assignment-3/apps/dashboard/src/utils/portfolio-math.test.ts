import { describe, it, expect } from 'vitest';
import { computeWeightedReturn, auditTypeCoercion } from './portfolio-math';

describe('auditTypeCoercion', () => {
  it('case 1: null == undefined (spec exception)', () => {
    expect(auditTypeCoercion()['null == undefined']).toBe(true);
  });

  it('case 2: null === undefined', () => {
    expect(auditTypeCoercion()['null === undefined']).toBe(false);
  });

  it('case 3: 0 == false (boolean → number)', () => {
    expect(auditTypeCoercion()['0 == false']).toBe(true);
  });

  it('case 4: 0 === false', () => {
    expect(auditTypeCoercion()['0 === false']).toBe(false);
  });

  it("case 5: '' == 0 (empty string → 0)", () => {
    expect(auditTypeCoercion()["'' == 0"]).toBe(true);
  });

  it("case 6: '' === 0", () => {
    expect(auditTypeCoercion()["'' === 0"]).toBe(false);
  });

  it("case 7: '0.5' == 0.5 (string → number)", () => {
    expect(auditTypeCoercion()["'0.5' == 0.5"]).toBe(true);
  });

  it('case 8: [1] == 1 (array → primitive)', () => {
    expect(auditTypeCoercion()['[1] == 1']).toBe(true);
  });
});

describe('computeWeightedReturn', () => {
  it('computes weighted return correctly', () => {
    const result = computeWeightedReturn([
      { symbol: 'AAPL', weight: 0.6, returnPct: 10 },
      { symbol: 'MSFT', weight: 0.4, returnPct: 5 },
    ]);
    expect(result).toBeCloseTo(8);
  });

  it('rejects stringified weight "0.25" via Zod parse', () => {
    expect(() =>
      computeWeightedReturn([
        { symbol: 'AAPL', weight: '0.25' as unknown as number, returnPct: 10 },
      ]),
    ).toThrow();
  });
});
