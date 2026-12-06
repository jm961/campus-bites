import { createHash } from 'node:crypto';
import { and, asc, desc, eq, inArray, sql, sum } from 'drizzle-orm';
import { MAX_PRICE_CENTS, menuItems, orderItems, orders, users } from '../db/schema.js';
import { HttpError } from '../errors.js';
import { recordOrderNotification } from '../fulfillment/notifications.js';
import { assertPickupAvailable } from '../fulfillment/service.js';
import { redeemMealSwipe } from '../meal-plan/service.js';
import { modifierSelectionKey, snapshotModifiers } from '../menu/modifiers.js';

const orderListLimit = 50;
const orderFields = {
  id: orders.id,
  status: orders.status,
  createdAt: orders.createdAt,
  updatedAt: orders.updatedAt,
  totalCents: orders.totalCents,
  pickupAt: orders.pickupAt,
  pickupSlotAt: orders.pickupSlotAt,
  note: orders.note,
  paymentMethod: orders.paymentMethod,
  checkedInAt: orders.checkedInAt,
  collectedAt: orders.collectedAt,
  cancelledAt: orders.cancelledAt,
  delayedUntil: orders.delayedUntil,
  preparingAt: orders.preparingAt,
  readyAt: orders.readyAt,
};

function toSummary(order, itemCount) {
  const { customerName, ...fields } = order;
  const summary = Object.fromEntries(Object.keys(orderFields).map((key) => [key, fields[key]]));
  summary.itemCount = itemCount;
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
    modifiers: orderItems.modifiers,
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

function checkoutHash(items, pickupAt, note, paymentMethod) {
  const canonicalLines = items.map(({ itemId, quantity, expectedPriceCents, modifiers }) => {
    const line = [itemId, quantity, expectedPriceCents];
    const modifierKey = modifierSelectionKey(modifiers);
    if (modifierKey) line.push(modifierKey);
    return line.join(':');
  }).sort();
  const hash = createHash('sha256').update(canonicalLines.join('\n'));
  if (pickupAt !== null) hash.update(`\npickupAt:${pickupAt}`);
  if (note || paymentMethod !== 'demo') hash.update(`\n${JSON.stringify({ note, paymentMethod })}`);
  return hash.digest('hex');
}

async function checkoutLines(tx, requestedItems) {
  const itemIds = requestedItems.map(({ itemId }) => itemId);
  const availableItems = await tx.select({
    id: menuItems.id,
    name: menuItems.name,
    category: menuItems.category,
    priceCents: menuItems.priceCents,
    isAvailable: menuItems.isAvailable,
    modifierGroups: menuItems.modifierGroups,
  }).from(menuItems)
    .where(inArray(menuItems.id, itemIds))
    .orderBy(asc(menuItems.id))
    .for('share');

  const catalog = new Map(availableItems.map((item) => [item.id, item]));
  const unavailableIds = itemIds.filter((id) => !catalog.get(id)?.isAvailable);
  if (unavailableIds.length) {
    throw new HttpError(409, 'MENU_CHANGED', 'Some dishes are unavailable. Review the menu and try again.', { itemIds: unavailableIds });
  }

  const lines = [];
  const changedOptions = new Set();
  const changedPrices = new Set();
  for (const { itemId, quantity, expectedPriceCents, modifiers } of requestedItems) {
    const item = catalog.get(itemId);
    const snapshot = snapshotModifiers(item.modifierGroups, modifiers);
    if (!snapshot) {
      changedOptions.add(itemId);
      continue;
    }

    const priceCents = item.priceCents + snapshot.reduce((total, option) => total + option.priceCents, 0);
    if (priceCents !== expectedPriceCents || priceCents > MAX_PRICE_CENTS) changedPrices.add(itemId);
    const key = modifierSelectionKey(modifiers);
    lines.push({
      menuItemId: itemId, name: item.name, category: item.category, priceCents, quantity, modifiers: snapshot,
      configurationKey: key ? createHash('sha256').update(key).digest('hex') : '',
    });
  }

  if (changedOptions.size) {
    throw new HttpError(409, 'MENU_CHANGED', 'Some dish options have changed. Review your cart and choose the current options.', { itemIds: [...changedOptions] });
  }
  if (changedPrices.size) {
    throw new HttpError(409, 'PRICE_CHANGED', 'Some prices have changed. Review your cart before ordering.', {
      itemIds: [...changedPrices],
    });
  }

  return lines;
}

export async function placeOrderInTransaction(tx, userId, { requestId, items, pickupAt = null, note = null, paymentMethod = 'demo' }) {
  const selectedPickupAt = normalizePickupAt(pickupAt);
  const orderNote = note?.trim() || null;
  const requestHash = checkoutHash(items, selectedPickupAt, orderNote, paymentMethod);

  // Lock the customer before looking up the request so concurrent retries serialize.
  const [customer] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('no key update');
  if (!customer) throw new HttpError(401, 'AUTH_REQUIRED', 'Sign in to place an order.');

  const [existing] = await tx.select({ ...orderFields, requestHash: orders.requestHash }).from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.requestId, requestId)));

  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new HttpError(409, 'REQUEST_CONFLICT', 'This checkout request was already used for a different cart.');
    }
    return { created: false, order: await getDetail(tx, existing) };
  }

  const pickupSlotAt = await assertPickupAvailable(tx, selectedPickupAt);
  const lines = await checkoutLines(tx, items);
  const totalCents = lines.reduce((total, line) => total + line.priceCents * line.quantity, 0);
  const [order] = await tx.insert(orders).values({
    userId, requestId, requestHash, totalCents, note: orderNote, paymentMethod, pickupSlotAt,
    pickupAt: selectedPickupAt === null ? null : new Date(selectedPickupAt),
  }).returning(orderFields);
  await tx.insert(orderItems).values(lines.map(({ category, ...line }) => ({ ...line, orderId: order.id })));
  if (paymentMethod === 'meal_swipe') await redeemMealSwipe(tx, userId, order, lines);
  await recordOrderNotification(tx, { id: order.id, userId }, 'received');

  return { created: true, order: await getDetail(tx, order) };
}

export function placeOrder(db, userId, input) {
  return db.transaction((tx) => placeOrderInTransaction(tx, userId, input));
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
    const [order] = await tx.select({ ...orderFields, userId: orders.userId }).from(orders).where(eq(orders.id, id)).for('update');
    if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    if (status === order.status && status !== 'collected' && status !== 'cancelled') return getDetail(tx, order);

    const nextStatus = { received: 'preparing', preparing: 'ready' }[order.status];
    if (status !== nextStatus) {
      throw new HttpError(409, 'INVALID_STATUS_TRANSITION', 'Advance the order one pickup step at a time.', {
        currentStatus: order.status,
      });
    }

    const timingField = status === 'preparing' ? 'preparingAt' : 'readyAt';
    const [updated] = await tx.update(orders).set({
      status, updatedAt: sql`statement_timestamp()`, [timingField]: sql`statement_timestamp()`,
    })
      .where(eq(orders.id, id)).returning(orderFields);
    await recordOrderNotification(tx, order, status);
    return getDetail(tx, updated);
  });
}
