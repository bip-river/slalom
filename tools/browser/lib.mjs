// Shared setup for the browser checks. Run from the repo root with the app served
// on port 8080 (npm run serve). Needs Playwright and Google Chrome:
//   npm i -g playwright      (Chrome is expected at /usr/bin/google-chrome)
// Screenshots go to $SHOTS (default /tmp/shots).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdirSync, writeFileSync } from 'node:fs';
const globalRoot = (() => { try { return execSync('npm root -g').toString().trim() + '/'; } catch { return '/usr/lib/node_modules/'; } })();
const require = createRequire(globalRoot);
export const { chromium, devices } = require('playwright');
export const BASE = process.env.BASE || 'http://localhost:8080/';
export const SHOTS = process.env.SHOTS || '/tmp/shots';
mkdirSync(SHOTS, { recursive: true });
export async function launch() {
  // CHROME names a browser; else Google Chrome where it is installed; else Playwright's own.
  const chrome = process.env.CHROME || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  if (COVERAGE) {
    // COVERAGE=dir: record which code ran, for tools/unused.mjs (saved as the browser closes)
    const close = browser.close.bind(browser);
    browser.close = async () => {
      for (const p of covered.splice(0)) {
        const runs = await p.coverage.stopJSCoverage().catch(() => []);
        writeFileSync(`${COVERAGE}/${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`, JSON.stringify(runs.filter(r => r.url.startsWith(BASE)).map(r => ({ url: r.url, source: r.source, functions: r.functions }))));
      }
      return close();
    };
  }
  return browser;
}
const COVERAGE = process.env.COVERAGE;
if (COVERAGE) mkdirSync(COVERAGE, { recursive: true });
const covered = [];
async function cover(page) {
  if (!COVERAGE) return;
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  covered.push(page);
}
export async function phone(browser, extra = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], ...extra });
  // HAPTICS=switch runs a check the way an iPhone does, with the game area inside the tick label (js/core/haptics.js).
  // the start and finish cards (FLOW_V1) unless FLOW=race: most checks were written for them; slalom-flow.mjs checks race day
  if (process.env.FLOW !== 'race') await ctx.addInitScript(() => localStorage.setItem('slalom:dev:flow', JSON.stringify('cards')));
  if (process.env.HAPTICS) await ctx.addInitScript(m => localStorage.setItem('slalom:dev:haptics', JSON.stringify(m)), process.env.HAPTICS);
  const page = await ctx.newPage();
  await cover(page);
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
  return { ctx, page, errors };
}
export async function desktop(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (process.env.FLOW !== 'race') await ctx.addInitScript(() => localStorage.setItem('slalom:dev:flow', JSON.stringify('cards')));
  const page = await ctx.newPage();
  await cover(page);
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
  return { ctx, page, errors };
}
