import { z } from 'zod';
import { MAX_ITEM_QUANTITY, MAX_ORDER_LINES, MAX_ORDER_NOTE_LENGTH, ORDER_STATUSES, PAYMENT_METHODS } from '../db/schema.js';
import { maxModifierSelections, modifierSelectionKey } from '../menu/modifiers.js';
import { menuItemIdSchema, priceCentsSchema } from '../menu/validation.js';

export const orderIdSchema = z.uuid();

const orderModifiers = z.array(z.strictObject({ groupId: menuItemIdSchema, optionId: menuItemIdSchema }))
  .max(maxModifierSelections)
  .refine((modifiers) => new Set(modifiers.map(({ groupId, optionId }) => `${groupId}.${optionId}`)).size === modifiers.length,
    { message: 'Select each modifier only once.' });

export const placeOrderSchema = z.strictObject({
  requestId: z.uuid(),
  pickupAt: z.unknown().optional(),
  note: z.string().trim().max(MAX_ORDER_NOTE_LENGTH).nullish(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  items: z.array(z.strictObject({
    itemId: menuItemIdSchema,
    quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
    expectedPriceCents: priceCentsSchema,
    modifiers: orderModifiers.optional(),
  })).min(1).max(MAX_ORDER_LINES),
}).superRefine(({ items }, context) => {
  const seen = new Set();
  for (const [index, { itemId, modifiers }] of items.entries()) {
    const key = `${itemId}:${modifierSelectionKey(modifiers)}`;
    if (seen.has(key)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'itemId'], message: 'Combine identical configurations into one cart line.' });
    }
    seen.add(key);
  }
});

export const orderStatusSchema = z.strictObject({ status: z.enum(ORDER_STATUSES) });
