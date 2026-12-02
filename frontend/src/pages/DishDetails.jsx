import { useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PICKUP_LOCATION } from '../data/cafe.js';
import FavoriteButton from '../features/favorites/FavoriteButton.jsx';
import { MenuGrid } from '../features/ordering/Menu.jsx';
import MenuImage from '../features/ordering/MenuImage.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { isItemId, MAX_QUANTITY } from '../lib/cart.js';
import { formatPrice } from '../lib/format.js';
import { dishPath, isAvailableDish } from '../lib/menu.js';
import { requiresCustomization } from '../lib/modifiers.js';
import PageUnavailable from './PageUnavailable.jsx';

const stepperButton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-paper disabled:cursor-default disabled:opacity-40';

function DishPurchase({ item, inCart, changeQuantity, submitting, favorites }) {
  const [desired, setDesired] = useState(1);
  const remaining = MAX_QUANTITY - inCart;
  const quantity = Math.min(desired, Math.max(1, remaining));
  const available = isAvailableDish(item);
  const needsCustomization = requiresCustomization(item);

  return (
    <div className="mt-6 grid gap-4 border-t border-rule pt-5">
      <div className="flex flex-wrap items-center gap-2.5">
        {available && !needsCustomization && (
          <div className="inline-flex items-center rounded-full border border-rule bg-[#fffdf7]" role="group" aria-label="Quantity to add">
            <button type="button" className={stepperButton} aria-label="Decrease quantity" disabled={quantity <= 1}
              onClick={() => setDesired(quantity - 1)}><Minus size={17} aria-hidden="true" /></button>
            <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">{quantity}</span>
            <button type="button" className={stepperButton} aria-label="Increase quantity" disabled={quantity >= remaining}
              onClick={() => setDesired(quantity + 1)}><Plus size={17} aria-hidden="true" /></button>
          </div>
        )}
        {(!needsCustomization || !available) && <button className="button min-h-12" type="button" disabled={!available || submitting || remaining <= 0}
          onClick={() => changeQuantity(item.id, quantity)}>
          <ShoppingBag size={18} aria-hidden="true" /> {available ? 'Add to cart' : 'Sold out'}
        </button>}
        {available && item.modifierGroups?.length > 0 && (
          <Link className="button min-h-12" to={`${dishPath(item.id)}/customize`}><ShoppingBag size={18} aria-hidden="true" /> Customize dish</Link>
        )}
        <FavoriteButton item={item} favorites={favorites} />
      </div>
      {available && inCart > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <p className="text-muted" role="status">{inCart} in your cart{remaining <= 0 ? ' · Quantity limit reached' : ''}</p>
          <Link className="text-link min-h-11" to="/cart">View cart <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      )}
    </div>
  );
}

export default function DishDetails({ favorites }) {
  const { itemId } = useParams();
  const { state } = useLocation();
  const { menu, cart, submitting, changeQuantity } = useOrderingFlow();
  const item = menu.items.find(({ id }) => id === itemId);
  const fromFavorites = state?.fromFavorites === true;
  const menuSearch = typeof state?.menuSearch === 'string' && state.menuSearch.startsWith('?') ? state.menuSearch : '';
  const returnTo = fromFavorites ? '/favorites' : { pathname: '/order', search: menuSearch };

  if (!isItemId(itemId) || (!item && menu.status === 'ready')) return <PageUnavailable />;

  const related = item ? menu.items.filter((other) => other.id !== item.id && other.category === item.category && isAvailableDish(other)).slice(0, 2) : [];

  return (
    <div className="site-container content-page">
      <Link className="text-link mb-5 min-h-11" to={returnTo}><ArrowLeft size={17} aria-hidden="true" /> {fromFavorites ? 'Back to favorites' : 'Back to menu'}</Link>
      {!item && (menu.error ? (
        <div className="grid justify-items-start gap-3" role="alert"><p className="page-copy">{menu.error}</p><button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button></div>
      ) : <p className="text-muted" role="status">Loading dish…</p>)}
      {item && (
        <>
          <article className="grid items-center gap-[clamp(1.5rem,5vw,4rem)] md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <MenuImage item={item} prioritizeImage className="aspect-[4/3] h-auto w-full rounded-xl bg-[#eae2d1] object-cover" />
            <div className="min-w-0">
              <p className="mb-2 text-sm font-bold text-brand">{item.category}</p>
              <h1 className="page-title mb-4">{item.name}</h1>
              <p className="page-copy">{item.description}</p>
              <p className="mt-4 font-heading text-4xl leading-none font-bold tabular-nums">{formatPrice(item.priceCents)}</p>
              <p className="mt-4 flex items-center gap-2 text-sm font-bold text-muted">
                <MapPin size={18} className="shrink-0 text-brand" aria-hidden="true" /> Pickup at the {PICKUP_LOCATION.building}
              </p>
              <DishPurchase key={item.id} item={item} inCart={Object.hasOwn(cart, item.id) ? cart[item.id] : 0}
                changeQuantity={changeQuantity} submitting={submitting} favorites={favorites} />
            </div>
          </article>
          {related.length > 0 && (
            <section className="mt-[clamp(2rem,5vw,4rem)] border-t border-rule pt-5" aria-labelledby="related-dishes">
              <h2 id="related-dishes" className="mb-4 font-heading text-3xl font-bold">More {item.category.toLowerCase()}</h2>
              <MenuGrid items={related} cart={cart} submitting={submitting} onChangeQuantity={changeQuantity}
                itemActions={(other) => <FavoriteButton item={other} favorites={favorites} />} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
