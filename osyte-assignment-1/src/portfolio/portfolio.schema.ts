import { z } from 'zod';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { portfolios, assetClassFocusEnum } from '../database/schema';

const iso4217Regex = /^[A-Z]{3}$/;

export const assetClassFocusSchema = z.enum(assetClassFocusEnum);

export const portfolioBaseSchema = createInsertSchema(portfolios, {
  name: z.string().min(1).max(255),
  clientAccountId: z.string(),          //uuid(),// to make request easy mine records are not in uuid format
  assetClassFocus: assetClassFocusSchema,
  targetAllocation: z.number().min(0).max(100),
  currency: z.string().regex(iso4217Regex, 'Must be ISO 4217 currency code'),
  inceptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
});

export const CreatePortfolioSchema = portfolioBaseSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdatePortfolioSchema = CreatePortfolioSchema.partial();

export const PortfolioSelectSchema = createSelectSchema(portfolios);

export type CreatePortfolioDto = z.infer<typeof CreatePortfolioSchema>;
export type UpdatePortfolioDto = z.infer<typeof UpdatePortfolioSchema>;
export type PortfolioDto = z.infer<typeof PortfolioSelectSchema>;
