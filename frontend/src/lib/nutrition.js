export function hasNutritionDetails(nutrition) {
  return Boolean(nutrition && (nutrition.serving || nutrition.calories !== null || nutrition.proteinGrams !== null
    || nutrition.allergens.length || nutrition.dietaryTags.length));
}

export function nutritionDraft(nutrition) {
  return {
    ingredients: nutrition?.ingredients.join('\n') ?? '',
    reviewed: hasNutritionDetails(nutrition),
    serving: nutrition?.serving ?? '',
    calories: String(nutrition?.calories ?? ''),
    proteinGrams: String(nutrition?.proteinGrams ?? ''),
    allergens: nutrition?.allergens.join('\n') ?? '',
    dietaryTags: nutrition?.dietaryTags.join('\n') ?? '',
  };
}

function lines(text) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean);
}

export function changeIngredients(draft, ingredients, original) {
  const next = lines(ingredients).join('\n');
  if (next === lines(draft.ingredients).join('\n')) return { ...draft, ingredients };
  const restored = next === original?.ingredients.join('\n');
  return { ...nutritionDraft(restored ? original : null), ingredients };
}

export function nutritionUpdate(draft) {
  const ingredients = lines(draft.ingredients);
  if (!draft.reviewed && !ingredients.length) return null;
  return {
    ingredients,
    reviewed: draft.reviewed,
    serving: draft.reviewed ? draft.serving.trim() || null : null,
    calories: draft.reviewed && draft.calories ? Number(draft.calories) : null,
    proteinGrams: draft.reviewed && draft.proteinGrams ? Number(draft.proteinGrams) : null,
    allergens: draft.reviewed ? lines(draft.allergens) : [],
    dietaryTags: draft.reviewed ? lines(draft.dietaryTags) : [],
  };
}
