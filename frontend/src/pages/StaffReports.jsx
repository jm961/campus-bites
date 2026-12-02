import { useState } from 'react';
import { formatPrice } from '../lib/format.js';
import { useApiResource } from '../lib/useApiResource.js';

function ReportChart({ title, entries, empty }) {
  const max = Math.max(1, ...entries.map(({ quantity }) => quantity));

  return (
    <section aria-label={title} className="min-w-0 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,2.5vw,1.5rem)]">
      <h2 className="mb-4 font-heading text-3xl font-bold">{title}</h2>
      {entries.length === 0 ? <p className="text-sm text-muted">{empty}</p> : (
        <ul className="grid gap-3" role="list">
          {entries.map(({ label, quantity }) => (
            <li key={label} className="grid gap-1">
              <div className="flex justify-between gap-2 text-sm font-bold"><span>{label}</span><span>{quantity}</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-paper" aria-hidden="true">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(quantity / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function StaffReports() {
  const [days, setDays] = useState('7');
  const { data, loading, error, refresh } = useApiResource(`/api/admin/reports?days=${days}`);
  const stats = data?.stats;
  const overview = stats ? [
    ['Orders placed', stats.orderCount], ['Collected', stats.collectedCount], ['Cancelled', stats.cancelledCount],
    ['Ordered value', formatPrice(stats.orderedValueCents)],
    ['Average prep time', stats.averagePrepMinutes == null ? 'No measured orders' : `${Number(stats.averagePrepMinutes.toFixed(1))} min`],
  ] : [];

  return (
    <section className="site-container content-page">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <h1 className="page-title mb-0">Staff reports</h1>
        <label className="grid gap-1 text-sm font-bold">Report period
          <select className="min-h-11 rounded-md border border-rule bg-white px-3 font-normal" value={days} onChange={(event) => setDays(event.target.value)}>
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          </select>
        </label>
      </header>
      {loading && <p role="status" className="text-muted">Loading reports…</p>}
      {error && <div role="alert"><p className="text-brand">{error.message}</p><button className="text-link" type="button" onClick={refresh}>Retry reports</button></div>}
      {data && (
        <>
          <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
            {overview.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg border border-rule bg-[#fffdf7] p-3 sm:p-4">
                <dt className="text-sm font-bold text-muted">{label}</dt>
                <dd className="mt-2 font-heading text-[clamp(1.5rem,3.5vw,2.4rem)] leading-tight font-bold wrap-anywhere tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 md:grid-cols-2">
            <ReportChart title="Top dishes" entries={data.topDishes.map(({ name, quantity }) => ({ label: name, quantity }))} empty="No dishes ordered during this period." />
            <ReportChart title="Pickup hours in Beirut" entries={data.pickupHours.map(({ hour, quantity }) => ({ label: `${String(hour).padStart(2, '0')}:00`, quantity }))}
              empty="No scheduled or collected pickups during this period." />
          </div>
        </>
      )}
    </section>
  );
}
