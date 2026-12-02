import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import TicketSummary from '../features/support/TicketSummary.jsx';
import { issueLabels } from '../features/support/tickets.js';
import { apiRequest } from '../lib/api.js';
import { orderReference } from '../lib/format.js';
import { useApiResource } from '../lib/useApiResource.js';

const field = 'min-h-11 w-full rounded-md border border-rule bg-white px-3 font-normal';

function NewTicket({ orders, initialOrder, onCreated }) {
  const [orderId, setOrderId] = useState(() => orders.some(({ id }) => id === initialOrder) ? initialOrder : '');
  const [issue, setIssue] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setNotice(null);
    setSubmitting(true);
    try {
      const { ticket } = await apiRequest('/api/support', { method: 'POST', body: { orderId, issue, message } });
      setMessage('');
      setIssue('');
      setNotice({ text: 'Issue sent to the café.' });
      onCreated(ticket);
    } catch (error) {
      setNotice({ text: error.message, error: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby="report-issue" className="grid gap-4 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,3vw,2rem)]">
      <h2 id="report-issue" className="font-heading text-3xl font-bold">Report an issue</h2>
      <label className="grid gap-1 text-sm font-bold">
        Order
        <select className={field} value={orderId} onChange={(event) => setOrderId(event.target.value)} required disabled={submitting}>
          <option value="">Choose an order</option>
          {orders.map(({ id }) => <option key={id} value={id}>{orderReference(id)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-bold">
        Issue type
        <select className={field} value={issue} onChange={(event) => setIssue(event.target.value)} required disabled={submitting}>
          <option value="">Choose a reason</option>
          {Object.entries(issueLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-bold">
        What happened?
        <textarea className={`${field} min-h-28 py-2`} value={message} onChange={(event) => setMessage(event.target.value)} maxLength={1000} required disabled={submitting} />
      </label>
      <button className="button justify-self-start" type="submit" disabled={submitting || !message.trim()}>{submitting ? 'Sending…' : 'Send to café'}</button>
      {notice && <p className={notice.error ? 'text-sm text-brand' : 'text-sm text-muted'} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
    </form>
  );
}

export default function OrderHelp() {
  const [params] = useSearchParams();
  const orders = useApiResource('/api/orders');
  const support = useApiResource('/api/support');
  const [created, setCreated] = useState([]);
  const existing = support.data?.tickets ?? [];
  const tickets = [...created.filter(({ id }) => !existing.some((ticket) => ticket.id === id)), ...existing];

  return (
    <section className="site-container content-page">
      <h1 className="page-title">Order help</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div>
          {orders.loading && <p className="text-muted" role="status">Loading your orders…</p>}
          {orders.error && <div role="alert"><p className="text-brand">{orders.error.message}</p><button className="text-link" type="button" onClick={orders.refresh}>Retry orders</button></div>}
          {orders.data?.orders.length > 0 && <NewTicket orders={orders.data.orders} initialOrder={params.get('order')} onCreated={(ticket) => setCreated((current) => [ticket, ...current])} />}
          {orders.data?.orders.length === 0 && <p className="page-copy">Select an order after placing it. <Link className="text-link" to="/order">Browse the menu</Link></p>}
        </div>
        <section aria-labelledby="your-issues" className="grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2">
            <h2 id="your-issues" className="font-heading text-3xl font-bold">Your issues</h2>
            <button className="text-link min-h-11" type="button" onClick={support.refresh} disabled={support.loading}>Refresh issues</button>
          </div>
          {support.loading && <p className="text-muted" role="status">Loading issues…</p>}
          {support.error && <p className="text-brand" role="alert">{support.error.message}</p>}
          {support.data && tickets.length === 0 && <p className="text-muted">You haven’t reported any issues.</p>}
          {tickets.map((ticket) => <article key={ticket.id} className="grid gap-2 rounded-xl border border-rule bg-[#fffdf7] p-4"><TicketSummary ticket={ticket} /></article>)}
        </section>
      </div>
    </section>
  );
}
