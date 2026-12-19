// A heart (thread "Give Slalom a heart", 2026-12-18): something that ties the courses together,
// told with no words, in three pieces that can each be on or off.
//
//   fox     One fox, the same one every time, told from any other by its coat (a cross fox: a dark
//           cross over its shoulders and down its back). It is met on a few courses, on the way
//           up the mountain, and each time it comes a little nearer: it watches her from the
//           birches, crosses the ice ahead of her, runs with her in the first light, is waiting
//           at the finish of The Cornice, and on The Summit runs the last leg with her and sits
//           beside her once she stops. It remembers her from season to season.
//   finale  The last run of the season: the first time she finishes The Summit, the view eases up
//           the hill and a file of torches comes down out of the dark, the way the people of a ski
//           area come down at the end of a season, and gathers round her at the finish.
//   hill    The hill remembers her: on each course her best run lies in the snow as an old track,
//           and the finish crowd grows as she finishes more of the mountain.
//
// Drawing only: none of it touches the run (a run skis the same with all of it on). HEART_V1 is
// all off (the game through 0.32.0); HEART_READ is my read for the picks page.

import { store } from '../core/store.js';
import { quadOf, quadStep, keepClear, foxLife } from './slalomcompany.js';
import { BEASTS } from './slalombeast.js';
import { corniceY } from './slalomnature.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const copy = o => JSON.parse(JSON.stringify(o));

// fox: look 'cross' | 'red'; count 3 | 5 | 7 (how many meetings: MEETS); closest 'beside' (it
// sits beside her at the end) | 'run' (it runs with her, no nearer) | 'watch' (it only ever
// watches); seasons 'remembers' (it knows her in a new season: it greets her at the start of her
// first course) | 'fresh' (a new season, a new fox to win over); after 'sometimes' (once all are
// met, it comes now and then on any course and runs with her) | 'none'; every: 1 run in this many,
// then; gates: how many gates it runs with her.
// finale: when 'first' (the first Summit finish of a season) | 'every' (every Summit finish);
// torches: how many; view: how far the view eases up the hill (a share of the screen); hold:
// seconds before the card (a tap brings it at once); line: the card says it was the season's last.
// hill: track: how strong the old track is (0 off); ahead: the old track shows ahead of her too
// (else only where she's been); crowd 'grows' (4 people, up to a packed fence) | 'same'.
export const HEART_V1 = {
  fox: { on: false, look: 'cross', count: 5, closest: 'beside', seasons: 'remembers', after: 'sometimes', every: 10, gates: 5 },
  finale: { on: false, when: 'first', torches: 14, view: 0.42, hold: 10.5, line: true, fox: true },
  hill: { on: false, track: 0.24, ahead: true, crowd: 'grows' },
  // lead (the bold one, a game built round the fox): the pace ghost is the fox. It runs the medal
  // pace you're chasing (or your best), all the way down, not only when near; beat it and it's
  // beside you, then behind. always: shown the whole way (else only near, as the wisp is).
  lead: { on: false, always: true },
  // pal (round 2, without the old rules: Jack, 2026-12-18, "ignore those for this exercise"): her
  // fox. A kit finds her at the start of her first course and runs every course with her from
  // then on, on her side of the line; it grows up as she finishes more of the mountain (kit: its
  // size at first, a share of grown; size: grown, against the Open hill's foxes; grown: courses finished to be full grown); at 'beside' (a
  // little behind her, off to her side) | 'ahead' (a few lengths ahead, showing the way); falls
  // 'come' (it comes and sits by her till she's up) | 'wait' (it waits where it is); at the
  // season's end (the finale) ending 'pair' (its mate comes out of the trees and they go off
  // together: next season a kit finds her again) | 'stays'.
  pal: { on: false, look: 'arctic', coat: 'turns', size: 1.3, kit: 0.68, grow: true, at: 'beside', falls: 'come', ending: 'pair', trust: null, from: 'mix', pace: 1, setbacks: true, clues: true, story: true,
    first: 3, appear: [0.35, 0.5, 0.65, 0.85, 1], unseen: 0.4, steps: [0.25, 0.5, 0.7, 0.9], moment: null },
  // rival (round 2): a person, another skier in a teal jacket, skis the pace you chase.
  rival: { on: false, jacket: '#2f7a78' },
};
// (Jack's picks, round 3, 2026-12-18: her arctic fox, its trust, its story, the season's last run)
export const HEART_READ = (() => { const o = copy(HEART_V1); o.pal.on = true; o.finale.on = true; return o; })();
export const HEART = copy(HEART_READ);   // (on from 0.37.0: Jack, 2026-12-18)
export const setHeart = o => { for (const k of Object.keys(o || {})) if (HEART[k]) Object.assign(HEART[k], o[k]); return HEART; };
export const resetHeart = (to = HEART_V1) => { for (const k of Object.keys(HEART)) HEART[k] = copy(to[k]); return HEART; };

// Where the fox is met, in order up the mountain: course, what it does, how far down the course
// (a share of its gates). 3 meetings: the first, the third and the last; 7: two more.
export const MEETS = [
  { course: 2, act: 'watch', at: 0.45, n: 1 },     // Birch Glade: sitting among the birches, it watches her by
  { course: 5, act: 'cross', at: 0.55, n: 7 },     // Giant Slalom: far off, crossing the open snow (7 only)
  { course: 9, act: 'cross', at: 0.5, n: 3 },      // Frozen Lake: it trots across the ice ahead of her, stops, looks back
  { course: 12, act: 'run', at: 0.45, n: 1 },      // First Light: it runs with her a few gates
  { course: 18, act: 'wait', at: 1, n: 3 },        // The Cornice, at dusk: it's waiting at the finish
  { course: 21, act: 'run', at: 0.35, n: 7 },      // Moonless: its eyes in her lamp, then beside her in the dark (7 only)
  { course: 24, act: 'end', at: 0.8, n: 1 },       // The Summit: the last leg together, and it sits beside her
];
const SHOWN = { 3: m => [2, 12, 24].includes(m.course), 5: m => m.n <= 3, 7: () => true };
export const meetsNow = () => MEETS.filter(SHOWN[HEART.fox.count] || SHOWN[5]);
const NEARER = { watch: 0, cross: 1, run: 2, wait: 3, end: 4 };
// what it does, held to how near it may come (closest)
function actOf(act) {
  const c = HEART.fox.closest;
  if (c === 'watch') return act === 'cross' ? 'cross' : 'watch';
  if (c === 'run' && NEARER[act] > 2) return act === 'wait' ? 'watch' : 'run';
  return act;
}

// ---------- what's been met (kept) ----------
const seasonN = () => { const c = store.get('season', null); return Math.max(1, (c && c.n) | 0 || 1); };
const keyOf = () => (HEART.fox.seasons === 'fresh' ? 'heart:fox:s' + seasonN() : 'heart:fox');
export function foxMemory() {
  const m = store.get(keyOf(), null);
  return { met: Array.isArray(m && m.met) ? m.met : [], greeted: Array.isArray(m && m.greeted) ? m.greeted : [] };
}
const remember = m => store.set(keyOf(), m);
export const allMet = (mem = foxMemory()) => meetsNow().every(x => mem.met.includes(x.course));

