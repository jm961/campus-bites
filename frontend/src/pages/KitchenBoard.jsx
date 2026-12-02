import { useState } from 'react';
import AdminError from '../features/admin/AdminError.jsx';
import FulfillmentTime from '../features/fulfillment/FulfillmentTime.jsx';
import { useFulfillmentData } from '../features/fulfillment/useFulfillmentData.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';

const stages = [
  { status: 'received', title: 'Received', action: 'Mark as preparing', next: 'preparing' },
  { status: 'preparing', title: 'Preparing', action: 'Mark as ready', next: 'ready' },
];

export default function KitchenBoard() {
  const { data, loading, error, refresh } = useFulfillmentData('/api/admin/kitchen', 10_000);
  const [pending, setPending] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', error: null });
  const orders = data?.orders ?? [];

  async function updateOrder(order, status) {
    setPending(order.id);
    setFeedback({ message: '', error: null });
    try {
      if (status) {
        await apiRequest(`/api/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
      } else {
        await apiRequest(`/api/admin/orders/${order.id}/delay`, { method: 'POST', body: { minutes: 10 } });
      }
      const reference = orderReference(order.id);
      const message = status ? `Order ${reference} is ${status}.` : `Pickup for order ${reference} was delayed by 10 minutes.`;
      setFeedback({ message, error: null });
      refresh();
    } catch (problem) {
      setFeedback({ message: '', error: problem });
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="site-container content-page">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-3">
        <h1 className="page-title mb-0">Kitchen board</h1>
        <button className="text-link min-h-11" type="button" onClick={refresh}>Refresh orders</button>
      </header>
      <AdminError error={feedback.error ?? error} />
      {feedback.message && <p className="mb-4 font-bold" role="status">{feedback.message}</p>}
      {loading && <p className="text-muted" role="status">Loading kitchen orders…</p>}
      {data && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {stages.map((stage) => {
            const tickets = orders.filter((order) => order.status === stage.status);
            return (
              <section key={stage.status} className="grid gap-3" aria-labelledby={`kitchen-${stage.status}`}>
                <h2 className="font-heading text-3xl font-bold" id={`kitchen-${stage.status}`}>{stage.title} ({tickets.length})</h2>
                {!tickets.length && <p className="rounded-lg border border-rule p-4 text-muted">No {stage.title.toLowerCase()} orders.</p>}
                {tickets.map((order) => (
                  <article className="grid min-w-0 gap-3 rounded-xl border border-rule bg-[#fffdf7] p-4" key={order.id} aria-labelledby={`ticket-${order.id}`}>
                    <div>
                      <h3 className="font-heading text-2xl font-bold" id={`ticket-${order.id}`}>Order {orderReference(order.id)}</h3>
                      <p className="text-sm text-muted [overflow-wrap:anywhere]">{order.customerName}</p>
                    </div>
                    <FulfillmentTime order={order} />
                    <ul className="grid list-none gap-2" aria-label="Items to prepare">
                      {order.items.map((item) => (
                        <li key={item.id} className="[overflow-wrap:anywhere]">
                          <strong>{item.quantity}× {item.name}</strong>
                          {item.modifiers?.length > 0 && <p className="text-sm text-muted">{item.modifiers.map((option) => `${option.groupLabel}: ${option.optionLabel}`).join(' · ')}</p>}
                        </li>
                      ))}
                    </ul>
                    {order.note && <p className="rounded-lg border border-rule p-3 text-sm [overflow-wrap:anywhere]"><strong>Order note</strong><br />{order.note}</p>}
                    <div className="flex flex-wrap gap-3 border-t border-rule pt-3">
                      <button className="button" type="button" disabled={Boolean(pending)} onClick={() => void updateOrder(order, stage.next)}>{stage.action}</button>
                      <button className="text-link min-h-11" type="button" disabled={Boolean(pending)} onClick={() => void updateOrder(order)}>Delay 10 minutes</button>
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
