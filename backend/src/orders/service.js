import { createHash } from 'node:crypto';
import { and, asc, desc, eq, inArray, sql, sum } from 'drizzle-orm';
import { menuItems, orderItems, orders, ORDER_STATUSES, users } from '../db/schema.js';
import { HttpError } from '../errors.js';
import { getPickupSlots } from './pickup-slots.js';

const orderListLimit = 50;
const orderFields = {
  id: orders.id,
  status: orders.status,
  createdAt: orders.createdAt,
  updatedAt: orders.updatedAt,
  totalCents: orders.totalCents,
  pickupAt: orders.pickupAt,
};

function toSummary(order, itemCount) {
  const { id, status, createdAt, updatedAt, totalCents, pickupAt, customerName } = order;
  const summary = { id, status, createdAt, updatedAt, totalCents, pickupAt, itemCount };
  if (customerName !== undefined) summary.customerName = customerName;
  return summary;
}

async function summarizeOrders(db, rows) {
  if (!rows.length) return [];

  const counts = await db.select({
    orderId: orderItems.orderId,
    itemCount: sum(orderItems.quantity).mapWith(Number),
  }).from(orderItems)
    .where(inArray(orderItems.orderId, rows.map(({ id }) => id)))
    .groupBy(orderItems.orderId);

  const countsByOrder = new Map(counts.map(({ orderId, itemCount }) => [orderId, itemCount]));
  return rows.map((order) => toSummary(order, countsByOrder.get(order.id) ?? 0));
}

async function getDetail(db, order) {
  const rows = await db.select({
    id: orderItems.id,
    itemId: orderItems.menuItemId,
    name: orderItems.name,
    priceCents: orderItems.priceCents,
    quantity: orderItems.quantity,
  }).from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.name), asc(orderItems.id));

  const itemCount = rows.reduce((count, item) => count + item.quantity, 0);
  const items = rows.map((item) => ({ ...item, lineTotalCents: item.priceCents * item.quantity }));
  return { ...toSummary(order, itemCount), items };
}

function pickupSlotUnavailable() {
  return new HttpError(409, 'PICKUP_SLOT_UNAVAILABLE', 'This pickup time is unavailable. Choose another time or order as soon as possible.');
}

function normalizePickupAt(pickupAt) {
  if (pickupAt === null) return null;
  if (typeof pickupAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00(?:\.000)?Z$/.test(pickupAt)) {
    throw pickupSlotUnavailable();
  }
  return pickupAt.endsWith('.000Z') ? pickupAt : `${pickupAt.slice(0, -1)}.000Z`;
}

function checkoutHash(items, pickupAt) {
  const canonicalLines = items.map(({ itemId, quantity, expectedPriceCents }) => (
    [itemId, quantity, expectedPriceCents].join(':')
  )).sort();
  const hash = createHash('sha256').update(canonicalLines.join('\n'));
  if (pickupAt !== null) hash.update(`\npickupAt:${pickupAt}`);
  return hash.digest('hex');
}

async function checkoutLines(tx, requestedItems) {
  const itemIds = requestedItems.map(({ itemId }) => itemId);
  const availableItems = await tx.select({
    id: menuItems.id,
    name: menuItems.name,
    priceCents: menuItems.priceCents,
    isAvailable: menuItems.isAvailable,
  }).from(menuItems)
    .where(inArray(menuItems.id, itemIds))
    .orderBy(asc(menuItems.id))
    .for('share');

  const catalog = new Map(availableItems.map((item) => [item.id, item]));
  const unavailableIds = itemIds.filter((id) => !catalog.get(id)?.isAvailable);
  if (unavailableIds.length) {
    throw new HttpError(409, 'MENU_CHANGED', 'Some dishes are unavailable. Review the menu and try again.', { itemIds: unavailableIds });
  }

  const changedPrices = requestedItems.filter(({ itemId, expectedPriceCents }) => (
    catalog.get(itemId).priceCents !== expectedPriceCents
  ));
  if (changedPrices.length) {
    throw new HttpError(409, 'PRICE_CHANGED', 'Some prices have changed. Review your cart before ordering.', {
      itemIds: changedPrices.map(({ itemId }) => itemId),
    });
  }

  return requestedItems.map(({ itemId, quantity }) => {
    const { name, priceCents } = catalog.get(itemId);
    return { menuItemId: itemId, name, priceCents, quantity };
  });
}

export async function placeOrder(db, userId, { requestId, items, pickupAt = null }) {
  const selectedPickupAt = normalizePickupAt(pickupAt);
  const requestHash = checkoutHash(items, selectedPickupAt);

  return db.transaction(async (tx) => {
    // Lock the customer before looking up the request so concurrent retries serialize.
    const [customer] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    if (!customer) throw new HttpError(401, 'AUTH_REQUIRED', 'Sign in to place an order.');

    const [existing] = await tx.select({ ...orderFields, requestHash: orders.requestHash }).from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.requestId, requestId)));

    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new HttpError(409, 'REQUEST_CONFLICT', 'This checkout request was already used for a different cart.');
      }
      return { created: false, order: await getDetail(tx, existing) };
    }

    const lines = await checkoutLines(tx, items);
    if (selectedPickupAt !== null && !getPickupSlots().slots.includes(selectedPickupAt)) {
      throw pickupSlotUnavailable();
    }
    const totalCents = lines.reduce((total, line) => total + line.priceCents * line.quantity, 0);
    const [order] = await tx.insert(orders).values({
      userId, requestId, requestHash, totalCents,
      pickupAt: selectedPickupAt === null ? null : new Date(selectedPickupAt),
    }).returning(orderFields);
    await tx.insert(orderItems).values(lines.map((line) => ({ ...line, orderId: order.id })));

    return { created: true, order: await getDetail(tx, order) };
  });
}

export async function listCustomerOrders(db, userId) {
  const rows = await db.select(orderFields).from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt), desc(orders.id)).limit(orderListLimit);

  return summarizeOrders(db, rows);
}

export async function listAdminOrders(db) {
  const rows = await db.select({ ...orderFields, customerName: users.name }).from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt), desc(orders.id)).limit(orderListLimit);

  return summarizeOrders(db, rows);
}

export async function getOrder(db, user, id) {
  const byId = eq(orders.id, id);
  const scope = user.role === 'admin' ? byId : and(byId, eq(orders.userId, user.id));
  const [order] = await db.select(orderFields).from(orders).where(scope);

  if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  return getDetail(db, order);
}

export async function updateOrderStatus(db, id, status) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select(orderFields).from(orders).where(eq(orders.id, id)).for('update');
    if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    if (status === order.status) return getDetail(tx, order);

    const nextStatus = ORDER_STATUSES[ORDER_STATUSES.indexOf(order.status) + 1];
    if (status !== nextStatus) {
      throw new HttpError(409, 'INVALID_STATUS_TRANSITION', 'Advance the order one pickup step at a time.', {
        currentStatus: order.status,
      });
    }

    const [updated] = await tx.update(orders).set({ status, updatedAt: sql`statement_timestamp()` })
      .where(eq(orders.id, id)).returning(orderFields);
    return getDetail(tx, updated);
  });
}
