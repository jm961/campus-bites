import { z } from 'zod';
import { MAX_FEATURED_ORDER, MAX_PRICE_CENTS } from '../db/schema.js';
import { MENU_CATEGORIES, MENU_IMAGE_KEYS } from './catalog.js';
import { maxModifierGroups, maxModifierOptions, maxModifierSurchargeCents } from './modifiers.js';
import { nutritionSchema, nutritionUpdateSchema } from './nutrition.js';

export const menuItemIdSchema = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const priceCentsSchema = z.number().int().min(1).max(MAX_PRICE_CENTS);

const uniqueIds = (items) => new Set(items.map(({ id }) => id)).size === items.length;
const modifierLabel = z.string().trim().min(1).max(70);
const modifierOptionSchema = z.strictObject({
  id: menuItemIdSchema,
  label: modifierLabel,
  priceCents: z.number().int().min(0).max(maxModifierSurchargeCents),
});
const modifierGroupSchema = z.strictObject({
  id: menuItemIdSchema,
  label: modifierLabel,
  minSelections: z.number().int().min(0).max(maxModifierOptions),
  maxSelections: z.number().int().min(1).max(maxModifierOptions),
  options: z.array(modifierOptionSchema).min(1).max(maxModifierOptions),
}).refine(({ options, minSelections, maxSelections }) => (
  uniqueIds(options) && minSelections <= maxSelections && maxSelections <= options.length
), { message: 'Use unique options and valid selection limits.' });

const editableMenuItemSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  category: z.enum(MENU_CATEGORIES),
  priceCents: priceCentsSchema,
  isAvailable: z.boolean().optional(),
  featuredOrder: z.number().int().min(1).max(MAX_FEATURED_ORDER).nullish(),
  imageKey: z.enum(MENU_IMAGE_KEYS).nullish(),
  modifierGroups: z.array(modifierGroupSchema).max(maxModifierGroups)
    .refine(uniqueIds, { message: 'Use unique modifier groups.' }).optional(),
  nutrition: nutritionSchema.nullable().optional(),
});

export const createMenuItemSchema = editableMenuItemSchema.extend({ id: menuItemIdSchema });
export const updateMenuItemSchema = editableMenuItemSchema.extend({
  nutrition: nutritionUpdateSchema.nullable(),
}).partial().refine(
  (item) => Object.keys(item).length > 0,
  'Provide at least one menu field to update.',
);
