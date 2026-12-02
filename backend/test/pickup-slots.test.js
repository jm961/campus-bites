import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPickupSlots } from '../src/orders/pickup-slots.js';

test('weekday pickups use Beirut opening hours and an inclusive 30-minute lead', () => {
  const now = Date.parse('2026-12-07T08:30:00.000Z');
  const { timeZone, slots } = getPickupSlots(now);
  assert.equal(timeZone, 'Asia/Beirut');
  assert.equal(slots[0], '2026-12-07T09:00:00.000Z');
  assert.equal(slots[15], '2026-12-07T12:45:00.000Z');
  assert.equal(slots[16], '2026-12-08T09:00:00.000Z');
  assert.equal(getPickupSlots(now + 1).slots[0], '2026-12-07T09:15:00.000Z');
});

test('pickup slots skip the weekend and follow a Beirut clock change', () => {
  const { slots } = getPickupSlots(Date.parse('2026-03-27T08:30:00.000Z'));
  assert.equal(slots.length, 80);
  assert.equal(slots[0], '2026-03-27T09:00:00.000Z');
  assert.equal(slots[16], '2026-03-30T08:00:00.000Z');
  assert.equal(slots.at(-1), '2026-04-02T11:45:00.000Z');
});

test('pickup availability covers seven Beirut calendar dates including today', () => {
  const { slots } = getPickupSlots(Date.parse('2026-12-07T22:30:00.000Z'));
  assert.equal(slots[0], '2026-12-08T09:00:00.000Z');
  assert.equal(slots.at(-1), '2026-12-14T12:45:00.000Z');
  assert.deepEqual([...new Set(slots.map((slot) => slot.slice(0, 10)))], [
    '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14',
  ]);
});

test('weekly hours, local closures, lead time, and pause determine bookable pickup slots', () => {
  const now = Date.parse('2026-12-07T08:30:00.000Z');
  const settings = {
    isPaused: false,
    leadMinutes: 45,
    weeklyHours: [
      { day: 1, opensAt: '11:00', closesAt: '11:45' },
      { day: 2, opensAt: '11:00', closesAt: '12:00' },
      { day: 6, opensAt: '13:30', closesAt: '14:00' },
    ],
    closedDates: ['2026-12-08'],
  };
  assert.deepEqual(getPickupSlots(now, settings).slots, [
    '2026-12-07T09:15:00.000Z', '2026-12-07T09:30:00.000Z',
    '2026-12-12T11:30:00.000Z', '2026-12-12T11:45:00.000Z',
  ]);
  assert.deepEqual(getPickupSlots(now, { ...settings, isPaused: true }).slots, []);
});
