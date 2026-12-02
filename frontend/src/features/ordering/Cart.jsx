import { ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../../lib/format.js';
import { MAX_QUANTITY } from '../../lib/cart.js';

const quantityButton = 'inline-grid min-h-[44px] w-[44px] cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-ink enabled:hover:bg-paper disabled:cursor-default disabled:opacity-[0.55]';

export default function Cart({ summary, menu, soldOutItems, canRetry, onRemoveSoldOut, onChange, onPlaceOrder, storageAvailable, submitting, checkoutLabel, checkoutDisabled, error, pickupOptions }) {
  const { items, itemCount, totalCents } = summary;

  return (
    <section className="min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,2.2vw,1.5rem)]" aria-labelledby="cart-heading">
      <div className="flex justify-end">
        <span className="rounded-full bg-gold px-[0.6rem] py-1 text-[0.8rem] font-[750]" role="status">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length ? (
        <ul className="my-2 list-none divide-y divide-rule" role="list">
          {items.map((item) => (
            <li key={item.id} className="grid gap-[0.4rem] py-[0.7rem]">
              <div className="flex justify-between gap-3 text-[0.93rem] font-[650] tabular-nums">
                <span>{item.name}</span>
                <strong>{formatPrice(item.lineTotalCents)}</strong>
              </div>
              <div className="flex items-center justify-self-start rounded-full border border-rule text-[0.85rem] font-bold tabular-nums">
                <button
                  className={quantityButton}
                  type="button"
                  aria-label={`Decrease quantity of ${item.name}`}
                  disabled={submitting}
                  onClick={() => onChange(item.id, -1)}
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span className="min-w-6 text-center">{item.quantity}</span>
                <button
                  className={quantityButton}
                  type="button"
                  aria-label={`Increase quantity of ${item.name}`}
                  onClick={() => onChange(item.id, 1)}
                  disabled={submitting || item.quantity >= MAX_QUANTITY}
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : menu.status === 'ready' && !soldOutItems.length && (
        <div className="grid min-h-28 place-content-center justify-items-center gap-2 text-center text-[0.9rem] text-muted">
          <ShoppingBag size={23} aria-hidden="true" />
          <p>Add a dish to start your order.</p>
        </div>
      )}

      {soldOutItems.length > 0 && (
        <div className="my-3 grid gap-2">
          <p className="text-sm text-brand">{canRetry ? 'Retry checkout to check your original order.' : 'Remove sold-out items to continue to checkout.'}</p>
          <ul className="grid gap-2" aria-label="Sold-out cart items" role="list">
            {soldOutItems.map((item) => (
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rule bg-paper px-3 py-1" key={item.id}>
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-bold">{item.name}</p>
                  <p className="mt-0.5 text-sm text-brand">Sold out</p>
                </div>
                <button className="text-link min-h-11 cursor-pointer disabled:opacity-50" type="button" aria-label={`Remove ${item.name}`} disabled={submitting} onClick={() => onRemoveSoldOut(item.id)}>Remove</button>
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
      {pickupOptions}
      <button
        className="button w-full justify-between disabled:opacity-[0.55]"
        type="button"
        disabled={checkoutDisabled}
        onClick={onPlaceOrder}
      >
        {checkoutLabel} <ArrowRight size={17} aria-hidden="true" />
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-brand">{error}</p>}
      {!storageAvailable && (
        <p role="status" className="text-[0.82rem] leading-[1.4] text-muted">
          Browser storage is unavailable. Keep this page open to retain your cart.
        </p>
      )}
    </section>
  );
}
