import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';
import { formatPrice, orderReference } from '../lib/format.js';
import OrderTracker from '../features/ordering/OrderTracker.jsx';

const statusLabels = { received: 'Received', preparing: 'Preparing', ready: 'Ready' };
const orderDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export default function MyOrders() {
  const [result, setResult] = useState({ orders: [], error: null, loading: true });
  const [selectedId, setSelectedId] = useState(null);
  const [version, setVersion] = useState(0);
  const selectedOrder = result.orders.find(({ id }) => id === selectedId) ?? result.orders[0];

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
      {selectedOrder && (
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(17rem,24rem)]">
          <ul role="list" aria-label="Recent orders" className="divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]">
            {result.orders.map((order) => (
              <li key={order.id}>
                <button type="button" aria-pressed={order.id === selectedOrder.id} onClick={() => setSelectedId(order.id)}
                  className="flex w-full flex-wrap justify-between gap-3 px-4 py-3 text-left hover:bg-paper aria-pressed:bg-paper">
                  <span><strong>{orderReference(order.id)}</strong><br /><span className="text-sm text-muted">{orderDate.format(new Date(order.createdAt))}</span></span>
                  <span className="text-right"><strong>{formatPrice(order.totalCents)}</strong><br /><span className="text-sm text-brand">{statusLabels[order.status]}</span></span>
                </button>
              </li>
            ))}
          </ul>
          <OrderTracker key={selectedOrder.id} orderId={selectedOrder.id} />
        </div>
      )}
    </section>
  );
}
