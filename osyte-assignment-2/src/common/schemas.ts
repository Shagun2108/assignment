import { z } from 'zod';

export const assetTypeEnum = [
  'listed_equity',
  'etf',
  'mutual_fund',
  'hedge_fund',
  'private_equity',
  'private_debt',
  'real_estate',
] as const;

export const AssetTypeSchema = z.enum(assetTypeEnum);
export type AssetType = z.infer<typeof AssetTypeSchema>;

export const userRoleEnum = ['admin', 'portfolio_manager', 'viewer'] as const;
export type UserRole = (typeof userRoleEnum)[number];
