import { useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { useApiResource } from '../../lib/useApiResource.js';
import TicketSummary from './TicketSummary.jsx';

function StaffTicket({ ticket, onResolved }) {
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function resolve(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { ticket: resolved } = await apiRequest(`/api/admin/support/${ticket.id}/resolve`, { method: 'PATCH', body: { reply } });
      onResolved({ ...resolved, customerName: ticket.customerName });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="grid gap-2 rounded-lg border border-rule bg-[#fffdf7] p-4">
      <TicketSummary ticket={ticket} />
      {!ticket.resolvedAt && (
        <form onSubmit={resolve} className="mt-2 grid justify-items-start gap-2 border-t border-rule pt-3">
          <label className="grid w-full gap-1 text-sm font-bold">
            Reply to customer
            <textarea className="min-h-18 w-full rounded-lg border border-rule bg-white p-2 font-normal" value={reply} onChange={(event) => setReply(event.target.value)}
              maxLength={1000} required disabled={saving} />
          </label>
          <button className="button" type="submit" disabled={saving || !reply.trim()}>{saving ? 'Resolving…' : 'Resolve issue'}</button>
          {error && <p className="text-sm text-brand" role="alert">{error}</p>}
        </form>
      )}
    </article>
  );
}

export default function StaffSupport() {
  const { data, error, loading, refresh } = useApiResource('/api/admin/support');
  const [resolved, setResolved] = useState({});

  return (
    <section className="grid gap-4" aria-labelledby="staff-support-title" id="staff-support">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
        <h2 id="staff-support-title" className="font-heading text-3xl font-bold">Customer issues</h2>
        <button className="text-link min-h-11" type="button" disabled={loading} onClick={() => { setResolved({}); refresh(); }}>Refresh issues</button>
      </div>
      {loading && <p role="status" className="text-muted">Loading issues…</p>}
      {error && <p role="alert" className="text-brand">{error.message}</p>}
      {data?.tickets.length === 0 && <p className="text-muted">No customer issues have been reported.</p>}
      {data?.tickets.length > 0 && (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {data.tickets.map((ticket) => <StaffTicket key={ticket.id} ticket={resolved[ticket.id] ?? ticket}
            onResolved={(next) => setResolved((current) => ({ ...current, [next.id]: next }))} />)}
        </div>
      )}
    </section>
  );
}
