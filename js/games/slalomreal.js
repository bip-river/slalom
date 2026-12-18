// More life-like (Jack's picks, 2026-12-18, "go with your read on everything"): the hill's own
// steeps and rollovers, carving versus skidding, a start house, a finish crowd, panel gates for
// Giant Slalom and Super-G, other skiers on the Open hill, a sun that moves, cloud shadows, one
// wind for everything, and the air rushing past. This file keeps the dials and the rules; the
// drawing is in slalomrealart.js. REAL_V1 is 0.26.0 exactly (everything off).
//
//   pitch    the slope steepens and eases along a run: speed builds through a steep pitch and
//            eases off over a rollover. amp: how much the hill's top speed swings (0.15 = 15% either
//            way), less on the easy courses (green); calm: none near ramps and crests, whose landings
//            are set for the hill's own speed; shade: how much darker a steep pitch's snow is drawn
//   skid     a clean, early turn carves and keeps its speed; a late, sharp one asks more than the
//            skis can carve and they skid: spray, a scrape, speed lost. loss: share of speed a full
//            skid sheds a second (0.22, as through 0.26.0: a carved turn costs what it always did, a skid more); yank: how sharp a yank of the thumb (S.lat) starts a skid (none on
//            the way to a ramp or crest); scrub: the share of speed a full carved turn costs (TUNE.scrub,
//            0.22, through 0.26.0)
//   start    a timing hut at the top: poles over the wand, then three skating pushes (look only;
//            the clock still starts as the run does)
//   crowd    the finish: blue fences, people behind them who cheer as she crosses and groan at a
//            fall near the end; cowbells as she comes into view. level 0 quiet, 1 lively, 2 big day
//   panels   Giant Slalom and Super-G (and the Open hill's giant slalom stretches) get two poles
//            with a panel between, the panel snapping when she brushes it
//   people   now and then on the Open hill, well off to the side: a ski school line, a boarder
//            sitting, skiers stopped to look; never near her line, fewer the higher she goes
//   sun      shadows long at first light and dusk, short at noon, swinging from down-left to
//            down-right (never up the hill); each day course has its own hour
//   clouds   now and then a soft cloud shadow slides across a sunny slope
//   wind     one wind: flags, the finish banner, falling snow, her breath and spray all lean the way
//            it blows, and a gust strengthens them together
//   rush     the air rushing past her ears, rising with speed, quiet in the air off a jump
import { clamp } from '../core/util.js';

