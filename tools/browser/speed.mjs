// How long Slalom takes to draw a frame, course by course, measured with the frame meter
// (js/core/framemeter.js) while the hint line skis each course in real time in the browser at
// phone size (about half a minute a course).
// A desktop is several times faster than a phone, so read the numbers against each other, not
// as a phone's own. Serve the repo on 8080 first.
//
//   node tools/browser/speed.mjs [courses, e.g. 1,13,24] [--slow 4] [--profile]
//
// --slow N    runs the browser's processor N times slower (closer to a phone)
// --profile   also lists the functions that take the most drawing time over all the runs
import { launch, phone, BASE } from './lib.mjs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const slow = +(opt('--slow') || 1), profile = args.includes('--profile');
const browser = await launch();
const { page, errors } = await phone(browser);
const cdp = await page.context().newCDPSession(page);
if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
await page.addInitScript(() => localStorage.setItem('slalom:opt:meter', 'true'));
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); window.__f = await import('./js/core/framemeter.js'); });
const last = await page.evaluate(() => window.__m.lastCourse());
const list = args[0] && /^[\d,]+$/.test(args[0]) ? args[0].split(',').map(Number) : Array.from({ length: last }, (_, i) => i + 1);
if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
const rows = [];
for (const n of list) {
  await page.evaluate(n => window.slalom.game.setRun('course', n), n);
  await page.waitForTimeout(150);
  await page.locator('.rt-banner').click();
  await page.evaluate(() => { const m = window.__m; window.__auto = setInterval(() => { const g = window.slalom.game; if (g.S && !g.S.ended && !g.loop.held) m.steer(g.S, m.follow(g.S)); }, 8); });
  await page.waitForFunction(() => { const g = window.slalom.game; return g.S.ended || g.loop.held; }, null, { timeout: 120000 * slow });
  await page.evaluate(() => clearInterval(window.__auto));
  const s = await page.evaluate(() => window.__f.meter.last);
  rows.push({ n, ...s });
  console.log(`course ${String(n).padStart(2)}: drawing ${String(s.draw).padStart(5)} ms, 95% under ${String(s.draw95).padStart(5)}, most ${String(s.drawMax).padStart(6)}; ${s.late} late of ${s.frames}`);
  await page.reload(); await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
  await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); window.__f = await import('./js/core/framemeter.js'); });
}
const avg = k => Math.round(rows.reduce((t, r) => t + r[k], 0) / rows.length * 10) / 10;
console.log(`all: drawing ${avg('draw')} ms on average, 95% under ${avg('draw95')} ms`);
if (profile) {
  const { profile: P } = await cdp.send('Profiler.stop');
  const self = new Map(), dt = P.timeDeltas, byId = new Map(P.nodes.map(n => [n.id, n]));
  const hits = new Map(); P.samples.forEach((id, i) => hits.set(id, (hits.get(id) || 0) + (dt[i] || 0)));
  for (const [id, us] of hits) { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/js\//, '')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + us); }
  const all = [...self.values()].reduce((a, b) => a + b, 0);
  console.log('\nmost time (self), share of everything sampled:');
  for (const [k, us] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${(us / all * 100).toFixed(1).padStart(5)}%  ${k}`);
}
console.log(errors.join('\n') || 'no errors');
await browser.close();
