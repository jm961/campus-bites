import { ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../../lib/format.js';
import { MAX_QUANTITY } from '../../lib/order.js';

export default function Cart({ summary, cartRef, onChange, onPlaceOrder, storageAvailable }) {
  const { items, itemCount, totalCents } = summary;

  return (
    <section className="order-cart" aria-labelledby="cart-heading" ref={cartRef} tabIndex={-1}>
      <div className="order-cart-heading">
        <h2 id="cart-heading">Your cart</h2>
        <span className="order-cart-count" role="status">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length ? (
        <ul className="order-cart-items" role="list">
          {items.map((item) => (
            <li key={item.id}>
              <div className="order-cart-line">
                <span>{item.name}</span>
                <strong>{formatPrice(item.lineTotalCents)}</strong>
              </div>
              <div className="order-quantity">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${item.name}`}
                  onClick={() => onChange(item.id, -1)}
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${item.name}`}
                  onClick={() => onChange(item.id, 1)}
                  disabled={item.quantity >= MAX_QUANTITY}
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="order-empty">
          <ShoppingBag size={23} aria-hidden="true" />
          <p>Add a dish to start your order.</p>
        </div>
      )}

      <dl className="order-total">
        <dt>Total</dt>
        <dd>{formatPrice(totalCents)}</dd>
      </dl>
      <button
        className="button order-place"
        type="button"
        disabled={!itemCount}
        onClick={onPlaceOrder}
      >
        Place demo order <ArrowRight size={17} aria-hidden="true" />
      </button>
      {!storageAvailable && (
        <p role="status" className="order-storage-message">
          Browser storage is unavailable. Keep this page open to retain your cart and order.
        </p>
      )}
    </section>
  );
}
