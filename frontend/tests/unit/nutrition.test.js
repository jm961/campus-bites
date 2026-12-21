import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeIngredients, hasNutritionDetails, nutritionDraft, nutritionUpdate } from '../../src/lib/nutrition.js';

const recipe = {
  ingredients: ['Mint', 'Lemon'], serving: '1 glass', calories: 120, proteinGrams: 0,
  allergens: [], dietaryTags: ['Plant-based'],
};

test('formatting and undoing an ingredient change preserve reviewed claims including zeroes', () => {
  const original = nutritionDraft(recipe);
  const formatted = changeIngredients(original, ' Mint \n\nLemon\r\n', recipe);
  assert.deepEqual(nutritionUpdate(formatted), { ...recipe, reviewed: true });
  const edited = changeIngredients(formatted, 'Mint\nLemon\nYogurt', recipe);
  assert.deepEqual(changeIngredients(edited, original.ingredients, recipe), original);
});

test('recipe changes or withdrawing review remove claims, and clearing a recipe removes the listing', () => {
  const draft = nutritionDraft(recipe);
  const changed = changeIngredients(draft, 'Mint\nYogurt', recipe);
  assert.deepEqual(changed, { ...nutritionDraft(null), ingredients: 'Mint\nYogurt' });
  const pending = nutritionUpdate({ ...draft, reviewed: false });
  assert.deepEqual(pending, {
    ingredients: recipe.ingredients, serving: null, calories: null, proteinGrams: null,
    allergens: [], dietaryTags: [], reviewed: false,
  });
  assert.equal(hasNutritionDetails(pending), false);
  assert.equal(hasNutritionDetails({ ...pending, calories: 0 }), true);
  assert.equal(nutritionUpdate(changeIngredients(draft, '   ', recipe)), null);
});
