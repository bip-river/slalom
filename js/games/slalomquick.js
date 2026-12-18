// Hidden quick lines (Jack, 2026-12-18, thread "Raise Slalom's skill ceiling": he picked them
// to explore past the fastest line, then every dial and question at my read on the sketch
// page). Strips of faster snow off the hint line: a sharp skier who spots one and holds it
// carries more speed. Rules only; the drawing is slalomquickart.js.
//
// Why strips and not gaps through trees: time in Slalom comes from speed down the hill, not
// distance (every run covers the same distance down), and the straight way between gates is
// always kept clear of trees. So a slot through trees saves nothing on its own; a quick line
// has to be faster snow, or a straighter way that needs nerve.
//
// The medals never see them: newCourse() lays no strips, so par, Gold and Diamond are measured
// without them, and the hint line is kept at least half + 1.1 units off every strip (the
// placing tool checks), so following the hint gains nothing. Only a run in the game gets them
// (attachQuick), and the fastest line rides them once they are on.
//
// on: strips on the courses; top: how much faster the snow is (1.12 = 12% more top speed);
// half: half a strip's width (the skier's middle must be this near its middle); count: most a
// course has (up to 3 found); look: 'rut' (a polished racers' groove), 'crust' (wind-polished
// snow) or 'ice' (a glazed seam, faster still but slippery: ice rules); show: how plain to see,
// 0 hidden to 1 plain; found: a tick where you held one, "You found a quick line!" the first
// time on a course, and a count in Statistics; line: the fastest line rides them (when that
// skis clean and quicker). Nothing tells a player they exist: you spot one, or see the fastest
// line's ghost take one after Diamond. Courses only (not Today's course, the Open hill or a course's remix).
// QLINE_V1 is the game as through 0.34.0: none.
import { store } from '../core/store.js';
import { QUICKS } from './slalomquicks.js';

export const QLINE = { on: true, top: 1.12, half: 1.3, count: 3, look: 'rut', show: 0.6, found: true, line: true };
export const QLINE_V1 = { ...QLINE, on: false };
export const QLINE_READ = { ...QLINE };
export const setQline = o => Object.assign(QLINE, o);
export const STRIP_DY = 1;

// the strips of course c, as the game skis them
export function stripsOf(c) {
  const list = QUICKS[c] || [];
  return list.slice(0, QLINE.count).map((q, i) => ({ i, y0: q.y0, y1: q.y0 + q.xs.length - 1, xs: q.xs, half: QLINE.half, top: QLINE.look === 'ice' ? 1 : QLINE.top, look: QLINE.look, rode: 0, seen: 0 }));
}
export function attachQuick(S) {
  // (not on a remix: mirrored, narrower and faster, its lines are not the course's)
  if (!QLINE.on || !S || S.mode !== 'course' || S.remix) { if (S) delete S.quick; return S; }
  S.quick = stripsOf(S.course);
  if (!S.quick.length) delete S.quick;
  return S;
}
export const stripX = (q, y) => {
  const u = (y - q.y0) / STRIP_DY, i = Math.floor(u);
  if (i < 0 || i >= q.xs.length - 1) return null;
  return q.xs[i] + (q.xs[i + 1] - q.xs[i]) * (u - i);
};
// the strip under the skier, or null
export function stripAt(S) {
  if (!S.quick || S.noQuick || S.air > 0 || S.down > 0) return null;
  for (const q of S.quick) {
    if (S.y < q.y0 || S.y > q.y1) continue;
    const x = stripX(q, S.y);
    if (x != null && Math.abs(S.x - x) < q.half) return q;
  }
  return null;
}
export const quickTop = S => { const q = stripAt(S); return q ? q.top : 1; };
// ice strips ski as ice
export const quickIce = S => { const q = stripAt(S); return !!q && q.look === 'ice'; };

// Each frame: how much of each strip the skier has ridden; returns the strip just ridden through
// (70% of its length) as the skier leaves it, once a run.
export function quickStep(S, ev) {
  if (!S.quick) return;
  const on = stripAt(S);
  for (const q of S.quick) {
    if (S.y >= q.y0 && S.y <= q.y1) { q.seen++; if (on === q) q.rode++; }
    else if (S.y > q.y1 && q.seen && !q.done) {
      q.done = true;
      if (q.rode / q.seen >= 0.7) { q.held = true; ev.push({ quick: q }); }
    }
  }
}
// which strips of a course you have found (ridden most of, once): a set of their numbers
const foundKey = c => 'slalom:quick:c' + c;
export const foundOf = c => new Set(store.get(foundKey(c)) || []);
export function markFound(c, i) {
  const f = foundOf(c);
  if (f.has(i)) return false;
  f.add(i); store.set(foundKey(c), [...f]);
  return true;
}
export const quickTotal = last => { let n = 0; for (let c = 1; c <= last; c++) n += Math.min(QLINE.count, (QUICKS[c] || []).length); return n; };
export const quickFound = last => { let n = 0; for (let c = 1; c <= last; c++) n += foundOf(c).size; return n; };

// How the fastest line rides them: from LEAD units above a strip it eases over onto it, aiming
// LOOK units ahead along it, and holds it to its end.
const LEAD = 14, LOOK = 6;
export function rideAim(T, tx) {
  if (!T.quick) return tx;
  for (const q of T.quick) if (T.y > q.y0 - LEAD && T.y < q.y1 - 2) {
    const x = stripX(q, Math.max(q.y0, Math.min(q.y1 - 1, T.y + LOOK)));
    if (x != null) { const k = Math.min(1, (T.y - (q.y0 - LEAD)) / LEAD); return tx + (x - tx) * k; }
  }
  return tx;
}
