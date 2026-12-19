// Slalom's points (Jack, 2026-12-19: "we should have some kind of scoring/points system"). Rules
// and saved bests only; the game shows them. Time stays the sport: points sit beside it on a
// course (or, with course 'replace', become the result), and are the whole score on the Open hill.
//   gate    'tight': each gate made scores 50 to 100, the closer you pass a flag without
//           touching it the more (a tight line is also the quick line, so points and the clock
//           agree); touched 40, missed 0. 'flat': 100 for every gate made. 'off': none.
//   streak  where clean gates in a row multiply gate points: x1.5 after 10, x2 after 20, up to
//           x3 ('open' Open hill only, 'all' everywhere, 'off'). A miss or a fall ends a streak.
//   style   things done well, worth STYLE_PTS each: 'air' (a clean landing), 'bank' (a bank
//           ridden), 'skim' (a pond skimmed), 'quick' (a quick line held), 'narrow' (a narrow
//           way or bridge taken), 'zone' (a landing zone hit).
//   speed   'bonus': at a course's finish, 1000 x par / your time (+3 s a miss, as ever).
//   course  'beside' (time is the result, points a line under it), 'replace' (points are the
//           result, time under them), 'off' (no points on courses: Open hill only).
//   chain   tight gates and style things done one after another make a chain (Jack's
//           reference, 2026-12-19: Alto's Adventure's clean in-play combo stack, not copied):
//           each link's points wait in the chain; when CHAIN.gap seconds pass with no new link
//           it banks at its points x (1 + CHAIN.step per link after the first, up to CHAIN.cap). A miss, a fall or a touched
//           flag breaks it: its points still bank, without the multiplier.
//   show    while you ski: 'stack' (plain words under the clock, no box: the chain as it grows,
//           then the total it banked; your points small under the clock), 'pings' (a small
//           see-through note for a streak step or a style thing), 'total' (the running total
//           beside the clock), 'none'.
//   season  one total over every course: each course's best medal earns SEASON_PTS, beating
//           the fastest line LINE_PTS more. Shown on Courses and in the scoreboard's details.
import { clamp, fmtNum } from '../core/util.js';
import { store } from '../core/store.js';
import { TUNE } from './slalomhill.js';

export const POINTS = { gate: 'tight', streak: 'off', chain: true, style: ['air', 'bank', 'skim', 'quick', 'narrow', 'zone'], speed: 'off', course: 'beside', show: 'stack', season: true };
export const CHAIN = { gap: 2.5, step: 0.5, cap: 3, tight: 95 };
export const chainX = n => Math.min(CHAIN.cap, 1 + CHAIN.step * (n - 1));
export const POINTS_V1 = { gate: 'off', streak: 'off', chain: false, style: [], speed: 'off', course: 'off', show: 'none', season: false };
export const setPoints = o => Object.assign(POINTS, o);
export const STYLE_PTS = 50;
export const SEASON_PTS = [0, 40, 60, 80, 100];
export const LINE_PTS = 20;
export const TIGHT = { band: 2, low: 50, touched: 40, closed: 75, room: 2 };
const STYLE_WORDS = { air: 'Clean landing', bank: 'Bank ridden', skim: 'Pond skimmed', quick: 'Quick line', narrow: 'Narrow way', zone: 'In the zone' };
const LINK_WORDS = { tight: 'Tight gate', air: 'Clean landing', bank: 'Bank', skim: 'Pond skim', quick: 'Quick line', narrow: 'Narrow way', zone: 'Landing zone' };

// Points on this run at all?
export const pointsOn = S => !!S && !S.practice && !S.free && (S.mode === 'open' ? POINTS.gate !== 'off' || POINTS.style.length > 0 : POINTS.course !== 'off');
const streakOn = S => POINTS.streak === 'all' || (POINTS.streak === 'open' && S.mode === 'open');
export const multOf = n => Math.min(3, 1 + 0.5 * Math.floor(n / 10));