// ---------- a run's fox ----------
const RUNS = new WeakMap();
export const heartOf = S => RUNS.get(S) || null;
// the way between the gates at a height (the middle of the gate at each end)
function lineX(S, y) {
  const G = S.gates;
  if (!G.length) return 50;
  if (y <= G[0].y) return G[0].x;
  for (let i = 1; i < G.length; i++) if (G[i].y >= y) { const a = G[i - 1], b = G[i], k = (y - a.y) / ((b.y - a.y) || 1); return a.x + (b.x - a.x) * k; }
  return G[G.length - 1].x;
}
// a spot off the line, clear of trees: the side with more room first
function spotOff(S, y, away) {
  const lx = lineX(S, y), sides = lx < 50 ? [1, -1] : [-1, 1];
  for (const side of sides) for (const d of [away, away + 4, away + 8, away - 3]) {
    const x = lx + side * d;
    if (x < 7 || x > 93) continue;
    if ((S.obs || []).some(t => Math.hypot(t.x - x, t.y - y) < (t.r || 2) + 4)) continue;
    return { x, y, side };
  }
  return { x: clamp(lx + sides[0] * away, 7, 93), y, side: sides[0] };
}
const kind = () => (HEART.fox.look === 'red' ? 'redfoxH' : 'crossfoxH');
function body(x, y, heading, mode, act) {
  const f = quadOf(kind(), x, y, heading);
  Object.assign(f, { mode, act, side: 1, modeT: 0, alpha: 0, surge: 0, surgeTo: 0, surgeAt: 0, sniff: 0 });
  return f;
}
// Sets out this run's fox, if this course has a meeting (or it's an old friend's visit).
// force: (the picks page) this meeting now, met or not.
export function heartPlan(S, force = null) {
  if (!HEART.fox.on || HEART.pal.on || S.mode !== 'course' || S.practice) return null;
  const mem = foxMemory(), here = meetsNow().find(m => m.course === S.course);
  let meet = null;
  if (force) meet = { ...force };
  else if (here && !mem.met.includes(here.course)) meet = { ...here };
  else if (HEART.fox.seasons === 'remembers' && allMet(mem) && seasonN() > 1 && !mem.greeted.includes(seasonN())) meet = { course: S.course, act: 'greet', at: 0, greet: true };
  else if (HEART.fox.after === 'sometimes' && allMet(mem) && Math.random() < 1 / Math.max(1, HEART.fox.every)) meet = { course: S.course, act: 'run', at: rand(0.25, 0.6), friend: true };
  if (!meet) return null;
  meet.act = actOf(meet.act);
  const n = S.gates.length, k = clamp(Math.round(meet.at * (n - 1)), 0, n - 1), g = S.gates[k];
  const g2 = S.gates[Math.min(n - 1, k + 1)];
  const H = { meet, k, y: meet.act === 'wait' ? S.finish : (g.y + g2.y) / 2, item: null, done: false, t: 0, ends: 0 };
  RUNS.set(S, H);
  // waiting at the finish (or greeting her at the start): there from the first
  if (meet.act === 'wait') spawn(S, H);
  if (meet.act === 'greet') spawn(S, H);
  return H;
}
function spawn(S, H) {
  const m = H.meet, V = S.visits || (S.visits = { next: {}, want: [], items: [] });
  let f = null;
  if (m.act === 'watch') {
    const p = spotOff(S, H.y, 22);
    f = body(p.x, p.y, Math.PI + p.side * 0.4, 'spot', 'sit'); f.side = p.side;
  } else if (m.act === 'cross') {
    // from the side away from her, across ahead of her to the other side
    const side = S.x < 50 ? 1 : -1, y = S.y + 118;
    f = body(side > 0 ? 97 : 3, y, -side * 1.35, 'cross', 'trot'); f.side = -side; f.to = side > 0 ? 12 : 88; f.speed = 22;
  } else if (m.act === 'run' || m.act === 'end' || m.act === 'greet') {
    const p = m.act === 'greet' ? spotOff(S, S.y + 22, 13) : spotOff(S, S.y + 95, 20);
    f = body(p.x, p.y, m.act === 'greet' ? Math.PI : p.side * 1.2, 'spot', m.act === 'greet' ? 'sit' : 'trot'); f.side = p.side;
    if (m.act !== 'greet') f.speed = 7;
  } else if (m.act === 'wait') {
    const side = S.gates.length && S.gates[S.gates.length - 1].x < 50 ? 1 : -1;
    f = body(50 + side * 22, S.finish + 9, Math.PI - side * 0.3, 'sitwait', 'sit'); f.side = side; f.sitting = 0.9;
  }
  if (!f) return;
  H.item = { kind: 'fox', body: f, dust: [], view: { top: S.y - 25, bottom: S.y + 130 }, x: f.x, y: f.y, y0: f.y, y1: f.y, heart: true };
  V.items.push(H.item);
}
// (the head turned to her, as far as a neck turns)
function look(f, x, y, most = 1.4) {
  const a = Math.atan2(x - f.x, y - f.y); let d = (a - f.heading) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
  f.lookT = 1; f.lookTo = clamp(d, -most, most);
}
const passedN = S => S.made + S.missed;
// Each step of a course run (slalomski.js step).
export function heartStep(S, dt) {
  palStep(S, dt);
  const H = RUNS.get(S);
  if (!H || S.ended) return;
  H.t += dt;
  const m = H.meet;
  if (!H.item) {
    // set out once she's near enough that it's coming into sight below her
    const lead = m.act === 'cross' ? 140 : 110;
    if (H.y - S.y < lead) spawn(S, H);
    return;
  }
  const it = H.item, f = it.body;
  if (f.gone) return;
  const vS = { x: S.down > 0 ? 0 : S.vx || 0, y: S.down > 0 ? 0 : S.speed || 0 };
  if (f.mode === 'cross') {
    // across ahead of her at a lope, then it stops on the far side and looks back
    f.modeT += dt;
    quadStep(f, dt, Math.atan2(f.to - f.x, 2), 26, 3);
    f.alpha = Math.min(1, f.alpha + dt * 2);
    if (Math.abs(f.x - f.to) < 4) { f.mode = 'spot'; f.act = 'sit'; f.modeT = 0; f.speed = 0; }
  } else if (f.mode === 'sitwait') {
    // waiting at the finish, looking up the hill for her
    f.modeT += dt; f.sitting = 0.9; f.alpha = Math.min(1, f.alpha + dt * 2);
    if (f.y - S.y < 80) look(f, S.x, S.y);
    quadStep(f, dt, f.heading, 0, 2);
  } else {
    // its own life (slalomcompany.js foxLife): watch only, or run with her her for a few gates
    const runs = m.act === 'run' || m.act === 'end' || m.act === 'greet';
    if (!H.from && f.mode === 'chase') H.from = passedN(S);
    const until = m.act === 'end' ? () => S.down > 0 : () => (H.from != null && passedN(S) - H.from >= HEART.fox.gates) || S.down > 0;
    foxLife(it, f, S, dt, vS, { chase: runs ? 1 : 0, until: runs ? until : undefined, stay: true });
  }
  if (f.mode !== 'cross') keepClear(f, S);
  it.x = f.x; it.y = f.y; it.y0 = it.y1 = f.y;
  for (const d of it.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.97; d.vy *= 0.97; }
  it.dust = it.dust.filter(d => d.age < d.life);
}

