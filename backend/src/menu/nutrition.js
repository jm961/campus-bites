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
