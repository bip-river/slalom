// Slalom's later courses in the browser at phone size: each new thing is on the slope and
// named before the run, a course run along the hint line earns a medal and leaves a ghost
// that skis the next run, and the course of the day is offered first.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); };
const G = fn => page.evaluate(fn);
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom.game && window.slalom.game.S);
await G(async () => {
  const m = await import('./js/games/slalom.js');
  window.__auto = setInterval(() => { const g = window.slalom.game; if (g && g.S && !g.S.ended && !g.loop.held) m.steer(g.S, m.follow(g.S)); }, 8);
});
// courses 7 to 12: the banner names the new thing; a picture a few gates in
for (let n = 7; n <= 12; n++) {
  await page.evaluate(n => window.slalom.game.setRun('course', n), n);
  await page.waitForTimeout(250);
  const banner = await G(() => document.querySelector('.rt-banner').textContent);
  const shot = await G(() => !!document.querySelector('.rt-banner .sl-start canvas'));
  console.log(`course ${n}:`, banner, shot ? '(+ its picture)' : '');
  // (TIDY, 0.18.0: the gate count is in the top bar, and a course whose picture says the new thing
  // in its own words shows no sentence too)
  ok(n === 12 ? /everything/i.test(banner) : /[A-Z][^.]{15,}\./.test(banner) || shot, `course ${n} says what is new`);
  if (n === 7) await page.screenshot({ path: `${SHOTS}/slalom-c7-start.png` });
  await page.locator('.rt-banner').click();
  // wait for the new thing to be in view
  await page.waitForFunction(() => {
    const S = window.slalom.game.S, near = o => o.y > S.y + 15 && o.y < S.y + 70;
    return S.ended || (S.patches.some(near) || S.ramps.some(near) || S.gates.some(g => (g.kind || g.w < 14) && near(g))) && S.y > 150;
  }, null, { timeout: 60000 });
  await page.screenshot({ path: `${SHOTS}/slalom-c${n}.png` });
  if (n === 11) { await page.waitForFunction(() => window.slalom.game.S.air > 0.25 || window.slalom.game.S.ended, null, { timeout: 60000 }); await page.screenshot({ path: `${SHOTS}/slalom-air.png` }); }
}
// run course 7 to the end: a medal, and a ghost for next time
await G(() => window.slalom.game.setRun('course', 7));
await page.locator('.rt-banner').click();
await page.waitForFunction(() => window.slalom.game.S.ended, null, { timeout: 60000 });
await page.waitForSelector('.dialog', { timeout: 5000 });
await page.waitForTimeout(300);
const end = await G(() => document.querySelector('.dialog h2').textContent + ' | ' + document.querySelector('.dialog .sl-finish').innerText.replace(/\s+/g, ' ').slice(0, 160));
console.log('course 7 along the line:', end);
ok(/GOLD|DIAMOND/i.test(end), 'the line earns gold or better');
await page.screenshot({ path: `${SHOTS}/slalom-medal.png` });
await page.click('.dialog .btn >> text=Retry');
await page.waitForTimeout(300);
ok(await G(() => !!window.slalom.game.ghost && window.slalom.game.ghost.x.length > 100), 'the run was kept as a ghost');
console.log('second time:', await G(() => document.querySelector('.rt-banner').textContent));
// ski on along the line: the ghost keeps alongside, and a split gate (a quarter of the way down)
// says how far behind or ahead of it you are (GAPS: only at the splits now)
await page.locator('.rt-banner').click();
await page.waitForTimeout(3500);
const gh = await G(() => { const g = window.slalom.game, p = g.ghostAt(g.S.time); return p ? { ahead: p.y - g.S.y } : null; });
ok(gh && Math.abs(gh.ahead) < 40, 'the ghost is skiing alongside: ' + JSON.stringify(gh));
// it is a light, not a skier, shown only when near
const near = await G(() => { const g = window.slalom.game, p = g.ghostAt(g.S.time); return { show: p.show, tail: p.tail.length }; });
ok(near.tail > 5 && near.show >= 0 && near.show <= 1, 'the ghost has a tail and a strength: ' + JSON.stringify(near));
await page.waitForFunction(() => window.slalom.game.gapLast != null || window.slalom.game.S.ended, null, { timeout: 40000 });
ok(await G(() => window.slalom.game.gapLast != null), 'a split gate showed the gap to the ghost');
await G(() => clearInterval(window.__auto));
await page.screenshot({ path: `${SHOTS}/slalom-ghost.png` });
// the trail map, the same courses as a list, and the course of the day
await page.click('.tool >> text=Courses');
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/slalom-map.png` });
const signs = await G(() => [...document.querySelectorAll('.sm-sign')].map(b => b.textContent));
ok(signs.some(t => /^Today/.test(t)) && signs.some(t => /^Open hill/.test(t)) && signs.some(t => /^Flag Alley/.test(t)), 'the map has the day, the courses and the open hill: ' + signs.length + ' signs');
await page.click('.sm-seg >> text=List');
await page.waitForTimeout(300);
const blue = await G(() => [...document.querySelectorAll('.sm-sheet')].map(s => s.textContent).find(t => /Blue run/.test(t)) || '');
ok(/Flag Alley/.test(blue) && /Gold|of 4 goals|of 3 goals/.test(blue), 'the list shows the Blue run in the map\'s look: ' + blue.slice(0, 120));
await page.screenshot({ path: `${SHOTS}/slalom-list.png` });
await page.click('.sm-row >> text=Flag Alley');
await page.waitForTimeout(400);
await page.locator('.sl-mapstart .sl-go').click();   // (the map's course card is the slope's start card since 0.32.0)
await page.waitForTimeout(300);
ok(await G(() => window.slalom.game.S.mode === 'course' && !window.slalom.game.loop.held), 'Go from the card starts the course');
await page.click('.tool >> text=Courses');
await page.waitForTimeout(300);
ok(await G(() => !!document.querySelector('.sm-list')), 'Courses opens the list it was left on');
await page.click('.sm-row >> text=Today');
await page.waitForTimeout(400);
await page.locator('.sl-mapstart-x').click();
await page.waitForTimeout(200);
if (await page.locator('.sm-close').count()) await page.click('.sm-close');
await page.waitForTimeout(200);
await page.click('.tool >> text=Courses');
await page.waitForTimeout(300);
await page.click('.sm-row >> text=Today');
await page.waitForTimeout(400);
await page.locator('.sl-mapstart .sl-go').click();   // (the map's course card is the slope's start card since 0.32.0)
await page.waitForTimeout(300);
ok(await G(() => window.slalom.game.S.mode === 'daily' && window.slalom.game.S.feat.length >= 1), 'today’s course is set');
await page.screenshot({ path: `${SHOTS}/slalom-today.png` });
console.log(errors.length ? errors.join('\n') : 'no console errors');
console.log(fail.length ? 'FAILED\n' + fail.join('\n') : 'all good');
await browser.close();
process.exit(fail.length || errors.length ? 1 : 0);
