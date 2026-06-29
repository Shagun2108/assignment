import { z } from 'zod';

export interface Holding {
  symbol: string;
  weight: number;
  returnPct: number;
}

const HoldingSchema = z.object({
  symbol: z.string(),
  weight: z.number(),
  returnPct: z.number(),
});

/**
 * Computes portfolio weighted return using strict equality throughout.
 *
 * Why === matters here:
 * - `holding.weight == "0.5"` would coerce the string "0.5" to number 0.5
 *   and silently include it in the calculation — masking an API bug where
 *   weights arrive as strings instead of numbers.
 * - `holding.weight === 0.5` would reject the string and force validation
 *   upstream, catching the data type bug before bad math propagates.
 */
export function computeWeightedReturn(holdings: Holding[]): number {
  const parsed = z.array(HoldingSchema).parse(holdings);

  if (parsed.length === 0) return 0;

  let totalWeight = 0;
  let weightedSum = 0;

  for (const holding of parsed) {
    // Strict: weight must be number (Zod already enforced via === type check in schema)
    if (holding.weight === 0) continue;
    totalWeight += holding.weight;
    weightedSum += holding.weight * holding.returnPct;
  }

  if (totalWeight === 0) return 0;
  return weightedSum / totalWeight;
}

/**
 * Annotated == vs === cases demonstrating JS abstract equality algorithm.
 * Each case includes the coercion order and spec exceptions.
 */
export function auditTypeCoercion(): Record<string, boolean> {
  return {
    // Case 1: null == undefined → true (spec exception: null and undefined are equal with ==)
    'null == undefined': null == undefined,

    // Case 2: null === undefined → false (strict: different types, no coercion)
    'null === undefined': null === undefined,

    // Case 3: 0 == false → true (boolean coerced to number: false → 0)
    // @ts-ignore - intentional type coercion test
    '0 == false': 0 == false,

    // Case 4: 0 === false → false (strict: number vs boolean, no coercion)
     '0 === false': (0 as unknown as boolean) === false,
    // Case 5: '' == 0 → true (empty string coerced to number 0)
    // @ts-ignore - intentional type coercion test
    "'' == 0": '' == 0,

    // Case 6: '' === 0 → false (strict: string vs number)
"'' === 0": ('' as unknown) === (0 as unknown),
    // Case 7: '0.5' == 0.5 → true (string coerced to number via ToNumber)
    // @ts-ignore - intentional type coercion test
    "'0.5' == 0.5": '0.5' == 0.5,

    // Case 8: [1] == 1 → true (array coerced via ToPrimitive → "1" → 1)
    // @ts-ignore - intentional type coercion test
    '[1] == 1': [1] == 1,
  };
}
