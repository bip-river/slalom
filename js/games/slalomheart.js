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
  pal: { on: false, size: 1.3, kit: 0.68, grow: true, grown: 16, at: 'beside', falls: 'come', ending: 'pair' },
  // rival (round 2): a person, another skier in a teal jacket, skis the pace you chase.
  rival: { on: false, jacket: '#2f7a78' },
};
export const HEART_READ = (() => { const o = copy(HEART_V1); o.fox.on = true; o.finale.on = true; o.hill.on = false; return o; })();
export const HEART = copy(HEART_V1);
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
  const F = FINALES.get(S);
  if (!F || !F.torches.length) return [];
  const out = [];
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
const PALS = new WeakMap();
export const palOf = S => PALS.get(S) || null;
// a body drawn k times its grown size (a kit), laid out straight behind its head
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
const sync = it => { it.x = it.body.x; it.y = it.body.y; it.y0 = it.y1 = it.body.y; };
// Sets out her fox for this run, sitting by the start house. finished: courses she has finished
// (this season), for how grown it is.
export function palPlan(S, finished = 0) {
  if (!HEART.pal.on || S.mode !== 'course' || S.practice) return null;
  const k = HEART.pal.size * (HEART.pal.grow ? HEART.pal.kit + (1 - HEART.pal.kit) * clamp(finished / Math.max(1, HEART.pal.grown), 0, 1) : 1);
  const side = S.x < 50 ? 1 : -1;
  const f = sized(body(S.x + side * 5.5, S.y + 2.5, Math.PI - side * 0.6, 'start', 'sit'), k);
  f.side = side; f.sitting = 0.9; f.alpha = 1; f.kit = k;
  const V = S.visits || (S.visits = { next: {}, want: [], items: [] });
  const P = { f, k, side, t: 0, item: itemOf(f) };
  V.items.push(P.item);
  PALS.set(S, P);
  return P;
}
// out of the trees, rocks and logs it would run through
function clearOfThings(f, S) {
  for (const t of S.obs || []) {
    const r = (t.r || 2) + 1.6 * f.sc, dx = f.x - t.x, dy = f.y - t.y, d = Math.hypot(dx, dy);
    if (d < r) { const push = (r - d) / (d || 1); moveAll(f, dx * push, dy * push); }
  }
}
function palStep(S, dt) {
  const P = PALS.get(S);
  if (!P || S.ended) return;
  const f = P.f, A = HEART.pal;
  P.t += dt;
  if (!S.started) { f.sitting = 0.9; quadStep(f, dt, f.heading, 0, 2); look(f, S.x, S.y, 1.5); sync(P.item); return; }
  // her side of the line: the side with room
  if (S.x + P.side * 7 > 92) P.side = -1; else if (S.x + P.side * 7 < 8) P.side = 1;
  const down = S.down > 0, ahead = A.at === 'ahead';
  let tx, ty;
  if (down) { if (A.falls === 'come') { tx = S.x + P.side * 4.2; ty = S.y - 1; } else { tx = f.x; ty = f.y; } }
  else { tx = S.x + P.side * (ahead ? 5 : 7); ty = S.y + (ahead ? 12 : 1); }
  const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
  if (down && d < 1.4) {
    // by her, sitting, looking at her till she's up
    f.mode = 'nuzzle'; f.sitting = Math.min(0.9, (f.sitting || 0) + dt * 1.6);
    quadStep(f, dt, f.heading, 0, 2); look(f, S.x, S.y, 1.5);
  } else {
    f.mode = 'with'; f.sitting = Math.max(0, (f.sitting || 0) - dt * 3);
    const vx = down ? 0 : S.vx || 0, vy = down ? 0 : S.speed || 0;
    const wx = vx + dx * 3.5, wy = vy + dy * 3.5, w = Math.hypot(wx, wy);
    f.speed = Math.max(f.speed, w * 0.8);   // (it keeps up with her: no slow pick-up)
    quadStep(f, dt, w > 0.5 ? Math.atan2(wx, wy) : f.heading, down ? clamp(d * 2, 2, 14) : w, 8);
    if (!down) look(f, S.x, S.y, 0.5);
  }
  clearOfThings(f, S);
  keepClear(f, S);
  sync(P.item);
}
// After the line: it comes round to her side and sits; at the season's end, its mate.
function palFrame(S, dt, me, t, F) {
  const P = PALS.get(S), f = P.f;
  const side = P.side || 1, tx = me.x + side * 6, ty = me.y - 1.5, d = Math.hypot(tx - f.x, ty - f.y);
  const pair = F && HEART.pal.ending === 'pair', T0 = F ? F.hold - 7 : 1e9;
  if (f.mode === 'beside' && d > 2.5) f.mode = 'come';   // (she slid on in her stop: round to her side again)
  if (pair && t > T0) {
    // its mate comes out of the trees; the two touch noses, then go off together, into the trees
    if (!P.mate) {
      const m = sized(body(me.x + side * 34, me.y + 16, -side * 1.2, 'mate', 'walk'), 1); m.alpha = 0; m.side = side;
      P.mate = m; P.mateItem = itemOf(m); (S.visits.items || []).push(P.mateItem);
    }
    const m = P.mate, mx = f.x + side * 4.5, my = f.y + 1.5, md = Math.hypot(mx - m.x, my - m.y);
    m.alpha = Math.min(1, m.alpha + dt * 1.2);
    const go = t > T0 + 3.2;
    if (!go) {
      if (md > 1) quadStep(m, dt, Math.atan2(mx - m.x, my - m.y), clamp(md * 1.2, 2, 9), 3); else { quadStep(m, dt, m.heading, 0, 2); look(m, f.x, f.y, 1.4); }
      f.sitting = Math.max(0, f.sitting - dt); quadStep(f, dt, f.heading, 0, 2); look(f, m.x, m.y, 1.5);
    } else {
      // off down the hill toward the trees, side by side, fading into the dark
      const hx = side * 0.9, hy = 1;
      const fade = clamp((t - (T0 + 4.4)) / 1.8, 0, 1);
      quadStep(f, dt, Math.atan2(hx, hy), 6, 2.5); quadStep(m, dt, Math.atan2(hx, hy), 6, 2.5);
      f.alpha = 1 - fade; m.alpha = 1 - fade;
    }
    sync(P.mateItem);
  } else if (d > 0.8 && f.mode !== 'beside') {
    f.mode = 'come'; f.sitting = 0;
    quadStep(f, dt, Math.atan2(tx - f.x, ty - f.y), clamp(d * 1.6, 2.5, 30), 5);
  } else {
    f.mode = 'beside'; f.sitting = Math.min(0.9, (f.sitting || 0) + dt * 1.5);
    quadStep(f, dt, f.heading, 0, 2); look(f, me.x, me.y, 1.5);
  }
  // never on her: no part of it, nose to tail, nearer her than this
  for (const q of [f, ...f.spine, ...f.tail]) {
    const dx = q.x - me.x, dy = q.y - me.y, dd = Math.hypot(dx, dy), R = 4.2;
    if (dd < R) { const push = (R - dd) / (dd || 1); moveAll(f, dx * push, dy * push); }
  }
  sync(P.item);
}
// the card's line at the season's end
export function finaleLine(n) {
  const a = `That was the last run of Season ${n}.`;
  return HEART.pal.on && HEART.pal.ending === 'pair' ? a + ' In spring, the fox went off with its mate.' : a;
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
