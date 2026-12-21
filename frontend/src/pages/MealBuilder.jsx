import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mealSteps } from '../data/menu.js';
import Select from '../components/Select.jsx';
import MenuImage from '../features/ordering/MenuImage.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { addMealToCart } from '../lib/cart.js';
import { formatPrice } from '../lib/format.js';
import { isAvailableDish } from '../lib/menu.js';
import { requiresCustomization } from '../lib/modifiers.js';

export default function MealBuilder() {
  const { menu, cart, submitting, addMeal } = useOrderingFlow();
  const [choices, setChoices] = useState({});
  const navigate = useNavigate();
  const available = menu.items.filter((item) => isAvailableDish(item) && !requiresCustomization(item));
  const steps = mealSteps.map((step) => {
    const options = available.filter(({ category }) => category === step.category);
    return { ...step, options, selected: options.find(({ id }) => id === choices[step.category]) };
  });
  const selected = steps.flatMap((step) => step.selected ? [step.selected] : []);
  const itemIds = selected.map(({ id }) => id);
  const total = selected.reduce((cents, { priceCents }) => cents + priceCents, 0);
  const complete = selected.length === mealSteps.length;
  const atLimit = complete && addMealToCart(cart, itemIds) === cart;

  function addToCart(event) {
    event.preventDefault();
    if (menu.status === 'ready' && complete && addMeal(itemIds)) navigate('/cart');
  }

  return (
    <section className="site-container content-page">
      <Link className="text-link mb-4 min-h-11" to="/order"><ArrowLeft size={17} aria-hidden="true" /> Back to menu</Link>
      <h1 className="page-title">Build a lunch</h1>
      <p className="page-copy mb-5">Choose a main, side, and drink to add them together.</p>
      {menu.status === 'loading' && <p className="mb-4 text-sm text-muted" role="status">Checking available dishes…</p>}
      {menu.error && <p className="mb-4 text-sm text-brand" role="alert">{menu.error} <button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button></p>}
      <form className="grid items-start gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" onSubmit={addToCart} aria-label="Build a lunch">
        <div className="grid gap-3">
          {steps.map(({ label, category, options, selected: item }) => (
            <div className="grid min-w-0 gap-2 rounded-xl border border-rule bg-[#fffdf7] p-4" key={category}>
              <label className="grid gap-1.5 font-heading text-2xl font-bold">
                {label}
                <Select value={item?.id ?? ''} required disabled={menu.status !== 'ready' || !options.length || submitting}
                  className="bg-white font-sans text-base font-normal disabled:opacity-65"
                  onChange={(event) => setChoices({ ...choices, [category]: event.target.value })}>
                  <option value="">{!options.length && menu.status === 'ready' ? `No ${category.toLowerCase()} available` : `Choose a ${label.toLowerCase()}`}</option>
                  {options.map((dish) => <option value={dish.id} key={dish.id}>{dish.name} · {formatPrice(dish.priceCents)}</option>)}
                </Select>
              </label>
              {item && <p className="text-sm text-muted">{item.description}</p>}
            </div>
          ))}
        </div>
        <section className="rounded-xl border border-rule bg-paper p-4 sm:p-5" aria-labelledby="meal-summary">
          <h2 id="meal-summary" className="font-heading text-3xl font-bold">Your lunch</h2>
          {!selected.length && (
            <div className="my-4">
              <img className="mb-3 aspect-[2/1] w-full rounded-lg object-cover" src={`${import.meta.env.BASE_URL}images/lunch-table.webp`} width="1080" height="720" loading="lazy" alt="" />
              <p className="text-sm text-muted">Your selections appear here.</p>
            </div>
          )}
          <ul className="my-3 grid gap-3" role="list">
            {selected.map((item) => (
              <li className="flex flex-wrap items-center gap-2.5 border-b border-rule pb-3 text-sm" key={item.id}>
                <MenuImage item={item} className="size-12 shrink-0 rounded-md bg-[#eae2d1] object-cover" />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.name}</span>
                <strong className="ml-auto tabular-nums">{formatPrice(item.priceCents)}</strong>
              </li>
            ))}
          </ul>
          <dl className="my-4 flex justify-between gap-2 font-extrabold tabular-nums" aria-live="polite"><dt>Meal total</dt><dd>{formatPrice(total)}</dd></dl>
          {atLimit && <p className="mb-2 text-sm text-brand">Remove items from your cart before adding this meal.</p>}
          <button className="button min-h-13 w-full" type="submit" disabled={!complete || atLimit || submitting || menu.status !== 'ready'}>
            <ShoppingBag size={18} aria-hidden="true" /> Add meal to cart
          </button>
        </section>
      </form>
    </section>
  );
}
