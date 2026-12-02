import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { orders, users } from '../db/core-schema.js';

export const issueTypes = ['missing-item', 'wrong-item', 'pickup-problem', 'other'];

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  customerId: uuid('customer_id').notNull().references(() => users.id),
  issue: varchar('issue', { length: 25 }).notNull(),
  message: text('message').notNull(),
  reply: text('reply'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (table) => [
  unique('support_tickets_issue_per_order').on(table.orderId, table.issue),
  index('support_tickets_customer_recent_idx').on(table.customerId, table.createdAt.desc()),
  check('support_tickets_message_length', sql`length(btrim(${table.message})) between 1 and 1000`),
  check('support_tickets_resolution_pair', sql`(${table.reply} is null) = (${table.resolvedAt} is null)`),
]);
