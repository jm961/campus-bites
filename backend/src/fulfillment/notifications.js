import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { users } from '../db/core-schema.js';
import { HttpError } from '../errors.js';
import { orderNotifications } from './schema.js';

const defaultMessages = {
  received: 'The café received your order.',
  preparing: 'The café is preparing your order.',
  ready: 'Your order is ready for pickup.',
  collected: 'Your order was picked up.',
  cancelled: 'Your order was cancelled.',
};
const notificationFields = {
  id: orderNotifications.id,
  orderId: orderNotifications.orderId,
  kind: orderNotifications.kind,
  message: orderNotifications.message,
  createdAt: orderNotifications.createdAt,
  readAt: orderNotifications.readAt,
};

export async function recordOrderNotification(tx, { id, userId }, kind, message = defaultMessages[kind]) {
  const [recipient] = await tx.select({ receive: users.receiveOrderUpdates }).from(users).where(eq(users.id, userId));
  if (recipient?.receive) await tx.insert(orderNotifications).values({ orderId: id, userId, kind, message });
}

export async function listNotifications(db, userId) {
  const owner = eq(orderNotifications.userId, userId);
  const [notifications, [{ unreadCount }]] = await Promise.all([
    db.select(notificationFields).from(orderNotifications).where(owner)
      .orderBy(desc(orderNotifications.createdAt), desc(orderNotifications.id)).limit(100),
    db.select({ unreadCount: count() }).from(orderNotifications).where(and(owner, isNull(orderNotifications.readAt))),
  ]);
  return { notifications, unreadCount };
}

export async function markNotificationRead(db, userId, id) {
  const [notification] = await db.update(orderNotifications)
    .set({ readAt: sql`coalesce(${orderNotifications.readAt}, statement_timestamp())` })
    .where(and(eq(orderNotifications.id, id), eq(orderNotifications.userId, userId)))
    .returning(notificationFields);
  if (!notification) throw new HttpError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  return notification;
}

export async function markAllNotificationsRead(db, userId) {
  const updated = await db.update(orderNotifications).set({ readAt: sql`statement_timestamp()` })
    .where(and(eq(orderNotifications.userId, userId), isNull(orderNotifications.readAt)))
    .returning({ id: orderNotifications.id });
  return updated.length;
}
