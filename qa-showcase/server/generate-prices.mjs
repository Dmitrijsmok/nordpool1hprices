// Generates plausible-looking but entirely fake hourly prices.
// The same date always produces the same numbers (seeded PRNG), so manual checks are repeatable.

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rough daily shape: cheap at night, peaks in the morning and evening.
const SHAPE = [0.7, 0.62, 0.58, 0.55, 0.56, 0.62, 0.8, 1.05, 1.25, 1.15, 1.0, 0.92,
  0.88, 0.86, 0.9, 1.0, 1.15, 1.35, 1.45, 1.3, 1.1, 0.95, 0.85, 0.78];

export function generatePrices(date) {
  const random = mulberry32(Number(date.replaceAll('-', '')));
  const base = 60 + random() * 80;
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date,
    currency: 'EUR',
    unit: 'MWh',
    prices: SHAPE.map((factor, hour) => ({
      start: `${pad(hour)}:00`,
      end: `${pad((hour + 1) % 24)}:00`,
      price: Math.round(base * factor * (0.85 + random() * 0.3) * 100) / 100,
    })),
  };
}
