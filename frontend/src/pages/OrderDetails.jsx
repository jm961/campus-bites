import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import OrderTracker from '../features/ordering/OrderTracker.jsx';
import ModifierList from '../features/ordering/ModifierList.jsx';
import PickupTime from '../features/ordering/PickupTime.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { useTrackedOrder } from '../features/ordering/useTrackedOrder.js';
import { formatPrice, orderReference } from '../lib/format.js';
import { isUuid } from '../lib/ids.js';
import { planReorder } from '../lib/reorder.js';
import PageUnavailable from './PageUnavailable.jsx';

export default function OrderDetails() {
  const { orderId } = useParams();
  const validId = isUuid(orderId);
  const { order, error, refresh } = useTrackedOrder(validId ? orderId : null);
  const { menu, cart, submitting, changeQuantity } = useOrderingFlow();
  const navigate = useNavigate();
  const reorder = order && menu.status === 'ready' ? planReorder(order.items, cart, menu.items) : null;

  if (!validId) return <PageUnavailable />;

  function handleReorder() {
    if (!reorder?.addedCount || submitting) return;
    for (const { itemId, lineKey = itemId, quantity } of reorder.additions) changeQuantity(lineKey, quantity);
    navigate('/cart', { state: { reorder: { addedCount: reorder.addedCount, skippedCount: reorder.skippedCount } } });
  }

  return (
    <section className="site-container content-page">
      <header className="mb-6 grid gap-3 border-b border-rule pb-5">
        <Link className="text-link min-h-11" to="/my-orders"><ArrowLeft size={16} aria-hidden="true" /> My orders</Link>
        <div>
          <h1 className="page-title mb-2">Order details</h1>
          {order && <p className="text-sm font-bold text-muted tabular-nums">{orderReference(order.id)}</p>}
        </div>
        {order && (
          <div className="flex flex-wrap items-center gap-3">
            <Link className="button" to={`/my-orders/${orderId}/pickup`}>Pickup pass</Link>
            <Link className="text-link min-h-11" to={`/support?order=${orderId}`}>Get order help</Link>
          </div>
        )}
      </header>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <OrderTracker order={order} error={error} refresh={refresh} />
        {order && (
          <section className="min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,2.2vw,1.5rem)]" aria-labelledby="receipt-heading">
            <h2 id="receipt-heading" className="font-heading text-[clamp(1.9rem,3vw,2.4rem)] leading-none font-bold">Receipt</h2>
            <p className="mt-4 rounded-lg bg-paper p-3 text-sm leading-relaxed text-muted"><PickupTime pickupAt={order.pickupAt} /></p>
            <ul className="my-4 grid list-none gap-3 border-b border-rule pb-4" role="list">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-2 tabular-nums [overflow-wrap:anywhere]">
                  <div className="min-w-0">
                    <span>{item.quantity}× {item.name}</span>
                    <ModifierList modifiers={item.modifiers} />
                  </div>
                  <strong>{formatPrice(item.lineTotalCents)}</strong>
                </li>
              ))}
            </ul>
            <dl className="flex justify-between gap-3 font-extrabold tabular-nums">
              <dt>Order total</dt>
              <dd>{order.paymentMethod === 'meal_swipe' ? '1 meal swipe' : formatPrice(order.totalCents)}</dd>
            </dl>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt>Payment</dt><dd>{order.paymentMethod === 'meal_swipe' ? 'Meal swipe' : 'Demo payment'}</dd></div>
              {order.note && <div className="grid gap-1"><dt className="font-bold">Order note</dt><dd className="whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">{order.note}</dd></div>}
            </dl>
            <div className="mt-5 grid justify-items-start gap-3 border-t border-rule pt-4">
              <button className="button" type="button" onClick={handleReorder} disabled={submitting || !reorder?.addedCount}>
                <RotateCcw size={17} aria-hidden="true" /> Add to cart again
              </button>
              <p className="text-sm leading-relaxed text-muted">
                {reorder && !reorder.addedCount
                  ? 'These dishes are unavailable or already at the cart limit.'
                  : 'Available dishes are added at current menu prices. Review your cart before checking out.'}
              </p>
              {menu.error && (
                <p className="text-sm text-brand" role="alert">Couldn’t load the menu. <button className="text-link" type="button" onClick={menu.refresh}>Retry menu</button></p>
              )}
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
