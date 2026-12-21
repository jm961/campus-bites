import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCafeHour, upcomingClosures } from '../../src/lib/pickup.js';

test('weekly hours keep the café clock time, including noon and midnight', () => {
  assert.equal(formatCafeHour('00:00'), '12:00 AM');
  assert.equal(formatCafeHour('09:15'), '9:15 AM');
  assert.equal(formatCafeHour('12:30'), '12:30 PM');
  assert.equal(formatCafeHour('23:45'), '11:45 PM');
});

test('past closures disappear at midnight in Beirut, without shifting date-only labels', () => {
  const dates = ['2026-12-21', '2026-12-22', '2027-01-01'];
  assert.equal(upcomingClosures(dates, Date.parse('2026-12-21T21:59:00Z')).length, 3);
  assert.deepEqual(upcomingClosures(dates, Date.parse('2026-12-21T22:00:00Z')), [
    { date: '2026-12-22', label: 'Dec 22, 2026' },
    { date: '2027-01-01', label: 'Jan 1, 2027' },
  ]);
});
