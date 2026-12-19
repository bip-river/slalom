// Slalom with no cards (FLOW, Jack's picks 2026-12-18): no start card (the name on the start
// banner, the goal on a board, a touch on the snow starts), a trail-sign cue that slows the run the
// first time, the finish scoreboard, pills, a tap on the board for details; a touch on the snow
// after the finish does nothing (Jack, 2026-12-18). Run with the app served on port 8080.
process.env.FLOW = 'race';
const { launch, phone, BASE, SHOTS } = await import('./lib.mjs');
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = (fn, a) => page.evaluate(fn, a);

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
// (Jack, 2026-12-19, 1a: the app's name pressed into the snow as it opens, no button)
ok(await G(() => !!(window.slalom.game.title && window.slalom.game.titleOf(window.slalom.game.S))), 'the name on the snow as the app opens');
await G(() => { for (let n = 1; n <= 12; n++) localStorage.setItem('slalom:stats:slalom-c' + n, JSON.stringify({ medal: 1 })); window.slalom.game.setRun('course', 9); });
await page.waitForTimeout(500);

// 1. no start card: the name on the banner, the goal on the board, one line on what to do
const start = await G(async () => {
  const F = await import('/js/games/slalomflow.js'), g = window.slalom.game, b = document.querySelector('.rt-banner');
  return { card: !!(b && !b.hidden), hud: document.querySelector('.sl-hud.on.start')?.innerText || '', name: F.RACE.start && F.RACE.start.name, lines: F.RACE.start && F.RACE.start.lines, held: g.loop.held };
});
ok(!start.card && start.held, 'no start card, the run waits: ' + JSON.stringify(start));
ok(await G(() => !window.slalom.game.title), 'the name on the snow shows only on the first run after the app opens');
ok(start.name === 'Frozen Lake' && start.lines.length >= 1 && !/Touch the snow/.test(start.hud), 'the name on the banner, the goal on the board, no words on what to do');
await page.screenshot({ path: `${SHOTS}/flow-start.png` });

// 2. a swipe on the snow starts it and steers at once (no lift and touch again)
await G(async () => {
  const K = await import('/js/games/slalomski.js'), g = window.slalom.game, tick = g.tick.bind(g);
  g.tick = dt => { if (g.S && g.S.started && !g.S.ended) K.steer(g.S, K.follow(g.S)); return tick(dt); };
});
await page.mouse.move(195, 520); await page.mouse.down();
for (let i = 1; i <= 10; i++) { await page.mouse.move(195 + i * 5, 520); await page.waitForTimeout(25); }
const sw = await G(() => ({ held: window.slalom.game.loop.held, drag: !!window.slalom.game.drag }));
await page.mouse.up();
ok(!sw.held && sw.drag, 'one swipe starts the run and steers: ' + JSON.stringify(sw));

// 3. the ice's sign, and the run slowed the first time
// (the sign sits on the snow by the thing it's about, or under the clock on the old look)
await page.waitForFunction(() => document.querySelector('.sl-hud-cue.on, .sl-pin.sign'), null, { timeout: 30000 }).catch(() => {});
const cue = await G(() => ({ text: document.querySelector('.sl-pin.sign, .sl-hud-cue.on')?.textContent || '', slow: !!window.slalom.game.slowT, taught: localStorage.getItem('slalom:flow:taught') }));
ok(/^Ice: /.test(cue.text) && cue.slow, 'a trail sign before the ice, the run slowed: ' + JSON.stringify(cue));
await page.screenshot({ path: `${SHOTS}/flow-cue.png` });

// 3b. full screen (Jack, 2026-12-19): no bars, a see-through pause button, a clock while you ski,
// small notes under it; pause opens the menu in tiers (no How to play or Strategy); Resume leaves
// the thumb on the slope, and a touch goes on
await page.waitForTimeout(400);
// (a note waits while a sign is up, then shows under the clock)
await G(() => window.slalom.game.say('Bonus gate!'));
await page.waitForFunction(() => document.querySelector('.sl-ping'), null, { timeout: 8000 }).catch(() => {});
const full = await G(() => {
  const vis = s => { const n = document.querySelector(s); return !!n && !n.hidden && getComputedStyle(n).display !== 'none'; };
  return { bar: vis('.bar'), status: vis('.status'), tools: vis('.tools'), pause: vis('.sl-pause'), clock: vis('.sl-clock') ? document.querySelector('.sl-clock').textContent : null, note: document.querySelector('.sl-ping')?.textContent };
});
ok(!full.bar && !full.status && !full.tools && full.pause && /^\d+:\d\d\.\d$/.test(full.clock) && full.note === 'Bonus gate!', 'the whole screen is the slope: a pause button, a clock, a note (after the sign): ' + JSON.stringify(full));
await page.screenshot({ path: `${SHOTS}/flow-full.png` });
await page.click('.sl-pause');
await page.waitForTimeout(400);
const menu = await G(() => ({
  top: [...document.querySelectorAll('.menu-hand .menu-act > span')].map(n => n.textContent),
  rows: [...document.querySelectorAll('.menu-wides .menu-name')].map(n => n.textContent),
  more: !!document.querySelector('.menu-more-head'), held: window.slalom.game.loop.held,
}));
ok(menu.held && menu.top[0] === 'Resume' && menu.top.includes('Courses') && !menu.top.includes('Hint') && menu.more && !menu.rows.concat(menu.top).some(t => /How to play|Strategy/.test(t)) && menu.rows.includes('Settings') && menu.rows.filter(t => t === 'Music').length === 1, 'pause opens the menu in tiers (no Hint, no music picker): ' + JSON.stringify(menu));
await page.screenshot({ path: `${SHOTS}/flow-menu.png` });
// Settings, from the menu: Play, Look and feel, Your progress; no Music or Sounds (they're in the menu)
await page.locator('.menu-wide >> text=Settings').click();
await page.waitForTimeout(400);
const set = await G(() => ({ groups: [...document.querySelectorAll('.set .set-label')].map(n => n.textContent), rows: [...document.querySelectorAll('.set .set-what')].map(n => n.firstChild.textContent) }));
ok(!set.rows.includes('Music') && !set.rows.includes('Sounds') && set.rows.includes('Game speed') && set.rows.includes('Backup'), 'Settings without Music and Sounds, grouped: ' + JSON.stringify(set));
await page.screenshot({ path: `${SHOTS}/flow-settings.png` });
await G(() => document.querySelector('#overlay').replaceChildren());
await page.waitForTimeout(200);
await page.click('.sl-pause');
await page.waitForTimeout(400);
await page.click('.menu-act.primary');
await page.waitForTimeout(400);
const res = await G(() => ({ held: window.slalom.game.loop.held, thumb: !!document.querySelector('.sl-hud.on .sl-coach'), banner: !!document.querySelector('.rt-banner:not([hidden])') }));
ok(res.held && !res.thumb && !res.banner, 'Resume: no card and nothing over the slope (the thumb is for the first run only): ' + JSON.stringify(res));
await page.mouse.move(195, 520); await page.mouse.down(); await page.mouse.move(200, 520); await page.mouse.up();
ok(await G(() => !window.slalom.game.loop.held), 'a touch goes on');

