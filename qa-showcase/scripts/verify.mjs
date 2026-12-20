#!/usr/bin/env node
// One command for the whole local regression run, with a summary table at the end.
//
//   npm run verify                         everything
//   npm run verify -- unit contract        only these steps
//   npm run verify -- --skip=cypress       everything except these
//   npm run verify -- --all-browsers       Playwright on Firefox and WebKit too (CI always does this)
//
// Locally the functional Playwright run uses Chromium desktop + mobile only: that needs one browser
// (`npx playwright install chromium`) and is quick. The full browser matrix runs in CI on Linux.
//
// Steps that need something not installed (Cypress binary, gitleaks) are SKIPPED, not failed,
// and the table says why. Full output of every step goes to reports/verify/<step>.log.
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const LOG_DIR = join(ROOT, 'reports', 'verify');
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--'));
const skip = (args.find((a) => a.startsWith('--skip=')) ?? '--skip=').slice(7).split(',').filter(Boolean);
const allBrowsers = args.includes('--all-browsers');

const has = (command) => spawnSync(command, { cwd: ROOT, shell: true, stdio: 'ignore' }).status === 0;
const gitRoot = () => spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
const visualBaseline = join(ROOT, 'playwright', 'visual', '__screenshots__', process.platform);

/** Each step: a command, or a reason to skip it. `note` is shown in the table when the step passes. */
const STEPS = [
  { name: 'typecheck', run: () => ({ cmd: 'npm run typecheck' }) },
  { name: 'unit', run: () => ({ cmd: 'npm run test:unit' }) },
  { name: 'contract', run: () => ({ cmd: 'npm run test:contract' }) },
  {
    name: 'playwright',
    run: () => ({
      cmd: `npx playwright test${allBrowsers ? '' : ' --project=chromium --project=mobile-chrome'}`,
      note: allBrowsers ? '' : 'Chromium only, --all-browsers for Firefox/WebKit',
    }),
  },
  {
    name: 'visual',
    run: () =>
      existsSync(visualBaseline)
        ? { cmd: 'npx playwright test -c playwright.visual.config.ts' }
        : {
            cmd: 'npx playwright test -c playwright.visual.config.ts --update-snapshots=all',
            note: `RECORDED new ${process.platform} baseline, review and commit it`,
          },
  },
  {
    name: 'cypress',
    run: () =>
      has('npx cypress verify') ? { cmd: 'npm run test:cy' } : { skip: 'Cypress binary not installed (npx cypress install)' },
  },
  {
    name: 'secrets',
    run: () =>
      has('gitleaks version')
        ? { cmd: `gitleaks git "${gitRoot()}" --redact --exit-code 1` }
        : { skip: 'gitleaks not on PATH' },
  },
];

function runStep(name, cmd) {
  const logFile = join(LOG_DIR, `${name}.log`);
  const log = createWriteStream(logFile);
  const started = Date.now();
  process.stdout.write(`\n▶ ${name}: ${cmd}\n`);
  return new Promise((resolve) => {
    const child = spawn(cmd, { cwd: ROOT, shell: true, env: { ...process.env, FORCE_COLOR: '0' } });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    child.on('close', (code) => {
      log.end(() => resolve({ code, seconds: (Date.now() - started) / 1000, logFile }));
    });
  });
}

/** Pulls "N passed / N failed" style counts out of the step log, if the runner printed them. */
function counts(logFile) {
  const text = readFileSync(logFile, 'utf8');
  const nodeTest = [...text.matchAll(/^(?:#|ℹ) (pass|fail) (\d+)/gm)]; // TAP or spec reporter
  if (nodeTest.length) return nodeTest.map((m) => `${m[2]} ${m[1] === 'pass' ? 'passed' : 'failed'}`).join(', ');
  const pw = [...text.matchAll(/^\s+(\d+) (passed|failed|flaky|skipped)\b/gm)];
  if (pw.length) return pw.map((m) => `${m[1]} ${m[2]}`).join(', ');
  const cyOk = text.match(/All specs passed!\s+[\d:]+\s+(\d+)/);
  if (cyOk) return `${cyOk[1]} passed`;
  const cyFail = text.match(/\d+ of \d+ failed/);
  if (cyFail) return cyFail[0];
  if (/no leaks found/i.test(text)) return 'no leaks found';
  if (/leaks found: (\d+)/i.test(text)) return text.match(/leaks found: \d+/i)[0];
  return '';
}

mkdirSync(LOG_DIR, { recursive: true });
const results = [];
for (const step of STEPS) {
  if ((only.length && !only.includes(step.name)) || skip.includes(step.name)) continue;
  const plan = step.run();
  if (plan.skip) {
    results.push({ step: step.name, result: 'SKIP', time: '', details: plan.skip });
    continue;
  }
  const { code, seconds, logFile } = await runStep(step.name, plan.cmd);
  const ok = code === 0;
  if (!ok) {
    const tail = readFileSync(logFile, 'utf8').trimEnd().split('\n').slice(-25).join('\n');
    process.stdout.write(`${tail}\n`);
  }
  results.push({
    step: step.name,
    result: ok ? 'PASS' : 'FAIL',
    time: `${seconds.toFixed(1)} s`,
    details: [counts(logFile), ok ? plan.note : `see ${relative(ROOT, logFile)}`].filter(Boolean).join('; '),
  });
}

const cols = ['step', 'result', 'time', 'details'];
const width = Object.fromEntries(cols.map((c) => [c, Math.max(c.length, ...results.map((r) => String(r[c]).length))]));
const line = (r) => `| ${cols.map((c) => String(r[c]).padEnd(width[c])).join(' | ')} |`;
console.log(`\n${line(Object.fromEntries(cols.map((c) => [c, c])))}`);
console.log(`|${cols.map((c) => '-'.repeat(width[c] + 2)).join('|')}|`);
results.forEach((r) => console.log(line(r)));

const failed = results.filter((r) => r.result === 'FAIL').length;
console.log(failed ? `\n${failed} step(s) failed.` : '\nAll executed steps passed.');
process.exit(failed ? 1 : 0);
