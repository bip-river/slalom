// Points (slalompoints.js, Jack's picks 2026-12-19): ski The Gully on the hint line and look for
// the chain words under the pause button (plain, no box), the points line on the finish board,
// the rows in the details; then the Open hill's clock shows points. Serve the repo on 8080 first.
process.env.FLOW = 'race';   // (points show on the full-screen slope, as the app is now)
const { launch, phone, BASE, SHOTS } = await import('./lib.mjs');
const browser = await launch();
const { page, errors } = await phone(browser, process.env.DARK ? { colorScheme: 'dark' } : {});
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); window.slalom.game.practiceAt = 0; window.slalom.game.setRun('course', 13); });
await page.waitForTimeout(400);
await page.evaluate(() => localStorage.setItem('slalom:flow:coached', 'true'));
const go = async () => { await page.mouse.move(195, 520); await page.mouse.down(); await page.mouse.move(200, 520); await page.mouse.up(); };
await go();
await page.evaluate(() => { const m = window.__m; window.__seen = []; window.__auto = setInterval(() => { const g = window.slalom.game, S = g.S; if (!S || S.ended || g.loop.held) return; m.steer(S, m.follow(S)); const t = document.querySelector('.sl-combo .slx-stack')?.innerText; if (t && !window.__seen.includes(t)) window.__seen.push(t); }, 8); });
await page.waitForFunction(() => document.querySelector('.sl-combo .slx-stack'), null, { timeout: 60000 });
await page.screenshot({ path: `${SHOTS}/points-chain${process.env.DARK ? '-dark' : ''}.png` });
const look = await page.evaluate(() => { const c = document.querySelector('.sl-combo'), s = getComputedStyle(c), r = c.getBoundingClientRect(), p = document.querySelector('.sl-pause').getBoundingClientRect(); return { bg: s.backgroundColor, top: r.top, pauseBottom: p.bottom, right: innerWidth - r.right }; });
ok(look.bg === 'rgba(0, 0, 0, 0)' && look.top >= look.pauseBottom && look.right < 40, 'the chain is plain words under the pause button: ' + JSON.stringify(look));
await page.waitForFunction(() => window.slalom.game.S.ended, null, { timeout: 90000 });
await page.waitForFunction(() => document.querySelector('.sl-hud.on.finish .sl-hud-pill'), null, { timeout: 30000 });
const seen = await page.evaluate(() => window.__seen);
ok(seen.some(t => /Bank/.test(t)) && seen.some(t => /×/.test(t)), 'banks chained with a multiplier: ' + JSON.stringify(seen.slice(0, 3)));
const fin = await page.evaluate(async () => (await import('./js/games/slalomflow.js')).RACE.fin.lines.map(l => l.text));
ok(fin.some(t => /^[\d,]+ POINTS/.test(t)), 'the finish board shows the points under the time: ' + JSON.stringify(fin));
await page.evaluate(() => window.slalom.game.finDetails && window.slalom.game.finDetails());
await page.waitForTimeout(500);
const rows = await page.evaluate(() => [...document.querySelectorAll('.sl-score .sl-sc-row, .sl-score .sl-sc-tot')].map(r => r.innerText.replace(/\s+/g, ' ')));
ok(rows.some(r => /^Gates/.test(r)) && rows.some(r => /^Points/.test(r)), 'the score screen: the points row by row: ' + JSON.stringify(rows));
await page.evaluate(() => window.slalom.game.closeScore());
for (const sc of await page.$$('.scrim')) await sc.evaluate(n => n.remove());
await page.evaluate(() => { clearInterval(window.__auto); localStorage.setItem('slalom:opt:slalom:free', 'false'); window.slalom.game.setRun('open'); });
await page.waitForTimeout(500);
await go();
await page.evaluate(() => { const m = window.__m; window.__auto = setInterval(() => { const g = window.slalom.game, S = g.S; if (!S || S.ended || g.loop.held) return; m.steer(S, m.follow(S)); }, 8); });
await page.waitForFunction(() => window.slalom.game.S.made >= 6, null, { timeout: 60000 });
const clock = await page.evaluate(() => ({ clock: document.querySelector('.sl-clock').innerText, pts: window.slalom.game.S.pts && window.slalom.game.S.pts.total, made: window.slalom.game.S.made }));
ok(clock.pts > 0 && clock.clock.replace(/,/g, '').startsWith(String(clock.pts)), 'the Open hill clock shows points: ' + JSON.stringify(clock));
await page.evaluate(() => clearInterval(window.__auto));
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
