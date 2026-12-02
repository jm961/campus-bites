import { z } from 'zod';
import { MAX_FEATURED_ORDER, MAX_PRICE_CENTS, MENU_CATEGORIES, MENU_IMAGE_KEYS } from '../db/schema.js';

export const menuItemIdSchema = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const priceCentsSchema = z.number().int().min(1).max(MAX_PRICE_CENTS);

const editableMenuItemSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  category: z.enum(MENU_CATEGORIES),
  priceCents: priceCentsSchema,
  isAvailable: z.boolean().optional(),
  featuredOrder: z.number().int().min(1).max(MAX_FEATURED_ORDER).nullish(),
  imageKey: z.enum(MENU_IMAGE_KEYS).nullish(),
});

export const createMenuItemSchema = editableMenuItemSchema.extend({ id: menuItemIdSchema });
export const updateMenuItemSchema = editableMenuItemSchema.partial().refine(
  (item) => Object.keys(item).length > 0,
  'Provide at least one menu field to update.',
);
