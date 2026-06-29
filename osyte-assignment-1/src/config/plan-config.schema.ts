import { z } from 'zod';

export const accountTierSchema = z.enum(['basic', 'professional', 'institutional']);

export const planTierConfigSchema = z.object({
  features: z.array(z.string()),
  maxPortfolios: z.number().int().positive(),
  rateLimitPerMinute: z.number().int().positive(),
});

export const planConfigSchema = z.object({
  basic: planTierConfigSchema,
  professional: planTierConfigSchema,
  institutional: planTierConfigSchema,
});

export type PlanConfig = z.infer<typeof planConfigSchema>;
export type AccountTier = z.infer<typeof accountTierSchema>;

export function formatZodFieldErrors(error: z.ZodError): string {
  return error.errors
    .map((e) => {
      const field = e.path.length ? e.path.join('.') : 'root';
      return `plan.${field}: ${e.message}`;
    })
    .join('; ');
}
