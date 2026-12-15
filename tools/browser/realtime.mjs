// The shared real-time loop in the browser: it runs only after go(), steps at 60 a
// second, calls beats, holds when a sheet opens, and the Tap to go banner starts it again.
import { launch, phone, BASE } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); };
await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game);
await page.evaluate(async () => {
  const { realtime, tapToGo } = await import('./js/core/realtime.js');
  const T = (window.T = { ticks: 0, draws: 0, beats: 0, holds: [], goes: 0 });
  T.loop = realtime({ tick: () => T.ticks++, draw: () => T.draws++, beat: () => T.beats++, bpm: 120, onHold: why => T.holds.push(why), onGo: () => T.goes++ });
  document.body.style.position = 'fixed';
  T.banner = tapToGo(document.body, () => { T.banner.hide(); T.loop.go(); });
});
await page.waitForTimeout(300);
ok(await page.evaluate(() => T.loop.held && T.ticks === 0), 'a new loop waits');
await page.evaluate(() => T.loop.go());
await page.waitForTimeout(2000);
const a = await page.evaluate(() => ({ ticks: T.ticks, draws: T.draws, beats: T.beats, time: T.loop.time }));
console.log('2 s of play:', JSON.stringify(a));
ok(a.ticks > 100 && a.ticks < 130 && a.draws > 30 && a.beats >= 4 && a.beats <= 5, 'steps, frames and beats: ' + JSON.stringify(a));
// a sheet on top holds it
await page.click('#btn-menu');
await page.waitForTimeout(400);
const b = await page.evaluate(() => ({ held: T.loop.held, holds: T.holds, ticks: T.ticks }));
ok(b.held && b.holds[0] === 'menu', 'a sheet holds the loop: ' + JSON.stringify(b));
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
ok(await page.evaluate(n => T.loop.held && T.ticks === n, b.ticks), 'it does not start again by itself');
await page.evaluate(() => T.banner.show('Paused', 'Waiting.'));
await page.locator('body > .rt-banner').click();
await page.waitForTimeout(500);
ok(await page.evaluate(n => !T.loop.held && T.ticks > n && T.goes === 2 && !T.banner.shown, b.ticks), 'the banner starts it again');
// leaving the app holds it
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
ok(await page.evaluate(() => T.loop.held && T.holds[1] === 'away'), 'leaving the app holds the loop');
await page.evaluate(() => { T.loop.stop(); T.loop.go(); });
ok(await page.evaluate(() => T.loop.held), 'a stopped loop stays stopped');
console.log(errors.length ? errors.join('\n') : 'no console errors');
console.log(fail.length ? 'FAILED\n' + fail.join('\n') : 'all good');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
