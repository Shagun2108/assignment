import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';

export const sagaStates = sqliteTable('saga_states', {
  sagaId: text('saga_id').primaryKey(),
  callId: text('call_id').notNull(),
  investorId: text('investor_id').notNull(),
  fundName: text('fund_name').notNull(),
  amount: real('amount').notNull(),
  currentStep: integer('current_step').notNull().default(0),
  status: text('status').notNull(),
  failureReason: text('failure_reason'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const commitments = sqliteTable('commitments', {
  id: text('id').primaryKey(),
  sagaId: text('saga_id').notNull(),
  callId: text('call_id').notNull(),
  investorId: text('investor_id').notNull(),
  fundName: text('fund_name').notNull(),
  amount: real('amount').notNull(),
  createdAt: text('created_at').notNull(),
});
