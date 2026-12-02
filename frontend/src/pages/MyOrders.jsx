import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PickupTime from '../features/ordering/PickupTime.jsx';
import { orderStatusSteps } from '../features/ordering/orderStatus.js';
import { apiRequest } from '../lib/api.js';
import { formatPrice, orderReference } from '../lib/format.js';

const statusLabels = Object.fromEntries(orderStatusSteps.map(({ key, label }) => [key, label]));
const orderDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export default function MyOrders() {
  const [result, setResult] = useState({ orders: [], error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/orders', { signal: controller.signal }).then(({ orders }) => {
      if (!controller.signal.aborted) setResult({ orders, error: null, loading: false });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult((current) => ({ ...current, error: error.message, loading: false }));
    });
    return () => controller.abort();
  }, [version]);

  return (
    <section className="site-container content-page" aria-labelledby="my-orders-title">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 id="my-orders-title" className="page-title">My orders</h1>
        <button type="button" className="text-link" onClick={() => setVersion((current) => current + 1)}>Refresh orders</button>
      </header>
      {result.loading && <p role="status" className="text-muted">Loading orders…</p>}
      {result.error && <p role="alert" className="text-brand">{result.error}</p>}
      {!result.loading && !result.error && result.orders.length === 0 && (
        <div className="grid gap-4 justify-items-start"><p className="page-copy">Your order history is empty.</p><Link className="button" to="/order">Browse the menu</Link></div>
      )}
      {result.orders.length > 0 && (
        <ul role="list" aria-label="Recent orders" className="max-w-3xl divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]">
          {result.orders.map((order) => (
            <li key={order.id}>
              <Link to={`/my-orders/${order.id}`} aria-label={`View order ${orderReference(order.id)}`} aria-describedby={`history-pickup-${order.id}`}
                className="flex min-h-14 items-center justify-between gap-3 rounded-lg px-4 py-3 no-underline hover:bg-paper">
                <span>
                  <strong>{orderReference(order.id)}</strong><br />
                  <span className="text-sm text-muted">{orderDate.format(new Date(order.createdAt))}</span>
                  <span id={`history-pickup-${order.id}`} className="mt-1.5 block text-xs leading-normal text-muted"><PickupTime pickupAt={order.pickupAt} /></span>
                </span>
                <span className="ml-auto text-right"><strong>{formatPrice(order.totalCents)}</strong><br /><span className="text-sm text-brand">{statusLabels[order.status]}</span></span>
                <ChevronRight size={19} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
