import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFulfillmentData } from '../features/fulfillment/useFulfillmentData.js';
import { apiRequest } from '../lib/api.js';

const path = '/api/admin/pickup-settings';
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const inputClass = 'min-h-11 rounded-lg border border-rule bg-white px-3 text-ink disabled:opacity-50';

export default function PickupSettings() {
  const { data, error, loading, refresh } = useFulfillmentData(path);
  const [draft, setDraft] = useState(null);
  const [closureDate, setClosureDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const settings = draft ?? data?.settings;

  function change(changes) {
    setDraft({ ...settings, ...changes });
    setFeedback(null);
  }

  function setHours(day, hourChanges) {
    const remaining = settings.weeklyHours.filter((hours) => hours.day !== day);
    change({ weeklyHours: hourChanges ? [...remaining, { day, ...hourChanges }] : remaining });
  }

  function addClosure() {
    change({ closedDates: [...new Set([...settings.closedDates, closureDate])].sort() });
    setClosureDate('');
  }

  async function save(event) {
    event.preventDefault();
    if (settings.weeklyHours.some(({ opensAt, closesAt }) => opensAt >= closesAt)) {
      setFeedback({ error: true, text: 'Closing time must be after opening time for every open day.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { settings: saved } = await apiRequest(path, {
        method: 'PATCH',
        body: { ...settings, leadMinutes: Number(settings.leadMinutes), capacity: Number(settings.capacity) },
      });
      setDraft(saved);
      setFeedback({ text: 'Pickup settings saved.' });
    } catch (requestError) {
      setFeedback({ error: true, text: requestError.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="site-container content-page" aria-labelledby="pickup-settings-title">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="page-title" id="pickup-settings-title">Pickup settings</h1>
        <Link className="text-link" to="/admin/pickups">Pickup desk</Link>
      </header>
      {loading && <p className="text-muted" role="status">Loading pickup settings…</p>}
      {error && <div className="flex flex-wrap items-center gap-3">
        <p className="text-brand" role="alert">{error.message}</p>
        <button className="text-link min-h-11" type="button" onClick={refresh}>Try again</button>
      </div>}
      {settings && (
        <form className="grid max-w-3xl gap-5" onSubmit={save}>
          <fieldset disabled={saving} className="grid gap-5 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-6">
            <legend className="px-2 font-heading text-2xl font-bold">Ordering</legend>
            <label className="flex min-h-11 items-center gap-3 font-bold">
              <input className="size-5 accent-brand" type="checkbox" checked={settings.isPaused}
                onChange={(event) => change({ isPaused: event.target.checked })} />
              Pause new orders
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-bold">Lead time (minutes)
                <input className={inputClass} type="number" min="0" max="1440" step="1" required
                  value={settings.leadMinutes} onChange={(event) => change({ leadMinutes: event.target.value })} />
              </label>
              <label className="grid gap-1 text-sm font-bold">Orders per 15-minute slot
                <input className={inputClass} type="number" min="1" max="100" step="1" required
                  value={settings.capacity} onChange={(event) => change({ capacity: event.target.value })} />
              </label>
            </div>
          </fieldset>
          <fieldset disabled={saving} className="grid gap-3 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-6">
            <legend className="px-2 font-heading text-2xl font-bold">Weekly hours</legend>
            <p className="mb-1 text-sm text-muted">Use Beirut time in 15-minute increments.</p>
            {weekdays.map((weekday, day) => {
              const hours = settings.weeklyHours.find((entry) => entry.day === day);
              return (
                <div key={weekday} className="grid gap-2 border-t border-rule pt-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                  <label className="flex min-h-11 items-center gap-3 font-bold">
                    <input className="size-5 accent-brand" type="checkbox" checked={Boolean(hours)}
                      onChange={(event) => setHours(day, event.target.checked ? { opensAt: '11:00', closesAt: '15:00' } : null)} />
                    {weekday}
                  </label>
                  {hours && <>
                    <label className="grid gap-1 text-sm text-muted">Opens
                      <input className={inputClass} aria-label={`${weekday} opens`} type="time" step="900" required
                        value={hours.opensAt} onChange={(event) => setHours(day, { ...hours, opensAt: event.target.value })} />
                    </label>
                    <label className="grid gap-1 text-sm text-muted">Closes
                      <input className={inputClass} aria-label={`${weekday} closes`} type="time" step="900" required
                        value={hours.closesAt} onChange={(event) => setHours(day, { ...hours, closesAt: event.target.value })} />
                    </label>
                  </>}
                </div>
              );
            })}
          </fieldset>
          <fieldset disabled={saving} className="grid gap-3 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-6">
            <legend className="px-2 font-heading text-2xl font-bold">Closed dates</legend>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm font-bold">Closure date
                <input className={inputClass} type="date" value={closureDate} onChange={(event) => setClosureDate(event.target.value)} />
              </label>
              <button type="button" className="text-link min-h-11" disabled={!closureDate || settings.closedDates.length >= 366}
                onClick={addClosure}>Add closed date</button>
            </div>
            {settings.closedDates.length > 0 && <ul className="divide-y divide-rule" role="list">
              {settings.closedDates.map((date) => (
                <li key={date} className="flex items-center justify-between gap-3">
                  <time dateTime={date}>{date}</time>
                  <button type="button" className="text-link min-h-11" aria-label={`Remove closure on ${date}`}
                    onClick={() => change({ closedDates: settings.closedDates.filter((closed) => closed !== date) })}>Remove</button>
                </li>
              ))}
            </ul>}
          </fieldset>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="button" disabled={saving}>{saving ? 'Saving…' : 'Save pickup settings'}</button>
            {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'text-brand' : 'text-ink'}>{feedback.text}</p>}
          </div>
        </form>
      )}
    </section>
  );
}
