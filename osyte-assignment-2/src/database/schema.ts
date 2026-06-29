import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';
import { assetTypeEnum } from '../common/schemas';

export const portfolios = sqliteTable('portfolios', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  currency: text('currency').notNull().default('USD'),
});

export const assets = sqliteTable('assets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  assetType: text('asset_type', { enum: assetTypeEnum }).notNull(),
  classificationPath: text('classification_path').notNull(),
  internalRating: text('internal_rating'),
  currency: text('currency').notNull().default('USD'),
});

export const holdings = sqliteTable('holdings', {
  id: text('id').primaryKey(),
  portfolioId: text('portfolio_id')
    .notNull()
    .references(() => portfolios.id),
  assetId: text('asset_id')
    .notNull()
    .references(() => assets.id),
  quantity: real('quantity').notNull(),
  costBasis: real('cost_basis').notNull(),
  weight: real('weight').notNull(),
});

export const valuations = sqliteTable('valuations', {
  id: text('id').primaryKey(),
  assetId: text('asset_id')
    .notNull()
    .references(() => assets.id),
  nav: real('nav').notNull(),
  valuationDate: text('valuation_date').notNull(),
  createdAt: text('created_at').notNull(),
});

export type Portfolio = typeof portfolios.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type Holding = typeof holdings.$inferSelect;
export type Valuation = typeof valuations.$inferSelect;
