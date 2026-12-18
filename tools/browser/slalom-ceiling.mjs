// The skill ceiling on the finish card (slalomline.js): ski Giant Slalom once along the hint
// line, give the course its Diamond and a kept best that was 2 s quicker in the third stretch,
// ski it again, and look at the card: the fastest line's rung above Diamond, how close you came,
// and where the time went (the third stretch ringed, a tap on it starting Practice there).
// Serve the repo on 8080 first. Screenshots in $SHOTS.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser, process.env.DARK ? { colorScheme: 'dark' } : {});
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
await page.evaluate(async () => { window.__m = await import('./js/games/slalom.js'); window.__st = await import('./js/core/store.js'); });
const tapGo = async () => { const b = page.locator('.rt-banner:not([hidden])'); if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {}); };
const auto = wob => page.evaluate(wob => { const m = window.__m; clearInterval(window.__auto); window.__auto = setInterval(() => { const g = window.slalom.game, S = g.S; if (!S || S.ended || g.loop.held) return; const e = m.stretchEdges(S); const bad = wob && S.y > e[2] && S.y < e[3]; m.steer(S, m.follow(S) + (bad ? Math.sin(S.time * 9) * 2.2 : 0)); }, 8); }, wob);
const finished = () => page.waitForFunction(() => { const g = window.slalom.game; return g.S.ended && document.querySelector('.scrim .sl-finish'); }, null, { timeout: 120000 });
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };

await page.evaluate(() => { window.slalom.game.practiceAt = 0; window.slalom.game.setRun('course', 5); });
await page.waitForTimeout(400); await tapGo(); await auto(false); await finished();
ok(!(await page.locator('.sl-splits').count()), 'first run: no stretches yet (nothing to hold it against)');
await page.evaluate(() => {
  const { stats, store } = window.__st, m = window.__m, k = m.courseKey(5), s = stats.get(k); s.medal = 4; stats.put(k, s);
  const S = m.newCourse(5), g = m.lineOf(S), st = m.stretchTimes(S, g); st[2] -= 2;
  store.set(m.ghostKeyOf(S), { time: g.time - 2, day: 0, st, x: g.x, y: g.y });
});
await page.locator('.scrim button', { hasText: /^Retry$/ }).first().click();
await page.waitForTimeout(300); await tapGo(); await auto(false); await finished();
await page.waitForTimeout(1800);
ok(await page.locator('.sl-splits .sl-sp-part').count() === 4, 'second run: four stretches');
ok(await page.locator('.sl-sp-part.worst').count() === 1, 'one stretch ringed');
ok(/off the fastest line/.test(await page.locator('.sl-close').innerText().catch(() => '')), 'how close you came');
ok(/Fastest line/.test(await page.locator('.sl-ladder').innerText()), 'the fastest line on the ladder');
await page.screenshot({ path: `${SHOTS}/ceiling-card${process.env.DARK ? '-dark' : ''}.png` });
const worst = await page.locator('.sl-sp-part.worst').evaluate(n => [...n.parentNode.children].indexOf(n));
ok(worst === 2, `the third stretch lost most (got ${worst + 1})`);
await page.locator('.sl-sp-part.worst').click();
await page.waitForTimeout(600);
ok(await page.evaluate(() => window.slalom.game.S.practice > 1), 'a tap on it starts Practice there');
await page.evaluate(() => clearInterval(window.__auto));
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
