// Hidden quick lines (slalomquick.js): ski Powder Bowl easing onto each strip as the fastest line
// does, and look for the tick and "You found a quick line!" the first time, the strips drawn on
// the snow, and no errors. Serve the repo on 8080 first. Screenshots in $SHOTS.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser, process.env.DARK ? { colorScheme: 'dark' } : {});
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); localStorage.removeItem('slalom:slalom:quick:c8'); window.slalom.game.practiceAt = 0; window.slalom.game.setRun('course', 8); });
await page.waitForTimeout(400);
ok(await page.evaluate(() => (window.slalom.game.S.quick || []).length === 3), 'Powder Bowl has three quick lines');
const b = page.locator('.rt-banner:not([hidden])'); if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {});
await page.evaluate(() => { const m = window.__m, sh = window.slalom.game.shell, t = sh.toast.bind(sh); window.__toasts = []; sh.toast = x => { window.__toasts.push(x); return t(x); }; window.__auto = setInterval(() => { const g = window.slalom.game, S = g.S; if (!S || S.ended || g.loop.held) return; m.steer(S, m.rideAim(S, m.follow(S))); }, 8); });
const y0 = await page.evaluate(() => window.slalom.game.S.quick[0].y0);
await page.waitForFunction(y0 => window.slalom.game.S.y > y0 - 34, y0, { timeout: 60000 });
await page.screenshot({ path: `${SHOTS}/quick-strip${process.env.DARK ? '-dark' : ''}.png` });
await page.waitForFunction(() => window.slalom.game.S.ended, null, { timeout: 90000 });
const r = await page.evaluate(() => ({ toasts: window.__toasts, held: window.slalom.game.S.quick.filter(q => q.held).length, ticks: (window.slalom.game.S.ticks || []).length }));
ok(r.held >= 1, `held ${r.held} of 3`);
ok(r.toasts.filter(t => t === 'You found a quick line!').length >= 1, 'says "You found a quick line!"');
ok(r.ticks >= r.held, 'a tick where each was held');
await page.evaluate(() => clearInterval(window.__auto));
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
