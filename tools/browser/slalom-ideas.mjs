// Slalom's 24 course ideas in the browser at phone size: each course is skied along the
// hint line for a few seconds and pictured, with no errors.
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
const G = f => page.evaluate(f);
await page.goto(BASE + '#/slalom'); await page.waitForFunction(() => window.arcade.game && window.arcade.game.S);
await G(async () => { window.__m = await import('./js/games/slalom.js'); });
const banners = [];
for (let n = 1; n <= 24; n++) {
  await page.evaluate(n => window.arcade.game.setRun('course', n), n);
  await page.waitForTimeout(150);
  banners.push(n + ': ' + await G(() => document.querySelector('.rt-banner').textContent));
  await page.locator('.rt-banner').click();
  await page.evaluate(() => { const m = window.__m; window.__auto = setInterval(() => { const g = window.arcade.game; if (g.S && !g.S.ended && !g.loop.held) m.steer(g.S, m.follow(g.S)); }, 8); });
  await page.waitForTimeout(n === 9 || n === 13 ? 7000 : 4500);
  await page.screenshot({ path: `${SHOTS}/idea-c${n}.png` });
  await page.evaluate(() => clearInterval(window.__auto));
}
console.log(banners.join('\n'));
console.log(errors.join('\n') || 'no errors');
await browser.close();
process.exit(errors.length ? 1 : 0);