export const REAL_V1 = {
  pitch: { on: false, amp: 0.15, green: 0.6, calm: 1, shade: 1 },
  skid: { on: false, loss: 0.35, scrub: 0.22, yank: 55, need: 0.15 },
  start: { on: false },
  crowd: { on: false, level: 1 },
  panels: { on: false },
  people: { on: false, every: 12, from: 3, fade: 400 },
  sun: { on: false, swing: true },
  clouds: { on: false, every: 1 },
  wind: { on: false, k: 1 },
  rush: { on: false, gain: 0.5 },
};
const copy = o => JSON.parse(JSON.stringify(o));
// my read, which Jack took for everything (2026-12-18)
export const REAL_READ = (() => {
  const r = copy(REAL_V1);
  for (const k of Object.keys(r)) r[k].on = true;
  return r;
})();
export const REAL = copy(REAL_READ);
export const setReal = o => { for (const k of Object.keys(o || {})) REAL[k] = { ...REAL[k], ...o[k] }; return REAL; };
export const resetReal = (to = REAL_READ) => { for (const k of Object.keys(REAL)) REAL[k] = copy(to[k]); return REAL; };

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// ---------- the hill's pitch ----------
// p(y), -1 (easing off, a rollover) to 1 (a steep pitch): two long swells of the hill, the run's own.
// (a course whose own swells made the hint line brush a flag skis another seed's: PITCH_SEEDS)
export const PITCH_SEEDS = { 4: 1, 9: 7, 24: 6, 30: 2 };   // (fitted by skiing the hint line on every course: tools/real/fit.mjs)
function shapeOf(S) {
  const s = ((S.seed | 0) + (S.mode === 'course' ? (PITCH_SEEDS[S.course] || 0) * 1000 : 0)) * 0.731 + (S.mode === 'open' ? 91 : S.mode === 'daily' ? 37 : 0);
  return { L1: 150 + 70 * hash(s + 1), L2: 60 + 25 * hash(s + 2), f1: 6.283 * hash(s + 3), f2: 6.283 * hash(s + 4) };
}
const SHAPES = new WeakMap();
export function pitchRaw(S, y) {
  let sh = SHAPES.get(S);
  if (!sh) { sh = shapeOf(S); SHAPES.set(S, sh); }
  const v = 0.72 * Math.sin(6.283 * y / sh.L1 + sh.f1) + 0.42 * Math.sin(6.283 * y / sh.L2 + sh.f2);
  // in from the start: the first 30 units are as the hill always was
  return clamp(v, -1, 1) * smooth((y - 10) / 30);
}
// None near a ramp (from 45 above it to its landing zone), a crest (40 above to 8 below) or a den:
// their air, landings and chase are set for the hill's own speed. None on slush either (its own
// soft, slow snow, where a hint line sped up by a steep pitch got grabbed).
const CALMS = new WeakMap();
const sigOf = a => (a && a.length ? a.length + ':' + a[0].y : '0');
function calmList(S) {
  const sig = sigOf(S.ramps) + '|' + sigOf(S.crests);
  let c = CALMS.get(S);
  if (c && c.sig === sig) return c.list;
  const list = [];
  for (const r of S.ramps || []) list.push([r.y - 45, Math.max(r.y + 20, r.zone ? r.zone.y + (r.zone.ry || 4) + 4 : r.y + 30)]);
  for (const q of S.crests || []) list.push([q.y - 40, q.y + 8]);
  list.sort((a, b) => a[0] - b[0]);
  CALMS.set(S, { sig, list });
  return list;
}
export function calmAt(S, y) {
  if (!REAL.pitch.calm) return 1;
  const list = calmList(S);
  let k = 1;
  // (a short scan from the first that could reach y: they're sorted by their tops)
  let lo = 0, hi = list.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][0] < y - 200) lo = m + 1; else hi = m; }
  for (let i = lo; i < list.length && list[i][0] < y + 12; i++) {
    const [a, b] = list[i];
    const d = y < a ? a - y : y > b ? y - b : 0;
    k = Math.min(k, smooth(d / 12));
    if (!k) break;
  }
  return k;
}
// The share of the hill's top speed the slope gives at y (1: as through 0.26.0).
export function pitchAt(S, y = S.y, t = 1) {
  const P = REAL.pitch;
  if (!P.on || !P.amp) return 0;
  // (none while a grizzly's lane is being laid out, a den waits ahead, or she gives chase)
  if (S.mode === 'open' && (S.bear || (S.wild && S.wild.ask != null) || (S.dens && S.dens.some(d => d.state === 'sleep')))) return 0;
  const easy = P.green + (1 - P.green) * clamp(t, 0, 1);
  return pitchRaw(S, y) * calmAt(S, y) * easy;
}
export const pitchTop = (S, t = 1, soft = false) => (REAL.pitch.on && !soft ? 1 + REAL.pitch.amp * pitchAt(S, S.y, t) : 1);