// ---------- the finish ----------
// Called once the run ends (slalom.js end()). Remembers the meeting if she finished, and says
// whether this is the season's last run (the finale): { hold } or null.
export function heartEnd(S, firstFinish) {
  const H = RUNS.get(S);
  if (H && S.mode === 'course' && !S.practice && H.meet && !H.meet.forced) {
    const mem = foxMemory();
    if (H.meet.greet) { if (!mem.greeted.includes(seasonN())) mem.greeted.push(seasonN()); remember(mem); }
    else if (!H.meet.friend && !mem.met.includes(H.meet.course)) { mem.met.push(H.meet.course); remember(mem); }
  }
  if (H) H.endT = 0;
  if (!HEART.finale.on || S.mode !== 'course' || S.practice || !(S.course === 24 || S.finaleForce)) return null;
  if (HEART.finale.when === 'first' && !firstFinish && !S.finaleForce) return null;
  const F = { t: 0, hold: HEART.finale.hold + (PALS.get(S) && HEART.pal.ending === 'pair' ? 3 : 0), torches: [], n: HEART.finale.torches };
  FINALES.set(S, F);
  return F;
}
const FINALES = new WeakMap();
export const finaleOf = S => FINALES.get(S) || null;
// how far the view has eased up the hill (a share of the screen), t seconds after the line
export function finaleLift(S, t) {
  const F = FINALES.get(S);
  if (!F) return 0;
  const k = clamp((t - 1.3) / 2.4, 0, 1);
  return HEART.finale.view * k * k * (3 - 2 * k);
}
// The way the torches come down: up the course from the finish, gate to gate.
function torchPath(S) {
  const top = S.finish - 230, pts = [];
  for (const q of S.gates) if (q.y > top) pts.push([q.x, q.y]);
  pts.unshift([pts.length ? pts[0][0] : 50, top]);
  pts.push([50, S.finish + 2]);
  let L = 0; const at = [0];
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); at.push(L); }
  return { pts, at, L };
}
function along(P, s) {
  if (s <= 0) return { x: P.pts[0][0], y: P.pts[0][1] + s };
  for (let i = 1; i < P.pts.length; i++) if (P.at[i] >= s) { const k = (s - P.at[i - 1]) / ((P.at[i] - P.at[i - 1]) || 1); return { x: P.pts[i - 1][0] + (P.pts[i][0] - P.pts[i - 1][0]) * k, y: P.pts[i - 1][1] + (P.pts[i][1] - P.pts[i - 1][1]) * k }; }
  return { x: P.pts[P.pts.length - 1][0], y: P.pts[P.pts.length - 1][1] };
}
// Each frame after the line (slalom.js stopLoop): the fox comes to her, the torches come down.
// me: where she's drawn (her stop included); t: seconds since the line.
export function heartFrame(S, dt, me, t) {
  const H = RUNS.get(S), F = FINALES.get(S);
  // the season's last run with the fox on: if it's not with her, it comes down after her
  if (PALS.get(S)) palFrame(S, dt, me, t, F);
  if (F && HEART.fox.on && !HEART.pal.on && HEART.finale.fox && HEART.fox.closest === 'beside' && t > 2.2 && (!H || !H.item || H.item.body.gone || Math.hypot(H.item.body.x - me.x, H.item.body.y - me.y) > 70)) {
    const Hh = H || { meet: { act: 'end' } }, side = me.x < 50 ? 1 : -1;
    if (!H) RUNS.set(S, Hh);
    if (Hh.item) Hh.item.gone = true;
    Hh.meet = { ...Hh.meet, act: 'end' };
    const f = body(me.x + side * 12, me.y - 48, 0, 'come', 'run'); f.side = side; f.speed = 20;
    const V = S.visits || (S.visits = { next: {}, want: [], items: [] });
    Hh.item = { kind: 'fox', body: f, dust: [], view: { top: me.y - 80, bottom: me.y + 80 }, x: f.x, y: f.y, y0: f.y, y1: f.y, heart: true };
    V.items.push(Hh.item);
  }
  const H2 = RUNS.get(S);
  if (H2 && H2.item && !H2.item.body.gone) {
    const H = H2, f = H.item.body, m = H.meet;
    const toHer = m.act === 'wait' || m.act === 'end' || (F && HEART.finale.fox && m.act !== 'watch');
    if (toHer && t > (m.act === 'wait' ? 1.1 : 0.4)) {
      // round to her side, a body's length off, then it sits and looks at her
      const side = f.side || 1, tx = me.x + side * 6.5, ty = me.y - 1.5, d = Math.hypot(tx - f.x, ty - f.y);
      if (d > 0.8 && f.mode !== 'beside') {
        f.mode = 'come'; f.sitting = 0;
        quadStep(f, dt, Math.atan2(tx - f.x, ty - f.y), clamp(d * 1.4, 2.5, m.act === 'end' ? 30 : 9), 4);
      } else {
        f.mode = 'beside'; f.sitting = Math.min(0.9, (f.sitting || 0) + dt * 1.5);
        quadStep(f, dt, f.heading, 0, 2); look(f, me.x, me.y, 1.5);
      }
      f.alpha = Math.min(1, f.alpha + dt * 2);
    } else if (f.mode === 'chase' || f.mode === 'cross') {
      // it slows and stops, and watches her go (or tires)
      quadStep(f, dt, f.heading, Math.max(0, f.speed * (1 - dt * 2)), 2);
      if (f.speed < 3) { f.mode = 'watch'; f.modeT = 0; }
    } else if (f.mode === 'watch' || f.mode === 'spot' || f.mode === 'sitwait') {
      f.sitting = Math.min(0.85, (f.sitting || 0) + dt); quadStep(f, dt, f.heading, 0, 2); look(f, me.x, me.y);
    } else quadStep(f, dt, f.heading, Math.max(0, f.speed * (1 - dt)), 2);
    // never on her: a body's length clear of her
    const dx = f.x - me.x, dy = f.y - me.y, dd = Math.hypot(dx, dy);
    if (dd < 5.5) { const push = (5.5 - dd) / (dd || 1); f.x += dx * push; f.y += dy * push; for (const p of [...f.spine, ...f.tail]) { p.x += dx * push; p.y += dy * push; } }
    H.item.x = f.x; H.item.y = f.y; H.item.y0 = H.item.y1 = f.y;
  }
  if (!F) return;
  F.t = t;
  if (!F.path) F.path = torchPath(S);
  const P = F.path, v = 30, gap = 6.5, start = 1.6, k0 = P.L - 150;
  if (!F.torches.length) for (let i = 0; i < F.n; i++) {
    // slots round her on the uphill side, in an arc
    const a = Math.PI * 0.92 + (i + 0.5) / F.n * Math.PI * 1.16, r = 20 + (i % 3) * 4.5;
    F.torches.push({ i, s: k0 - i * gap, slot: { dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.75 }, x: 0, y: 0, at: null, flick: Math.random() * 9 });
  }
  for (const q of F.torches) {
    if (t < start) { const p = along(P, q.s); q.x = p.x; q.y = p.y; continue; }
    const s = q.s + v * (t - start);
    if (s < P.L) { const p = along(P, s); q.x = p.x + Math.sin((s + q.i * 11) / 9) * 1.2; q.y = p.y; q.at = null; continue; }
    // off the course: across to its place round her
    if (q.at == null) { q.at = t; q.fx = q.x; q.fy = q.y; }
    const e = clamp((t - q.at) / 1.4, 0, 1), ee = e * e * (3 - 2 * e);
    q.x = q.fx + (me.x + q.slot.dx - q.fx) * ee; q.y = q.fy + (me.y + q.slot.dy - q.fy) * ee;
  }
}
// The torches' light for the dark (slalomart.js lights): [{ x, y, r, a, glow, color }].
export function heartLights(S, top, bottom) {
  const F = FINALES.get(S);
  if (!F || !F.torches.length) return [];
  const out = [];
  for (const q of F.torches) {
    if (q.y < top - 12 || q.y > bottom + 12) continue;
    const fl = 0.9 + 0.1 * Math.sin(F.t * 13 + q.flick) + 0.06 * Math.sin(F.t * 29 + q.flick * 3);
    out.push({ x: q.x, y: q.y - 1.5, r: 9.5 * fl, a: 0.82, glow: false });
    out.push({ x: q.x + 0.5, y: q.y - 3.2, r: 2.4 * fl, a: 0.95, glow: true, color: '255,176,96' });
  }
  return out;
}
// The torchbearers themselves, drawn among the things on the snow: [{ y, draw }].
export function heartThings(S, sx, sy, u, top, bottom) {
  const F = FINALES.get(S), out = clueThings(S, sx, sy, u, top, bottom);
  if (!F || !F.torches.length) return out;
  for (const q of F.torches) {
    if (q.y < top - 6 || q.y > bottom + 6) continue;
    out.push({ y: q.y, draw: g => {
      const x = sx(q.x), y = sy(q.y);
      // a skier, dark against the snow, the torch held up on the downhill side
      g.fillStyle = 'rgba(20,24,34,.85)';
      g.beginPath(); g.ellipse(x, y, 0.9 * u, 1.3 * u, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(20,24,34,.75)'; g.lineWidth = Math.max(1, 0.32 * u);
      g.beginPath(); g.moveTo(x - 0.55 * u, y - 1.2 * u); g.lineTo(x - 0.55 * u, y + 2.2 * u); g.moveTo(x + 0.55 * u, y - 1.2 * u); g.lineTo(x + 0.55 * u, y + 2.2 * u); g.stroke();
      g.strokeStyle = '#4a3a28'; g.lineWidth = Math.max(1, 0.25 * u);
      g.beginPath(); g.moveTo(x + 0.6 * u, y - 0.4 * u); g.lineTo(x + 0.6 * u, y - 3 * u); g.stroke();
      const fl = 0.85 + 0.15 * Math.sin(F.t * 17 + q.flick);
      g.fillStyle = '#ffcf7a'; g.beginPath(); g.ellipse(x + 0.6 * u, y - 3.4 * u, 0.45 * u * fl, 0.8 * u * fl, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x + 0.6 * u, y - 3.2 * u, 0.2 * u, 0, TAU); g.fill();
    } });
  }
  return out;
}

// ---------- the hill remembers ----------
// How many people at the finish: 4 at first, a packed fence once the mountain's finished.
export function crowdCount(finished, of) {
  if (!HEART.hill.on || HEART.hill.crowd !== 'grows') return null;
  return Math.round(4 + 48 * clamp(finished / Math.max(1, of), 0, 1));
}
// Her best run on this course, as an old track in the snow: two thin lines a ski's width apart.
export function drawOldTrack(g, u, run, sx, sy, top, bottom, now) {
  if (!HEART.hill.on || !HEART.hill.track || !run || !run.y || run.y.length < 2) return;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#6f8aa3'; g.lineWidth = Math.max(0.8, 0.22 * u);
  for (const off of [-0.55, 0.55]) {
    g.beginPath();
    let on = false;
    for (let j = 0; j < run.y.length; j++) {
      const y = run.y[j];
      if (y < top - 4 || y > bottom + 4 || (!HEART.hill.ahead && y > now)) { on = false; continue; }
      const a = HEART.hill.track * (HEART.hill.ahead ? 1 : clamp((now - y) / 30, 0.35, 1));
      g.globalAlpha = a;
      if (on) g.lineTo(sx(run.x[j] + off), sy(y)); else { g.moveTo(sx(run.x[j] + off), sy(y)); on = true; }
    }
    g.stroke();
  }
  g.restore();
}

// ---------- the fox as the pace you chase (lead) ----------
const LEADS = new WeakMap();
// p: where the pace ghost is now ({ x, y }); returns the fox's body there, its head on that spot
export function leadFox(S, p) {
  if (!HEART.lead.on || !p) return null;
  let L = LEADS.get(S);
  if (!L) { L = { f: body(p.x, p.y, 0, 'lead', 'run'), px: p.x, py: p.y, t: S.time }; L.f.alpha = 1; LEADS.set(S, L); }
  const dt = Math.max(1e-3, Math.min(0.1, (S.time || 0) - L.t));
  if (S.time !== L.t) {
    const dx = p.x - L.px, dy = p.y - L.py, v = Math.hypot(dx, dy) / dt;
    quadStep(L.f, dt, v > 0.5 ? Math.atan2(dx, dy) : L.f.heading, v, 40);
    // (its head exactly where the pace is)
    const ex = p.x - L.f.x, ey = p.y - L.f.y;
    for (const q of [L.f, ...L.f.spine, ...L.f.tail]) { q.x += ex; q.y += ey; }
    L.px = p.x; L.py = p.y; L.t = S.time;
  }
  // (never over her: level with her, it runs out to its side)
  if (!S.ended) keepClear(L.f, S);
  return L.f;
}

// ---------- her fox (pal) ----------
// Round 3 (Jack, 2026-12-18 1:03 PM MT): an arctic fox, young and on its own (its mother left and
// never came back), lifelike, whose trust in her grows with how she skis: wary, then curious, then
// testing her, then trusting, then her companion. As it trusts her it grows, and its coat goes
// from a young fox's grey-brown to winter white (true to life: a young arctic fox is grey-brown in
// its first autumn, and white by November).
//   trust: null (kept, grown run by run) | 0 to 1 (set, for the picks page)
//   from: what earns its trust: 'calm' (finishing without falling, no hard skids near it) |
//         'skill' (medals) | 'showing' (any finished run) | 'mix' (calm and showing; medals add)
export const STAGES = ['wary', 'curious', 'testing', 'trusting', 'companion'];
//   first: runs before any sign of it; appear: the share of runs it turns up on, each stage;
//   unseen: the share of a run's trust it still earns when it wasn't seen (it was watching from
//   the trees); steps: the trust where each stage begins; moment: (the picks page) this moment now
export const stageOf = t => { const s = HEART.pal.steps || [0.25, 0.5, 0.7, 0.9]; return t < s[0] ? 0 : t < s[1] ? 1 : t < s[2] ? 2 : t < s[3] ? 3 : 4; };
const PALS = new WeakMap();
export const palOf = S => PALS.get(S) || null;
const TRUST_KEY = 'heart:trust';
// what it knows of her this season: trust, runs, runs it was seen, the signs shown, the last moment
export function palMem() {
  const m = store.get(TRUST_KEY, null);
  return m && m.season === seasonN() ? { t: clamp(+m.t || 0, 0, 1), runs: m.runs || 0, seen: m.seen || 0, signs: m.signs || [], last: m.last || null }
    : { t: 0, runs: 0, seen: 0, signs: [], last: null };   // (a new season: a new young fox)
}
export function trustNow() {
  if (HEART.pal.trust != null) return clamp(+HEART.pal.trust, 0, 1);
  return palMem().t;
}
const memSet = m => store.set(TRUST_KEY, { ...m, t: clamp(m.t, 0, 1), season: seasonN() });
// how much one finished run earns (medal: 0 none to 4 Diamond; falls: how many)
export function trustGain(o) {
  const calm = o.finished ? (o.falls ? 0.006 : 0.03) : 0, show = o.finished ? 0.018 : 0, skill = o.finished ? 0.006 + 0.008 * (o.medal || 0) : 0;
  const f = HEART.pal.from;
  return (HEART.pal.pace || 1) * (f === 'skill' ? skill : f === 'showing' ? show : f === 'calm' ? calm : (calm + show) / 2 + 0.004 * (o.medal || 0));
}
const mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.substr(1 + i, 2), 16) * (1 - k) + parseInt(b.substr(1 + i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
// its coat for how far into its first winter it is (0 grey-brown, 1 white)
function coatOf(white) {
  const B = BEASTS.fox, k = clamp(white, 0, 1);
  return { ...B, body: mix('#7c6d5f', B.body, k), shade: mix('#4f453c', '#a9bccf', k), dark: '#1f232a',
    earIn: k < 0.5 ? 'rgba(120,100,90,.8)' : B.earIn, tail: { ...B.tail, color: mix('#7f7163', B.tail.color, k), tip: mix('#6a5d51', B.tail.tip, k) } };
}
function sized(f, k) {
  f.sc *= k;
  const h = f.heading, K = f.K;
  f.spine.forEach((p, i) => { p.x = f.x - Math.sin(h) * K.seg * f.sc * i; p.y = f.y - Math.cos(h) * K.seg * f.sc * i; });
  const last = f.spine[f.spine.length - 1];
  f.tail.forEach((p, i) => { p.x = last.x - Math.sin(h) * K.tail.seg * f.sc * (i + 1); p.y = last.y - Math.cos(h) * K.tail.seg * f.sc * (i + 1); });
  return f;
}
const moveAll = (f, dx, dy) => { for (const q of [...f.spine, ...f.tail]) { q.x += dx; q.y += dy; } f.x += dx; f.y += dy; };
const itemOf = f => ({ kind: 'fox', body: f, dust: [], view: { top: f.y - 40, bottom: f.y + 130 }, x: f.x, y: f.y, y0: f.y, y1: f.y, heart: true });
const sync = it => { it.x = it.body.x; it.y = it.body.y; it.y0 = it.y1 = it.body.y; it.view = { top: it.body.y - 60, bottom: it.body.y + 130 }; };
// Size and coat step with each stage, so a glance tells how far along it is (wary: small and
// grey-brown; then bigger and whiter each stage; her companion: full grown, white).
export const STAGE_GROW = [0, 0.28, 0.55, 0.8, 1];
export const STAGE_WHITE = [0, 0.3, 0.6, 0.9, 1];
function palBody(x, y, heading, mode, act, trust) {
  const A = HEART.pal, st = stageOf(trust), grow = A.grow ? STAGE_GROW[st] : 1;
  const k = A.size * (A.kit + (1 - A.kit) * grow);
  const f = quadOf(A.look === 'arctic' ? 'fox' : kind(), x, y, heading);
  if (A.look === 'arctic') f.K = coatOf(A.coat === 'white' ? 1 : STAGE_WHITE[st]);
  Object.assign(f, { mode, act, side: 1, modeT: 0, alpha: 0, surge: 0, surgeTo: 0, surgeAt: 0, sniff: 0 });
  return sized(f, k);
}
// Which runs it turns up on, and what it's doing. Till it's her companion it has a life of its
// own: most runs it isn't there at all, and when it is, it's one short moment, different each time.
// Before she's ever seen it: a few runs of nothing, then fresh tracks across the course, then a
// white shape at the tree line that slips away.
export const MOMENTS = [
  ['tracks', 'glimpse', 'mouse', 'cross', 'sleep'],   // wary
  ['perch', 'peek', 'mouse', 'finish'],               // curious
  ['run', 'perch', 'start'],                          // testing
  ['start', 'join', 'hare'],                          // trusting
  ['start'],                                          // her companion
];
function momentOf(st, m, A, fixed) {
  if (A.moment) return A.moment;
  if (!fixed && m.runs < (A.first || 0)) return null;
  if (Math.random() >= (A.appear || [1])[st] ?? 1) return null;
  if (!fixed && st === 0 && !m.seen) { if (!m.signs.includes('tracks')) return 'tracks'; if (!m.signs.includes('glimpse')) return 'glimpse'; }
  const pool = MOMENTS[st].filter(k => k !== m.last);
  return pool[Math.floor(Math.random() * pool.length)];
}
// fresh tracks across the course at a height, from one side of the trees to the other
function tracksAcross(S, y) {
  const out = [], dir = Math.random() < 0.5 ? 1 : -1, ph = Math.random() * 6;
  for (let i = 0; i < 60; i++) {
    const k = i / 59, x = dir > 0 ? -2 + 104 * k : 102 - 104 * k, yy = y + 9 * k + 2.2 * Math.sin(k * 5 + ph);
    out.push({ x: x + (i % 2 ? 0.45 : -0.45), y: yy, a: 0.6 });
  }
  return out;
}
// a tree near her line ahead, to sit by (for a peek round it)
function treeBy(S, y0, y1) {
  for (const t of S.obs || []) {
    if (t.y < y0 || t.y > y1 || t.kind === 'rock') continue;
    const d = t.x - lineX(S, t.y);
    if (Math.abs(d) > 10 && Math.abs(d) < 26 && t.x > 8 && t.x < 92) return t;
  }
  return null;
}
// Sets out her fox for this run, by how much it trusts her.
export function palPlan(S) {
  const A = HEART.pal;
  if (!A.on || S.mode !== 'course' || S.practice) return null;
  if ((S.gusts || []).length) return null;   // (in the squall it's gone; on the next run it's back)
  const m = palMem(), trust = trustNow(), st = stageOf(trust), side = S.x < 50 ? 1 : -1;
  const V = S.visits || (S.visits = { next: {}, want: [], items: [] });
  const n = S.gates.length, gy = k => S.gates[clamp(Math.round(k * (n - 1)), 0, n - 1)].y;
  let mo = momentOf(st, m, A, A.trust != null);
  const P = { f: null, trust, st, mo, side, t: 0, item: null, falls: 0, scared: false, near: 0, saw: false, cm: mo };
  const at = (x, y, h, mode, act) => palBody(x, y, h, mode, act, trust);
  const up = sd => Math.atan2(-sd * 8, -30);   // (facing up the hill, toward her line)
  let f = null, tree;
  if (mo === 'peek' && !(tree = treeBy(S, gy(0.25), gy(0.7)))) mo = P.mo = P.cm = 'perch';
  if (mo === 'tracks') P.tracks = tracksAcross(S, gy(rand(0.3, 0.6)));
  else if (mo === 'glimpse') {
    const p = spotOff(S, gy(rand(0.35, 0.65)), 30);
    f = at(p.x, p.y, up(p.side), 'glimpse', 'sit'); f.side = p.side; f.sitting = 0.5; f.alpha = 1;
  } else if (mo === 'mouse') {
    const p = spotOff(S, gy(rand(0.25, 0.55)), st ? 24 : 28);
    f = at(p.x, p.y, Math.PI + p.side * 0.5, 'spot', 'mouse'); f.side = p.side;
  } else if (mo === 'cross') {
    const dir = Math.random() < 0.5 ? 1 : -1;
    f = at(dir > 0 ? -4 : 104, gy(rand(0.3, 0.6)), Math.atan2(dir, 0.15), 'crosswait', 'trot'); f.side = dir;
  } else if (mo === 'sleep') {
    const p = spotOff(S, gy(rand(0.3, 0.6)), 22);
    f = at(p.x, p.y, rand(0, TAU), 'sleep', 'sit'); f.side = p.side; f.sitting = 0.95; f.graze = 0.8; f.alpha = 1;
  } else if (mo === 'perch') {
    f = at(50, S.y + PERCH_AHEAD, Math.PI, 'perch', 'sit');
    P.perchMax = st === 1 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
  } else if (mo === 'peek') {
    const sd = Math.sign(tree.x - lineX(S, tree.y)) || 1, x = tree.x - sd * ((tree.r || 2) + 1.6), y = tree.y + 1.2;
    f = at(x, y, up(sd), 'peek', 'sit'); f.side = sd; f.sitting = 0.9; f.alpha = 1;
  } else if (mo === 'finish') {
    const sd = lineX(S, S.finish) < 50 ? 1 : -1;
    f = at(clamp(lineX(S, S.finish) + sd * 30, 6, 94), S.finish + 7, Math.PI - sd * 0.8, 'away', 'sit'); f.side = sd; f.sitting = 0.9;
  } else if (mo === 'run' || mo === 'join') {
    // out of sight in the trees till she comes by, then out to run with her
    const p = spotOff(S, gy(rand(0.15, 0.4)), mo === 'run' ? 30 : 26);
    f = at(p.x, p.y, up(p.side), 'wait', 'sit'); f.side = p.side; f.sitting = 0.9;
  } else if (mo === 'start' || mo === 'hare') {
    // by the start house, as far off her as it's comfortable
    const off = [0, 0, 16, 8.5, 5.5][st];
    f = at(S.x + side * off, S.y + 2.5, Math.PI - side * 0.6, 'start', 'sit');
    f.side = side; f.sitting = 0.9; f.alpha = 1;
    if (mo === 'hare') P.hareAt = rand(7, 15);
  }
  if (f) {
    P.f = f; P.side = f.side; P.item = itemOf(f); V.items.push(P.item);
    if (mo === 'perch') { P.perchN = 0; perchAt(S, P, f.y); }
  }
  PALS.set(S, P);
  if (A.clues) P.cl = cluesOf(S, V);
  return P;
}
// Sitting ahead, watching her by: it never runs with her. It turns up ahead, sitting off to her
// side, and its head follows her as she goes by; then it lopes off into the trees and may turn up
// again further down (a few times at most), a little nearer her each time. When she falls near it,
// it freezes, creeps a few steps in, and backs off when she gets up.
const PERCH_AHEAD = 185;   // (out of sight below the screen: it's there when she comes over the rise)
const perchOff = P => clamp(22 - 6 * clamp((P.trust - 0.2) / 0.3, 0, 1) - 2.5 * P.perchN, 12, 22);
function perchAt(S, P, y) {
  const f = P.f, p = spotOff(S, y, perchOff(P));
  f.heading = Math.atan2(-p.side * 12, -30);   // facing up the hill, toward her line
  moveAll(f, p.x - f.x, p.y - f.y); sized(f, 1);
  Object.assign(f, { side: p.side, speed: 0, sitting: 0.9, graze: 0, alpha: 0, mode: 'perch', modeT: 0 });
  P.side = p.side; P.cm = 'perch'; P.cT = 0; P.watch = 0.7 + Math.random() * 0.6;
}
function curiousStep(S, P, dt, dS, down) {
  const f = P.f;
  f.modeT = P.cT;
  const near = down && dS < 45 && f.alpha > 0.5 && (P.cm === 'perch' || P.cm === 'lope');
  if (near) cmTo(P, 'freeze');
  if (P.cm === 'perch') {
    f.mode = 'perch'; f.sitting = Math.min(0.9, f.sitting + dt * 2); f.graze = 0;
    quadStep(f, dt, f.heading, 0, 2);
    if (dS < 80) look(f, S.x, S.y, 1.6);
    f.alpha = Math.min(1, f.alpha + dt * 2);
    // she's gone by: it watches her go a moment, then it's off
    if (S.y > f.y + 5) { P.watch -= dt; if (P.watch <= 0) cmTo(P, 'lope'); }
  } else if (P.cm === 'lope') {
    // out and on down the hill along its side, into the trees
    f.mode = 'lope'; f.sitting = Math.max(0, f.sitting - dt * 4);
    quadStep(f, dt, Math.atan2(P.side, 0.8), Math.min(34, 10 + P.cT * 22), 3);
    if (P.cT > 1.6) f.alpha = Math.max(0, f.alpha - dt * 1.6);
    if (f.alpha <= 0 || f.x < -6 || f.x > 106 || f.y < S.y - 60) {
      f.alpha = 0; cmTo(P, 'gone');
      if (P.perchN + 1 >= (P.perchMax || 1)) f.gone = true;   // (that's all of it, this run)
    }
  } else if (P.cm === 'gone') {
    // out of sight, ahead of her: the next place it sits and waits
    const y = S.y + PERCH_AHEAD + Math.random() * 30;
    if (P.cT > 0.6 && y < S.finish - 30) { P.perchN++; perchAt(S, P, y); }
  } else if (P.cm === 'freeze') {
    // stock-still, standing, ears on her
    f.mode = 'freeze'; f.sitting = Math.max(0, f.sitting - dt * 4); f.graze = 0;
    quadStep(f, dt, f.heading, Math.max(0, f.speed * (1 - dt * 6)), 2); look(f, S.x, S.y, 1.6);
    if (!down) cmTo(P, 'back'); else if (P.cT > 0.9) cmTo(P, 'creep');
  } else if (P.cm === 'creep') {
    // low, a step at a time, never nearer than a dozen paces
    f.mode = 'creep'; f.graze = 0.3;
    const go = dS > 12 && Math.sin(P.cT * 3) > -0.2;
    quadStep(f, dt, Math.atan2(S.x - f.x, S.y - f.y), go ? 3 : 0, 3); look(f, S.x, S.y, 1.2);
    if (!down) cmTo(P, 'back');
  } else if (P.cm === 'back') {
    // she's up: it skitters back, then off
    f.mode = 'back'; f.graze = 0;
    quadStep(f, dt, Math.atan2(f.x - S.x, f.y - S.y - 6), 9, 5);
    if (P.cT > 1.1) { cmTo(P, 'lope'); P.side = Math.sign(f.x - S.x) || P.side; P.perchMax = P.perchN + 1; }
  }
}
function clearOfThings(f, S) {
  for (const t of S.obs || []) {
    const r = (t.r || 2) + 1.6 * f.sc, dx = f.x - t.x, dy = f.y - t.y, d = Math.hypot(dx, dy);
    if (d < r) { const push = (r - d) / (d || 1); moveAll(f, dx * push, dy * push); }
  }
}
// toward a spot by her, matching her pace (her velocity, plus a pull to the spot)
function toward(f, S, dt, tx, ty, pull = 3.5, turn = 8) {
  const down = S.down > 0, dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
  const vx = (down ? 0 : S.vx || 0) + dx * pull, vy = (down ? 0 : S.speed || 0) + dy * pull, w = Math.hypot(vx, vy);
  if (!down) f.speed = Math.max(f.speed, w * 0.8);
  quadStep(f, dt, w > 0.5 ? Math.atan2(vx, vy) : f.heading, down ? clamp(d * 2, 2, 14) : Math.min(w, 80), turn);
  return d;
}
// off into the trees on its side, and gone for this run
function peel(P, dt, sp = 30, hd = 0.7) {
  const f = P.f;
  f.mode = 'peel'; f.sitting = Math.max(0, f.sitting - dt * 4); f.graze = 0;
  quadStep(f, dt, Math.atan2(P.side, hd), Math.min(sp, 8 + P.cT * 24), 3);
  if (P.cT > 1.2) f.alpha = Math.max(0, f.alpha - dt * 1.5);
  if (f.alpha <= 0 || f.x < -8 || f.x > 108) { f.alpha = 0; f.gone = true; }
}
const cmTo = (P, cm) => { P.cm = cm; P.cT = 0; };
// testing: it runs with her, well out on its side, darting in and away again
function testStep(S, P, dt, down) {
  const f = P.f;
  if (P.t > (P.nextVeer || 4)) { P.nextVeer = P.t + 5 + Math.random() * 5; P.veerTo = P.t + 1.4; }
  const veer = P.veerTo && P.t < P.veerTo;
  if (S.x + P.side * 16 > 94) P.side = -1; else if (S.x + P.side * 16 < 6) P.side = 1;
  const off = veer ? 30 : down ? 18 : 15 + 3 * Math.sin(P.t * 0.7), ty = S.y + (veer ? -10 : 2 * Math.sin(P.t * 0.5));
  f.mode = veer ? 'veer' : 'test'; f.sitting = Math.max(0, f.sitting - dt * 3);
  toward(f, S, dt, S.x + P.side * off, ty, 2.2, 6);
  if (Math.random() < dt * 0.6) look(f, S.x, S.y, 0.8);
}
// trusting, and her companion: beside her, and when she falls it comes and sits by her
function withStep(S, P, dt, down) {
  const f = P.f, A = HEART.pal, st = P.st;
  if (S.x + P.side * 7 > 92) P.side = -1; else if (S.x + P.side * 7 < 8) P.side = 1;
  const close = st === 4 ? 5.5 : 7, ahead = A.at === 'ahead';
  // her companion now and then runs on ahead, leading her down, then drops back beside her
  if (st === 4 && !ahead && !down) { if (P.t > (P.leadAt || 6)) { P.leadAt = P.t + 9 + Math.random() * 5; P.leadTo = P.t + 3; } }
  const lead = st === 4 && P.leadTo && P.t < P.leadTo && !down;
  let tx = S.x + P.side * (ahead ? 5 : lead ? 3 : close), ty = S.y + (ahead ? 12 : lead ? 11 : 1);
  if (down) { if (A.falls === 'come') { tx = S.x + P.side * (st === 4 ? 4 : 5.5); ty = S.y - 1; } else { tx = f.x; ty = f.y; } }
  const d = Math.hypot(tx - f.x, ty - f.y);
  if (down && d < 1.4) { f.mode = 'nuzzle'; f.sitting = Math.min(0.9, f.sitting + dt * 1.6); quadStep(f, dt, f.heading, 0, 2); look(f, S.x, S.y, 1.5); }
  else { f.mode = lead ? 'lead' : 'with'; f.sitting = Math.max(0, f.sitting - dt * 3); toward(f, S, dt, tx, ty); if (!down) look(f, S.x, S.y, 0.5); }
}
function palStep(S, dt) {
  const P = PALS.get(S);
  if (!P || S.ended) return;
  P.t += dt; P.cT = (P.cT || 0) + dt;
  adultStep(P, S, dt);
  const f = P.f;
  if (!f || f.gone) return;
  const st = P.st, mo = P.mo;
  const vS = { x: S.down > 0 ? 0 : S.vx || 0, y: S.down > 0 ? 0 : S.speed || 0 };
  const dS = Math.hypot(f.x - S.x, f.y - S.y), down = S.down > 0;
  // a fall near it (counted against its trust)
  if (down && !P.downSeen) { P.downSeen = true; P.falls++; if (dS < 40 && f.alpha > 0.5) P.near++; if (st === 0 && dS < 40) P.scared = true; }
  if (!down) P.downSeen = false;
  f.sitting = f.sitting || 0;
  if (!S.started) { quadStep(f, dt, f.heading, 0, 2); if (mo === 'start' || mo === 'hare') look(f, S.x, S.y, 1.5); sync(P.item); return; }
  const V = P.item.view, inView = !V || (f.y > V.top - 2 && f.y < V.bottom + 2);
  if (!P.saw && f.alpha > 0.5 && inView && f.y > S.y - 40) P.saw = true;
  // a grown fox far off on the ridge: the young one stops and stares at it, and doesn't follow
  const ad = P.cl && P.cl.adult;
  if (ad && !P.stared && st >= 1 && f.alpha > 0.5 && Math.hypot(ad.x - f.x, ad.y - f.y) < 75 && Math.abs(f.y - S.y) < 90) { P.stared = true; P.stareT = 2.4; }
  if (P.stareT > 0) {
    P.stareT -= dt; f.mode = 'stare';
    quadStep(f, dt, f.heading, Math.max(0, f.speed * (1 - dt * 3)), 2); look(f, ad.x, ad.y, 1.6);
    clearOfThings(f, S); if (st >= 1) keepClear(f, S); sync(P.item); return;
  }
  const cm = P.cm;
  if (mo === 'mouse') {
    // about its own business: mousing; it watches her pass, and a wary one bolts if she comes near or falls
    if (P.scared && f.mode !== 'flee' && f.mode !== 'leave') { f.mode = 'flee'; f.modeT = 0; f.dur = 1.6; f.side = Math.sign(f.x - S.x) || f.side; }
    foxLife(P.item, f, S, dt, vS, { chase: 0, stay: st >= 1 });
  } else if (mo === 'glimpse') {
    // sitting at the tree line far off; it sees her coming and slips away before she's near
    if (cm === 'glimpse') {
      quadStep(f, dt, f.heading, 0, 2); if (f.y - S.y < 110) look(f, S.x, S.y, 1.5);
      if (f.y - S.y < rand(55, 75)) { cmTo(P, 'peel'); f.sitting = 0; }
    } else peel(P, dt, 16, -0.3);
  } else if (mo === 'cross') {
    // trotting across the course far ahead of her, about its business; quick if she's near
    if (cm === 'cross' && f.mode === 'crosswait') { if (f.y - S.y < 240) { f.mode = 'cross'; f.speed = 14; } }
    else {
      if (cm === 'cross' && dS < 30) cmTo(P, 'run');
      const sp = cm === 'run' ? 30 : 15 + 2 * Math.sin(P.t * 0.7);
      quadStep(f, dt, Math.atan2(f.side, 0.15 + 0.1 * Math.sin(P.t * 0.5)), sp, 3);
      f.graze = cm === 'cross' && Math.sin(P.t * 1.1) > 0.7 ? 0.5 : 0;
      f.alpha = Math.min(1, f.alpha + dt * 2);
      if (f.y < S.y - 30) f.alpha = Math.max(0, f.alpha - dt * 1.5);
      if (f.x < -8 || f.x > 108 || f.alpha <= 0) f.gone = true;
    }
  } else if (mo === 'sleep') {
    // curled up asleep at the edge; its head comes up as she nears, and it's gone
    if (cm === 'sleep') { quadStep(f, dt, f.heading, 0, 2); if (f.y - S.y < 40) { cmTo(P, 'wake'); f.graze = 0; } }
    else if (cm === 'wake') { f.sitting = Math.max(0.5, f.sitting - dt); quadStep(f, dt, f.heading, 0, 2); look(f, S.x, S.y, 1.6); if (P.cT > 0.8) { cmTo(P, 'peel'); P.side = Math.sign(f.x - S.x) || P.side; } }
    else peel(P, dt, 38, -0.5);
  } else if (mo === 'perch') {
    curiousStep(S, P, dt, dS, down);
  } else if (mo === 'peek') {
    // sitting by a tree near her line, half round it, watching her go by; then it slips behind it
    if (cm === 'peek') {
      quadStep(f, dt, f.heading, 0, 2); if (dS < 80) look(f, S.x, S.y, 1.6);
      if (S.y > f.y + 8) cmTo(P, 'peel');
    } else peel(P, dt, 12, 0.2);
  } else if (mo === 'finish') {
    // it isn't on the course: it's sitting off at the finish, and fades in as she comes
    if (S.y > S.finish - 70) { f.alpha = Math.min(1, f.alpha + dt * 1.2); look(f, S.x, S.y, 1.5); }
    quadStep(f, dt, f.heading, 0, 2);
  } else if (mo === 'run') {
    // out of the trees as she comes by; with her a while, well out on its side; then gone
    if (cm === 'run') { quadStep(f, dt, f.heading, 0, 2); if (f.y - S.y < 30) { cmTo(P, 'test'); P.runTo = P.t + rand(8, 14); } }
    else if (cm === 'test') { f.alpha = Math.min(1, f.alpha + dt * 2); testStep(S, P, dt, down); if (P.t > P.runTo && !down) cmTo(P, 'peel'); }
    else peel(P, dt);
  } else if (mo === 'start' && st === 2) {
    if (cm === 'start') { testStep(S, P, dt, down); if (!P.runTo) P.runTo = P.t + rand(10, 18); if (P.t > P.runTo && !down) cmTo(P, 'peel'); }
    else peel(P, dt);
  } else if (mo === 'join') {
    // out of the trees partway down, and with her to the end
    if (cm === 'join') { quadStep(f, dt, f.heading, 0, 2); if (f.y - S.y < 25) cmTo(P, 'with'); }
    else { f.alpha = Math.min(1, f.alpha + dt * 2); withStep(S, P, dt, down); }
  } else if (mo === 'hare') {
    // beside her, till it's off after a hare into the trees; a while later it's back
    if (cm === 'hare' && P.t > P.hareAt && !down) cmTo(P, 'hunt');
    if (P.cm === 'hare' || P.cm === 'with') withStep(S, P, dt, down);
    else if (P.cm === 'hunt') {
      f.mode = 'hunt'; quadStep(f, dt, Math.atan2(P.side, 1.1), Math.min(44, 20 + P.cT * 30), 4);
      if (P.cT > 1.4) f.alpha = Math.max(0, f.alpha - dt * 2);
      if (f.alpha <= 0 || f.x < -6 || f.x > 106) { f.alpha = 0; cmTo(P, 'off'); P.backIn = rand(4, 7); }
    } else if (P.cm === 'off') {
      if (P.cT > P.backIn && !down) {
        const sd = S.x < 50 ? 1 : -1; P.side = sd;
        f.heading = Math.atan2(-sd, 0.6); moveAll(f, clamp(S.x + sd * 30, 3, 97) - f.x, S.y + 10 - f.y); sized(f, 1); f.speed = S.speed || 20;
        cmTo(P, 'with');
      }
    }
    if (P.cm === 'with') f.alpha = Math.min(1, f.alpha + dt * 2);
  } else {
    withStep(S, P, dt, down);
    f.alpha = Math.min(1, f.alpha + dt * 2);
  }
  if (!f.gone) { clearOfThings(f, S); if (st >= 1 || mo !== 'mouse') keepClear(f, S); }
  sync(P.item);
}
// After the line: it comes as near her as it trusts her; at the season's end, its mate.
function palFrame(S, dt, me, t, F) {
  const P = PALS.get(S), f = P.f, st = P.st;
  if (!f || f.gone) return;
  if (!P.fin) { P.fin = true; P.atLine = f.alpha > 0.5 || P.mo === 'finish'; }
  if (!P.atLine) return;   // (out in the trees as she stops: not there)
  if (P.mo === 'finish') f.alpha = Math.min(1, f.alpha + dt * 1.5);
  // till it trusts her it doesn't stay: a few seconds' look, and it's off about its business
  if (st <= 2 && (t > (P.mo === 'finish' ? 4.5 : 3.5) || P.cm === 'peel')) {
    if (P.cm !== 'peel') { cmTo(P, 'peel'); P.side = Math.sign(f.x - me.x) || P.side; }
    P.cT += dt; peel(P, dt, 14, 0.2); sync(P.item); return;
  }
  const off = [26, 18, 12, 6.5, 5][st];
  const side = P.side || 1, tx = me.x + side * off, ty = me.y - (st <= 1 ? 6 : 1.5), d = Math.hypot(tx - f.x, ty - f.y);
  const pair = F && HEART.pal.ending === 'pair' && st >= 3, T0 = F ? F.hold - 7 : 1e9;
  if (f.mode === 'beside' && d > 2.5) f.mode = 'come';
  if (st === 0 && f.mode !== 'beside') {
    // still wary: it watches her from well off, or it's already gone about its business
    quadStep(f, dt, f.heading, Math.max(0, f.speed * (1 - dt * 2)), 2); f.sitting = Math.min(0.85, f.sitting + dt); look(f, me.x, me.y, 1.4);
  } else if (pair && t > T0) {
    if (!P.mate) {
      const m = palBody(me.x + side * 34, me.y + 16, -side * 1.2, 'mate', 'walk', 1); m.alpha = 0; m.side = side;
      if (HEART.pal.look === 'arctic') m.K = coatOf(1);
      P.mate = m; P.mateItem = itemOf(m); (S.visits.items || []).push(P.mateItem);
    }
    const m = P.mate, mx = f.x + side * 4.5, my = f.y + 1.5, md = Math.hypot(mx - m.x, my - m.y);
    m.alpha = Math.min(1, m.alpha + dt * 1.2);
    if (t <= T0 + 3.2) {
      if (md > 1) quadStep(m, dt, Math.atan2(mx - m.x, my - m.y), clamp(md * 1.2, 2, 9), 3); else { quadStep(m, dt, m.heading, 0, 2); look(m, f.x, f.y, 1.4); }
      f.sitting = Math.max(0, f.sitting - dt); quadStep(f, dt, f.heading, 0, 2); look(f, m.x, m.y, 1.5);
    } else {
      const fade = clamp((t - (T0 + 4.4)) / 1.8, 0, 1), h = Math.atan2(side * 0.9, 1);
      quadStep(f, dt, h, 6, 2.5); quadStep(m, dt, h, 6, 2.5);
      f.alpha = 1 - fade; m.alpha = 1 - fade;
    }
    sync(P.mateItem);
  } else if (d > 0.8 && f.mode !== 'beside') {
    f.mode = 'come'; f.sitting = 0;
    quadStep(f, dt, Math.atan2(tx - f.x, ty - f.y), clamp(d * 1.6, 2.5, st >= 3 ? 30 : 12), 5);
  } else {
    f.mode = 'beside'; f.sitting = Math.min(0.9, f.sitting + dt * 1.5);
    quadStep(f, dt, f.heading, 0, 2); look(f, me.x, me.y, 1.5);
  }
  for (const q of [f, ...f.spine, ...f.tail]) {
    const dx = q.x - me.x, dy = q.y - me.y, dd = Math.hypot(dx, dy), R = 4.2;
    if (dd < R) { const push = (R - dd) / (dd || 1); moveAll(f, dx * push, dy * push); }
  }
  sync(P.item);
}
// After a counted run (slalom.js end): its trust grows (or, after a fall near it, slips back)
export function palEnd(S, o) {
  const P = PALS.get(S);
  if (P && P.cl && P.cl.adult && o.finished) { const c = cluesSeen(); if (!c.seen.includes('adult')) { c.seen.push('adult'); store.set(CLUE_KEY, c); } }
  if (!P || !HEART.pal.on) return;
  const m = palMem();
  if (o.finished) m.runs++;
  if (P.saw) m.seen++;
  if (P.mo === 'tracks' || (P.mo === 'glimpse' && P.saw)) if (!m.signs.includes(P.mo)) m.signs.push(P.mo);
  if (P.mo) m.last = P.mo;
  if (HEART.pal.trust == null) {
    m.t += trustGain({ ...o, falls: P.falls }) * (P.saw ? 1 : HEART.pal.unseen ?? 1);
    if (HEART.pal.setbacks && P.near) m.t -= 0.03 * P.near;
  }
  memSet(m);
}
// the card's line at the season's end
export function finaleLine(n) {
  const a = `That was the last run of Season ${n}.`;
  return HEART.pal.on && !HEART.pal.story && HEART.pal.ending === 'pair' && trustNow() >= 0.6 ? a + ' In spring, the fox went off with its mate.' : a;
}

// ---------- a person: the skier you race (rival) ----------
const RIVALS = new WeakMap();
// how she's moving, from where the pace was last drawn: { vx, speed }
export function rivalOf(S, p) {
  let R = RIVALS.get(S);
  if (!R) { R = { px: p.x, py: p.y, t: S.time, vx: 0, speed: 30 }; RIVALS.set(S, R); }
  const dt = (S.time || 0) - R.t;
  if (dt > 1e-3) {
    const vx = (p.x - R.px) / dt, vy = (p.y - R.py) / dt;
    if (Math.abs(vx) < 200 && vy > -50 && vy < 300) { R.vx += (vx - R.vx) * 0.35; R.speed += (Math.max(8, vy) - R.speed) * 0.35; }
    R.px = p.x; R.py = p.y; R.t = S.time;
  }
  return R;
}

// ---------- its mother: clues across the season, never solved ----------
// den: an empty den under boulders on an early course; tracks: an old grown fox's tracks that end
// at the edge of the cornice; adult: once a season, a grown fox far off on the ridge.
export const CLUES = { den: 2, tracks: 18, adult: 23 };
const CLUE_KEY = 'heart:clues';
const cluesSeen = () => { const m = store.get(CLUE_KEY, null); return m && m.season === seasonN() ? m : { season: seasonN(), seen: [] }; };
function cluesOf(S, V) {
  const cl = {};
  const n = S.gates.length, gy = k => S.gates[clamp(Math.round(k * (n - 1)), 0, n - 1)].y;
  if (S.course === CLUES.den) {
    const p = spotOff(S, gy(0.35), 24), dir = p.side;
    cl.den = { x: p.x, y: p.y };
    // old prints leading away from it, out toward the trees
    cl.prints = []; let x = p.x + dir * 4, y = p.y + 2;
    for (let i = 0; i < 26; i++) { x += dir * (1.2 + 0.4 * Math.sin(i)); y += 1.6; if (x < 1 || x > 99) break; cl.prints.push({ x: x + (i % 2 ? 0.5 : -0.5), y, a: 0.5 - i * 0.012 }); }
  }
  if (S.course === CLUES.tracks && (S.cornices || []).length) {
    const c = S.cornices[0], lx = lineX(S, c.y), x1 = lx < 50 ? 84 : 16, dir = lx < 50 ? 1 : -1;
    const yEnd = corniceY(c, x1) - 0.6;
    cl.prints = [];
    for (let i = 0; i < 34; i++) { const y = yEnd - (34 - i) * 2.1, x = x1 - dir * Math.sin((34 - i) * 0.18) * 5; cl.prints.push({ x: x + (i % 2 ? 0.45 : -0.45), y, a: 0.55 }); }
  }
  if (S.course === CLUES.adult && !cluesSeen().seen.includes('adult')) {
    const y = gy(0.55), side = lineX(S, y) < 50 ? 1 : -1, x = side > 0 ? 94 : 6;
    const a = palBody(x, y, Math.PI, 'adult', 'sit', 1);
    if (HEART.pal.look === 'arctic') a.K = coatOf(1);
    a.sitting = 0.9; a.alpha = 0.9; a.side = side;
    cl.adult = a; cl.adultItem = itemOf(a); V.items.push(cl.adultItem);
  }
  return cl;
}
// the grown fox: sits and looks at the young one, and once she's past, it gets up and goes
function adultStep(P, S, dt) {
  const a = P.cl && P.cl.adult;
  if (!a || a.gone) return;
  if (S.y > a.y + 18) { a.mode = 'leave'; a.sitting = Math.max(0, a.sitting - dt * 2); quadStep(a, dt, a.side * 1.7, 7, 2); a.alpha = Math.max(0, a.alpha - dt * 0.35); if (a.alpha <= 0) a.gone = true; }
  else { quadStep(a, dt, a.heading, 0, 2); const o = P.f && !P.f.gone && P.f.alpha > 0.5 ? P.f : S; look(a, o.x, o.y, 1.4); }
  sync(P.cl.adultItem);
}
function clueThings(S, sx, sy, u, top, bottom) {
  const P = PALS.get(S), cl = P && P.cl, out = [];
  for (const q of (P && P.tracks) || []) if (q.y > top - 2 && q.y < bottom + 2) out.push({ y: q.y - 50, draw: g => { g.fillStyle = `rgba(110,130,158,${q.a})`; g.beginPath(); g.ellipse(sx(q.x), sy(q.y), 0.3 * u, 0.4 * u, 0, 0, TAU); g.fill(); } });
  if (!cl) return out;
  for (const q of cl.prints || []) if (q.y > top - 2 && q.y < bottom + 2) out.push({ y: q.y - 50, draw: g => { g.fillStyle = `rgba(110,130,158,${q.a})`; g.beginPath(); g.ellipse(sx(q.x), sy(q.y), 0.32 * u, 0.42 * u, 0, 0, TAU); g.fill(); } });
  const d = cl.den;
  if (d && d.y > top - 12 && d.y < bottom + 12) out.push({ y: d.y, draw: g => {
    const x = sx(d.x), y = sy(d.y);
    g.fillStyle = 'rgba(70,95,130,.22)'; g.beginPath(); g.ellipse(x + 1.2 * u, y + 1.4 * u, 7 * u, 3.6 * u, 0, 0, TAU); g.fill();
    for (const [dx, dy, rx, ry, c] of [[-3.6, 0.4, 3.2, 2.4, '#97a1ab'], [3.4, 0.6, 3.4, 2.3, '#838d98'], [0, -1.2, 4.2, 2.9, '#a7b1bb']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx * u, y + dy * u, rx * u, ry * u, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#f7f9fb'; g.beginPath(); g.ellipse(x, y - 2.2 * u, 4.4 * u, 1.5 * u, 0, 0, TAU); g.fill();
    g.fillStyle = '#262b33'; g.beginPath(); g.ellipse(x, y + 1.2 * u, 1.7 * u, 1.1 * u, 0, 0, TAU); g.fill();
  } });
  return out;
}

// ---------- her fox's story: one card at a time, on the finish card ----------
const STORY_KEY = 'heart:story';
const storySeen = () => { const m = store.get(STORY_KEY, null); return m && m.season === seasonN() ? m : { season: seasonN(), seen: [] }; };
// Which card this run's finish shows, if any (and remember it). o: { finished, finale }.
export function storyDue(S, o = {}) {
  const P = PALS.get(S);
  if (!HEART.pal.on || !HEART.pal.story || !P || !o.finished) return null;
  const m = storySeen(), has = k => m.seen.includes(k), st = stageOf(trustNow());
  let key = null;
  if (o.finale && HEART.pal.ending === 'pair' && P.st >= 3 && !has('spring')) key = 'spring';
  else if (!has('first')) { if (P.saw) key = seasonN() > 1 && HEART.pal.ending === 'pair' ? 'next' : 'first'; }
  else { if (P.saw) for (const [k, n] of [['curious', 1], ['testing', 2], ['trusting', 3], ['companion', 4]]) if (st >= n && !has(k)) { key = k; break; }
    if (!key && S.course === CLUES.tracks && P.cl && P.cl.prints && !has('tracks')) key = 'tracks';
    if (!key && P.st === 0 && P.saw && !has('wary')) key = 'wary'; }
  if (!key) return null;
  m.seen.push(key === 'next' ? 'first' : key); if (key === 'next') m.seen.push('next');
  store.set(STORY_KEY, m);
  return key;
}
