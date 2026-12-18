// A skill ceiling far above Diamond (Jack, 2026-12-18: "skill ceiling far above me", thread
// "Raise Slalom's skill ceiling"). Diamond is set from the fastest line the game's own quick
// search finds (fastest() in slalomscore.js), and on most Black and Double black courses that
// search does no better than the hint line; a deeper search found clean runs 0.2 to 1.25 s
// quicker. Once a player holds Diamond the game had nothing left to show them but their own
// best. Three pieces, each behind its own dial so the options page can switch them:
//
//   LINE   the fastest line: a deeper search's line for every course (tools/line/find.mjs ->
//          slalomlines.js), a time above Diamond and a ghost to race. It shows only once a
//          course's Diamond is won (show), so a new player never meets it.
//   SPLITS where the time went: the finish card cuts the run into stretches, each faster or
//          slower than your best run there; "best possible" adds up your best stretches; a tap
//          on the stretch that lost most starts Practice there.
//   CLOSE  how close you came: after Diamond, how far off the fastest line, in % or seconds.
//
// Rules only here (no drawing); slalom.js puts them on the card, slalomcards.js draws the bar.
// CEILING_V1 is the game as through 0.32.0: none of it.
import { clamp } from '../core/util.js';
import { store } from '../core/store.js';
import { newCourse, lastCourse, PENALTY } from './slalomhill.js';
import { follow, steer, step, total } from './slalomski.js';
import { STILLS, GHOST_STEP, stillAim, ghostTimeAt, fastest } from './slalomscore.js';
import { job, need } from './slalomwork.js';
import { LINES } from './slalomlines.js';
import { QLINE, rideAim, stripsOf } from './slalomquick.js';

// name: what the line is called; show: from which medal it appears on that course ('diamond',
// 'gold' or 'always'); beat: 'outright' (your time under it) or 'within' (within `within` of it,
// a share: .005 = half a percent); pace: Medal pace races it once Diamond is won.
export const LINE = { on: true, name: 'Fastest line', show: 'diamond', beat: 'outright', within: 0.005, pace: true };
// count: stretches (4 matches the gap chips at a quarter, half and three quarters); vs: what each
// stretch is held against ('best' your best run, 'line' the fastest line); sum: show "best
// possible"; tap: the slowest stretch opens Practice there.
export const SPLITS = { on: true, count: 4, vs: 'best', sum: true, tap: true };
// from: 'diamond' | 'gold' | 'always'; unit: '%' | 's'.
export const CLOSE = { on: true, from: 'diamond', unit: '%' };
export const CEILING_V1 = { line: { on: false }, splits: { on: false }, close: { on: false } };
export const CEILING_READ = { line: { ...LINE }, splits: { ...SPLITS }, close: { ...CLOSE } };
export const setCeiling = o => { if (o.line) Object.assign(LINE, o.line); if (o.splits) Object.assign(SPLITS, o.splits); if (o.close) Object.assign(CLOSE, o.close); };

