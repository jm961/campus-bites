import { useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import Select from '../components/Select.jsx';
import MenuImage from '../features/ordering/MenuImage.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { dishPath } from '../lib/menu.js';
import { hasNutritionDetails } from '../lib/nutrition.js';

const field = 'min-h-11 w-full rounded-md border border-rule bg-white px-3 font-normal';

function NutritionCard({ dish }) {
  const { ingredients, allergens, calories, proteinGrams, serving, dietaryTags } = dish.nutrition;

  return (
    <article className="grid content-start gap-3 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,2.5vw,1.5rem)]">
      <h2 className="font-heading text-3xl font-bold">
        <Link className="flex items-center gap-3 hover:text-brand" to={dishPath(dish.id)}>
          <MenuImage item={dish} className="size-16 shrink-0 rounded-lg bg-paper object-cover" />
          {dish.name}<ArrowUpRight className="ml-auto shrink-0 text-brand" size={17} aria-hidden="true" />
        </Link>
      </h2>
      {dietaryTags.length > 0 && <p className="text-sm font-bold text-brand">{dietaryTags.join(' · ')}</p>}
      {(serving || calories !== null || proteinGrams !== null) && (
        <dl className="flex flex-wrap gap-x-5 gap-y-2 border-y border-rule py-3 text-sm">
          {serving && <div><dt className="text-muted">Serving</dt><dd className="font-bold">{serving}</dd></div>}
          {calories !== null && <div><dt className="text-muted">Energy</dt><dd className="font-bold">{calories} kcal</dd></div>}
          {proteinGrams !== null && <div><dt className="text-muted">Protein</dt><dd className="font-bold">{proteinGrams} g</dd></div>}
        </dl>
      )}
      <div className="grid gap-1 text-sm leading-relaxed"><p className="font-bold">Ingredients</p><p className="text-muted">{ingredients.join(', ') || 'No ingredients listed.'}</p></div>
      {!hasNutritionDetails(dish.nutrition) && <p className="text-sm font-bold text-brand">Nutrition and allergen information pending review.</p>}
      {allergens.length > 0 && <p className="text-sm font-bold text-brand">Listed allergens: {allergens.join(', ')}</p>}
    </article>
  );
}

export default function Nutrition() {
  const { menu } = useOrderingFlow();
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('all');
  const dishes = menu.status === 'ready' ? menu.items.filter((dish) => dish.nutrition) : [];
  const tags = [...new Set(dishes.flatMap((dish) => dish.nutrition.dietaryTags))].sort();
  const activeTag = tags.includes(tag) ? tag : 'all';
  const query = search.trim().toLowerCase();
  const visible = dishes.filter(({ name, nutrition }) => (activeTag === 'all' || nutrition.dietaryTags.includes(activeTag))
    && [name, ...nutrition.ingredients, ...nutrition.allergens].some((value) => value.toLowerCase().includes(query)));

  return (
    <section className="site-container content-page">
      <h1 className="page-title mb-3">Ingredients and nutrition</h1>
      <p className="page-copy">Compare dishes with sample recipe data for the Campus Bites demo.</p>
      <div className="my-6 grid gap-3 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="grid gap-1.5 text-sm font-bold">
          Search ingredients
          <span className="relative"><Search className="pointer-events-none absolute top-3 left-3 text-muted" size={18} aria-hidden="true" />
            <input className={`${field} pl-10`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try sesame or yogurt" />
          </span>
        </label>
        <label className="grid gap-1.5 text-sm font-bold">
          Dietary tags
          <Select className="bg-white font-normal" value={activeTag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">All dishes</option>
            {tags.map((option) => <option key={option}>{option}</option>)}
          </Select>
        </label>
      </div>
      {menu.status === 'loading' && <p role="status" className="text-muted">Loading nutrition information…</p>}
      {menu.error && <div role="alert"><p className="text-brand">{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button></div>}
      {menu.status === 'ready' && !visible.length && <p role="status" className="text-muted">No listed dishes match these filters.</p>}
      {visible.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((dish) => <NutritionCard key={dish.id} dish={dish} />)}
        </div>
      )}
    </section>
  );
}
