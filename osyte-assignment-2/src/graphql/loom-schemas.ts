import { z } from 'zod';
import { AssetTypeSchema, assetTypeEnum } from '../common/schemas';

// Data Schemas
export const PortfolioSchema = z.object({
  id: z.string(),
  name: z.string(),
  currency: z.string(),
});

export const AssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  assetType: AssetTypeSchema,
  classificationPath: z.string(),
  internalRating: z.string().nullable().optional(),
  currency: z.string(),
});

export const ValuationSchema = z.object({
  id: z.string(),
  assetId: z.string(),
  nav: z.number(),
  valuationDate: z.string(),
});

export const HoldingSchema = z.object({
  id: z.string(),
  portfolioId: z.string(),
  assetId: z.string(),
  quantity: z.number(),
  costBasis: z.number(),
  weight: z.number(),
  unrealizedPnl: z.number().optional(),
});

export const HierarchyNodeSchema: z.ZodType<{
  name: string;
  path: string;
  children: unknown[];
}> = z.lazy(() =>
  z.object({
    name: z.string(),
    path: z.string(),
    children: z.array(HierarchyNodeSchema),
  }),
);

// Input Schemas
export const CreateHoldingInputSchema = z.object({
  portfolioId: z.string(),
  assetId: z.string(),
  quantity: z.number().positive(),
  costBasis: z.number().nonnegative(),
  weight: z.number().min(0).max(1),
});

export const UpdateAllocationInputSchema = z.object({
  holdingId: z.string(),
  weight: z.number().min(0).max(1),
});

export const NavUpdatedPayloadSchema = z.object({
  portfolioId: z.string(),
  assetId: z.string(),
  newNav: z.number(),
  estimatedPortfolioImpact: z.number(),
  timestamp: z.string(),
});

export type NavUpdatedPayload = z.infer<typeof NavUpdatedPayloadSchema>;
export type Portfolio = z.infer<typeof PortfolioSchema>;
export type Asset = z.infer<typeof AssetSchema>;
export type Valuation = z.infer<typeof ValuationSchema>;
export type Holding = z.infer<typeof HoldingSchema>;
export type HierarchyNode = z.infer<typeof HierarchyNodeSchema>;
export type CreateHoldingInput = z.infer<typeof CreateHoldingInputSchema>;
export type UpdateAllocationInput = z.infer<typeof UpdateAllocationInputSchema>;
export { AssetTypeSchema, assetTypeEnum };
