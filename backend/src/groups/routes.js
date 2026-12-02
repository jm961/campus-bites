import { Router } from 'express';
import { z } from 'zod';
import { requireCustomer } from '../auth/require-customer.js';
import { MAX_ITEM_QUANTITY } from '../db/core-schema.js';
import { HttpError, validate } from '../errors.js';
import { menuItemIdSchema } from '../menu/validation.js';
import { placeOrderSchema } from '../orders/validation.js';
import { checkoutGroup, createGroup, getGroup, joinGroup, listGroups, setGroupLine } from './service.js';

const inviteCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
const createGroupSchema = z.strictObject({ name: z.string().trim().min(1).max(80) });
const joinGroupSchema = z.strictObject({ inviteCode: inviteCodeSchema });
const lineSchema = z.strictObject({ quantity: z.number().int().min(0).max(MAX_ITEM_QUANTITY) });
const checkoutSchema = z.strictObject({
  requestId: z.uuid(),
  pickupAt: z.iso.datetime({ offset: true }),
  items: z.unknown(),
});

export function createGroupsRouter({ db, requireAuth }) {
  const router = Router();
  router.use('/group-orders', requireAuth, requireCustomer);

  router.get('/group-orders', async (request, response) => {
    response.json({ groups: await listGroups(db, request.user.id) });
  });

  router.post('/group-orders', async (request, response) => {
    const { name } = validate(createGroupSchema, request.body);
    response.status(201).json({ group: await createGroup(db, request.user.id, name) });
  });

  router.post('/group-orders/join', async (request, response) => {
    const { inviteCode } = validate(joinGroupSchema, request.body);
    response.json({ group: await joinGroup(db, request.user.id, inviteCode) });
  });

  router.get('/group-orders/:inviteCode', async (request, response) => {
    const inviteCode = validate(inviteCodeSchema, request.params.inviteCode);
    response.json({ group: await getGroup(db, request.user.id, inviteCode) });
  });

  router.put('/group-orders/:inviteCode/items/:itemId', async (request, response) => {
    const inviteCode = validate(inviteCodeSchema, request.params.inviteCode);
    const itemId = validate(menuItemIdSchema, request.params.itemId);
    const { quantity } = validate(lineSchema, request.body);
    response.json({ group: await setGroupLine(db, request.user.id, inviteCode, itemId, quantity) });
  });

  router.post('/group-orders/:inviteCode/checkout', async (request, response) => {
    const inviteCode = validate(inviteCodeSchema, request.params.inviteCode);
    const body = validate(checkoutSchema, request.body);
    const input = validate(placeOrderSchema, body);
    if (input.items.some(({ modifiers }) => modifiers?.length)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Group orders use base dishes without customizations.');
    }
    const { created, order, group } = await checkoutGroup(db, request.user.id, inviteCode, input);
    response.status(created ? 201 : 200).json({ order, group });
  });

  return router;
}
