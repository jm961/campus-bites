import { and, count, desc, eq, gte, isNotNull, ne, sql, sum } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { orderItems, orders } from '../db/core-schema.js';
import { validate } from '../errors.js';

const daysSchema = z.enum(['7', '30']);
const dayMs = 24 * 60 * 60 * 1000;

export function createReportsRouter({ db, requireAuth, requireAdmin }) {
  const router = Router();

  router.get('/admin/reports', requireAuth, requireAdmin, async (request, response) => {
    const days = Number(validate(daysSchema, request.query.days ?? '7'));
    const since = new Date(Date.now() - days * dayMs);
    const inPeriod = gte(orders.createdAt, since);
    const orderAccepted = and(inPeriod, ne(orders.status, 'cancelled'));
    const pickup = sql`coalesce(${orders.collectedAt}, ${orders.pickupAt})`;
    const pickupHour = sql`extract(hour from timezone('Asia/Beirut', ${pickup}))::int`;

    const [[stats], topDishes, pickupHours] = await Promise.all([
      db.select({
        orderCount: count(),
        collectedCount: sql`count(*) filter (where ${orders.status} = 'collected')`.mapWith(Number),
        cancelledCount: sql`count(*) filter (where ${orders.status} = 'cancelled')`.mapWith(Number),
        orderedValueCents: sql`coalesce(sum(${orders.totalCents}) filter (where ${orders.status} <> 'cancelled'), 0)`.mapWith(Number),
        averagePrepMinutes: sql`avg(extract(epoch from (${orders.readyAt} - ${orders.preparingAt})) / 60)`.mapWith(Number),
      }).from(orders).where(inPeriod),
      db.select({ name: orderItems.name, quantity: sum(orderItems.quantity).mapWith(Number) }).from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId)).where(orderAccepted).groupBy(orderItems.name)
        .orderBy(desc(sum(orderItems.quantity)), orderItems.name).limit(5),
      db.select({ hour: pickupHour.mapWith(Number), quantity: count() }).from(orders)
        .where(and(orderAccepted, isNotNull(pickup))).groupBy(pickupHour).orderBy(pickupHour),
    ]);

    response.json({ stats, topDishes, pickupHours, days, since });
  });

  return router;
}
