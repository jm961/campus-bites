import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { orders, users } from '../db/core-schema.js';

export const DEMO_MEAL_SWIPES = 5;

export const mealPlanAccounts = pgTable('meal_plan_accounts', {
  userId: uuid('user_id').primaryKey().references(() => users.id),
  balance: integer('balance').notNull().default(DEMO_MEAL_SWIPES),
}, (table) => [
  check('meal_plan_accounts_balance_in_range', sql`${table.balance} between 0 and ${sql.raw(String(DEMO_MEAL_SWIPES))}`),
]);

export const mealPlanLedger = pgTable('meal_plan_ledger', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => mealPlanAccounts.userId),
  orderId: uuid('order_id').notNull().unique().references(() => orders.id),
  swipes: integer('swipes').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  refundedAt: timestamp('refunded_at', { withTimezone: true }),
}, (table) => [
  index('meal_plan_ledger_user_recent_idx').on(table.userId, table.createdAt.desc()),
  check('meal_plan_ledger_single_swipe', sql`${table.swipes} = 1`),
  check('meal_plan_ledger_refund_after_debit', sql`${table.refundedAt} >= ${table.createdAt}`),
]);
