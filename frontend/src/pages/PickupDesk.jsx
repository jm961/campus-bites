import { useState } from 'react';
import AdminError from '../features/admin/AdminError.jsx';
import FulfillmentTime from '../features/fulfillment/FulfillmentTime.jsx';
import { useFulfillmentData } from '../features/fulfillment/useFulfillmentData.js';
import { orderStatusLabels } from '../features/ordering/orderStatus.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';

export default function PickupDesk() {
  const { data, loading, error, refresh } = useFulfillmentData('/api/admin/pickups', 10_000);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', error: null });

  async function handOff(event, order) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('code');
    setPending(true);
    setFeedback({ message: '', error: null });
    try {
      await apiRequest(`/api/admin/orders/${order.id}/handoff`, { method: 'POST', body: { code } });
      setFeedback({ message: `Order ${orderReference(order.id)} was picked up.`, error: null });
      refresh();
    } catch (problem) {
      setFeedback({ message: '', error: problem });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="site-container content-page">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-3">
        <h1 className="page-title mb-0">Pickup desk</h1>
        <button className="text-link min-h-11" type="button" onClick={refresh}>Refresh pickups</button>
      </header>
      <AdminError error={feedback.error ?? error} />
      {feedback.message && <p className="mb-4 font-bold" role="status">{feedback.message}</p>}
      {loading && <p className="text-muted" role="status">Loading pickups…</p>}
      {data && !data.orders.length && <p className="page-copy">Nobody is waiting for pickup yet.</p>}
      {data?.orders.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.orders.map((order) => (
            <article className="grid min-w-0 content-start gap-3 rounded-xl border border-rule bg-[#fffdf7] p-4" key={order.id} aria-labelledby={`pickup-${order.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading text-2xl font-bold" id={`pickup-${order.id}`}>Order {orderReference(order.id)}</h2>
                  <p className="text-sm text-muted [overflow-wrap:anywhere]">{order.customerName}</p>
                </div>
                <span className="rounded-full bg-gold px-3 py-1 text-sm font-bold" role="status">{orderStatusLabels[order.status]}</span>
              </div>
              <FulfillmentTime order={order} />
              {order.status !== 'collected' && <p className="text-sm font-bold">{order.checkedInAt ? 'Checked in' : 'Awaiting check-in'}</p>}
              {order.checkedInAt && ['received', 'preparing'].includes(order.status) && (
                <p className="text-sm text-muted">Waiting for the kitchen to mark this order ready.</p>
              )}
              {order.status === 'ready' && (
                <form className="grid gap-2 border-t border-rule pt-3" aria-label={`Hand off order ${orderReference(order.id)}`} onSubmit={(event) => void handOff(event, order)}>
                  <label className="grid gap-1 text-sm font-bold">
                    Pickup code
                    <input className="min-h-11 min-w-0 rounded border border-rule px-3 uppercase" name="code" maxLength={6} pattern="[A-Fa-f0-9]{6}" autoCapitalize="characters" autoComplete="off" required />
                  </label>
                  <button className="button justify-self-start" type="submit" disabled={pending}>Confirm pickup</button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
