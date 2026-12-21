const timeZone = 'Asia/Beirut';
export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const fullDate = new Intl.DateTimeFormat('en-US', { timeZone, dateStyle: 'medium', timeStyle: 'short' });
const pickupDay = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'short', day: 'numeric' });
const pickupTime = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
const cafeCalendarDate = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const closureDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' });

// Weekly opening hours are local clock readings, not UTC instants.
export function formatCafeHour(value) {
  const [hour, minutes] = value.split(':');
  const hours = Number(hour);
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function upcomingClosures(dates, now = Date.now()) {
  const today = cafeCalendarDate.format(now);
  return dates.filter((date) => date >= today).map((date) => ({ date, label: closureDate.format(new Date(date)) }));
}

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
