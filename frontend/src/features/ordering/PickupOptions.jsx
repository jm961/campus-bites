import { useState } from 'react';
import { formatPickupDay, formatPickupTime } from '../../lib/pickup.js';

const choice = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-rule px-3 py-2 has-checked:border-brand has-checked:bg-paper';
const select = 'mt-1 min-h-11 w-full rounded-lg border border-rule bg-white px-2 text-ink disabled:opacity-65';

export default function PickupOptions({ pickupAt, scheduled, disabled, canRetry, result, onModeChange, onPickupAtChange }) {
  const [chosenDay, setChosenDay] = useState(() => pickupAt ? formatPickupDay(pickupAt) : '');
  const groups = new Map();
  for (const slot of result.slots) {
    const day = formatPickupDay(slot);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(slot);
  }
  const day = pickupAt ? formatPickupDay(pickupAt) : chosenDay;
  const dates = [...groups.keys()];
  const times = groups.get(day) ?? [];
  const ready = result.status === 'ready';
  const missingTime = ready && pickupAt && !times.includes(pickupAt);

  return (
    <fieldset className="mb-4 min-w-0 border-t border-rule pt-3" disabled={disabled}>
      <legend className="pr-2 font-heading text-2xl font-bold">Pickup options</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={choice}>
          <input className="accent-brand" type="radio" name="pickup-mode" checked={!scheduled} onChange={() => onModeChange(false)} />
          As soon as possible
        </label>
        <label className={choice}>
          <input className="accent-brand" type="radio" name="pickup-mode" checked={scheduled} onChange={() => onModeChange(true)} />
          Schedule pickup
        </label>
      </div>
      {scheduled && (
        <div className="mt-3 grid gap-2 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="min-w-0 font-bold">
              Pickup date
              <select className={select} value={groups.has(day) ? day : ''} disabled={!ready || !dates.length} onChange={(event) => {
                setChosenDay(event.target.value);
                onPickupAtChange(null);
              }}>
                <option value="">Choose a date</option>
                {dates.map((date) => <option key={date} value={date}>{date}</option>)}
              </select>
            </label>
            <label className="min-w-0 font-bold">
              Pickup time
              <select className={select} value={times.includes(pickupAt) ? pickupAt : ''} disabled={!ready || !times.length} onChange={(event) => onPickupAtChange(event.target.value || null)}>
                <option value="">Choose a time</option>
                {times.map((slot) => <option key={slot} value={slot}>{formatPickupTime(slot)}</option>)}
              </select>
            </label>
          </div>
          <p className="text-muted">Times shown in Beirut.</p>
          {result.status === 'loading' && <p className="text-muted" role="status">Loading pickup times…</p>}
          {result.error && <p className="text-brand" role="alert">{result.error}</p>}
          {ready && !dates.length && <p className="text-muted" role="status">No scheduled times are available. Choose as soon as possible or try again later.</p>}
          {missingTime && <p className="text-muted" role="status">{canRetry ? 'The retry uses the originally requested pickup time.' : 'Your previous pickup time is unavailable. Choose another time.'}</p>}
          <button className="text-link min-h-11 cursor-pointer disabled:opacity-50" type="button" disabled={result.status === 'loading'} onClick={result.refresh}>Refresh pickup times</button>
        </div>
      )}
    </fieldset>
  );
}
