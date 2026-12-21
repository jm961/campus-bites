import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../lib/format.js';
import { MAX_QUANTITY } from '../../lib/cart.js';
import { dishPath } from '../../lib/menu.js';
import ModifierList from './ModifierList.jsx';
import MenuImage from './MenuImage.jsx';

const quantityButton = 'inline-grid min-h-[44px] w-[44px] cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-ink enabled:hover:bg-paper disabled:cursor-default disabled:opacity-[0.55]';

function EditOptionsLink({ itemId, lineKey, label }) {
  return <Link className="text-link min-h-11 text-sm" to={`${dishPath(itemId)}/customize`} state={{ editKey: lineKey }} aria-label={`Edit options for ${label}`}>Edit options</Link>;
}

function CartLine({ item, onChange, submitting }) {
  const label = item.modifiers.length ? `${item.name} with ${item.modifiers.map(({ optionLabel }) => optionLabel).join(', ')}` : item.name;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 py-4 sm:gap-x-4">
      <MenuImage item={item} className="size-14 rounded-lg bg-[#eae2d1] object-cover min-[440px]:row-span-2 min-[440px]:size-20 sm:w-24" />
      <div className="flex justify-between gap-3 text-[0.93rem] font-[650] tabular-nums">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p>{item.name}</p>
          <ModifierList modifiers={item.modifiers} />
        </div>
        <strong>{formatPrice(item.lineTotalCents)}</strong>
      </div>
      <div className="col-span-full flex flex-wrap items-center gap-2 min-[440px]:col-span-1">
        <div className="flex items-center rounded-full border border-rule text-[0.85rem] font-bold tabular-nums">
          <button className={quantityButton} type="button" aria-label={`Decrease quantity of ${label}`} disabled={submitting}
            onClick={() => onChange(item.lineKey, -1)}>
            <Minus size={15} aria-hidden="true" />
          </button>
          <span className="min-w-6 text-center">{item.quantity}</span>
          <button className={quantityButton} type="button" aria-label={`Increase quantity of ${label}`} disabled={submitting || item.quantity >= MAX_QUANTITY}
            onClick={() => onChange(item.lineKey, 1)}>
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>
        {item.modifierGroups?.length > 0 && !submitting && <EditOptionsLink itemId={item.id} lineKey={item.lineKey} label={label} />}
      </div>
    </li>
  );
}

export default function Cart({ summary, menu, canRetry, onChange, storageAvailable, submitting, children }) {
  const { items, unavailableItems, itemCount, totalCents } = summary;
  const blocked = menu.status === 'ready' ? unavailableItems : [];
  const onlySoldOut = blocked.every(({ reason }) => reason === 'Sold out');

  return (
    <section className="min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,2.2vw,1.5rem)]" aria-labelledby="cart-heading">
      <div className="flex justify-end">
        <span className="rounded-full bg-gold px-[0.6rem] py-1 text-[0.8rem] font-[750]" role="status">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length ? (
        <ul className="my-2 list-none divide-y divide-rule" role="list">
          {items.map((item) => <CartLine key={item.lineKey} item={item} onChange={onChange} submitting={submitting} />)}
        </ul>
      ) : menu.status === 'ready' && !blocked.length && (
        <div className="grid min-h-28 place-content-center justify-items-center gap-2 text-center text-[0.9rem] text-muted">
          <ShoppingBag size={23} aria-hidden="true" />
          <p>Add a dish to start your order.</p>
        </div>
      )}

      {blocked.length > 0 && (
        <div className="my-3 grid gap-2">
          <p className="text-sm text-brand">{canRetry ? 'Retry checkout to check your original order.' : `Remove ${onlySoldOut ? 'sold-out' : 'unavailable'} items to continue to checkout.`}</p>
          <ul className="grid gap-2" aria-label={onlySoldOut ? 'Sold-out cart items' : 'Unavailable cart items'} role="list">
            {blocked.map((item) => (
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rule bg-paper px-3 py-1" key={item.lineKey}>
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-bold">{item.name}</p>
                  <p className="mt-0.5 text-sm text-brand">{item.reason}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.canEditOptions && !submitting && <EditOptionsLink itemId={item.itemId} lineKey={item.lineKey} label={item.name} />}
                  <button className="text-link min-h-11 cursor-pointer disabled:opacity-50" type="button" aria-label={`Remove ${item.name}`} disabled={submitting} onClick={() => onChange(item.lineKey, -item.quantity)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {menu.status === 'loading' && <p className="my-4 text-sm text-muted" role="status">Checking current menu prices…</p>}
      {menu.error && (
        <div className="my-4 flex flex-wrap items-center gap-3" role="alert">
          <p>{menu.error}</p>
          <button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button>
        </div>
      )}

      <dl className="flex justify-between gap-3 border-t border-rule py-[0.95rem] font-extrabold tabular-nums">
        <dt>Total</dt>
        <dd>{formatPrice(totalCents)}</dd>
      </dl>
      {children}
      {!storageAvailable && (
        <p role="status" className="text-[0.82rem] leading-[1.4] text-muted">
          Browser storage is unavailable. Keep this page open to retain your cart.
        </p>
      )}
    </section>
  );
}