// ---------- carving and skidding ----------
// ask: how much the sideways speed the thumb wants differs from hers; carve: what the skis can
// change it by in a second (TUNE.carve and the snow's grip). A turn that would take more than a
// moment at full edge, asked for with a sharp yank of the thumb (S.lat, the same measure slush
// grabs on), skids: she pivots and sheds speed. Returns how hard she's skidding (0..1).
export function skidStep(S, ask, carve, dt, ev) {
  const K = REAL.skid;
  if (!K.on) return 0;
  const need = carve > 1e-6 ? ask / carve : 0;    // seconds at full edge
  const k = clamp(((S.lat || 0) - K.yank) / K.yank, 0, 1) * clamp((need - K.need) / 0.15, 0, 1) * clamp((S.speed || 0) / 12, 0, 1) * calmAt(S, S.y);
  S.pivot = (S.pivot || 0) + (k - (S.pivot || 0)) * Math.min(1, dt / (k > (S.pivot || 0) ? 0.05 : 0.2));
  if (S.pivot > 0.02) S.speed *= 1 - K.loss * S.pivot * dt;
  if (k > 0.4 && !(S.pivotAt > S.time - 0.6)) { S.pivotAt = S.time; ev.push({ pivot: Math.round(k * 100) / 100 }); }
  return S.pivot;
}
// The share of speed a full carved turn costs (the old scrub near ramps and crests, as their landings expect).
export const scrubOf = (S, base) => (REAL.skid.on ? base + (REAL.skid.scrub - base) * calmAt(S, S.y) : base);

// ---------- the sun ----------
// Where the sun is, 0 (rising) to 1 (setting), or null when it's down. Open hill: the day going
// round (dayPos, from first light to the end of dusk); a course: its own hour from its number
// (First Light low in the east, the dusk courses low in the west).
export function sunPhase(S, dayPos) {
  if (S.mode === 'open') return dayPos;
  if (S.light === 'dawn') return 0.04;
  if (S.light === 'dusk' || S.light === 'nightfall') return 0.95;
  if (S.light === 'night') return null;
  const n = S.mode === 'course' ? S.course : (S.seed | 0);
  return 0.18 + 0.64 * hash(n * 3.17 + 5);
}
// A shadow's way ({ a, k, alpha }, as slalompaper.SUN: a 0 straight down the hill, + toward the
// right) for a sun at phase u: long from the low sun early and late, short at noon; with swing it
// turns from down-left in the morning to down-right in the evening, never up the hill. In steps
// (each sprite bakes its shadow once per step, and keeps a few).
export const SUN_STEPS = 12;
export function sunShadow(u, base) {
  const S = REAL.sun;
  if (!S.on || u == null) return base;
  const q = Math.round(clamp(u, 0, 1) * SUN_STEPS) / SUN_STEPS;
  const low = Math.abs(q - 0.5) * 2;               // 0 at noon, 1 at the ends of the day
  const a = S.swing ? -0.5 + 1.55 * q : base.a;
  const k = 0.75 + 1.3 * low * low;
  return { a: Math.round(a * 1000) / 1000, k: Math.round(k * 1000) / 1000, alpha: base.alpha };
}

// ---------- the wind ----------
// One wind for the run (REAL.wind): flags, the finish banner, falling snow and her breath all go
// the same way. x: across the slope, + blowing toward the right of the screen (about -1.6..1.6);
// gust: 0..1, a gust that strengthens all of them together. It swings slowly and changes side now
// and then. k: how strong (Subtle 1, Clear 1.6).
const vn = (t, seed) => { const i = Math.floor(t), f = t - i, a = hash(i * 1.31 + seed), b = hash((i + 1) * 1.31 + seed); return a + (b - a) * smooth(f); };
export function windOf(S, t = S.time || 0) {
  if (!REAL.wind.on) return null;
  const seed = ((S.seed | 0) % 97) + (S.course || 0) * 3.7 + 0.5;
  const base = (vn(t / 11, seed) - 0.45) * 2;
  const gust = smooth(clamp((vn(t / 3.4, seed + 9) - 0.68) / 0.18, 0, 1));
  const dir = Math.sign(base) || 1;
  return { x: REAL.wind.k * (base + dir * 0.9 * gust), gust };
}

// ---------- the Open hill's other skiers ----------
// The chance a group stands off to the side by gate n (Rare: about one in `every` gates; twice
// that near a lift station), none before gate `from`, fewer the higher she goes, none by `fade`.
export function peopleAt(S, n, nearLift = false) {
  const P = REAL.people;
  if (!P.on || S.mode !== 'open' || n < P.from) return 0;
  const left = clamp(1 - (n - P.from) / (P.fade - P.from), 0, 1);
  return (nearLift ? 2 : 1) / P.every * left;
}
