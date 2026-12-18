// Finds "the fastest line" for each course: a better line than the game's own quick search
// (fastest(), which Diamond is set from), for the skill ceiling above Diamond (slalomline.js).
//
// A line is a policy, not a recording: a base thumb the game already has (the hint line, the
// string pulled tight, or one of the lazy still thumbs) plus one sideways nudge per gate. The
// game re-skis it in a moment (lineOf), so a line stays exact while the physics stay the same,
// and a test tells when a change to the hill has made one stale (it misses or falls). Then run:
//   node tools/line/find.mjs            (all courses, writes js/games/slalomlines.js)
//   node tools/line/find.mjs 13 18      (just these, merged into the file)
//   LINE_JSON=1 node tools/line/find.mjs 13   (prints the line, writes nothing: for running
//                                              courses side by side, then tools/line/merge.mjs)
// It tries each base, keeps the best two clean ones, and nudges gate by gate (coordinate
// descent, steps shrinking each pass) while the run stays clean and gets quicker.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as M from '../../js/games/slalom.js';
import { lineRun, LINE_BASES } from '../../js/games/slalomline.js';

const out = fileURLToPath(new URL('../../js/games/slalomlines.js', import.meta.url));
const want = process.argv.slice(2).map(Number).filter(Boolean);
const courses = want.length ? want : Array.from({ length: M.lastCourse() }, (_, i) => i + 1);
const PASSES = 4, STEPS = [-3, -1.6, -0.8, -0.35, 0.35, 0.8, 1.6, 3];
const round = v => Math.round(v * 100) / 100;

function find(c) {
  const S = M.newCourse(c), n = S.gates.length, time = p => { const r = lineRun({ mode: 'course', course: c }, p); return r.clean ? r.time : Infinity; };
  const seeds = LINE_BASES.map((b, i) => ({ b: i, off: Array(n).fill(0) })).map(p => ({ p, t: time(p) })).filter(q => q.t < Infinity).sort((a, b) => a.t - b.t).slice(0, 2);
  let best = null;
  for (const { p, t: t0 } of seeds) {
    let t = t0;
    for (let pass = 0; pass < PASSES; pass++) {
      const k = 1 / (1 + pass);
      for (let g = 0; g < n; g++) {
        for (const d of STEPS) {
          const old = p.off[g]; p.off[g] = round(old + d * k);
          const u = time(p); if (u < t - 1e-6) t = u; else p.off[g] = old;
        }
      }
    }
    if (!best || t < best.t) best = { p: { b: p.b, off: p.off.slice() }, t };
  }
  return best;
}

const lines = existsSync(out) ? (await import(out + '?' + Date.now())).LINES : {};
for (const c of courses) {
  const T = M.newCourse(c), f = M.fastest(T), d = M.medalTime(T, 4), r = find(c);
  if (!r) { console.log(c, 'no clean line'); continue; }
  // trailing zero nudges are dropped (the file stays short)
  const off = r.p.off.slice(); while (off.length && off[off.length - 1] === 0) off.pop();
  lines[c] = { b: r.p.b, off, t: round(r.t) };
  console.log(String(c).padStart(2), M.courseName(c).padEnd(16), 'diamond', d.toFixed(2), 'game fastest', f.toFixed(2), 'line', r.t.toFixed(2), `(${(d - r.t).toFixed(2)} s under Diamond)`);
}
if (process.env.LINE_JSON) { for (const c of courses) if (lines[c]) console.log('JSON ' + c + ' ' + JSON.stringify(lines[c])); process.exit(0); }
const body = Object.keys(lines).sort((a, b) => a - b).map(k => `  ${k}: ${JSON.stringify(lines[k])},`).join('\n');
writeFileSync(out, `// The fastest line found for each course (tools/line/find.mjs writes this file; see slalomline.js).
// b: the base thumb (LINE_BASES), off: a sideways nudge per gate, t: its time when found (the
// game re-skis it; t is only for the test that tells when a line has gone stale).
export const LINES = {
${body}
};
`);
