import { Router } from 'express';
import { validate } from '../errors.js';
import { listBookablePickupSlots } from '../fulfillment/service.js';
import { getOrder, listAdminOrders, listCustomerOrders, placeOrder, updateOrderStatus } from './service.js';
import { orderIdSchema, orderStatusSchema, placeOrderSchema } from './validation.js';

export function createOrdersRouter({ db, requireAuth, requireAdmin }) {
  const router = Router();

  router.get('/pickup-slots', async (_request, response) => {
    response.set('Cache-Control', 'no-store').json(await listBookablePickupSlots(db));
  });

  router.post('/orders', requireAuth, async (request, response) => {
    const input = validate(placeOrderSchema, request.body);
    const { created, order } = await placeOrder(db, request.user.id, input);
    response.status(created ? 201 : 200).json({ order });
  });

  router.get('/orders', requireAuth, async (request, response) => {
    const orders = await listCustomerOrders(db, request.user.id);
    response.json({ orders });
  });

  router.get('/orders/:id', requireAuth, async (request, response) => {
    const id = validate(orderIdSchema, request.params.id);
    const order = await getOrder(db, request.user, id);
    response.json({ order });
  });

  router.get('/admin/orders', requireAuth, requireAdmin, async (_request, response) => {
    const orders = await listAdminOrders(db);
    response.json({ orders });
  });

  router.patch('/admin/orders/:id/status', requireAuth, requireAdmin, async (request, response) => {
    const id = validate(orderIdSchema, request.params.id);
    const { status } = validate(orderStatusSchema, request.body);
    const order = await updateOrderStatus(db, id, status);
    response.json({ order });
  });

  return router;
}