// 4. the finish: no card, the scoreboard, pills
await page.waitForFunction(() => document.querySelector('.sl-hud.on.finish .sl-hud-pill'), null, { timeout: 60000 });
await page.waitForTimeout(800);
const fin = await G(async () => {
  const F = await import('/js/games/slalomflow.js');
  return { dialog: !!document.querySelector('.dialog'), lines: F.RACE.fin.lines.map(l => l.text), rect: F.RACE.fin.rect, pills: [...document.querySelectorAll('.sl-hud-pill')].map(b => b.textContent), how: document.querySelector('.sl-hud-how')?.textContent };
});
// (POINTS, Jack's picks 2026-12-19: the run's points sit on one line under the time)
const tl = fin.lines.filter(t => !/ POINTS( · BEST)?$/.test(t));
ok(!fin.dialog && tl.length <= 2 && fin.lines.length <= 3 && /^\d+:\d\d\.\d\d$/.test(tl[tl.length - 1]) && fin.rect, 'no finish card; the scoreboard: the news, the time and the points, nothing more: ' + JSON.stringify(fin.lines));
ok(fin.pills.some(t => /Again/.test(t)) && fin.pills.some(t => /Next/.test(t)) && !fin.how, 'Again and Next, no words on what to do: ' + JSON.stringify([fin.pills, fin.how]));
await page.screenshot({ path: `${SHOTS}/flow-finish.png` });

// 5. a tap on the scoreboard: the details; closing them leaves the finish as it was
const c = await page.locator('canvas.sl-canvas').boundingBox();
await page.mouse.click(c.x + fin.rect.x + fin.rect.w / 2, c.y + fin.rect.y + fin.rect.h / 2);
await page.waitForTimeout(500);
ok(await G(() => !!document.querySelector('.sl-score.on')), 'a tap on the scoreboard opens the score screen');
// (Jack, 2026-12-19, 2b 3c: "a simple score screen": what earned points, then the time and the
// points; nothing that repeats the slope, whose pills stay on top of it)
const det = await G(() => ({ title: document.querySelector('.sl-score h2')?.textContent, rows: [...document.querySelectorAll('.sl-score .sl-sc-row .sl-sc-lab')].map(n => n.firstChild.textContent), tots: [...document.querySelectorAll('.sl-score .sl-sc-tot .sl-sc-lab')].map(n => n.firstChild.textContent), buttons: document.querySelectorAll('.sl-score button').length }));
const pillTop = await G(() => { const p = document.querySelector('.sl-hud-pill'), r = p.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.sl-hud-pill') === p; });
ok(det.title === 'Frozen Lake' && det.rows.includes('Gates') && det.tots.join() === 'Time,Points' && !det.buttons && pillTop, 'the score screen: the course, rows, the time and the points, the pills on top: ' + JSON.stringify(det));
await page.screenshot({ path: `${SHOTS}/flow-score.png` });
await page.mouse.click(c.x + 195, c.y + 200);
await page.waitForTimeout(400);
ok(await G(() => !document.querySelector('.sl-score.on')), 'a touch closes it');

// 6. a touch on the snow does nothing; the Next pill goes on
await page.mouse.click(c.x + 40, c.y + 140);
await page.waitForTimeout(600);
const stay = await G(() => ({ course: window.slalom.game.course, ended: !!window.slalom.game.S.ended }));
ok(stay.course === 9 && stay.ended, 'a touch on the snow after the finish does nothing: ' + JSON.stringify(stay));
await page.click('.sl-hud-pill.primary');
await page.waitForTimeout(600);
const next = await G(() => ({ course: window.slalom.game.course, ended: !!window.slalom.game.S.ended }));
ok(next.course === 10 && !next.ended, 'the red Next pill goes on to the next course: ' + JSON.stringify(next));

ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
await browser.close();
process.exit(fail.length ? 1 : 0);
