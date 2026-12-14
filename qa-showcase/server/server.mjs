// Minimal, dependency-free server for the demo app.
//   GET /api/prices?date=YYYY-MM-DD  -> generated (fake) hourly prices, EUR/MWh
//   GET /*                           -> static files from ../app
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePrices } from './generate-prices.mjs';
import { isValidIsoDate, localToday, shiftDate } from '../app/prices.js';

const APP_DIR = fileURLToPath(new URL('../app/', import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? '127.0.0.1';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function handleApi(url, res) {
  const date = url.searchParams.get('date');
  if (!isValidIsoDate(date)) return send(res, 400, { error: 'date must be YYYY-MM-DD' });
  // Day-ahead market: prices exist up to and including tomorrow.
  if (date > shiftDate(localToday(), 1)) return send(res, 404, { error: 'not published yet' });
  return send(res, 200, generatePrices(date));
}

async function handleStatic(url, res) {
  const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = normalize(join(APP_DIR, relative));
  if (!file.startsWith(APP_DIR.endsWith(sep) ? APP_DIR : APP_DIR + sep)) return send(res, 403, { error: 'forbidden' });
  try {
    const body = await readFile(file);
    return send(res, 200, body, TYPES[extname(file)] ?? 'application/octet-stream');
  } catch {
    return send(res, 404, { error: 'not found' });
  }
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
  // HEAD is used by readiness probes; Node drops the body for HEAD responses itself.
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method not allowed' });
  if (url.pathname === '/api/prices') return handleApi(url, res);
  return handleStatic(url, res).catch(() => send(res, 500, { error: 'internal error' }));
});

server.listen(PORT, HOST, () => {
  console.log(`Demo app on http://${HOST}:${PORT}`);
});
