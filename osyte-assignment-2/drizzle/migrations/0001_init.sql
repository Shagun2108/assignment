-- Migration: 0001_init
CREATE TABLE IF NOT EXISTS portfolios (id TEXT PRIMARY KEY, name TEXT NOT NULL, currency TEXT DEFAULT 'USD');
CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, name TEXT NOT NULL, asset_type TEXT NOT NULL, classification_path TEXT NOT NULL, internal_rating TEXT, currency TEXT DEFAULT 'USD');
CREATE TABLE IF NOT EXISTS holdings (id TEXT PRIMARY KEY, portfolio_id TEXT NOT NULL, asset_id TEXT NOT NULL, quantity REAL NOT NULL, cost_basis REAL NOT NULL, weight REAL NOT NULL);
CREATE TABLE IF NOT EXISTS valuations (id TEXT PRIMARY KEY, asset_id TEXT NOT NULL, nav REAL NOT NULL, valuation_date TEXT NOT NULL, created_at TEXT NOT NULL);
