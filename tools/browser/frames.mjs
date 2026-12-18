// Looks the same: draws fixed frames of every course (its start, a third down, two thirds down)
// with the snow's random sparkle seeded, and compares each picture's fingerprint with
// tools/golden/frames.json. A cleanup that only removes unused drawing code changes none.
//   node tools/browser/frames.mjs            compare (exit 1 on any change)
//   node tools/browser/frames.mjs --write    record again (only when the look is MEANT to change)
//   node tools/browser/frames.mjs --png DIR  also save every frame as a PNG, to look at a change
// Needs the app served on port 8080 (npm run serve), like the other browser checks.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { launch, phone, BASE } from './lib.mjs';
const args = process.argv.slice(2);
const write = args.includes('--write');
const pngDir = args.includes('--png') ? args[args.indexOf('--png') + 1] : null;
const file = new URL('../golden/frames.json', import.meta.url);
const browser = await launch();
const { ctx, page, errors } = await phone(browser);
// one fixed stream of "random" numbers, restarted before every frame
await ctx.addInitScript(() => {
  let s = 1;
  Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__seed = n => { s = n | 0; };
  // and a clock that ticks 1 ms each time it is read: big pictures are painted in bands, more or
  // fewer by how long the first band took, and the seams fall a pixel apart from load to load
  let ms = 0; performance.now = () => (ms += 1);
});
await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S);
const shots = await page.evaluate(async () => {
  const M = await import('./js/games/slalom.js'), A = await import('./js/games/slalomart.js'), L = await import('./js/games/slalomlife.js');
  // the falling snow moves by the clock on the wall between two drawings, so it is left out
  L.FALLING.on = false;
  const W = 390, H = 524, dpr = 2;
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d', { willReadFrequently: true }), view = { w: W, h: H, dpr, unit: W / M.WIDE };
  const runs = [];
  for (let n = 1; n <= M.lastCourse(); n++) runs.push([`course ${n}`, () => M.newCourse(n)]);
  runs.push(['daily 20261219', () => M.newDaily(20261219)], ['daily 20261220', () => M.newDaily(20261220)], ['open 11 from 90', () => M.newRun('open', 0, 11, { from: 90 })]);
  // two remixes (mirrored, other light), so their look is held too
  runs.push(['remix 7', () => M.newCourse(7, true)], ['remix 22', () => M.newCourse(22, true)]);
  const fnv = data => { let h = 0x811c9dc5; for (let i = 0; i < data.length; i += 4) { h ^= data[i] | (data[i + 1] << 8) | (data[i + 2] << 16); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const out = {}, png = {};
  let k = 0;
  for (const [name, make] of runs) {
    // the run itself is seeded too (the skier's life, the animals and the snow draw "random"
    // numbers as she skis, and how many the app drew before this differs from load to load)
    window.__seed(1000 + k++);
    const S = make(), end = S.finish || 400;
    for (const at of [0.02, 0.33, 0.66]) {
      while (!S.ended && S.y < end * at) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
      const trail = [];
      window.__seed(7);
      // twice: the first frame may paint water and snow into caches the second one reuses
      A.drawScene(g, view, S, { x: S.x, y: S.y, trail });
      window.__seed(7);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      A.drawScene(g, view, S, { x: S.x, y: S.y, trail });
      const key = `${name} @${at}`;
      out[key] = fnv(g.getImageData(0, 0, c.width, c.height).data);
      png[key] = c.toDataURL('image/png');
    }
  }
  return { out, png };
});
let fail = errors.length > 0;
if (pngDir) {
  mkdirSync(pngDir, { recursive: true });
  for (const [k, url] of Object.entries(shots.png)) writeFileSync(`${pngDir}/${k.replace(/[^\w.@-]+/g, '_')}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
if (write) {
  writeFileSync(file, JSON.stringify(shots.out, null, 1) + '\n');
  console.log(`recorded ${Object.keys(shots.out).length} frames`);
} else {
  const want = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const keys = new Set([...Object.keys(want), ...Object.keys(shots.out)]);
  const diff = [...keys].filter(k => want[k] !== shots.out[k]);
  console.log(`${Object.keys(shots.out).length} frames, ${diff.length} changed`);
  for (const k of diff) console.log('  changed:', k);
  if (diff.length) fail = true;
}
console.log(errors.length ? errors.join('\n') : 'no console errors');
console.log(fail ? 'FAILED' : 'all good');
await browser.close();
process.exit(fail ? 1 : 0);
