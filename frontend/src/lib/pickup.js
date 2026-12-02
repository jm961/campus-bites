const timeZone = 'Asia/Beirut';

const fullDate = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium', timeStyle: 'short' });
const pickupDay = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'short', day: 'numeric' });
const pickupTime = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });

export function normalizePickupAt(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00(?:\.000)?Z$/.test(value)) return null;
  const timestamp = new Date(value);
  if (!Number.isFinite(timestamp.getTime())) return null;
  const normalized = timestamp.toISOString();
  return normalized === value || normalized.replace('.000Z', 'Z') === value ? normalized : null;
}

export function formatPickupAt(value) {
  return fullDate.format(new Date(value));
}

export function formatPickupDay(value) {
  return pickupDay.format(new Date(value));
}

export function formatPickupTime(value) {
  return pickupTime.format(new Date(value));
}
