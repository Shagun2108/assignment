-- Migration: 0001_saga_states
CREATE TABLE IF NOT EXISTS saga_states (
  saga_id TEXT PRIMARY KEY,
  call_id TEXT NOT NULL,
  investor_id TEXT NOT NULL,
  fund_name TEXT NOT NULL,
  amount REAL NOT NULL,
  current_step INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  failure_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commitments (
  id TEXT PRIMARY KEY,
  saga_id TEXT NOT NULL,
  call_id TEXT NOT NULL,
  investor_id TEXT NOT NULL,
  fund_name TEXT NOT NULL,
  amount REAL NOT NULL,
  created_at TEXT NOT NULL
);
