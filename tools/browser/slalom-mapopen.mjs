// The trail map's Open hill card (Jack, 2026-12-18): Scored | Free ride, Start at or the pace a
// Free ride climbs to, picked right on the card, and Go starts what was picked. Taps on the card
// only keep the pick: a run under way behind the map goes on as it was until GO. Since 2026-12-18 the
// card is the slope's own start card (TIDY.mapcard 'start'): a ✕ in its corner, GO, your next goal.
// Run with the app served on port 8080 (npm run serve).
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = fn => page.evaluate(fn);
const card = () => G(() => window.slalom.game.mapPick({ run: 'open', open: true, name: 'Open hill' }));
const tap = name => page.locator('.sl-mapstart [role=radio]', { hasText: name }).first().click();
const run = () => G(() => { const g = window.slalom.game; return { mode: g.mode, free: !!g.S.free, cap: g.S.cap || 0, from: g.S.from || 0, started: !!g.S.started, map: !!g.mapEl }; });

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
// Scored picked last, and a best deep enough for Start at
await G(() => { localStorage.setItem('slalom:opt:slalom:free', 'false'); localStorage.setItem('slalom:stats:slalom-open', JSON.stringify({ bestScore: 120, played: 4 })); });
await G(() => window.slalom.game.setRun('course', 1));
await page.waitForTimeout(300);

// 1. Free ride, climbing to Black, picked on the card
await G(() => window.slalom.game.pickRun());
await page.waitForTimeout(300);
await card();
await page.waitForTimeout(300);
const words = await G(() => document.querySelector('.sl-mapstart').innerText);
ok(/Scored/.test(words) && /Free ride/.test(words) && /Start from/i.test(words) && /Your goal/i.test(words), 'the map card offers Scored or Free ride, Start from and your next goal');
await page.screenshot({ path: `${SHOTS}/mapopen-scored.png` });
await tap('Free ride');
await page.waitForTimeout(200);
ok(/Gets harder until/i.test(await G(() => document.querySelector('.sl-mapstart').innerText)), 'Free ride shows the level it gets harder until');
await tap('Black');
await page.screenshot({ path: `${SHOTS}/mapopen-free.png` });
ok((await run()).mode === 'course', 'taps on the card leave the run behind the map alone');
await page.locator('.sl-mapstart .sl-go').click();
await page.waitForTimeout(500);
let r = await run();
ok(r.mode === 'open' && r.free && r.cap === 90 && r.started && !r.map, 'Go starts a Free ride climbing to Black: ' + JSON.stringify(r));

// 2. with that Free ride going, the card's Scored pick waits for Go (Close keeps the ride)
await G(() => window.slalom.game.pickRun());
await page.waitForTimeout(300);
await card();
await page.waitForTimeout(300);
await tap('Scored');
await tap('Blue');
await page.locator('.sl-mapstart-x').click();
await page.waitForTimeout(300);
r = await run();
ok(r.mode === 'open' && r.free, 'Close keeps the Free ride under way: ' + JSON.stringify(r));
await card();
await page.waitForTimeout(300);
ok(await G(() => /^Scored/.test(document.querySelector('.sl-mapstart .sl-modes [role=radio][aria-checked=true]').innerText.trim())), 'the card remembers Scored');
await page.locator('.sl-mapstart .sl-go').click();
await page.waitForTimeout(500);
r = await run();
ok(r.mode === 'open' && !r.free && r.from === 30 && r.started, 'Go starts a Scored run from Blue: ' + JSON.stringify(r));

console.log(errors.join('\n') || 'no errors');
const bad = fail.length || errors.length;
console.log(bad ? 'FAILED' : 'all good');
await browser.close();
process.exit(bad ? 1 : 0);
