import { z } from 'zod';
import { MAX_ITEM_QUANTITY, MAX_ORDER_LINES, ORDER_STATUSES } from '../db/schema.js';
import { menuItemIdSchema, priceCentsSchema } from '../menu/validation.js';

export const orderIdSchema = z.uuid();

export const placeOrderSchema = z.strictObject({
  requestId: z.uuid(),
  pickupAt: z.unknown().optional(),
  items: z.array(z.strictObject({
    itemId: menuItemIdSchema,
    quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
    expectedPriceCents: priceCentsSchema,
  })).min(1).max(MAX_ORDER_LINES),
}).superRefine(({ items }, context) => {
  const seen = new Set();
  for (const [index, { itemId }] of items.entries()) {
    if (seen.has(itemId)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'itemId'], message: 'List each menu item only once.' });
    }
    seen.add(itemId);
  }
});

export const orderStatusSchema = z.strictObject({ status: z.enum(ORDER_STATUSES) });
