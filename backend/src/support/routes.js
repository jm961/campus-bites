import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { requireCustomer } from '../auth/require-customer.js';
import { orders, users } from '../db/core-schema.js';
import { HttpError, validate } from '../errors.js';
import { issueTypes, supportTickets } from './schema.js';

const messageSchema = z.string().trim().min(1).max(1000);
const ticketSchema = z.strictObject({ orderId: z.uuid(), issue: z.enum(issueTypes), message: messageSchema });
const resolveSchema = z.strictObject({ reply: messageSchema });
const ticketFields = {
  id: supportTickets.id,
  orderId: supportTickets.orderId,
  issue: supportTickets.issue,
  message: supportTickets.message,
  reply: supportTickets.reply,
  createdAt: supportTickets.createdAt,
  resolvedAt: supportTickets.resolvedAt,
};

export function createSupportRouter({ db, requireAuth, requireAdmin }) {
  const router = Router();

  router.get('/support', requireAuth, requireCustomer, async (request, response) => {
    const tickets = await db.select(ticketFields).from(supportTickets).where(eq(supportTickets.customerId, request.user.id))
      .orderBy(desc(supportTickets.createdAt), desc(supportTickets.id)).limit(50);
    response.json({ tickets });
  });

  router.post('/support', requireAuth, requireCustomer, async (request, response) => {
    const input = validate(ticketSchema, request.body);
    const [order] = await db.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.id, input.orderId), eq(orders.userId, request.user.id)));
    if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.');

    const [ticket] = await db.insert(supportTickets).values({ ...input, customerId: request.user.id })
      .onConflictDoNothing({ target: [supportTickets.orderId, supportTickets.issue] }).returning(ticketFields);
    if (!ticket) throw new HttpError(409, 'TICKET_EXISTS', 'You already reported this issue for this order.');
    response.status(201).json({ ticket });
  });

  router.get('/admin/support', requireAuth, requireAdmin, async (_request, response) => {
    const tickets = await db.select({ ...ticketFields, customerName: users.name }).from(supportTickets)
      .innerJoin(users, eq(users.id, supportTickets.customerId))
      .orderBy(sql`${supportTickets.resolvedAt} is null desc`, desc(supportTickets.createdAt), desc(supportTickets.id)).limit(50);
    response.json({ tickets });
  });

  router.patch('/admin/support/:id/resolve', requireAuth, requireAdmin, async (request, response) => {
    const id = validate(z.uuid(), request.params.id);
    const { reply } = validate(resolveSchema, request.body);
    const [ticket] = await db.update(supportTickets).set({ reply, resolvedAt: sql`statement_timestamp()` })
      .where(and(eq(supportTickets.id, id), isNull(supportTickets.resolvedAt))).returning(ticketFields);
    if (ticket) {
      response.json({ ticket });
      return;
    }

    const [existing] = await db.select(ticketFields).from(supportTickets).where(eq(supportTickets.id, id));
    if (!existing) throw new HttpError(404, 'TICKET_NOT_FOUND', 'Issue not found.');
    if (existing.reply !== reply) throw new HttpError(409, 'TICKET_RESOLVED', 'This issue has already been resolved.');
    response.json({ ticket: existing });
  });

  return router;
}
