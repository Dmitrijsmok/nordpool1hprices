import {
  cheapestWindow,
  formatPrice,
  isValidIsoDate,
  localToday,
  shiftDate,
  summarize,
  toKwh,
} from './prices.js';

const PREFS_KEY = 'prices.prefs';
const $ = (testId) => document.querySelector(`[data-testid="${testId}"]`);

const el = {
  prev: $('prev-day'),
  next: $('next-day'),
  date: $('current-date'),
  vat: $('vat-toggle'),
  threshold: $('threshold-input'),
  window: $('window-select'),
  loading: $('loading'),
  error: $('error'),
  errorMessage: $('error-message'),
  retry: $('retry'),
  empty: $('empty'),
  results: $('results'),
  rows: $('price-rows'),
  min: $('summary-min'),
  max: $('summary-max'),
  avg: $('summary-avg'),
  windowSummary: $('summary-window'),
  cheapCount: $('summary-cheap-count'),
};

const state = {
  date: null,
  data: null, // last successful API payload for state.date
  request: null, // AbortController of the request in flight
};

function loadPrefs() {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}');
    if (typeof prefs.vat === 'boolean') el.vat.checked = prefs.vat;
    if (typeof prefs.threshold === 'string') el.threshold.value = prefs.threshold;
    if (['1', '2', '3', '4'].includes(prefs.window)) el.window.value = prefs.window;
  } catch {
    localStorage.removeItem(PREFS_KEY);
  }
}

function savePrefs() {
  localStorage.setItem(
    PREFS_KEY,
    JSON.stringify({ vat: el.vat.checked, threshold: el.threshold.value, window: el.window.value }),
  );
}

function showOnly(section) {
  for (const key of ['loading', 'error', 'empty', 'results']) {
    el[key].hidden = key !== section;
  }
  el.results.setAttribute('aria-busy', String(section === 'loading'));
}

function setDate(date) {
  state.date = date;
  const today = localToday();
  el.date.textContent = date;
  el.next.disabled = date >= shiftDate(today, 1); // day-ahead prices: tomorrow is the last day
  const url = new URL(window.location.href);
  url.searchParams.set('date', date);
  window.history.replaceState(null, '', url);
  load();
}

async function load() {
  state.request?.abort();
  const controller = new AbortController();
  state.request = controller;
  state.data = null;
  showOnly('loading');

  try {
    const response = await fetch(`/api/prices?date=${state.date}`, { signal: controller.signal });
    if (response.status === 404) {
      showOnly('empty');
      return;
    }
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    const payload = await response.json();
    if (controller.signal.aborted) return;
    state.data = payload;
    render();
  } catch (err) {
    if (controller.signal.aborted) return; // a newer request replaced this one
    el.errorMessage.textContent = `Could not load prices. ${err.message}`;
    showOnly('error');
  }
}

function render() {
  if (!state.data) return;
  const withVat = el.vat.checked;
  const thresholdText = el.threshold.value.trim();
  const threshold = thresholdText === '' ? null : Number(thresholdText);
  const windowLength = Number(el.window.value);
  const slots = state.data.prices;
  const values = slots.map((slot) => toKwh(slot.price, withVat));

  const isToday = state.date === localToday();
  const currentStart = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  const best = cheapestWindow(values, windowLength);

  el.rows.replaceChildren(
    ...slots.map((slot, i) => {
      const row = document.createElement('tr');
      row.dataset.testid = 'price-row';
      row.dataset.hour = slot.start;
      const cheap = threshold !== null && values[i] <= threshold;
      row.dataset.cheap = String(cheap);
      if (best && i >= best.start && i <= best.end) row.dataset.window = 'true';
      if (isToday && slot.start === currentStart) row.setAttribute('aria-current', 'time');

      const hour = document.createElement('th');
      hour.scope = 'row';
      hour.textContent = `${slot.start}–${slot.end}`;
      const price = document.createElement('td');
      price.dataset.testid = 'price-value';
      price.textContent = formatPrice(values[i]);
      row.append(hour, price);
      return row;
    }),
  );

  const stats = summarize(values);
  el.min.textContent = `${formatPrice(stats.min)} at ${slots[stats.minIndex].start}`;
  el.max.textContent = `${formatPrice(stats.max)} at ${slots[stats.maxIndex].start}`;
  el.avg.textContent = formatPrice(stats.avg);
  el.windowSummary.textContent = best
    ? `${slots[best.start].start}–${slots[best.end].end}, avg ${formatPrice(best.avg)}`
    : '–';
  el.cheapCount.textContent = threshold === null ? '–' : String(values.filter((v) => v <= threshold).length);
  showOnly('results');
}

el.prev.addEventListener('click', () => setDate(shiftDate(state.date, -1)));
el.next.addEventListener('click', () => setDate(shiftDate(state.date, 1)));
el.retry.addEventListener('click', () => load());
for (const input of [el.vat, el.threshold, el.window]) {
  input.addEventListener('input', () => {
    savePrefs();
    render();
  });
}

loadPrefs();
const requested = new URLSearchParams(window.location.search).get('date');
setDate(isValidIsoDate(requested) ? requested : localToday());
