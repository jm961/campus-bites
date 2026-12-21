import { changeIngredients, nutritionDraft } from '../../lib/nutrition.js';

const field = 'grid min-w-0 gap-1.5 text-sm font-bold';
const input = 'min-h-11 w-full rounded-lg border border-rule bg-white px-3 py-2 font-normal text-ink';

export default function NutritionEditor({ original, draft, onChange }) {
  const values = draft ?? nutritionDraft(original);
  function changeText(event) {
    const { name, value } = event.target;
    onChange({ ...values, [name]: value });
  }

  return (
    <section className="grid min-w-0 gap-3 border-t border-rule pt-4" aria-labelledby="nutrition-editor-heading">
      <h2 id="nutrition-editor-heading" className="font-heading text-3xl font-bold">Recipe and nutrition</h2>
      <label className={field}>
        Ingredients
        <textarea className={`${input} min-h-24`} maxLength={3_239} aria-describedby="ingredients-help"
          value={values.ingredients} onChange={(event) => onChange(changeIngredients(values, event.target.value, original))} />
      </label>
      <p id="ingredients-help" className="text-sm text-muted">Enter one ingredient per line. Changing the recipe clears its previous nutrition, dietary tags and allergens.</p>
      <label className="flex min-h-11 items-center gap-2 font-bold">
        <input type="checkbox" checked={values.reviewed} className="size-4 accent-brand"
          onChange={(event) => onChange({ ...values, reviewed: event.target.checked })} />
        Publish reviewed nutrition
      </label>
      {values.reviewed ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={field}>Serving
              <input className={input} name="serving" maxLength={80} value={values.serving} onChange={changeText} />
            </label>
            <label className={field}>Calories (kcal)
              <input className={input} name="calories" type="number" min="0" max="4000" value={values.calories} onChange={changeText} />
            </label>
            <label className={field}>Protein (g)
              <input className={input} name="proteinGrams" type="number" min="0" max="200" value={values.proteinGrams} onChange={changeText} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={field}>Allergens
              <textarea className={input} name="allergens" maxLength={1_619} value={values.allergens} onChange={changeText} />
            </label>
            <label className={field}>Dietary tags
              <textarea className={input} name="dietaryTags" maxLength={809} value={values.dietaryTags} onChange={changeText} />
            </label>
          </div>
          <p className="text-sm text-muted">Enter one allergen or dietary tag per line. Leave unknown values blank.</p>
        </>
      ) : (
        <p className="text-sm text-muted">Saving ingredients without a review shows them to customers with a pending review notice.</p>
      )}
    </section>
  );
}
