import { sql } from 'drizzle-orm';
import {
  boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid, varchar,
} from 'drizzle-orm/pg-core';

export const MENU_CATEGORIES = ['Mains', 'Sides', 'Drinks'];
export const MENU_IMAGE_KEYS = ['chicken-wrap', 'falafel-bowl', 'smash-burger', 'zaatar-fries', 'mint-lemonade'];
export const ORDER_STATUSES = ['received', 'preparing', 'ready', 'collected', 'cancelled'];
export const MAX_ITEM_QUANTITY = 9;
export const MAX_ORDER_LINES = 50;
export const MAX_PRICE_CENTS = 1_000_000;
export const MAX_FEATURED_ORDER = 100;
export const PAYMENT_METHODS = ['demo', 'meal_swipe'];
export const MAX_ORDER_NOTE_LENGTH = 280;

export const userRole = pgEnum('user_role', ['customer', 'admin']);
export const menuCategory = pgEnum('menu_category', MENU_CATEGORIES);
export const menuImageKey = pgEnum('menu_image_key', MENU_IMAGE_KEYS);
export const orderStatus = pgEnum('order_status', ORDER_STATUSES);
export const orderPaymentMethod = pgEnum('order_payment_method', PAYMENT_METHODS);

const date = (name) => timestamp(name, { withTimezone: true });
const positiveUpTo = (column, maximum) => sql`${column} between 1 and ${sql.raw(String(maximum))}`;

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 254 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default('customer'),
  receiveOrderUpdates: boolean('receive_order_updates').notNull().default(true),
  createdAt: date('created_at').notNull().defaultNow(),
}, (table) => [
  check('users_name_nonempty', sql`length(btrim(${table.name})) > 0`),
  check('users_email_normalized', sql`${table.email} <> '' and ${table.email} = lower(btrim(${table.email}))`),
]);

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: date('created_at').notNull().defaultNow(),
  expiresAt: date('expires_at').notNull(),
}, (table) => [
  index('sessions_user_idx').on(table.userId),
  index('sessions_expiry_idx').on(table.expiresAt),
  check('sessions_expiry_after_creation', sql`${table.expiresAt} > ${table.createdAt}`),
]);

export const menuItems = pgTable('menu_items', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  description: varchar('description', { length: 500 }).notNull(),
  category: menuCategory('category').notNull(),
  priceCents: integer('price_cents').notNull(),
  isAvailable: boolean('is_available').notNull().default(true),
  featuredOrder: integer('featured_order'),
  imageKey: menuImageKey('image_key'),
  nutrition: jsonb('nutrition'),
  modifierGroups: jsonb('modifier_groups').notNull().default([]),
}, (table) => [
  check('menu_items_id_slug', sql`${table.id} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  check('menu_items_name_nonempty', sql`length(btrim(${table.name})) > 0`),
  check('menu_items_description_nonempty', sql`length(btrim(${table.description})) > 0`),
  check('menu_items_price_in_range', positiveUpTo(table.priceCents, MAX_PRICE_CENTS)),
  check('menu_items_featured_order_in_range', positiveUpTo(table.featuredOrder, MAX_FEATURED_ORDER)),
]);

export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  status: orderStatus('status').notNull().default('received'),
  requestId: uuid('request_id').notNull(),
  requestHash: varchar('request_hash', { length: 64 }).notNull(),
  totalCents: integer('total_cents').notNull(),
  note: varchar('note', { length: MAX_ORDER_NOTE_LENGTH }),
  paymentMethod: orderPaymentMethod('payment_method').notNull().default('demo'),
  pickupAt: date('pickup_at'),
  pickupSlotAt: date('pickup_slot_at'),
  pickupCode: varchar('pickup_code', { length: 6 }).notNull().default(sql`upper(left(gen_random_uuid()::text, 6))`),
  preparingAt: date('preparing_at'),
  readyAt: date('ready_at'),
  checkedInAt: date('checked_in_at'),
  collectedAt: date('collected_at'),
  cancelledAt: date('cancelled_at'),
  delayedUntil: date('delayed_until'),
  createdAt: date('created_at').notNull().defaultNow(),
  updatedAt: date('updated_at').notNull().defaultNow(),
}, (table) => [
  unique('orders_user_request_unique').on(table.userId, table.requestId),
  index('orders_user_recent_idx').on(table.userId, table.createdAt.desc(), table.id.desc()),
  index('orders_recent_idx').on(table.createdAt.desc(), table.id.desc()),
  index('orders_pickup_slot_idx').on(table.pickupSlotAt, table.status),
  check('orders_request_hash_format', sql`${table.requestHash} ~ '^[0-9a-f]{64}$'`),
  check('orders_total_in_range', positiveUpTo(table.totalCents, MAX_ORDER_LINES * MAX_ITEM_QUANTITY * MAX_PRICE_CENTS)),
]);

export const orderItems = pgTable('order_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  menuItemId: varchar('menu_item_id', { length: 64 }).references(() => menuItems.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 100 }).notNull(),
  priceCents: integer('price_cents').notNull(),
  quantity: integer('quantity').notNull(),
  modifiers: jsonb('modifiers').notNull().default([]),
  configurationKey: varchar('configuration_key', { length: 64 }).notNull().default(''),
}, (table) => [
  unique('order_items_order_configuration_unique').on(table.orderId, table.menuItemId, table.configurationKey),
  index('order_items_menu_idx').on(table.menuItemId),
  check('order_items_name_nonempty', sql`length(btrim(${table.name})) > 0`),
  check('order_items_price_in_range', positiveUpTo(table.priceCents, MAX_PRICE_CENTS)),
  check('order_items_quantity_in_range', positiveUpTo(table.quantity, MAX_ITEM_QUANTITY)),
]);
