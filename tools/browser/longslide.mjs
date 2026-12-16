// A run steered by one long slide of the thumb is one touch. The music must not take that
// for a player who has gone away: 26 seconds into a Slalom run with the thumb held down,
// the sound is still running. (It used to pause at 20 seconds, around gate 20.)
import { launch, phone, BASE } from './lib.mjs';
const browser = await launch();
const { page, errors } = await phone(browser);
await page.goto(BASE + '#/slalom');
await page.waitForFunction(() => window.slalom.game && window.slalom.game.S);
await page.evaluate(() => window.slalom.game.setRun('open'));
const box = await page.locator('.sl-wrap').boundingBox();
await page.locator('.rt-banner').click();
await page.mouse.move(box.x + 195, box.y + 400);
await page.mouse.down();
const read = () => page.evaluate(async () => {
  const { sound } = await import('./js/core/sound.js');
  return { state: sound.state, playing: !!window.slalom.music.playing, gates: window.slalom.game.S.made, ended: window.slalom.game.S.ended };
});
await page.evaluate(async () => {
  const m = await import('./js/games/slalom.js');
  const g = window.slalom.game;
  setInterval(() => { if (!g.S.ended) m.steer(g.S, m.follow(g.S)); }, 8);
});
await page.waitForTimeout(3000);
const early = await read();
await page.waitForTimeout(23000);
const late = await read();
console.log('after 3 s', JSON.stringify(early), '| after 26 s', JSON.stringify(late));
const good = early.playing && early.state === 'running' && late.state === 'running' && !late.ended && late.gates >= 12;
console.log(errors.length ? errors.join('\n') : 'no console errors');
console.log(good ? 'all good' : 'FAILED: the sound stopped during a run');
await browser.close();
process.exit(good && !errors.length ? 0 : 1);
