import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PICKUP_LOCATION } from '../data/cafe.js';
import AdminError from '../features/admin/AdminError.jsx';
import FulfillmentTime from '../features/fulfillment/FulfillmentTime.jsx';
import { useFulfillmentData } from '../features/fulfillment/useFulfillmentData.js';
import { orderStatusLabels } from '../features/ordering/orderStatus.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';
import { isUuid } from '../lib/ids.js';
import PageUnavailable from './PageUnavailable.jsx';

export default function PickupPass() {
  const { orderId } = useParams();
  const validId = isUuid(orderId);
  const base = validId ? `/api/orders/${orderId}` : null;
  const { data, error, loading, refresh } = useFulfillmentData(base && `${base}/pickup-pass`, 10_000);
  const [action, setAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const pass = data?.pass;

  if (!validId) return <PageUnavailable />;

  async function updatePass(next) {
    setAction(next);
    setActionError(null);
    try {
      await apiRequest(`${base}/${next}`, { method: 'POST' });
      setConfirmCancel(false);
      refresh();
    } catch (problem) {
      setActionError(problem);
    } finally {
      setAction(null);
    }
  }

  return (
    <section className="site-container content-page">
      <div className="mx-auto max-w-xl">
        <Link className="text-link min-h-11" to={`/my-orders/${orderId}`}><ArrowLeft size={16} aria-hidden="true" /> Order details</Link>
        <h1 className="page-title mt-3">Pickup pass</h1>
        {loading && <p role="status" className="text-muted">Loading pickup pass…</p>}
        <AdminError error={error} />
        {error && <button className="text-link min-h-11" type="button" onClick={refresh}>Retry pickup pass</button>}
        {pass && (
          <div className="grid gap-4 rounded-xl border border-rule bg-[#fffdf7] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-2xl font-bold">Order {orderReference(pass.id)}</h2>
              <span className="rounded-full bg-gold px-3 py-1 text-sm font-bold" role="status">{orderStatusLabels[pass.status]}</span>
            </div>
            <FulfillmentTime order={pass} />
            {pass.pickupCode && (
              <div className="grid justify-items-start gap-2">
                <p className="font-bold">Pickup code</p>
                <strong className="font-heading text-5xl leading-none tracking-[0.12em] tabular-nums">{pass.pickupCode}</strong>
                <p className="text-sm text-muted">Show this code at the café counter in the {PICKUP_LOCATION.building}, {PICKUP_LOCATION.floor.toLowerCase()}, when your order is ready.</p>
              </div>
            )}
            <AdminError error={actionError} />
            {pass.pickupCode && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-4">
                {pass.checkedInAt ? <p className="font-bold" role="status">
                  {pass.status === 'ready' ? 'You’re checked in.' : 'You’re checked in. Wait until your order is marked ready.'}
                </p> : (
                  <button className="button" type="button" onClick={() => void updatePass('check-in')} disabled={Boolean(action)}>
                    {action === 'check-in' ? 'Checking in…' : 'Check in'}
                  </button>
                )}
                {pass.status === 'received' && !confirmCancel && (
                  <button className="text-link min-h-11" type="button" disabled={Boolean(action)} onClick={() => setConfirmCancel(true)}>Cancel order</button>
                )}
              </div>
            )}
            {pass.status === 'received' && confirmCancel && (
              <div className="grid gap-2 border-t border-rule pt-4">
                <p>Cancel this pickup order?</p>
                <div className="flex flex-wrap gap-3">
                  <button className="button" type="button" disabled={Boolean(action)} onClick={() => void updatePass('cancel')}>Confirm cancellation</button>
                  <button className="text-link min-h-11" type="button" disabled={Boolean(action)} onClick={() => setConfirmCancel(false)}>Keep order</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
