import { useEffect, useState } from 'react';
import { ArrowRight, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import MenuImage from '../features/ordering/MenuImage.jsx';
import { useMenu } from '../features/ordering/useMenu.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';
import { categoryCover, dishPath, isAvailableDish } from '../lib/menu.js';
import { requiresCustomization } from '../lib/modifiers.js';

const panel = 'min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-5';
const recordDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export default function MealPlan() {
  const menu = useMenu();
  const [result, setResult] = useState({ plan: null, loading: true, error: null });
  const [version, setVersion] = useState(0);
  const { plan } = result;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/meal-plan', { signal: controller.signal }).then((payload) => {
      if (!controller.signal.aborted) setResult({ plan: payload, loading: false, error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult((current) => ({ ...current, loading: false, error: error.message }));
    });
    return () => controller.abort();
  }, [version]);

  function refresh() {
    setResult((current) => ({ ...current, loading: true, error: null }));
    setVersion((current) => current + 1);
    menu.refresh();
  }

  const eligibleDishes = menu.items.filter((item) => isAvailableDish(item) && !requiresCustomization(item));

  return (
    <section className="site-container content-page">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="page-title mb-3">Meal plan</h1>
        <button type="button" className="text-link min-h-11 cursor-pointer" onClick={refresh}>Refresh meal plan</button>
      </div>
      <p className="page-copy">Use demo meal swipes for an eligible lunch combo at checkout.</p>
      {result.loading && <p role="status" className="mt-3 text-muted">Loading meal plan…</p>}
      {result.error && <p role="alert" className="mt-3 text-brand">{result.error}</p>}
      {plan && (
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="grid gap-5">
            <section className={`${panel} flex items-center gap-4`} aria-label="Swipe balance">
              <Ticket size={30} className="shrink-0 text-brand" aria-hidden="true" />
              <p className="font-heading text-4xl font-extrabold leading-none">{plan.balance} {plan.balance === 1 ? 'swipe' : 'swipes'} remaining</p>
            </section>
            <section className={panel} aria-labelledby="meal-combo-title">
              <h2 id="meal-combo-title" className="font-heading text-3xl font-bold">Eligible combo</h2>
              <p className="mt-1 text-sm text-muted">{plan.eligibleCombo.cost} swipe covers one main, one side, and one drink without extras. Order desserts separately with demo payment.</p>
              {menu.status === 'loading' && <p role="status" className="mt-3 text-muted">Loading eligible dishes…</p>}
              {menu.error && <p role="alert" className="mt-3 text-brand">{menu.error}</p>}
              {menu.status === 'ready' && (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {plan.eligibleCombo.categories.map((category) => {
                    const dishes = eligibleDishes.filter((item) => item.category === category);
                    return (
                      <div key={category} className="border-t border-rule pt-2">
                        <h3 className="flex items-center gap-2 font-bold">
                          <MenuImage item={categoryCover(dishes, category)} className="size-10 shrink-0 rounded-full bg-paper object-cover" />
                          {category}
                        </h3>
                        {!dishes.length && <p className="mt-1 text-sm text-muted">No eligible dishes available.</p>}
                        <ul className="list-none" role="list">
                          {dishes.map((dish) => <li key={dish.id}><Link to={dishPath(dish.id)} className="text-link min-h-11 text-sm">{dish.name}</Link></li>)}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
              <Link className="button mt-4" to="/order">Browse the menu <ArrowRight size={17} aria-hidden="true" /></Link>
            </section>
          </div>
          <section className={panel} aria-labelledby="swipe-history-title">
            <h2 id="swipe-history-title" className="font-heading text-3xl font-bold">Swipe history</h2>
            {!plan.ledger.length && <p className="mt-2 text-muted">Your meal swipe redemptions will appear here.</p>}
            {plan.ledger.length > 0 && (
              <ul className="mt-2 list-none divide-y divide-rule" role="list">
                {plan.ledger.map(({ orderId, swipes, createdAt, refundedAt }) => (
                  <li key={orderId}>
                    <Link to={`/my-orders/${orderId}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-md py-3 no-underline hover:bg-paper">
                      <span>
                        <strong>{orderReference(orderId)}</strong><br />
                        <time dateTime={createdAt} className="text-sm text-muted">{recordDate.format(new Date(createdAt))}</time>
                      </span>
                      <span className="grid gap-1 text-right">
                        <span className="font-bold text-brand">−{swipes} {swipes === 1 ? 'swipe' : 'swipes'}</span>
                        {refundedAt && (
                          <span className="text-sm text-muted">+{swipes} refunded <time dateTime={refundedAt}>{recordDate.format(new Date(refundedAt))}</time></span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
