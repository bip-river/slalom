// Slalom's Black and Double black courses in the browser at phone size: a crest hides the
// hill beyond it, a fork, a long jump's landing zone and a banked turn are drawn where the
// rules put them, dusk and night darken the slope, and nothing throws.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const G = f => page.evaluate(f);
await page.goto(BASE + '#/slalom'); await page.waitForFunction(() => window.arcade.game && window.arcade.game.S);
await G(async () => { window.__m = await import('./js/games/slalom.js'); });
// the first course that holds each thing (courses are relaid now and then, so look them up)
const firstWith = await G(() => { const m = window.__m, has = {
  crest: S => S.crests.length, fork: S => S.gates.some(g => g.alt), zone: S => S.ramps.some(r => r.zone), berm: S => S.patches.some(p => p.kind === 'berm') };
  const out = {}; for (const k in has) for (let n = 1; n <= m.lastCourse() && !out[k]; n++) if (m.courseOn(n) && has[k](m.newCourse(n))) out[k] = n;
  return out; });
console.log('courses:', JSON.stringify(firstWith));
for (const [what, n] of Object.entries(firstWith)) {
  await page.evaluate(n => window.arcade.game.setRun('course', n), n);
  await page.waitForTimeout(200);
  await page.locator('.rt-banner').click();
  await page.evaluate(() => { const m = window.__m; window.__auto = setInterval(() => { const g = window.arcade.game; if (g.S && !g.S.ended && !g.loop.held) m.steer(g.S, m.follow(g.S)); }, 8); });
  await page.waitForFunction(what => { const S = window.arcade.game.S;
    const t = what === 'crest' ? S.crests[0] && S.crests[0].y - 25 : what === 'fork' ? (S.gates.find(g => g.alt) || {}).y - 45 : what === 'zone' ? (S.ramps.find(r => r.zone) || {}).y - 15 : (S.patches.find(p => p.kind === 'berm') || {}).y - 45;
    return S.y >= t; }, what, { timeout: 30000 });
  await page.screenshot({ path: `${SHOTS}/near-${what}.png` });
  if (what === 'crest') { await page.waitForTimeout(450); await page.screenshot({ path: `${SHOTS}/near-crest2.png` }); }
  await page.evaluate(() => clearInterval(window.__auto));
}
// a dusk course and a night course
const lit = await G(() => { const m = window.__m, L = n => m.lightOf(n) || ''; let dusk = 0, night = 0; for (let n = 1; n <= m.lastCourse(); n++) { if (!dusk && /dusk/.test(L(n))) dusk = n; if (!night && /night/.test(L(n))) night = n; } return [dusk, night].filter(Boolean); });
console.log('lit courses:', lit.join(', '));
for (const n of lit) {
  await page.evaluate(n => window.arcade.game.setRun('course', n), n);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/light-c${n}.png` });
}
const dark = await G(() => { const c = document.querySelector('.sl-canvas'), d = c.getContext('2d').getImageData(c.width / 2, c.height * 0.8, 1, 1).data; return d[0] + d[1] + d[2]; });
console.log('night slope brightness', dark);
const fail = errors.length || dark > 400;
console.log(errors.join('\n') || 'no errors');
console.log(fail ? 'FAILED' : 'all good');
await browser.close();
process.exit(fail ? 1 : 0);
