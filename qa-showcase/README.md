# QA showcase: the same tests in Cypress and Playwright

A small demo web app (hourly electricity prices on **generated data**) and one set of end-to-end
scenarios implemented twice: once in [Cypress](https://www.cypress.io/) and once in
[Playwright](https://playwright.dev/). The point is to show test design, and how the two tools
solve the same problems differently.

> The app, its server and all prices here are invented for testing. Nothing is real market data.

<img src="docs/app.png" width="420" alt="Demo app: hourly prices with cheap hours, cheapest window and current hour highlighted" />

## What is under test

`app/` is a dependency-free page served by `server/server.mjs`:

- 24 hourly prices for a day (`GET /api/prices?date=YYYY-MM-DD`, EUR/MWh), shown in EUR/kWh
- VAT toggle (21%), "cheap below" threshold, cheapest 1–4 hour window
- day navigation with the date kept in the URL; tomorrow is the last day (day-ahead market)
- loading, empty (404), error (5xx / network) states with retry
- preferences stored in `localStorage`
- pure calculation helpers in `app/prices.js`, unit tested with `node:test`

## Scenarios (identical in both frameworks)

| Spec | Covers |
| --- | --- |
| `prices-table` | values and summary, cheapest window, **negative prices**, **23-hour DST day** |
| `vat-and-threshold` | VAT on/off, cheap-hour highlighting and count, empty threshold, persistence after reload |
| `navigation` | next/previous day and URL, frozen clock for "today" and current hour, upper date limit, invalid URL date, **slow stale response vs. newer day (race)** |
| `error-states` | loading state, 500 + retry, network failure, 404 empty state |
| `accessibility` | axe-core (WCAG 2 A/AA, serious + critical), keyboard operation |
| `smoke` | the only suite without mocks: real server, answers validated against the API contract |

Beyond the shared scenarios:

| Layer | Covers |
| --- | --- |
| `tests/contract` | API contract (JSON Schema in `contracts/`): every fixture **and** the real server's generator for 365 days must match it, plus 9 broken payloads it must reject |
| `playwright/visual` | visual regression: 5 screens (today, negative prices, DST day, error, empty) on desktop and mobile, fixed clock and data |

Every expected number comes from the hand-written fixtures in `fixtures/` and can be checked
with a calculator, e.g. `45.30 EUR/MWh / 1000 × 1.21 = 0.0548 EUR/kWh`.

## Layout

```
qa-showcase/
├── app/                 demo app (HTML, CSS, ES modules)
├── server/              zero-dependency Node server + fake data generator
├── fixtures/            JSON fixtures shared by BOTH frameworks
├── contracts/           JSON Schemas of the API + one validator (Ajv) used by all layers
├── tests/unit/          node:test unit tests for app/prices.js
├── tests/contract/      node:test contract tests (fixtures + server vs. schema)
├── scripts/verify.mjs   one-command local run with a summary table
├── playwright/
│   ├── fixtures.ts      test.extend(): page object with API mocked
│   ├── pages/           PricesPage (class, async)
│   ├── support/api.ts   page.route() helpers
│   ├── tests/*.spec.ts
│   └── visual/          screenshot tests + per-OS baselines (__screenshots__/<platform>/)
├── cypress/
│   ├── pages/           pricesPage (object returning chainables)
│   ├── support/         cy.intercept() helpers, custom commands (getByTestId, checkA11y)
│   └── e2e/*.cy.ts
├── playwright.config.ts
├── playwright.visual.config.ts
└── cypress.config.ts
```

## Run it

Node 22+.

```bash
cd qa-showcase
npm ci
npm start                       # app on http://127.0.0.1:4173

npm run verify                  # everything below in one go, summary table at the end

npm run test:unit               # node:test
npm run test:contract           # API contract: fixtures + server vs. JSON Schema
npx playwright install chromium # once; plain `npx playwright install` adds Firefox + WebKit
npm run test:pw                 # all Playwright projects (starts the server itself)
npx playwright test --project=chromium
npm run test:cy                 # Cypress headless (start-server-and-test starts the server)
npm run cy:open                 # Cypress interactive runner
npm run typecheck               # tsc for both suites (separate tsconfigs: chai vs. Playwright expect)
npm run test:visual             # screenshot comparison (Chromium desktop + mobile)
npm run test:visual:update      # re-record after an intended UI change
```

### One command, locally

`npm run verify` runs typecheck, unit, contract, Playwright, visual, Cypress and a gitleaks scan,
writes each step's full output to `reports/verify/<step>.log` and ends with a table:

```
| step       | result | time  | details                                                     |
|------------|--------|-------|-------------------------------------------------------------|
| typecheck  | PASS   | 2.7 s |                                                             |
| unit       | PASS   | 0.2 s | 9 passed, 0 failed                                          |
| contract   | PASS   | 0.2 s | 15 passed, 0 failed                                         |
| playwright | PASS   | 8.2 s | 42 passed; Chromium only, --all-browsers for Firefox/WebKit |
| visual     | PASS   | 3.7 s | 10 passed                                                   |
| cypress    | PASS   | 29 s  | 20 passed                                                   |
| secrets    | SKIP   |       | gitleaks not on PATH                                        |
```

A missing tool (Cypress binary, `gitleaks`) is a **SKIP** with the reason, not a silent pass.
Pick steps with `npm run verify -- unit contract`, leave some out with `--skip=cypress`, and
`--all-browsers` adds Firefox and WebKit to the functional Playwright run (locally it uses Chromium
desktop + mobile, so only `npx playwright install chromium` is needed; CI always runs all browsers).
Cypress runs when its binary is installed (`npm ci` downloads it); otherwise it is skipped.
Exit code is non-zero if any step fails.

### Visual regression

Screenshots depend on how the OS renders fonts, so baselines live per platform
(`playwright/visual/__screenshots__/linux/`, `.../win32/`). The first `npm run verify` on a new
OS records that OS's baseline (shown as `RECORDED` in the table); from then on every run is
compared. On one machine the renders are byte-identical, so the comparison uses Playwright's
strict default. The suite is kept out of CI on purpose: CI runners and laptops render fonts
differently, and a visual check that fails for that reason teaches people to ignore it.

### API contract

The mocked UI tests are only as good as their fixtures. `contracts/prices.schema.json` describes
the API once; the same validator checks the hand-written fixtures, the server's data generator for
every day of a year, and live server answers in the `smoke` suite (including 400/404 error
bodies). Rules a schema cannot express (slots cover the whole day with no gaps or overlaps) are a
small extra check next to it. The validator is itself tested against deliberately broken payloads.

CI (`.github/workflows/qa-showcase.yml`) runs a gitleaks secret scan over the full git history,
typecheck + unit + contract tests, Playwright on Chromium, Firefox, WebKit and a mobile viewport, and
Cypress on Chrome and Firefox. HTML/JUnit reports, traces and failure screenshots are uploaded
as workflow artifacts.

## Test design rules used here

- **No fixed waits.** No `cy.wait(ms)` / `waitForTimeout`. In-between states (loading, races)
  are made deterministic by *holding* the mocked response until the test releases it.
- **Stable selectors.** `data-testid` for structure, roles and labels where they exist
  (Playwright `getByRole` / `getByLabel`). No CSS classes or text positions.
- **Deterministic time.** "Today" and "current hour" depend on the clock and time zone, so the
  clock is frozen and the time zone pinned.
- **One source of test data.** Both suites read the same `fixtures/*.json`.
- **No retries.** `retries: 0` in both configs. A test that needs a retry is a bug to fix.
- **Edge cases from the domain:** negative prices, a 23-hour day, impossible dates
  (`2026-02-30`), late responses after navigation.

## Cypress vs. Playwright: what differed in practice

| Topic | Cypress | Playwright |
| --- | --- | --- |
| Execution model | Commands are queued and run later; no `async/await`. Page object returns chainables. | Plain `async/await`; page object is a class of locators. |
| Where test code runs | Inside the browser, next to the app. A local `new Date(2026, 0, 15, 14, 30)` is already in the app's time zone. | In Node, driving the browser over a protocol. Time zone is pinned with `timezoneId: 'Europe/Riga'`, the clock gets an explicit offset. |
| Network mocking | `cy.intercept()` with aliases and `cy.wait('@alias')`; later intercepts win; `times: 1` for one-shot. | `page.route()` with `route.fulfill / fallback / abort`; later routes win; `{ times: 1 }`. |
| Holding a response | Return a promise from the intercept handler. | `await` a promise inside the route handler. |
| Observing a cancelled request | Not exposed; the race test asserts the UI outcome. | `page.waitForEvent('requestfailed')` proves the stale request was aborted, then the UI outcome. |
| Network failure | `{ forceNetworkError: true }` | `route.abort('internetdisconnected')` |
| Fake time | `cy.clock(now, ['Date'])` (only `Date`, timers keep running) | `page.clock.setFixedTime(now)` |
| Assertions | Chai + jQuery, retried via `.should()` | Web-first `expect(locator)`, auto-retrying |
| Fixtures / setup | `beforeEach` + support helpers | `test.extend()` fixtures inject a ready page object |
| Accessibility | axe-core injected via a 15-line custom command | `@axe-core/playwright` |
| Browsers in this CI | Chrome, Firefox | Chromium, Firefox, WebKit, mobile emulation |
| Parallelism | Per spec file across machines (paid Cloud or manual sharding) | Built in, per test, across workers and shards |

Neither is "better" overall: Cypress gives a very good interactive debugging loop inside the
browser; Playwright handles multiple tabs, origins and browsers and lower-level network events
with less ceremony.
