// Fits PITCH_SEEDS (js/games/slalomreal.js): skis the hint line down each course with REAL on and
// reports whether it runs clean (no miss, fall, brushed flag, short landing, slush grab or sink).
// A course that doesn't gets the first seed offset that does.
//   node tools/real/fit.mjs            check every course
//   node tools/real/fit.mjs 9 24       fit these courses
import * as M from '../../js/games/slalom.js';
import * as R from '../../js/games/slalomreal.js';
R.resetReal(R.REAL_READ);
const clean = n => {
  const S = M.newCourse(n); let bad = 0;
  while (!S.ended && S.time < 300) { M.steer(S, M.follow(S)); for (const e of M.step(S, 1 / 60)) if (e.grab || e.sink) bad++; }
  return !bad && !(S.missed || S.falls || S.touched || (S.landings || []).some(l => l.how !== 'in'));
};
const want = process.argv.slice(2).map(Number);
if (!want.length) {
  const bad = [];
  for (let n = 1; n <= M.lastCourse(); n++) if (!clean(n)) bad.push(n);
  console.log(bad.length ? 'not clean: ' + bad.join(', ') : 'all clean');
} else for (const n of want) {
  let got = null;
  for (let k = 0; k < 20; k++) { R.PITCH_SEEDS[n] = k; if (clean(n)) { got = k; break; } }
  console.log(n, got);
  R.PITCH_SEEDS[n] = got || 0;
}
