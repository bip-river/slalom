// Hints without lifting your thumb (Jack, 2026-12-18), in the browser at phone size: the line shows
// through the first gates at the start, Hint holds the run and puts its words on the card, a tap on
// the snow goes on, a missed gate brings the line back by itself, and Settings has Hint line.
// Run with the app served on port 8080 (npm run serve).
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = (fn, a) => page.evaluate(fn, a);

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
await G(() => { localStorage.removeItem('slalom:opt:slalom:hint'); window.slalom.game.setRun('course', 5); });
await page.waitForTimeout(400);
ok(await G(() => { const g = window.slalom.game; return g.lineTo > 0 && !!g.hintPath; }), 'the line shows through the first gates on the start card');
await page.screenshot({ path: `${SHOTS}/hints-card.png` });
// go
await page.locator('.sl-go, .rt-banner').first().click();
await page.waitForTimeout(1500);
ok(await G(() => !window.slalom.game.loop.held), 'the run is going');
await page.locator('.tool[data-tool="hint"]').click();
await page.waitForTimeout(300);
const card = await G(() => { const g = window.slalom.game; return { held: g.loop.held, head: document.querySelector('.rt-banner') && document.querySelector('.rt-banner').innerText }; });
ok(card.held, 'Hint holds the run');
ok(/hint/i.test(card.head || '') && (card.head || '').length > 30, 'the card says Hint, with its words');
await page.screenshot({ path: `${SHOTS}/hints-held.png` });
ok(await G(() => !document.querySelector('.toast')), 'no toast while the card shows the words');
// tap the snow to go on
const box = await page.locator('.sl-canvas').boundingBox();
await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7);
await page.waitForTimeout(400);
ok(await G(() => !window.slalom.game.loop.held && !window.slalom.game.hintSay), 'a tap on the snow goes on');
// a missed gate: line comes back by itself (steer hard to the far side and hold)
await G(() => { const g = window.slalom.game; g.lineTo = 0; g.hintPath = null; });
const missed = await page.evaluate(async () => {
  const g = window.slalom.game, S = g.S;
  const t0 = performance.now();
  while (performance.now() - t0 < 9000) {
    const nx = S.gates[S.next]; if (!nx) break;
    S.tx = nx.x < 50 ? 95 : 5;
    await new Promise(r => setTimeout(r, 50));
    if (S.gates.some(q => q.state === 2) && g.lineTo > 0) return true;
  }
  return false;
});
ok(missed, 'after a missed gate the line comes back by itself');
// Settings has Hint line
await G(() => window.slalom.game.loop.hold());
await page.click('#btn-settings');
await page.waitForTimeout(300);
ok(await G(() => /Hint line/.test(document.querySelector('#overlay').innerText) && document.querySelectorAll('.set-hint [role=radio]').length === 3), 'Settings > Play has Hint line: Off, After a slip, Always');
await page.locator('.set-hint [role=radio] >> text=Always').click();
ok(await G(() => JSON.parse(localStorage.getItem('slalom:opt:slalom:hint')) === 'always'), 'picking Always keeps it');
await page.screenshot({ path: `${SHOTS}/hints-settings.png`, fullPage: true });
await G(() => localStorage.removeItem('slalom:opt:slalom:hint'));
ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
if (fail.length) { console.log(`${fail.length} failed`); process.exit(1); }