// ---------- the fastest line ----------
// The thumbs a line can start from: the hint line, the string pulled tight, the still thumbs.
export const LINE_BASES = ['line', 'tight', ...STILLS.map((_, i) => i)];
const fresh = S => newCourse(S.course);
// Skis policy p ({ b: base, off: [nudge per gate] }) down course S.course. keep: record the run
// as a ghost tape (x, y every GHOST_STEP). Returns { time, clean, x, y }.
export function lineRun(S, p, keep = false, quick = QLINE.on && QLINE.line) {
  const T = fresh(S), base = LINE_BASES[p.b] ?? 'line', off = p.off || [], xs = [], ys = [];
  T.noDodge = true;
  // (hidden quick lines: the fastest line rides them once they are on: QLINE)
  if (quick) { T.quick = stripsOf(S.course); if (!T.quick.length) delete T.quick; }
  if (base === 'tight') T.tight = true;
  else if (base !== 'line') T.stillHow = STILLS[base];
  for (let i = 0; i < 60 * 300 && !T.ended; i++) {
    if (keep && i % Math.round(GHOST_STEP * 60) === 0) { xs.push(Math.round(T.x * 10) / 10); ys.push(Math.round(T.y * 10) / 10); }
    const tx = base === 'line' || base === 'tight' ? follow(T) : stillAim(T);
    steer(T, rideAim(T, tx + (off[T.next] || 0)));
    step(T, 1 / 60);
  }
  if (keep) { xs.push(Math.round(T.x * 10) / 10); ys.push(Math.round(T.y * 10) / 10); }
  return { time: total(T), clean: !!(T.ended && !T.missed && !T.falls), x: xs, y: ys };
}
// The course's fastest line as a ghost { time, x, y, line: true }, or null (no line for it, or
// it no longer skis clean: then the test says to run tools/line/find.mjs again). Found once,
// between frames when warmed (warmLine), at once when asked for sooner.
const lines = new Map();
const lineKey = S => 'line:' + S.course + JSON.stringify(LINES[S.course] || null) + (QLINE.on && QLINE.line ? JSON.stringify([QLINE.top, QLINE.half, QLINE.count, QLINE.look]) : '');
function* lineSteps(S) {
  const key = lineKey(S);
  if (lines.has(key)) return lines.get(key);
  yield;
  const p = LINES[S.course];
  let g = null;
  if (p && S.mode === 'course') {
    // (riding the quick lines, if that skis clean and quicker; else the line as found)
    let r = lineRun(S, p, true, false);
    if (QLINE.on && QLINE.line) { const q = lineRun(S, p, true, true); if (q.clean && q.time < r.time) r = q; }
    if (r.clean) g = { time: r.time, x: r.x, y: r.y, line: true };
  }
  lines.set(key, g);
  return g;
}
export function lineOf(S) {
  if (!S || S.mode !== 'course' || S.remix) return null;   // (a remix has no fastest line: its lines are the course's)
  const key = lineKey(S);
  if (!lines.has(key)) { need(key); if (!lines.has(key)) { const it = lineSteps(S); let r; do r = it.next(); while (!r.done); } }
  return lines.get(key);
}
export function warmLine(S, pri = 2e7) {
  if (!S || S.mode !== 'course' || S.remix || !(S.course >= 1 && S.course <= lastCourse())) return;
  const key = lineKey(S);
  if (!lines.has(key)) job(key, () => lineSteps({ mode: 'course', course: S.course }), pri);
}
// The fastest line's time: the deeper search's, or the game's own fastest if that is quicker.
export const lineTime = S => { const g = lineOf(S); const f = fastest(S); return Math.round(Math.min(g ? g.time : Infinity, f) * 100) / 100; };
// Whether the line shows on this course yet (have: the medal held there).
export const lineShows = (S, have) => LINE.on && S && S.mode === 'course' && !S.practice && !S.remix && (LINE.show === 'always' || have >= (LINE.show === 'gold' ? 3 : 4));
// Whether a time beats it: a clean run at full game speed, under it (or within LINE.within).
export const beatsLine = (S, t) => !S.missed && !S.falls && !(S.assist && S.assist < 1) && t <= lineTime(S) * (LINE.beat === 'within' ? 1 + LINE.within : 1) + 1e-9;
// Kept: whether you have beaten it on a course (store key per course and layout).
const beatKey = S => 'slalom:line:c' + S.course;
export const lineBeaten = S => !!store.get(beatKey(S), false);
export const markBeaten = S => store.set(beatKey(S), true);