// What a gate made is worth before the streak: by how near the flag you passed.
export function gateWorth(S, gate, touched) {
  if (POINTS.gate === 'off') return 0;
  if (POINTS.gate === 'flat') return 100;
  if (touched) return TIGHT.touched;
  const p = TUNE.pole;
  if (gate.kind === 'closed') return TIGHT.closed;
  if (gate.kind === 'single') {
    const d = (S.x - gate.pole) * gate.pass;
    return Math.round(TIGHT.low + (100 - TIGHT.low) * clamp(1 - (d - p - TIGHT.band) / 10, 0, 1));
  }
  // the way you went through (a fork has two or three)
  const way = [gate, gate.alt, gate.alt2].filter(Boolean).find(a => Math.abs(S.x - a.x) <= a.w / 2) || gate;
  const d = way.w / 2 - Math.abs(S.x - way.x), room = way.w / 2 - p - TIGHT.band;
  // (a gate too narrow to choose a line through: inside it is all there is, so no "tight")
  if (room < TIGHT.room) return TIGHT.closed;
  return Math.round(TIGHT.low + (100 - TIGHT.low) * clamp(1 - (d - p - TIGHT.band) / room, 0, 1));
}

// Count a step's events (after step()). Returns notes worth a ping: [{ text, tone }].
export function pointsStep(S, ev) {
  if (!pointsOn(S)) return [];
  const P = S.pts || (S.pts = { total: 0, gates: 0, style: 0, chains: 0, run: 0, tight: 0, mult: 1, best: 0, things: {}, chain: null, flash: null, ver: 0 });
  const notes = [];
  const link = (k, n) => {
    const c = P.chain || (P.chain = { links: [], sum: 0, t: 0 });
    c.links.push(LINK_WORDS[k]); c.sum += n; c.t = S.time; P.ver++;
  };
  for (const e of ev) {
    if (e.fall || e.pole || (e.gate && !e.made)) { if (P.chain) bank(P, true, S.time); }
    if (e.fall) { P.run = 0; P.mult = 1; }
    if (e.gate) {
      if (!e.made) { P.run = 0; P.mult = 1; continue; }
      const touched = !!(e.gate.hit && e.gate.hit.at === S.time);
      const w = gateWorth(S, e.gate, touched);
      if (w >= 100) P.tight++;
      P.run++;
      const m = streakOn(S) ? multOf(P.run) : 1;
      if (m > P.mult && POINTS.gate !== 'off') notes.push({ text: `${P.run} in a row: points x${m}`, tone: 'good' });
      P.mult = m; P.best = Math.max(P.best, P.run);
      const got = Math.round(w * m);
      P.gates += got;
      if (POINTS.chain && w >= CHAIN.tight && !touched) link('tight', got); else P.total += got;
    }
    const k = e.bank ? 'bank' : e.quick ? 'quick' : e.tick === 'pond' ? 'skim' : (e.tick === 'fork' || e.tick === 'bridge') ? 'narrow' : e.tick === 'zone' ? 'zone' : e.land && !e.hard && !e.zone ? 'air' : null;
    if (k && POINTS.style.includes(k)) {
      P.style += STYLE_PTS; P.things[k] = (P.things[k] || 0) + 1;
      if (POINTS.chain) link(k, STYLE_PTS); else P.total += STYLE_PTS;
      notes.push({ text: `${STYLE_WORDS[k]} +${STYLE_PTS}`, tone: 'good' });
    }
  }
  if (P.chain && S.time - P.chain.t > CHAIN.gap) bank(P, false, S.time);
  return POINTS.show === 'pings' ? notes : [];
}
// A chain ends: its points x its length (broken: x1) go to the total, and show a moment.
function bank(P, broken, t) {
  const c = P.chain; P.chain = null;
  if (!c) return;
  const n = c.links.length, x = broken ? 1 : chainX(n), got = c.sum * x;
  P.total += got; P.chains += got - c.sum; if (!broken && n > (P.longest || 0)) P.longest = n;
  P.flash = { got, n, x, broken, t, links: c.links.slice(-3), sum: c.sum }; P.ver++;
}
// What the stack shows now: { lines: [..], foot, kind 'grow'|'bank'|'broken' } or null.
export function stackOf(S) {
  const P = S && S.pts;
  if (!P) return null;
  if (P.chain) {
    const L = P.chain.links, shown = L.slice(-3);
    return { kind: 'grow', lines: shown.map((w, i) => (i === 0 && L.length <= 3 ? w : '+ ' + w)), foot: L.length > 1 ? `${fmtNum(P.chain.sum)} × ${chainX(L.length)}` : fmtNum(P.chain.sum) };
  }
  if (P.flash && S.time - P.flash.t < 1.6) {
    const F = P.flash;
    return F.broken ? { kind: 'broken', lines: F.links.map((w, i) => (i === 0 && F.n <= 3 ? w : '+ ' + w)), foot: `+${fmtNum(F.got)}` }
      : { kind: 'bank', lines: [], foot: `+${fmtNum(F.got)}` };
  }
  return null;
}

