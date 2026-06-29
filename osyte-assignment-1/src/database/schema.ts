import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const accountTierEnum = ['basic', 'professional', 'institutional'] as const;
export type AccountTier = (typeof accountTierEnum)[number];

export const assetClassFocusEnum = [
  'equity',
  'fixed_income',
  'multi_asset',
  'private',
] as const;
export type AssetClassFocus = (typeof assetClassFocusEnum)[number];

export const clientAccounts = sqliteTable('client_accounts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  tier: text('tier', { enum: accountTierEnum }).notNull(),
  createdAt: text('created_at').notNull(),
});

export const portfolios = sqliteTable('portfolios', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  clientAccountId: text('client_account_id')
    .notNull()
    .references(() => clientAccounts.id),
  assetClassFocus: text('asset_class_focus', { enum: assetClassFocusEnum }).notNull(),
  targetAllocation: real('target_allocation').notNull(),
  currency: text('currency').notNull(),
  inceptionDate: text('inception_date').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type ClientAccount = typeof clientAccounts.$inferSelect;
export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;