// ---------- where the time went ----------
// The stretch edges: a run's way down cut at gates, `count` stretches (the last ends at the
// finish). Returns down-the-hill distances, the first 0 and the last the finish.
export function stretchEdges(S, count = SPLITS.count) {
  const n = S.gates.length, ys = [0];
  for (let i = 1; i < count; i++) { const g = S.gates[clamp(Math.round(n * i / count) - 1, 0, n - 1)]; ys.push(g.y + 0.5); }
  ys.push(S.finish);
  return ys;
}
// The first gate (1 = top) a stretch starts at, for Practice (a gate before it, to line up).
export const stretchGate = (S, i, count = SPLITS.count) => (i === 0 ? 1 : clamp(Math.round(S.gates.length * i / count), 1, S.gates.length));
// Seconds a tape took over each stretch (null where it never got there).
// (a tape stops at the finish line, so its last place can fall just short of it: then the
// finish is when the tape ends)
export function stretchTimes(S, tape, count = SPLITS.count, end = null) {
  const e = stretchEdges(S, count), at = e.map((y, i) => (i === 0 ? 0 : ghostTimeAt(tape, y)));
  if (end != null && at[count - 1] != null) at[count] = Math.max(at[count - 1], end);   // a finished run's own clock
  if (at[count] == null && tape && tape.x && tape.x.length > 1 && at[count - 1] != null) at[count] = Math.max(at[count - 1], (tape.x.length - 1) * GHOST_STEP);
  return at.slice(1).map((t, i) => (t == null || at[i] == null ? null : Math.round((t - at[i]) * 100) / 100));
}
// A finished run's stretches as the clock and the penalties had them: each missed gate's
// seconds go on the stretch it was in, so the stretches add up to the run's time (bar bonuses).
export function runStretches(S, tape, count = SPLITS.count) {
  const t = stretchTimes(S, tape, count, S.ended ? S.time : null), e = stretchEdges(S, count);
  if (t.some(v => v == null)) return t;
  for (const g of S.gates) if (g.state === 2) { const i = clamp(e.findIndex(y => y > g.y) - 1, 0, count - 1); t[i] = Math.round((t[i] + PENALTY) * 100) / 100; }
  return t;
}
// Your best time over each stretch, kept per course: a run's stretches lower it where quicker.
const bestKey = S => 'slalom:stretch:c' + S.course + (S.remix ? 'r' : '') + ':' + SPLITS.count;
export const bestStretches = S => store.get(bestKey(S), null);
export function keepStretches(S, times) {
  // (only clean runs at full game speed count, so a missed gate's seconds never stand in it)
  if (!times || times.some(t => t == null) || S.missed || S.falls || (S.assist && S.assist < 1)) return bestStretches(S);
  const had = bestStretches(S), best = had && had.length === times.length ? had.map((b, i) => Math.min(b, times[i])) : times.slice();
  store.set(bestKey(S), best);
  return best;
}
// The finish card's bar: { parts: [{ t, d, worst }], sum } where d is seconds against the
// yardstick (+ slower), worst marks the stretch that lost most. mine, theirs: stretch times
// (runStretches, or a kept run's own st); best: your best stretches (keepStretches) or null.
export function splitsOf(S, mine, theirs, best = null) {
  if (!mine || mine.some(t => t == null)) return null;
  if (theirs && (theirs.length !== mine.length || theirs.some(t => t == null))) theirs = null;
  const parts = mine.map((t, i) => ({ t, d: theirs && theirs[i] != null ? Math.round((t - theirs[i]) * 100) / 100 : null, worst: false }));
  let w = -1, most = 0.04;
  parts.forEach((q, i) => { if (q.d != null && q.d > most) { most = q.d; w = i; } });
  if (w >= 0) parts[w].worst = true;
  // best possible: your best clean stretches added up
  const sum = best && best.length === parts.length ? Math.round(best.reduce((a, b) => a + b, 0) * 100) / 100 : null;
  return { parts, sum };
}
// How close a time came to the fastest line, in words ("0.9% off the fastest line").
export function closeWords(S, t, have) {
  if (!CLOSE.on || !S || S.mode !== 'course' || S.remix) return '';
  if (have < (CLOSE.from === 'diamond' ? 4 : CLOSE.from === 'gold' ? 3 : 0)) return '';
  const L = lineTime(S), d = t - L, name = LINE.name.toLowerCase();
  if (d <= 0) return `${Math.abs(d).toFixed(2)} s under the ${name}!`;
  return CLOSE.unit === 's' ? `${d.toFixed(2)} s off the ${name}` : `${(100 * d / L).toFixed(1)}% off the ${name}`;
}
