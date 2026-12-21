import { z } from 'zod';

const label = z.string().trim().min(1).max(80);

export const nutritionSchema = z.strictObject({
  serving: label.nullable(),
  calories: z.number().int().min(0).max(4000).nullable(),
  proteinGrams: z.number().int().min(0).max(200).nullable(),
  ingredients: z.array(label).max(40),
  allergens: z.array(label).max(20),
  dietaryTags: z.array(label).max(10),
});

// Review applies to one replacement recipe. Never persist the confirmation:
// clients copying a previous menu response must not republish its old claims.
export const nutritionUpdateSchema = nutritionSchema.extend({
  reviewed: z.boolean().optional(),
}).transform(({ reviewed, ...nutrition }) => reviewed ? nutrition : {
  ingredients: nutrition.ingredients,
  serving: null,
  calories: null,
  proteinGrams: null,
  allergens: [],
  dietaryTags: [],
});
