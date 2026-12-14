import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cheapestWindow,
  formatPrice,
  isValidIsoDate,
  localToday,
  shiftDate,
  summarize,
  toKwh,
} from '../../app/prices.js';

test('toKwh converts EUR/MWh to EUR/kWh and adds 21% VAT on request', () => {
  assert.equal(toKwh(100, false), 0.1);
  assert.equal(formatPrice(toKwh(100, true)), '0.1210');
});

test('formatPrice rounds to 4 decimals and never prints negative zero', () => {
  assert.equal(formatPrice(0.054813), '0.0548');
  assert.equal(formatPrice(-0.005808), '-0.0058');
  assert.equal(formatPrice(-0.00001), '0.0000');
});

test('summarize returns min, max, average and the index of the first extreme', () => {
  assert.deepEqual(summarize([3, 1, 2, 1]), { min: 1, max: 3, avg: 1.75, minIndex: 1, maxIndex: 0 });
  assert.equal(summarize([]), null);
});

test('cheapestWindow finds the lowest-average contiguous window', () => {
  assert.deepEqual(cheapestWindow([5, 4, 1, 2, 9], 2), { start: 2, end: 3, avg: 1.5 });
});

test('cheapestWindow prefers the earliest window on a tie', () => {
  assert.equal(cheapestWindow([1, 1, 5, 1, 1], 2).start, 0);
});

test('cheapestWindow handles negative prices and invalid lengths', () => {
  assert.deepEqual(cheapestWindow([3, -2, -1, 4], 2), { start: 1, end: 2, avg: -1.5 });
  assert.equal(cheapestWindow([1, 2], 3), null);
  assert.equal(cheapestWindow([1, 2], 0), null);
});

test('shiftDate crosses month, year and leap-day boundaries', () => {
  assert.equal(shiftDate('2026-01-31', 1), '2026-02-01');
  assert.equal(shiftDate('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDate('2026-03-29', 1), '2026-03-30'); // DST change day
});

test('isValidIsoDate rejects malformed and impossible dates', () => {
  assert.equal(isValidIsoDate('2026-01-15'), true);
  for (const bad of ['2026-02-30', '2026-13-01', '15.01.2026', '', null, '2026-1-5']) {
    assert.equal(isValidIsoDate(bad), false, String(bad));
  }
});

test('localToday uses the local calendar date', () => {
  assert.equal(localToday(new Date(2026, 0, 15, 23, 59)), '2026-01-15');
});
