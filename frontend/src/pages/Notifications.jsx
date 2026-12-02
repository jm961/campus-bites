import { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminError from '../features/admin/AdminError.jsx';
import { useFulfillmentData } from '../features/fulfillment/useFulfillmentData.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';
import { formatPickupAt } from '../lib/pickup.js';

export default function Notifications() {
  const { data, error, loading, refresh } = useFulfillmentData('/api/notifications', 15_000);
  const [pending, setPending] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function markRead(id) {
    setPending(id ?? 'all');
    setActionError(null);
    try {
      await apiRequest(`/api/notifications/${id ? `${id}/read` : 'read-all'}`, { method: 'PATCH' });
      refresh();
    } catch (problem) {
      setActionError(problem);
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="site-container content-page">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="page-title mb-0">Notifications</h1>
          {data?.unreadCount > 0 && (
            <button className="text-link min-h-11" type="button" disabled={Boolean(pending)} onClick={() => void markRead()}>Mark all as read</button>
          )}
        </header>
        <AdminError error={actionError ?? error} />
        {loading && <p role="status" className="text-muted">Loading notifications…</p>}
        {error && <button className="text-link min-h-11" type="button" onClick={refresh}>Retry notifications</button>}
        {data && <>
          <p className="mb-3 text-sm font-bold text-muted" role="status">{data.unreadCount} unread</p>
          {!data.notifications.length && <p className="page-copy">You don’t have any notifications yet.</p>}
          {data.notifications.length > 0 && (
            <ul className="list-none divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]" aria-label="Order notifications">
              {data.notifications.map((notice) => (
                <li key={notice.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="grid gap-1">
                    <p className={notice.readAt ? 'text-muted' : 'font-bold'}>{notice.message}</p>
                    <time dateTime={notice.createdAt} className="text-sm text-muted">{formatPickupAt(notice.createdAt)} Beirut time</time>
                    <Link className="text-link min-h-11 text-sm" to={`/my-orders/${notice.orderId}`}>View order {orderReference(notice.orderId)}</Link>
                  </div>
                  {!notice.readAt && (
                    <button className="text-link min-h-11 text-sm" type="button" disabled={Boolean(pending)} onClick={() => void markRead(notice.id)}>Mark as read</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>}
      </div>
    </section>
  );
}
