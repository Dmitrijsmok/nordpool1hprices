// Pure price helpers. No DOM access, so they can be unit tested with node:test.

export const VAT_RATE = 0.21;

/** Converts a wholesale price in EUR/MWh to EUR/kWh, optionally adding VAT. */
export function toKwh(pricePerMwh, withVat) {
  const perKwh = pricePerMwh / 1000;
  return withVat ? perKwh * (1 + VAT_RATE) : perKwh;
}

export function formatPrice(value) {
  // Avoid "-0.0000" for tiny negative values after rounding.
  const rounded = Number(value.toFixed(4));
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(4);
}

export function summarize(values) {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  return { min, max, avg, minIndex: values.indexOf(min), maxIndex: values.indexOf(max) };
}

/**
 * Finds the contiguous window of `length` slots with the lowest average.
 * Ties resolve to the earliest window. Returns null if there is not enough data.
 */
export function cheapestWindow(values, length) {
  if (!Number.isInteger(length) || length < 1 || values.length < length) return null;
  let sum = values.slice(0, length).reduce((s, v) => s + v, 0);
  let best = { start: 0, avg: sum / length };
  for (let i = length; i < values.length; i++) {
    sum += values[i] - values[i - length];
    const avg = sum / length;
    if (avg < best.avg - 1e-12) best = { start: i - length + 1, avg };
  }
  return { start: best.start, end: best.start + length - 1, avg: best.avg };
}

/** Shifts an ISO date (YYYY-MM-DD) by whole days, independent of the local time zone. */
export function shiftDate(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Today's date in the browser's local time zone, as YYYY-MM-DD. */
export function localToday(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false;
  return shiftDate(value, 0) === value;
}