// At a course's finish: the speed bonus, and the run's points all told.
export function pointsEnd(S, time, par) {
  const P = S.pts || { total: 0, gates: 0, style: 0, chains: 0, best: 0, tight: 0, things: {} };
  if (P.chain) bank(P, false, S.time);
  P.speed = POINTS.speed === 'bonus' && S.mode !== 'open' && time > 0 ? Math.round(1000 * par / time) : 0;
  P.final = P.total + P.speed;
  return P;
}

// Saved best points per course/run key.
const bestKey = key => 'points:best:' + key;
export const bestPoints = key => store.get(bestKey(key), null);
export function keepPoints(key, n) {
  const was = bestPoints(key);
  if (was == null || n > was) store.set(bestKey(key), n);
  return { was, best: was == null || n > was };
}

// Season points, the one number by that name everywhere (Jack, 2026-12-19: "total points for the
// season showing on screen"): your best points this season on each run key given (every course,
// its remix, the Open hill), added up.
export function seasonTotal(keys) {
  let n = 0;
  for (const k of keys) n += bestPoints(k) || 0;
  return { n, text: `${fmtNum(n)} season points` };
}
// (the first sketch: every course's best medal and the fastest line, summed. Kept for its test;
// nothing shows it now, so "season points" means seasonTotal only)
export function seasonPoints(courses, medalOf, beatOf) {
  let n = 0, of = 0;
  for (const c of courses) { n += SEASON_PTS[medalOf(c) || 0] + (beatOf(c) ? LINE_PTS : 0); of += SEASON_PTS[4] + LINE_PTS; }
  return { n, of, text: `${fmtNum(n)} season points` };
}
export const ptsText = n => `${fmtNum(n)} pts`;

// The run's points as rows, for a score screen (Jack, 2026-12-19: "a simple score screen", Alto's
// Adventure as inspiration, not copied; the screen's look belongs to the UI work): each row
// { id, label, value, count?, each?, sub? }, then the total. Rows with nothing in them are left out.
const STYLE_ROWS = { air: 'Clean landings', bank: 'Banks ridden', skim: 'Ponds skimmed', quick: 'Quick lines', narrow: 'Narrow ways', zone: 'Landing zones' };
export function pointsRows(S) {
  const P = S && S.pts;
  if (!P) return null;
  const rows = [{ id: 'gates', label: 'Gates', value: P.gates, count: S.made, sub: P.tight ? `${fmtNum(P.tight)} tight` : '' }];
  for (const [k, label] of Object.entries(STYLE_ROWS)) if (P.things[k]) rows.push({ id: k, label, value: P.things[k] * STYLE_PTS, count: P.things[k], each: STYLE_PTS });
  if (P.chains) rows.push({ id: 'chains', label: 'Chains', value: P.chains, sub: P.longest ? `longest ${P.longest}` : '' });
  if (P.speed) rows.push({ id: 'speed', label: 'Speed', value: P.speed });
  return { rows, total: P.final != null ? P.final : P.total };
}
