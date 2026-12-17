// Finds, for each set course, the first natural-shape seed (NATURE, js/games/slalomnature.js) that
// the hint line skis clean: no miss, no fall, no flag touched. Prints SHAPE_SEEDS to paste in.
// node tools/nature/fit.mjs [course ...]
import * as M from '../../js/games/slalom.js';
// (clean: no miss, fall or flag touched, and slush never grabs, no pond sinks)
const ski = S => { S.bad = 0; for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); for (const e of M.step(S, 1 / 60)) if (e.grab || e.sink) S.bad++; } return S; };
const clean = S => !S.missed && !S.falls && !S.touched && !S.bad;
const want = process.argv.slice(2).map(Number);
const out = {};
for (let n = 1; n <= M.lastCourse(); n++) {
  if (want.length && !want.includes(n)) continue;
  M.SHAPE_SEEDS[n] = 0;
  let k = 0;
  for (; k < 60; k++) { M.SHAPE_SEEDS[n] = k; if (clean(ski(M.newCourse(n)))) break; }
  if (k) out[n] = k;
  if (k >= 60) console.error(`course ${n}: no clean seed in 60`);
  M.SHAPE_SEEDS[n] = k;
}
console.log(JSON.stringify(out));
