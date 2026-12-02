import { and, asc, eq, gte, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { orderItems, orders, users } from '../db/core-schema.js';
import { HttpError } from '../errors.js';
import { refundMealSwipe } from '../meal-plan/service.js';
import { recordOrderNotification } from './notifications.js';

const unfinished = ['received', 'preparing'];
const terminal = ['collected', 'cancelled'];
const pickupTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Beirut', dateStyle: 'medium', timeStyle: 'short',
});
const fields = {
  id: orders.id,
  status: orders.status,
  pickupAt: orders.pickupAt,
  pickupSlotAt: orders.pickupSlotAt,
  checkedInAt: orders.checkedInAt,
  collectedAt: orders.collectedAt,
  cancelledAt: orders.cancelledAt,
  delayedUntil: orders.delayedUntil,
  createdAt: orders.createdAt,
  note: orders.note,
};
const passFields = {
  ...fields, userId: orders.userId, pickupCode: orders.pickupCode, paymentMethod: orders.paymentMethod,
};

function notFound() {
  return new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.');
}

function toPass({ userId: _userId, paymentMethod: _paymentMethod, pickupCode, ...order }) {
  return { ...order, pickupCode: terminal.includes(order.status) ? null : pickupCode };
}

export async function getPickupPass(db, userId, orderId) {
  const [order] = await db.select(passFields).from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  if (!order) throw notFound();
  return toPass(order);
}

async function lockOrder(tx, scope) {
  const [order] = await tx.select(passFields).from(orders).where(scope).for('update');
  if (!order) throw notFound();
  return order;
}

export async function checkIn(db, userId, orderId) {
  return db.transaction(async (tx) => {
    const scope = and(eq(orders.id, orderId), eq(orders.userId, userId));
    const order = await lockOrder(tx, scope);
    if (terminal.includes(order.status)) throw new HttpError(409, 'ORDER_CLOSED', 'This order is closed.');
    if (order.checkedInAt) return toPass(order);

    const [updated] = await tx.update(orders)
      .set({ checkedInAt: sql`statement_timestamp()`, updatedAt: sql`statement_timestamp()` })
      .where(scope).returning(passFields);
    return toPass(updated);
  });
}

export async function cancelPickup(db, userId, orderId) {
  return db.transaction(async (tx) => {
    const scope = and(eq(orders.id, orderId), eq(orders.userId, userId));
    const order = await lockOrder(tx, scope);
    if (order.status === 'cancelled') return toPass(order);
    if (order.status !== 'received') {
      throw new HttpError(409, 'ORDER_NOT_CANCELLABLE', 'Orders can only be cancelled before preparation starts.');
    }

    const [updated] = await tx.update(orders)
      .set({ status: 'cancelled', cancelledAt: sql`statement_timestamp()`, updatedAt: sql`statement_timestamp()` })
      .where(scope).returning(passFields);
    if (order.paymentMethod === 'meal_swipe') await refundMealSwipe(tx, order.userId, order.id);
    await recordOrderNotification(tx, order, 'cancelled');
    return toPass(updated);
  });
}

export async function handOffPickup(db, orderId, code) {
  return db.transaction(async (tx) => {
    const scope = eq(orders.id, orderId);
    const order = await lockOrder(tx, scope);
    if (order.status === 'collected') throw new HttpError(409, 'ORDER_ALREADY_COLLECTED', 'This order was already picked up.');
    if (order.status !== 'ready') throw new HttpError(409, 'ORDER_NOT_READY', 'Mark the order ready before handing it over.');
    if (order.pickupCode !== code) throw new HttpError(409, 'PICKUP_CODE_INCORRECT', 'The pickup code does not match this order.');

    const [updated] = await tx.update(orders).set({
      status: 'collected', collectedAt: sql`statement_timestamp()`, updatedAt: sql`statement_timestamp()`,
      checkedInAt: order.checkedInAt ?? sql`statement_timestamp()`,
    }).where(scope).returning(fields);
    await recordOrderNotification(tx, order, 'collected');
    return updated;
  });
}

export async function delayPickup(db, orderId, minutes) {
  return db.transaction(async (tx) => {
    const scope = eq(orders.id, orderId);
    const order = await lockOrder(tx, scope);
    if (!unfinished.includes(order.status)) throw new HttpError(409, 'ORDER_NOT_ACTIVE', 'Only orders still in the kitchen can be delayed.');
    const baseline = order.delayedUntil ?? order.pickupSlotAt ?? order.pickupAt;
    const delayedUntil = new Date(Math.max(Date.now(), baseline?.getTime() ?? 0) + minutes * 60_000);
    const [updated] = await tx.update(orders).set({ delayedUntil, updatedAt: sql`statement_timestamp()` })
      .where(scope).returning(fields);
    await recordOrderNotification(tx, order, 'delayed', `Your pickup estimate is now ${pickupTime.format(delayedUntil)} Beirut time.`);
    return updated;
  });
}

export async function listFulfillmentOrders(db, kitchen) {
  const filter = kitchen ? inArray(orders.status, unfinished) : or(
    eq(orders.status, 'ready'),
    and(inArray(orders.status, unfinished), isNotNull(orders.checkedInAt)),
    and(eq(orders.status, 'collected'), gte(orders.collectedAt, new Date(Date.now() - 24 * 60 * 60 * 1000))),
  );
  const tickets = await db.select({ ...fields, customerName: users.name }).from(orders)
    .innerJoin(users, eq(users.id, orders.userId)).where(filter)
    .orderBy(asc(sql`${orders.status} = 'collected'`),
      asc(sql`coalesce(${orders.delayedUntil}, ${orders.pickupSlotAt}, ${orders.pickupAt}, ${orders.createdAt})`), asc(orders.id))
    .limit(100);
  if (!kitchen || !tickets.length) return tickets;

  const lines = await db.select({
    orderId: orderItems.orderId, id: orderItems.id, name: orderItems.name,
    quantity: orderItems.quantity, modifiers: orderItems.modifiers,
  }).from(orderItems).where(inArray(orderItems.orderId, tickets.map(({ id }) => id)))
    .orderBy(asc(orderItems.name), asc(orderItems.id));
  const grouped = new Map(tickets.map(({ id }) => [id, []]));
  for (const { orderId, ...item } of lines) grouped.get(orderId).push(item);
  return tickets.map((order) => ({ ...order, items: grouped.get(order.id) }));
}
