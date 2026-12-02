import { defaultPickupSettings } from '../fulfillment/settings.js';

const timeZone = 'Asia/Beirut';
const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;
const daysInWindow = 7;
const slotIntervalMinutes = 15;

const cafeDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Encode local calendar fields as UTC so date arithmetic is independent of the host timezone.
function cafeTimestamp(instant) {
  const parts = Object.fromEntries(cafeDateTime.formatToParts(instant)
    .filter(({ type }) => type !== 'literal')
    .map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

function minuteOfDay(value) {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

export function getPickupSlots(now = Date.now(), settings = defaultPickupSettings) {
  const slots = [];
  if (settings.isPaused) return { timeZone, slots };
  const localToday = new Date(cafeTimestamp(now));
  localToday.setUTCHours(0, 0, 0, 0);
  const earliest = now + settings.leadMinutes * minuteMs;
  const hours = new Map(settings.weeklyHours.map((day) => [day.day, day]));
  const closures = new Set(settings.closedDates);

  for (let dayIndex = 0; dayIndex < daysInWindow; dayIndex++) {
    const localDay = localToday.getTime() + dayIndex * dayMs;
    const localDate = new Date(localDay);
    const day = hours.get(localDate.getUTCDay());
    if (!day || closures.has(localDate.toISOString().slice(0, 10))) continue;

    const openingMinute = minuteOfDay(day.opensAt);
    const closingMinute = minuteOfDay(day.closesAt);
    for (let minute = openingMinute; minute < closingMinute; minute += slotIntervalMinutes) {
      const localSlot = localDay + minute * minuteMs;
      const instant = localSlot - (cafeTimestamp(localSlot) - localSlot);
      if (instant >= earliest && cafeTimestamp(instant) === localSlot) {
        slots.push(new Date(instant).toISOString());
      }
    }
  }

  return { timeZone, slots };
}
