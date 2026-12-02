import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Check, MapPin, Minus, Plus, ShoppingBag } from 'lucide-react';
import { MENU, MENU_CATEGORIES } from '../data/menu.js';
import { formatPrice } from '../lib/format.js';
import {
  createOrder,
  getCartSummary,
  getOrderStatus,
  MAX_QUANTITY,
  ORDER_STATUS_TIMES_MS,
  updateCart,
} from '../lib/order.js';
import { loadOrderingState, saveOrderingState } from '../lib/storage.js';
import './order.css';

const categories = ['All', ...MENU_CATEGORIES];
const maximumTimeoutMs = 2_147_483_647;
const statusSteps = [
  { key: 'confirmed', label: 'Received', message: 'Order received' },
  { key: 'preparing', label: 'Preparing', message: 'Preparing your order' },
  { key: 'ready', label: 'Ready', message: 'Ready for pickup' },
];

function MenuItem({ item, quantity, onAdd, prioritizeImage }) {
  return (
    <li className="order-menu-item">
      <img
        className="order-menu-image"
        src={`${import.meta.env.BASE_URL}images/${item.id}.webp`}
        alt=""
        width="640"
        height="480"
        loading={prioritizeImage ? 'eager' : 'lazy'}
        decoding="async"
      />
      <div className="order-menu-details">
        <div>
          <h3>{item.name}</h3>
          <p>{item.description}</p>
        </div>
        <div className="order-menu-price">
          <span>{formatPrice(item.priceCents)}</span>
          <button
            type="button"
            className="order-add"
            aria-label={`Add ${item.name}`}
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => onAdd(item.id, 1)}
          >
            <Plus size={16} aria-hidden="true" /> Add
          </button>
        </div>
      </div>
    </li>
  );
}

function Cart({ summary, cartRef, onChange, onPlaceOrder, storageAvailable }) {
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

function OrderTracker({ order, trackerRef }) {
  const [status, setStatus] = useState(() => getOrderStatus(order));

  useEffect(() => {
    let timeoutId;

    function updateStatus() {
      const now = Date.now();
      const currentStatus = getOrderStatus(order, now);
      setStatus(currentStatus);

      if (currentStatus !== 'ready') {
        const nextStep = currentStatus === 'confirmed' ? 'preparing' : 'ready';
        const delay = order.placedAt + ORDER_STATUS_TIMES_MS[nextStep] - now;
        timeoutId = window.setTimeout(updateStatus, Math.min(delay, maximumTimeoutMs));
      }
    }

    updateStatus();
    return () => window.clearTimeout(timeoutId);
  }, [order]);

  const activeStep = statusSteps.findIndex((step) => step.key === status);

  return (
    <section className="order-tracker" aria-labelledby="tracking-heading" ref={trackerRef} tabIndex={-1}>
      <div className="order-tracker-top">
        <h2 id="tracking-heading">Order tracking</h2>
        <span>{order.id}</span>
      </div>
      <p className="order-status-message" role="status">{statusSteps[activeStep]?.message}</p>
      <ol className="order-timeline" role="list">
        {statusSteps.map(({ key, label }, index) => (
          <li
            key={key}
            className={index < activeStep ? 'is-complete' : undefined}
            aria-current={index === activeStep ? 'step' : undefined}
          >
            <span className="order-step-marker" aria-hidden="true">
              {index < activeStep ? <Check size={14} strokeWidth={3} /> : null}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <p className="order-tracker-note">Demo status updates automatically.</p>
      <details className="order-receipt">
        <summary>Order details</summary>
        <ul role="list">
          {order.items.map((item) => (
            <li key={item.id}>
              <span>{item.quantity}× {item.name}</span>
              <strong>{formatPrice(item.lineTotalCents)}</strong>
            </li>
          ))}
        </ul>
        <dl className="order-total">
          <dt>Order total</dt>
          <dd>{formatPrice(order.totalCents)}</dd>
        </dl>
      </details>
    </section>
  );
}

export default function Order() {
  const [category, setCategory] = useState('All');
  const [ordering, setOrdering] = useState(loadOrderingState);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const cartRef = useRef(null);
  const trackerRef = useRef(null);
  const shouldFocusTracker = useRef(false);
  const { cart, latestOrder } = ordering;
  const summary = getCartSummary(cart);
  const visibleMenu = category === 'All' ? MENU : MENU.filter((item) => item.category === category);

  useEffect(() => {
    setStorageAvailable(saveOrderingState(ordering));
  }, [ordering]);

  useEffect(() => {
    if (shouldFocusTracker.current && latestOrder) {
      shouldFocusTracker.current = false;
      trackerRef.current?.focus();
    }
  }, [latestOrder]);

  function changeQuantity(itemId, delta) {
    setOrdering((current) => ({ ...current, cart: updateCart(current.cart, itemId, delta) }));
  }

  function placeOrder() {
    const order = createOrder(cart);
    if (order) {
      shouldFocusTracker.current = true;
      setOrdering({ cart: {}, latestOrder: order });
    }
  }

  function viewCart() {
    cartRef.current?.focus({ preventScroll: true });
    cartRef.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="container order-page">
      <header className="order-intro">
        <h1>Order lunch</h1>
        <p><MapPin size={19} aria-hidden="true" /> Pickup at the campus café counter</p>
      </header>

      <div className="order-layout">
        <section className="order-menu" aria-labelledby="menu-heading">
          <div className="order-menu-top">
            <h2 id="menu-heading">Menu</h2>
            <div className="order-filters" role="group" aria-label="Filter menu by category">
              {categories.map((filter) => (
                <button
                  key={filter}
                  className="order-filter"
                  type="button"
                  aria-pressed={category === filter}
                  onClick={() => setCategory(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <ul className="order-menu-list" role="list">
            {visibleMenu.map((item, index) => (
              <MenuItem
                key={item.id}
                item={item}
                quantity={cart[item.id] ?? 0}
                onAdd={changeQuantity}
                prioritizeImage={index < 2}
              />
            ))}
          </ul>

          {summary.itemCount > 0 && (
            <div className="order-cart-jump">
              <button
                className="button"
                type="button"
                onClick={viewCart}
              >
                <ShoppingBag size={18} aria-hidden="true" />
                View cart ({summary.itemCount})
                <ArrowDown size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        <div className="order-sidebar">
          {latestOrder && (
            <OrderTracker key={latestOrder.id} order={latestOrder} trackerRef={trackerRef} />
          )}
          <Cart
            summary={summary}
            cartRef={cartRef}
            onChange={changeQuantity}
            onPlaceOrder={placeOrder}
            storageAvailable={storageAvailable}
          />
        </div>
      </div>
    </div>
  );
}
