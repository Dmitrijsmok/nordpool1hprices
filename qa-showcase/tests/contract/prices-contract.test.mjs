// Contract tests: the shared fixtures (what the mocked UI tests see) and the real server
// must both satisfy contracts/*.schema.json. If either side drifts, this fails before any browser starts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { contractProblems } from '../../contracts/validate.mjs';
import { generatePrices } from '../../server/generate-prices.mjs';

const FIXTURES = new URL('../../fixtures/', import.meta.url);
const fixtureFiles = readdirSync(FIXTURES).filter((f) => /^prices-.*\.json$/.test(f));

test('there are fixtures to check', () => assert.ok(fixtureFiles.length >= 3));

for (const file of fixtureFiles) {
  test(`fixture ${file} matches the prices contract`, () => {
    const body = JSON.parse(readFileSync(new URL(file, FIXTURES), 'utf8'));
    assert.deepEqual(contractProblems('prices', body), []);
    assert.equal(`prices-${body.date}.json`, file, 'file name and "date" field must agree');
  });
}

test('server generator output matches the contract for every day of a year', () => {
  const day = new Date(Date.UTC(2026, 0, 1));
  for (let i = 0; i < 365; i++, day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    assert.deepEqual(contractProblems('prices', generatePrices(date)), [], date);
  }
});

// The validator itself must reject broken payloads, otherwise the green tests above mean nothing.
const valid = () => JSON.parse(readFileSync(new URL('prices-2026-01-15.json', FIXTURES), 'utf8'));
const broken = {
  'price as string': (b) => { b.prices[3].price = '48.75'; },
  'missing price': (b) => { delete b.prices[3].price; },
  'unknown field': (b) => { b.prices[3].priceWithVat = 1; },
  'wrong unit': (b) => { b.unit = 'kWh'; },
  'impossible date': (b) => { b.date = '2026-13-01'; },
  'only 12 slots': (b) => { b.prices = b.prices.slice(0, 12); },
  'gap between slots': (b) => { b.prices.splice(5, 1); },
  'day does not start at midnight': (b) => { b.prices.push(b.prices.shift()); },
  'half-hour clock': (b) => { b.prices[0].end = '00:30'; },
};

for (const [name, breakIt] of Object.entries(broken)) {
  test(`contract rejects: ${name}`, () => {
    const body = valid();
    breakIt(body);
    assert.notDeepEqual(contractProblems('prices', body), []);
  });
}

test('error contract accepts {error} and rejects anything else', () => {
  assert.deepEqual(contractProblems('error', { error: 'not published yet' }), []);
  assert.notDeepEqual(contractProblems('error', { message: 'x' }), []);
  assert.notDeepEqual(contractProblems('error', { error: '' }), []);
});
