// Slalom with no cards (FLOW, Jack's picks 2026-12-18): no start card (the name on the start
// banner, the goal on a board, a touch on the snow starts), a trail-sign cue that slows the run the
// first time, the finish scoreboard, pills, a tap on the board for details, and a touch on the snow
// going on to the next course after a first finish. Run with the app served on port 8080.
process.env.FLOW = 'race';
const { launch, phone, BASE, SHOTS } = await import('./lib.mjs');
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = (fn, a) => page.evaluate(fn, a);

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
await G(() => { for (let n = 1; n <= 12; n++) localStorage.setItem('slalom:stats:slalom-c' + n, JSON.stringify({ medal: 1 })); window.slalom.game.setRun('course', 9); });
await page.waitForTimeout(500);

// 1. no start card: the name on the banner, the goal on the board, one line on what to do
const start = await G(async () => {
  const F = await import('/js/games/slalomflow.js'), g = window.slalom.game, b = document.querySelector('.rt-banner');
  return { card: !!(b && !b.hidden), hud: document.querySelector('.sl-hud.on.start')?.innerText || '', name: F.RACE.start && F.RACE.start.name, lines: F.RACE.start && F.RACE.start.lines, held: g.loop.held };
});
ok(!start.card && start.held, 'no start card, the run waits: ' + JSON.stringify(start));
ok(start.name === 'Frozen Lake' && start.lines.length >= 1 && /Touch the snow/.test(start.hud), 'the name on the banner, the goal on the board, "Touch the snow"');
await page.screenshot({ path: `${SHOTS}/flow-start.png` });

// 2. a touch on the snow starts it; she skis the hint line by herself from here
await G(async () => {
  const K = await import('/js/games/slalomski.js'), g = window.slalom.game, tick = g.tick.bind(g);
  g.tick = dt => { if (g.S && g.S.started && !g.S.ended) K.steer(g.S, K.follow(g.S)); return tick(dt); };
});
await page.mouse.click(195, 520);
await page.waitForTimeout(400);
ok(await G(() => !window.slalom.game.loop.held), 'a touch on the snow starts the run');

// 3. the ice's sign, and the run slowed the first time
await page.waitForFunction(() => document.querySelector('.sl-hud-cue.on'), null, { timeout: 30000 }).catch(() => {});
const cue = await G(() => ({ text: document.querySelector('.sl-hud-cue.on')?.textContent || '', slow: !!window.slalom.game.slowT, taught: localStorage.getItem('slalom:flow:taught') }));
ok(/^Ice: /.test(cue.text) && cue.slow, 'a trail sign before the ice, the run slowed: ' + JSON.stringify(cue));
await page.screenshot({ path: `${SHOTS}/flow-cue.png` });

// 4. the finish: no card, the scoreboard, pills
await page.waitForFunction(() => document.querySelector('.sl-hud.on.finish .sl-hud-pill'), null, { timeout: 60000 });
await page.waitForTimeout(800);
const fin = await G(async () => {
  const F = await import('/js/games/slalomflow.js');
  return { dialog: !!document.querySelector('.dialog'), lines: F.RACE.fin.lines.map(l => l.text), rect: F.RACE.fin.rect, pills: [...document.querySelectorAll('.sl-hud-pill')].map(b => b.textContent), how: document.querySelector('.sl-hud-how')?.textContent };
});
ok(!fin.dialog && /^\d+:\d\d\.\d\d$/.test(fin.lines[1]) && fin.rect, 'no finish card; the scoreboard shows the time: ' + JSON.stringify(fin.lines));
ok(fin.pills.some(t => /Again/.test(t)) && fin.pills.some(t => /Next/.test(t)) && /Touch the snow for Twin Pines/.test(fin.how), 'Again and Next; a first finish goes on to the next course: ' + JSON.stringify([fin.pills, fin.how]));
await page.screenshot({ path: `${SHOTS}/flow-finish.png` });

// 5. a tap on the scoreboard: the details; closing them leaves the finish as it was
const c = await page.locator('canvas.sl-canvas').boundingBox();
await page.mouse.click(c.x + fin.rect.x + fin.rect.w / 2, c.y + fin.rect.y + fin.rect.h / 2);
await page.waitForTimeout(500);
ok(await G(() => !!document.querySelector('.dialog .sl-finish')), 'a tap on the scoreboard opens the details');
await page.click('.dialog-x');
await page.waitForTimeout(400);

// 6. a touch on the snow: the next course
await page.mouse.click(c.x + 40, c.y + 140);
await page.waitForTimeout(600);
const next = await G(() => ({ course: window.slalom.game.course, ended: !!window.slalom.game.S.ended }));
ok(next.course === 10 && !next.ended, 'a touch on the snow goes on to the next course: ' + JSON.stringify(next));

ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
await browser.close();
process.exit(fail.length ? 1 : 0);
