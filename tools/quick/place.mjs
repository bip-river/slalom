// Places the hidden quick lines on one course (slalomquick.js): strips of faster snow where the
// hint line never goes, each one worth time to a rider who holds it. Candidates follow the
// fastest line where it runs well off the hint line, or run 3.5 units off the hint line; each
// must stay clear of trees, rocks, poles and the slope's edges, inside each gate it crosses.
// Each is scored by how much a rider that eases onto it (ride.mjs) gains on the fastest line;
// the best (at least 0.03 s each, 140 units apart, up to COUNT) are kept while the run stays
// clean, and all are dropped if together they gain nothing. Prints one line of JSON.
//   for c in $(seq 1 32); do node tools/quick/place.mjs $c; done | node tools/quick/merge.mjs
import * as M from '../../js/games/slalom.js';
import { LINES } from '../../js/games/slalomlines.js';
import { run } from './ride.mjs';
const TOP = +(process.env.TOP || 1.12), HALF = +(process.env.HALF || 1.3), COUNT = +(process.env.COUNT || 3), GAP = 140;
const c = +process.argv[2];
const h = run(c, null), L = run(c, LINES[c]);
const S = M.newCourse(c), first = S.gates[0].y - 25, last = S.gates.at(-1).y + 5;
const okAt = (x, y) => {
  if (x < M.EDGE + 1.5 || x > M.WIDE - M.EDGE - 1.5) return false;
  if (h.xs[y] == null || Math.abs(x - h.xs[y]) < HALF + 1.1) return false;
  for (const o of S.obs) if (Math.abs(o.y - y) < 7 && Math.hypot(o.x - x, o.y - y) < M.hitRadius(o) + M.SKIER + 0.6) return false;
  for (const g of S.gates) if (Math.abs(g.y - y) < 2.5 && g.w > 0) {
    if ([g.x - g.w / 2, g.x + g.w / 2].some(px => Math.abs(px - x) < 2.3)) return false;
    const ways = [g, g.alt, g.alt2].filter(Boolean);
    if (!ways.some(a => Math.abs(a.x - x) < a.w / 2)) return false;
  }
  return true;
};
const cands = [];
const add = (y0, xsOf, len, how) => {
  const xs = []; for (let i = 0; i < len; i++) { const x = xsOf(y0 + i); if (x == null || !okAt(x, y0 + i)) return; xs.push(Math.round(x * 10) / 10); }
  cands.push({ y0, y1: y0 + len - 1, xs, half: HALF, top: TOP, how });
};
for (let y0 = Math.ceil(first); y0 < last - 30; y0 += 6) {
  for (const len of [55, 40]) add(y0, y => L.xs[y], len, 'line');
  for (const d of [-3.5, 3.5]) add(y0, y => h.xs[y] != null && L.xs[y] != null ? (Math.abs(L.xs[y] - h.xs[y]) > 2.4 && Math.sign(L.xs[y] - h.xs[y]) === Math.sign(d) ? L.xs[y] : h.xs[y] + d) : null, 45, 'off');
}
for (const q of cands) { const r = run(c, LINES[c], [q], true); q.gain = r.clean ? +(L.time - r.time).toFixed(3) : -9; }
cands.sort((a, b) => b.gain - a.gain);
const pick = [];
for (const q of cands) {
  if (pick.length >= COUNT || q.gain < 0.03) break;
  if (pick.some(p => Math.abs(p.y0 - q.y0) < GAP)) continue;
  const r = run(c, LINES[c], [...pick, q], true); if (!r.clean) continue;
  pick.push(q);
}
pick.sort((a, b) => a.y0 - b.y0);
let all = run(c, LINES[c], pick, true);
if (!all.clean || all.time >= L.time - 0.02) { pick.length = 0; all = L; }
const hq = run(c, null, pick);
console.log(JSON.stringify({ c, name: M.courseName(c), line: L.time, withq: all.time, clean: all.clean, hintSame: hq.time === h.time, cands: cands.length, strips: pick.map(q => ({ y0: q.y0, y1: q.y1, xs: q.xs, how: q.how, gain: q.gain })) }));
