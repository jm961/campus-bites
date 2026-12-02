import { sql } from 'drizzle-orm';
import { check, foreignKey, index, integer, pgTable, primaryKey, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { MAX_ITEM_QUANTITY, orders, users } from '../db/core-schema.js';

const date = (name) => timestamp(name, { withTimezone: true });

export const groupOrders = pgTable('group_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  hostUserId: uuid('host_user_id').notNull().references(() => users.id),
  inviteCode: varchar('invite_code', { length: 22 }).notNull().unique(),
  name: varchar('name', { length: 80 }).notNull(),
  createdAt: date('created_at').notNull().defaultNow(),
  expiresAt: date('expires_at').notNull(),
  placedOrderId: uuid('placed_order_id').unique().references(() => orders.id),
}, (table) => [
  index('group_orders_host_idx').on(table.hostUserId),
  check('group_orders_name_nonempty', sql`length(btrim(${table.name})) > 0`),
  check('group_orders_expires_after_creation', sql`${table.expiresAt} > ${table.createdAt}`),
]);

export const groupMembers = pgTable('group_members', {
  groupId: uuid('group_id').notNull().references(() => groupOrders.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id),
  joinedAt: date('joined_at').notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.groupId, table.userId] }),
  index('group_members_user_idx').on(table.userId),
]);

export const groupLines = pgTable('group_lines', {
  groupId: uuid('group_id').notNull(),
  userId: uuid('user_id').notNull(),
  // Keep the slug so deleted menu items can be shown and removed from drafts.
  menuItemId: varchar('menu_item_id', { length: 64 }).notNull(),
  quantity: integer('quantity').notNull(),
}, (table) => [
  primaryKey({ columns: [table.groupId, table.userId, table.menuItemId] }),
  foreignKey({ columns: [table.groupId, table.userId], foreignColumns: [groupMembers.groupId, groupMembers.userId] })
    .onDelete('cascade'),
  check('group_lines_quantity_in_range', sql`${table.quantity} between 1 and ${sql.raw(String(MAX_ITEM_QUANTITY))}`),
]);
