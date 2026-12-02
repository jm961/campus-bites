const timeZone = 'Asia/Beirut';
const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;
const leadTimeMs = 30 * minuteMs;
const daysInWindow = 7;
const openingMinute = 11 * 60;
const closingMinute = 15 * 60;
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

export function getPickupSlots(now = Date.now()) {
  const localToday = new Date(cafeTimestamp(now));
  localToday.setUTCHours(0, 0, 0, 0);
  const earliest = now + leadTimeMs;
  const slots = [];

  for (let dayIndex = 0; dayIndex < daysInWindow; dayIndex++) {
    const localDay = localToday.getTime() + dayIndex * dayMs;
    const weekday = new Date(localDay).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;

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
