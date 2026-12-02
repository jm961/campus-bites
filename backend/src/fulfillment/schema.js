import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { orders, users } from '../db/core-schema.js';
import { defaultPickupSettings } from './settings.js';

export const pickupSettings = pgTable('pickup_settings', {
  id: integer('id').primaryKey().default(1),
  isPaused: boolean('is_paused').notNull().default(defaultPickupSettings.isPaused),
  leadMinutes: integer('lead_minutes').notNull().default(defaultPickupSettings.leadMinutes),
  capacity: integer('capacity').notNull().default(defaultPickupSettings.capacity),
  weeklyHours: jsonb('weekly_hours').notNull().default(defaultPickupSettings.weeklyHours),
  closedDates: jsonb('closed_dates').notNull().default(defaultPickupSettings.closedDates),
}, (table) => [
  check('pickup_settings_singleton', sql`${table.id} = 1`),
  check('pickup_settings_lead_range', sql`${table.leadMinutes} between 0 and 1440`),
  check('pickup_settings_capacity_range', sql`${table.capacity} between 1 and 100`),
]);

export const orderNotifications = pgTable('order_notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  kind: varchar('kind', { length: 24 }).notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  readAt: timestamp('read_at', { withTimezone: true }),
}, (table) => [
  index('order_notifications_user_recent_idx').on(table.userId, table.createdAt.desc()),
]);
