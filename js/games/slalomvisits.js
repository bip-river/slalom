// Visitors to the Open hill (Jack's picks on the wild Open hill page, 2026-12-15 3:24 PM MT): things
// that happen only out there, now and then, each in its own way.
//
//   birds  ptarmigan, white on white, burst up as you pass close (no effect: the hill is alive)
//   fox    a red fox runs alongside a few gates when you're skiing well, then peels off (company)
//   moose  a moose, or a few elk, amble across the run: a big, slow, moving thing to go round
//   cat    at night, a groomer working down one side, lights on: behind it a strip of fresh
//          corduroy, faster snow, but the cat itself is in the way at its bottom end
//   hut    a lit warming hut off to one side, a short spur to its yard: ski through the yard to
//          win back a chance you've lost
//   stash  an untracked powder field off to one side behind a line of trees, its way in at the
//          top: deep, quiet, a touch slower, with bonus gates (each one a gate on your score)
//
// Where each goes is found as a den is (slalomwild.js): a copy of the run skis ahead on the hint
// line, and the visitor is set off that line, or timed to cross it ahead or behind (a moose), so
// the hint line never meets one and never needs to. Nothing here is random: it all comes from the
// run's seed, so a saved run comes back the same. The setter's skier never sees a visitor.

import { clamp } from '../core/util.js';
import { lightOpen, dayN, FREE_RIDE } from './slalomhill.js';
import { IMPACT, hitAnimal } from './slalomimpact.js';
import { WILDLIFE, memberAt, setRare } from './slalomwildlife.js';
import { foxArrive, foxLife, keepClear as keepBodyClear } from './slalomcompany.js';

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const r1 = v => Math.round(v * 10) / 10;

// on: any visitors. Each: on, from (none before this gate), gap (gates between chances of one, at
// least, up to twice that), chance (how many chances bring one). force: (the options page) this
// one next, soon, every time ('birds', 'moose'...).
// birds: near, how close you pass to put them up. fox: streak, gates made in a row before it
// comes; gates, how many it runs with you. moose: walk, its pace (units a second); herd, how many
// times it's a few elk instead. cat: dark, how dark it must be; drive, its pace down the hill;
// fast, how much faster the corduroy is. hut: one chance back, once per hut; dark: only when it's
// this dark (a lit hut at night). stash: slow, how much slower the deep powder is;
// bonus, bonus gates in it.
// (Jack's round-2 picks, 2026-12-15 5:48 PM MT: less often than first built (gaps doubled), the fox
// rare company, the warming hut only at night (dark, as the groomer's), no sluff. Round 3,
// 6:43 PM MT: "all of these things should be rarer still", the fox rarer than the rest, and the
// groomer bigger, its blade wider than a gate.)
export const VISITS = {
  on: true, force: '',
  birds: { on: true, from: 12, gap: 50, chance: 0.5, near: 12 },
  fox: { on: true, from: 80, gap: 300, chance: 0.4, streak: 8, gates: 5 },
  moose: { on: true, from: 50, gap: 240, chance: 0.6, walk: 7, herd: 0.35 },
  cat: { on: true, from: 60, gap: 150, chance: 0.8, dark: 0.55, drive: 7, fast: 1.08 },
  hut: { on: true, from: 100, gap: 200, chance: 0.6, dark: 0.55 },
  stash: { on: true, from: 80, gap: 400, chance: 0.6, slow: 0.92, bonus: 2 },
};
// (Jack, 2026-12-18: the fox the rarest of all, everything else rarer than it was: how often each
// comes is set in minutes of skiing, slalomwildlife.js RARE)
setRare(null, VISITS);
// the groomer's size against its first plan (blade 9.2 across, 12 long): drawn and run into alike
// (1.8: its blade 16.6 across, wider than any gate on the Open hill past Black)
export const CAT_SIZE = 1.8;
// the warming hut's size (its plan is 7.2 across) and its yard's (how near its middle counts)
export const HUT_SIZE = 1.85, YARD = { rx: 7.5, ry: 6.5 };
export const KINDS = ['birds', 'fox', 'moose', 'cat', 'hut', 'stash'];
// a kind's dials (forced by the options page: soon, and every few gates)
const dials = k => (VISITS.force === k ? { ...VISITS[k], on: true, from: 0, gap: 8, chance: 1, streak: 0 } : VISITS[k]);
export const setVisits = o => { for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object' && VISITS[k]) Object.assign(VISITS[k], v); else VISITS[k] = v; } };

// ---------- where things can go ----------

const gateNo = S => (S.gates[S.next] ? S.gates[S.next].n : 0);
const gateAt = (S, n) => S.gates.find(g => g.n === n);
const AREAS = ['ponds', 'chutes', 'walls', 'flats', 'slush', 'ridges', 'lakes', 'gusts'];
const LINES = ['ramps', 'crests', 'cornices', 'creeks'];
// nothing between y0 and y1 but snow, gates and trees? (x0..x1: only things that reach across there count)
// (wind: a gust blows across the snow and leaves nothing on it, so a lane down the side can take one)
function open(S, y0, y1, x0 = -1e9, x1 = 1e9, wind = false) {
  for (const k of AREAS) if (!(wind && k === 'gusts')) for (const p of S[k] || []) if (p.y0 != null && p.y1 > y0 - 8 && p.y0 < y1 + 8) return false;
  for (const k of LINES) for (const p of S[k] || []) if (p.y > y0 - 24 && p.y < y1 + 10 && !(p.half && (p.x + p.half < x0 - 6 || p.x - p.half > x1 + 6))) return false;
  for (const p of S.patches || []) if (p.y + (p.ry || 0) > y0 - 6 && p.y - (p.ry || 0) < y1 + 6 && p.x + (p.rx || 0) > x0 - 6 && p.x - (p.rx || 0) < x1 + 6) return false;
  for (const l of S.lifts || []) if (l.y1 > y0 - 30 && l.y0 < y1 + 30) return false;
  for (const d of S.dens || []) if (d.y > y0 - 60 && d.y < y1 + 30) return false;
  for (const c of S.clears || []) if (c.y1 > y0 - 10 && c.y0 < y1 + 10) return false;
  for (const v of (S.visits && S.visits.items) || []) if (v.y1 > y0 - 20 && v.y0 < y1 + 20 && v.kind !== 'birds' && v.kind !== 'fox') return false;
  return true;
}
const plainGate = g => g && !g.kind && !g.alt && !g.setup;
// where the hint line is at y: { x, t } (t: the copy's clock)
function hintAt(P, y) {
  for (let i = 1; i < P.length; i++) if (P[i][1] >= y) { const a = P[i - 1], b = P[i], k = clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1); return { x: a[0] + (b[0] - a[0]) * k, t: a[2] + (b[2] - a[2]) * k }; }
  return null;
}
// trees and rocks of the run's own in a zone go (out of sight; each step, as the setter may lay
// them out again): box [x0, x1, y0, y1]
function clearZone(S, z) { (S.clears || (S.clears = [])).push({ y0: Math.round(z[2]), y1: Math.round(z[3]), box: z.map(Math.round) }); }

// ---------- placing ----------

const PLACE = {
  birds(S, P, at, s) {
    for (let k = at + 4; k < at + 8; k++) {
      const a = gateAt(S, k), b = gateAt(S, k + 1);
      if (!a || !b) continue;
      const y = a.y + (b.y - a.y) * (0.3 + 0.4 * hash(s + k)), h = hintAt(P, y);
      if (!h || !open(S, y - 6, y + 6)) continue;
      const side = hash(s * 1.7 + k) < 0.5 ? -1 : 1, x = h.x + side * (6 + 7 * hash(s * 2.3 + k));
      if (x < 6 || x > 94 || S.obs.some(o => Math.hypot(o.x - x, o.y - y) < (o.r || 2) + 4)) continue;
      return { kind: 'birds', x: r1(x), y: r1(y), y0: y - 4, y1: y + 4, n: 3 + Math.floor(hash(s * 3.1 + k) * 5), seed: k, state: 'hid' };
    }
    return null;
  },
  moose(S, P, at, s) {
    const M = VISITS.moose, D = 230;
    for (let k = at + 5; k < at + 8; k++) {
      const a = gateAt(S, k), b = gateAt(S, k + 1);
      if (!plainGate(a) || !plainGate(b)) continue;
      const y = (a.y + b.y) / 2, h = hintAt(P, y), h0 = hintAt(P, y - D);
      if (!h || !h0 || y - D < S.y + 20 || !open(S, y - 30, y + 20)) continue;
      const elk = hash(s * 0.9 + k) < M.herd, life = WILDLIFE.on;
      // a cow moose now and then has her calf with her (life-like: slalomwildlife.js)
      const calf = !elk && life && hash(s * 1.7 + k) < 0.35;
      const n = elk ? 3 + Math.floor(hash(s + k * 3) * 2) : calf ? 2 : 1, sp = elk ? 8 * DEER.elk : 5.5, walk = M.walk * (elk ? 1.25 : 1);
      const dir = hash(s * 1.3 + k) < 0.5 ? 1 : -1, len = sp * (n - 1), T = h.t - h0.t;
      // across just ahead of the hint line (the last of them 10 past it as it comes by), or not yet there
      const ahead = hash(s * 2.9 + k) < 0.55;
      let it;
      if (life) {
        // its own way across, laid out from the seed: where its leader and its last are as the hint line comes by
        it = { kind: 'moose', y: r1(y), y0: y - 30, y1: y + 20, dir, walk, n, sp, elk, calf, trig: r1(y - D), t0: null, seed: k, T: r1(T), dur: Math.ceil(T + 70), track: 1, ox: 0, oy: 0 };
        const L = memberAt(it, 0, T);
        let back = 0;
        for (let m = 1; m < n; m++) { const q = memberAt(it, m, T); back = Math.max(back, (L.x - q.x) * dir); }
        const X = ahead ? h.x + dir * (12 + back) : h.x - dir * 17;
        it.ox = r1(X - L.x); it.oy = r1(y - L.y);
      } else {
        const X = ahead ? h.x + dir * (12 + len) : h.x - dir * 17;
        it = { kind: 'moose', x0: r1(X - dir * walk * T), y: r1(y), y0: y - 30, y1: y + 20, dir, walk, n, sp, elk, trig: r1(y - D), t0: null, seed: k };
      }
      // check it against the hint line, the whole way across
      let ok = true;
      for (const q of P) { if (q[1] < y - 40 || q[1] > y + 30) continue; for (const m of herd(it, q[2] - h0.t)) if (onDeer(it, m, q[0], q[1], 4)) ok = false; }
      // and never through a gate's flags (they'd stand in them, or walk through the flags drawn
      // standing up from the pole's foot), the whole time they're in sight
      const poles = S.gates.filter(g => Math.abs(g.y - y) < 40).flatMap(g => g.kind === 'single' ? [[g.pole, g.y]] : g.kind === 'closed' ? [[g.x, g.y - g.h / 2], [g.x, g.y + g.h / 2]] : [g, g.alt, g.alt2].filter(Boolean).flatMap(o => [o.x - o.w / 2, o.x + o.w / 2]).map(x => [x, g.y]));
      let x0 = 1e9, x1 = -1e9, ya = y - 6, yb = y + 10;
      for (let t = 0; ok && t < T + 120 / walk; t += 0.25) for (const m of herd(it, t)) {
        if (m.x > -5 && m.x < 105) {
          if (life ? poles.some(([px, py]) => onDeer(it, m, px, py, 1.5) || onDeer(it, m, px, py - 4, 1)) : poles.some(([px, py]) => Math.abs(m.x - px) < 5.5 && m.y > py - 8.5 && m.y < py + 3)) ok = false;
          x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x);
          if (life) { ya = Math.min(ya, m.y - 6); yb = Math.max(yb, m.y + 8); }
        }
      }
      if (!ok) continue;
      if (life) { it.y0 = Math.min(it.y0, ya - 20); it.y1 = Math.max(it.y1, yb + 10); }
      clearZone(S, life ? [x0 - 8, x1 + 8, ya, yb] : [Math.min(it.x0, it.x0 + dir * walk * T) - 8, Math.max(it.x0, it.x0 + dir * walk * T) + 8, y - 6, y + 10]);
      return it;
    }
    return null;
  },
  cat(S, P, at, s) {
    const C = VISITS.cat, n0 = dayN(S);
    if (lightOpen(n0 + 3).dark < C.dark || lightOpen(n0 + 12).dark < C.dark) return null;
    // (its working stretch: four gates or more ahead, its lane down one side; kept short, as at
    // the top the hill is seldom quiet for long: a longer stretch, at its size, almost never fit)
    const a = gateAt(S, at + 3), z = gateAt(S, at + 6) || S.gates[S.gates.length - 1];
    if (!a || !z || z.y - a.y < 160) return null;
    for (const side of hash(s) < 0.5 ? [-1, 1] : [1, -1]) {
      const x = side < 0 ? 9.5 + CAT_SIZE + 3 * hash(s * 3) : 90.5 - CAT_SIZE - 3 * hash(s * 3);
      // (room for its blade, CAT_SIZE x 9.2 across, and a little more: kept clear of your line by
      // 8 past the blade's end, of every gate's flags by 6)
      const c = CAT_SIZE / 1.35, half = 4.6 * CAT_SIZE;
      if (!open(S, a.y, z.y, x - half - 2, x + half + 2, true)) continue;
      if (P.some(q => q[1] > a.y - 20 && q[1] < z.y + 20 && Math.abs(q[0] - x) < half + 8)) continue;
      if (S.gates.some(g => g.y > a.y - 20 && g.y < z.y + 20 && Math.abs(g.x - x) < (g.w || 0) / 2 + half + 6)) continue;
      clearZone(S, [x - 11 * c, x + 11 * c, a.y - 10, z.y + 160]);
      return { kind: 'cat', x: r1(x), y: r1(a.y + 160), top: r1(a.y), y0: a.y, y1: z.y + 160, end: r1(z.y + 150), side, seed: at };
    }
    return null;
  },
  hut(S, P, at, s) {
    const n0 = dayN(S);
    if (lightOpen(n0 + 4).dark < VISITS.hut.dark || lightOpen(n0 + 10).dark < VISITS.hut.dark) return null;
    for (let k = at + 5; k < at + 7; k++) {
      const a = gateAt(S, k), b = gateAt(S, k + 1);
      if (!a || !b) continue;
      const y = (a.y + b.y) / 2;
      for (const side of hash(s + k) < 0.5 ? [-1, 1] : [1, -1]) {
        // the yard (x, y) in front of the hut, the hut (hx, hy) just up the hill from it at the edge
        const x = side < 0 ? 18 : 82;
        if (!open(S, y - 30, y + 30, x - 14, x + 14)) continue;
        if (P.some(q => Math.abs(q[1] - y) < 30 && Math.abs(q[0] - x) < 18)) continue;
        if (S.gates.some(g => Math.abs(g.y - y) < 34 && Math.abs(g.x - x) < (g.w || 0) / 2 + 14)) continue;
        clearZone(S, [side < 0 ? 0 : x - 11, side < 0 ? x + 11 : 100, y - 20, y + 14]);
        return { kind: 'hut', x, y: r1(y), hx: side < 0 ? 7.5 : 92.5, hy: r1(y - 7.5), side, y0: y - 30, y1: y + 30, used: false, seed: k, style: Math.floor(hash(s * 4.1 + k) * 3) };
      }
    }
    return null;
  },
  stash(S, P, at, s) {
    const T = VISITS.stash;
    const a = gateAt(S, at + 4), b = gateAt(S, at + 6);
    if (!a || !b || b.y - a.y < 110) return null;
    const y0 = a.y, y1 = b.y;
    for (const side of hash(s) < 0.5 ? [-1, 1] : [1, -1]) {
      const xf = side < 0 ? 14 : 86, rx = 10, edge = xf - side * (rx + 3);
      if (!open(S, y0, y1, xf - 16, xf + 16)) continue;
      if (P.some(q => q[1] > y0 - 10 && q[1] < y1 + 10 && Math.abs(q[0] - edge) < 12)) continue;
      if (S.gates.some(g => g.y > y0 - 10 && g.y < y1 + 10 && Math.abs(g.x - edge) < (g.w || 0) / 2 + 9)) continue;
      // the tree line between the run and the stash, its way in at the top, open at the bottom
      const trees = [];
      for (let y = y0 + 30, i = 0; y < y1 - 12; y += 8.5 + 3.5 * hash(s + y), i++) trees.push({ x: r1(edge + (i % 2 ? 1.6 : -1.6) + (hash(y * 1.3) - 0.5) * 1.2), y: r1(y), r: 2.6 });
      const gates = [];
      for (let i = 0; i < T.bonus; i++) { const gy = y0 + (y1 - y0) * (0.48 + 0.3 * i); gates.push({ x: r1(xf + (i % 2 ? 2 : -2) * side), y: r1(gy), w: 10, got: false }); }
      clearZone(S, [side < 0 ? 0 : edge - 4, side < 0 ? edge + 4 : 100, y0 - 4, y1 + 6]);
      return { kind: 'stash', x: xf, rx, edge, side, y0, y1, trees, gates, seed: at };
    }
    return null;
  },
};

// The animals (slalomfauna.js draws them from above, in metres): FAUNA.m is hill units to a
// metre, drawn larger than life (as the skier is) so they read at speed on a phone. DEER spaces a
// herd out. Is (x, y) on this one (m: where it is, the snow under its middle), give or
// take pad? Its footprint: rump to nose along the way it walks, and its depth across.
export const FAUNA = { m: 4.2 };
export const DEER = { moose: 1.8, elk: 1.55 };
// (one walking its own way: along the way it faces, m.h; a calf smaller)
function onDeer(it, m, x, y, pad) {
  const k = FAUNA.m * (it.calf && m.i > 0 ? 0.68 : 1);
  if (m.h != null && !m.react) {
    const c = Math.cos(m.h), sn = Math.sin(m.h), dx = x - m.x, dy = y - m.y, along = dx * c + dy * sn, across = -dx * sn + dy * c;
    return along > -1.2 * k - 0.6 - pad && along < (it.elk ? 2.0 : 2.15) * k + 0.4 + pad && Math.abs(across) < 0.5 * k + 0.9 + pad;
  }
  const along = (x - m.x) * it.dir;
  return along > -1.2 * k - 0.6 - pad && along < (it.elk ? 2.0 : 2.15) * k + 0.4 + pad && Math.abs(y - m.y) < 0.5 * k + 0.9 + pad;
}
// the herd where they are t seconds after setting off (one she's hit goes its own way: react)
function herd(it, t) {
  const out = [];
  for (let i = 0; i < it.n; i++) {
    const R = it.react && it.react[i];
    if (R) out.push({ x: R.x, y: R.y, react: R, i });
    else if (it.track) { const p = memberAt(it, i, Math.max(0, t)); out.push({ x: it.ox + p.x, y: it.oy + p.y, h: p.h, act: p.act, v: p.v, s: p.s, i, vx: Math.cos(p.h) * p.v, vy: Math.sin(p.h) * p.v }); }
    else out.push({ x: it.x0 + it.dir * it.walk * t - it.dir * it.sp * i, y: it.y + 0.7 * t + i * 1.6 * DEER.elk * (i % 2 ? 1 : -1), i });
  }
  return out;
}
// An animal she's hit (IMPACT): it keeps its own place and way from then on. kind: flinch (shies
// a step away and walks on, quicker), stagger (knocked a few steps sideways, legs splayed, then on
// at a trot), down (off its feet onto its side, a moment, scrambles up and runs). The rest of the
// herd startles and trots on. R.p: how far through; R.face the way it heads (radians, from +x).
// (how long each takes, seconds: shove, down on the snow, getting up)
export const REACT = { flinch: [0.35, 0, 0], stagger: [0.8, 0, 0], down: [0.45, 1.3, 0.7] };
// after the hit and before it runs: how long it stands and stares at her (s), as big animals do
export const STARE = { flinch: 0.25, stagger: 0.55, down: 0.35 };
function startReact(S, it, i, m, a) {
  const base = herd({ ...it, react: null }, S.time - it.t0);
  it.react = it.react || [];
  const away = a ? a.from : 1;
  it.react[i] = { kind: a ? a.react : 'flinch', where: a ? a.where : 'flank', at: S.time, x: m.x, y: m.y, hit: true,
    // shoved along the way she was going, and on away from her
    vx: (a ? a.push[0] : 0) - away * (a && a.react === 'down' ? 4 : 2), vy: a ? a.push[1] + 1.5 : 1.5, fall: -away * it.dir, run: 0, p: 0,
    // (then off the way it was knocked, away from her: turning round if that's back the way it came)
    go: 0 };
  { const R = it.react[i]; R.go = Math.abs(R.vx) > 1 ? Math.sign(R.vx) : Math.sign(m.x - S.x) || it.dir; }
  // the others startle: they trot on, a little faster
  for (let j = 0; j < it.n; j++) if (!it.react[j]) { const go = Math.sign(base[j].x - S.x) || it.dir; it.react[j] = { kind: 'startle', at: S.time, x: base[j].x, y: base[j].y, vx: go * it.walk * 1.8, vy: 1.2, run: 1, p: 0, go }; }
}
function reactStep(S, it, dt) {
  for (const R of it.react) {
    if (!R) continue;
    const e = S.time - R.at, T = REACT[R.kind] || [0, 0, 0];
    if (R.kind === 'startle') { R.x += R.vx * dt; R.y += R.vy * dt; R.p = Math.min(1, e / 0.6); continue; }
    if (e < T[0]) {
      // shoved: carried along by her push, slowing
      const k = 1 - e / T[0];
      R.x += R.vx * k * dt * 2; R.y += R.vy * k * dt * 2;
      R.p = e / T[0]; R.phase = 'shove';
    } else if (e < T[0] + T[1]) { R.phase = 'down'; R.p = (e - T[0]) / T[1]; }
    else if (e < T[0] + T[1] + T[2]) { R.phase = 'up'; R.p = (e - T[0] - T[1]) / T[2]; }
    else if (e < T[0] + T[1] + T[2] + (STARE[R.kind] || 0)) { R.phase = 'stare'; R.p = (e - T[0] - T[1] - T[2]) / (STARE[R.kind] || 1); }
    else {
      // away at a run (or on at a quick walk after a flinch), away from her, off the side of the run
      R.phase = 'go';
      const sp = it.walk * (R.kind === 'flinch' ? 1.6 : 2.6);
      R.run = Math.min(1, (R.run || 0) + dt * 2);
      R.x += (R.go || it.dir) * sp * R.run * dt; R.y += 1.2 * dt;
    }
  }
  // gone well off the run: the visit is over
  if (it.react.every(R => !R || R.x < -20 || R.x > 120)) it.y1 = Math.min(it.y1, S.y - 1);
}

// ---------- the scout: a copy skiing ahead on the hint line ----------

const JOB = { per: 60, most: 60 * 16 };
const jobs = new WeakMap();
function scoutJob(S, at) {
  const { look, ...rest } = S;
  const C = structuredClone(rest);
  C.planner = true; C.look = null; C.gen = { ...C.gen, y: 1e9 }; C.bear = null; C.dens = []; C.wild = null; C.visits = null;
  return { C, end: at + 12, path: [], i: 0, t0: C.time };
}
// the path, once skied (undefined while it skis on, null if the copy fell)
function scoutOn(J, sim) {
  const C = J.C;
  for (let k = 0; k < JOB.per; k++, J.i++) {
    if (C.ended || J.i >= JOB.most || gateNo(C) > J.end || !C.gates[C.next]) return J.path;
    sim.steer(C, sim.follow(C));
    const ev = sim.step(C, 1 / 60);
    if (ev.some(e => e.fall || (e.gate && !e.made))) return null;
    if (!(C.air > 0) && J.i % 2 === 0) J.path.push([r1(C.x), r1(C.y), Math.round((C.time - J.t0) * 1000) / 1000]);
  }
  return undefined;
}

// ---------- each step ----------

// Moves the visitors on. Returns { knock, kind } if you run into one.
export function visitStep(S, dt, ev, sim) {
  S.lifeTop = 1;
  if (S.mode !== 'open' || S.planner || !VISITS.on) return null;
  const V = S.visits || (S.visits = { next: {}, want: [], items: [] });
  const at = gateNo(S);
  // which are due
  KINDS.forEach((k, i) => {
    const d = dials(k);
    if (!d.on || k === 'fox') return;
    if (V.next[k] == null || V.next[k] > at + d.gap * 2) V.next[k] = Math.max(at, d.from) + Math.floor(hash(S.seed * 0.11 + i * 7.3) * d.gap);
    if (at < V.next[k] || V.want.includes(k)) return;
    if (hash(S.seed * 1.91 + V.next[k] * 0.37 + i) < d.chance) V.want.push(k);
    else V.next[k] = at + Math.round(d.gap * (1 + hash(S.seed + at * 0.53 + i)));
  });
  // a scout for them, and set them out on its line
  if (V.want.length && !S.bear) {
    let J = jobs.get(S);
    if (!J) jobs.set(S, J = scoutJob(S, at));
    const P = scoutOn(J, sim);
    if (P !== undefined) {
      jobs.delete(S);
      for (const k of V.want) {
        const it = P && P.length > 20 ? PLACE[k](S, P, at, S.seed * 0.013 + at * 1.7 + KINDS.indexOf(k)) : null;
        if (it) { V.items.push(it); V.next[k] = at + Math.round(dials(k).gap * (1 + hash(S.seed + at * 0.41))); }
        else V.next[k] = at + 2;
      }
      V.want = [];
    }
  }
  // the fox: not set out ahead, it comes when you're skiing well (in a Free ride with Zen's arctic
  // fox, slalomcompany.js, it steps aside)
  const fx = dials('fox');
  if (fx.on && !(S.free && FREE_RIDE.on && FREE_RIDE.fox !== 'none') && !V.items.some(v => v.kind === 'fox') && !S.bear && S.down === 0) {
    if (V.next.fox == null || V.next.fox > at + fx.gap * 2) V.next.fox = Math.max(at, fx.from) + Math.floor(hash(S.seed * 0.77) * fx.gap);
    if (at >= V.next.fox && (S.streak || 0) >= fx.streak) {
      if (hash(S.seed * 2.7 + at) < fx.chance) {
        const side = S.x < 50 ? 1 : -1;
        if (WILDLIFE.on) {
          // life-like: she comes on it ahead, about its own business; it watches, then runs with her a few gates
          const view = { top: S.y - 25, bottom: S.y + 75 }, body = foxArrive({ view }, S, 'redfoxH');
          if (body) { V.items.push({ kind: 'fox', body, dust: [], view, x: body.x, y: body.y, side: body.side, until: at + fx.gates, y0: body.y, y1: body.y, seed: at }); ev.push({ visit: 'fox' }); }
        } else {
          V.items.push({ kind: 'fox', x: r1(side < 0 ? -6 : 106), y: r1(S.y - 4), vx: 0, vy: S.speed, side, until: at + fx.gates, phase: 'run', gait: 0, y0: S.y, y1: S.y, seed: at });
          ev.push({ visit: 'fox' });
        }
      }
      V.next.fox = at + Math.round(fx.gap * (1 + hash(S.seed + at * 0.29)));
    }
  }
  // each, on
  let hit = null;
  for (const it of V.items) {
    const r = STEP[it.kind](S, it, dt, ev, at);
    if (r && !hit) hit = r;
  }
  V.items = V.items.filter(it => !it.gone && (it.y1 == null || it.y1 > S.y - 160));
  return hit;
}

// The fox never touches the skier, or runs over or under her (Jack, 2026-12-17: it's company, not
// an obstacle). Both are long things seen from above: the fox from the tip of its brush to its
// nose along the way it runs (slalomfauna.js draws it FAUNA.m x 1.7 to a metre), the skier along
// her skis. room: how much snow is always left between them, in hill units; ahead: how far ahead
// (seconds of her sideways speed) it reads where she's going. on: false is as through 0.18.0.
export const FOX_ROOM = { on: true, room: 2.5, ahead: 0.35 };
export const setFoxRoom = o => Object.assign(FOX_ROOM, o);
const FOX_LEN = { back: 0.94, front: 0.64, half: 0.16 };   // (in FAUNA.m x 1.7: brush tip, nose, flank)
const SKIS = { back: 4.6, front: 5.5, half: 2.2 };       // (hill units: ski tails, tips, shoulders and poles)
// the fox's and the skier's long axes, as segments, and each one's half width
export function foxLine(it) {
  const k = FAUNA.m * 1.7, vx = it.vx || 0, vy = Math.max(1, it.vy || 0), d = Math.hypot(vx, vy), ux = vx / d, uy = vy / d;
  return [[it.x - ux * FOX_LEN.back * k, it.y - uy * FOX_LEN.back * k], [it.x + ux * FOX_LEN.front * k, it.y + uy * FOX_LEN.front * k], FOX_LEN.half * k];
}
export function skierLine(S) {
  const vx = S.down > 0 ? 0 : S.vx, vy = Math.max(20, S.speed), d = Math.hypot(vx, vy), ux = vx / d, uy = vy / d;
  return [[S.x - ux * SKIS.back, S.y - uy * SKIS.back], [S.x + ux * SKIS.front, S.y + uy * SKIS.front], SKIS.half];
}
// the gap between two segments' nearest points (0 if they cross)
function segGap(a, b, c, d) {
  const pt = (p, q, r) => { const dx = r[0] - q[0], dy = r[1] - q[1], L = dx * dx + dy * dy || 1, t = clamp(((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / L, 0, 1); return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dy * t); };
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 0;
  return Math.min(pt(a, c, d), pt(b, c, d), pt(c, a, b), pt(d, a, b));
}
// how much snow lies between the fox and the skier (below 0: they overlap)
export function foxGap(S, it) {
  const [a, b, w1] = foxLine(it), [c, d, w2] = skierLine(S);
  return segGap(a, b, c, d) - w1 - w2;
}
// Too close: the fox shies away, out to its own side or back up the hill, whichever is the
// smaller step (never across her), and keeps going that way.
function keepClear(S, it, dt) {
  // (its run carries each step, which turns it a little, so it looks again)
  for (let i = 0; i < 4 && foxGap(S, it) < FOX_ROOM.room; i++) shy(S, it, dt);
}
function shy(S, it, dt) {
  const need = FOX_ROOM.room;
  const x0 = it.x, y0 = it.y, side = Math.sign(it.x - S.x) || it.side || 1;
  let best = null;
  for (let s = 0.25; s <= 40 && !best; s += 0.25) {
    for (const [dx, dy] of [[side * s, 0], [0, -s], [side * s * 0.7, -s * 0.7]]) {
      it.x = x0 + dx; it.y = y0 + dy;
      if (foxGap(S, it) >= need) { best = [dx, dy]; break; }
    }
  }
  if (!best) best = [side * 40, 0];
  it.x = x0 + best[0]; it.y = y0 + best[1];
  // (its run carries the step: it doesn't drift straight back in)
  const vx0 = it.vx, vy0 = it.vy;
  if (dt > 0) { it.vx += clamp(best[0] / dt * 0.5, -30, 30); it.vy = Math.min(it.vy, S.speed + clamp(best[1] / dt * 0.5, -20, 0)); }
  // (and, turned by that, still clear: else it keeps the way it was running)
  if (foxGap(S, it) < need) { it.vx = vx0; it.vy = vy0; }
}

// After the skier has moved (step() calls this last, every frame, down or up): the fox shies
// from where she is now, not only where she was.
export function foxClear(S, dt) {
  if (!FOX_ROOM.on || !S.visits || S.planner) return;
  for (const it of S.visits.items) if (it.kind === 'fox' && !it.gone) { if (it.body) { if (!it.body.dive) keepBodyClear(it.body, S); } else keepClear(S, it, dt); }
}

const STEP = {
  birds(S, it, dt, ev) {
    if (it.state === 'hid' && S.down === 0 && Math.abs(S.y - it.y) < VISITS.birds.near * 0.8 && Math.abs(S.x - it.x) < VISITS.birds.near) {
      it.state = 'up'; it.at = S.time; it.dir = it.x < S.x ? -1 : 1; ev.push({ visit: 'birds', x: it.x });
    }
    if (it.state === 'up' && S.time - it.at > 4) it.gone = true;
    return null;
  },
  fox(S, it, dt, ev, at) {
    if (it.body) {
      // life-like (slalomcompany.js foxLife): runs with her till it's run its gates, or she falls, or a bear
      const f = it.body;
      foxLife(it, f, S, dt, { x: S.down > 0 ? 0 : S.vx || 0, y: S.down > 0 ? 0 : S.speed || 0 }, { chase: 1, until: () => at > it.until || S.down > 0 || !!S.bear });
      it.x = f.x; it.y = f.y; it.y0 = it.y1 = f.y;
      for (const d of it.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.97; d.vy *= 0.97; }
      it.dust = it.dust.filter(d => d.age < d.life);
      if (f.gone) it.gone = true;
      return null;
    }
    // (it reads where you're going, not only where you are: FOX_ROOM.ahead seconds of your sideways speed)
    const lead = S.x + (FOX_ROOM.on ? S.vx * FOX_ROOM.ahead : 0);
    let want = it.phase === 'run' ? { x: clamp(lead + it.side * 14, 5, 95), y: S.y + 1 + 2.5 * Math.sin(S.time * 1.3 + it.seed) } : { x: it.side * 140 + 50, y: it.y + 30 };
    // (pressed to the edge on its side, it drops back and runs in your tracks a little way behind,
    // far enough back that its nose stays clear of your ski tails)
    if (it.phase === 'run' && Math.abs(want.x - lead) < 11) want = FOX_ROOM.on ? { x: S.x + it.side * 5, y: S.y - 17 } : { x: S.x + it.side * 4, y: S.y - 10 };
    // (and it runs round the trees and rocks, not through them, out in the open where you can see it)
    if (it.phase === 'run') for (const o of S.obs) {
      if (o.kind === 'block' || Math.abs(o.y - it.y - 2) > 6) continue;
      const d = it.x - o.x, room = (o.r || 2) + 3;
      if (Math.abs(d) < room) want.x += (d >= 0 ? 1 : -1) * (room - Math.abs(d)) * 2;
    }
    if (it.phase === 'run' && (at > it.until || S.down > 0 || S.bear)) {
      it.phase = 'off'; it.at = S.time;
      // (it peels off on the side it's on, never across her)
      if (FOX_ROOM.on) it.side = Math.sign(it.x - S.x) || it.side;
    }
    const sp = it.phase === 'run' ? Math.max(20, S.speed) : Math.max(10, S.speed * 0.5);
    const dx = want.x - it.x, dy = want.y - it.y, d = Math.hypot(dx, dy) || 1;
    const k = it.phase === 'run' ? Math.min(1, dt * 3) : Math.min(1, dt * 2);
    it.vx += ((dx / d) * Math.min(sp * 1.4, d * 4 + sp * 0.3) - it.vx) * k;
    it.vy += ((it.phase === 'run' ? S.speed + dy * 2 : (dy / d) * sp) - it.vy) * k;
    it.x += it.vx * dt; it.y += it.vy * dt;
    // (never on or through her: Jack, 2026-12-17, "should not have any collision or unrealistic overlap")
    if (FOX_ROOM.on) keepClear(S, it, dt);
    it.gait += dt * (3 + Math.hypot(it.vx, it.vy) * 0.08);
    it.y0 = it.y1 = it.y;
    if (it.phase === 'off' && (it.x < -15 || it.x > 115 || S.y - it.y > 120)) it.gone = true;
    return null;
  },
  moose(S, it, dt, ev) {
    if (it.t0 == null && S.y >= it.trig) { it.t0 = S.time; ev.push({ visit: 'moose', elk: !!it.elk }); }
    if (it.t0 == null) return null;
    if (it.react) reactStep(S, it, dt);
    if (S.down > 0 || S.air > 0) return null;
    const list = herd(it, S.time - it.t0);
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!onDeer(it, m, S.x, S.y, 0) || (it.react && it.react[i] && it.react[i].hit)) continue;
      const kind = it.elk ? 'elk' : 'moose';
      if (!IMPACT.on || !IMPACT.animals.on) return { knock: { x: m.x, y: m.y }, kind };
      // where she hit it, how fast and how hard (slalomimpact.js): it flinches, staggers or goes down
      const k = FAUNA.m, c = m.h != null ? Math.cos(m.h) : it.dir, mid = { x: m.x + c * 0.45 * k, y: m.y + (m.h != null ? Math.sin(m.h) * 0.45 * k : 0) };
      const r = hitAnimal(S, kind, mid, ev, { vx: m.react ? 0 : m.vx != null ? m.vx : it.dir * it.walk, vy: m.vy != null ? m.vy : 0.7, dir: it.dir, len: 1.7 * k });
      startReact(S, it, i, m, r.animal);
      return r.fall ? { knock: { x: m.x, y: m.y }, kind, fall: r } : null;
    }
    return null;
  },
  cat(S, it, dt) {
    if (it.y < it.end) it.y = Math.min(it.end, it.y + VISITS.cat.drive * dt);
    if (S.down > 0 || S.air > 0) return null;
    const dx = Math.abs(S.x - it.x);
    if (dx < 4.6 * CAT_SIZE && S.y > it.y - 6.5 * CAT_SIZE && S.y < it.y + 5.8 * CAT_SIZE && !(it.hitAt > S.time - 1)) { it.hitAt = S.time; return { knock: { x: it.x, y: it.y }, kind: 'snowcat' }; }
    // the corduroy behind it
    if (dx < 4 * CAT_SIZE && S.y > it.top && S.y < it.y - 6.5 * CAT_SIZE) { S.lifeTop = VISITS.cat.fast; S.cord = S.time; }
    return null;
  },
  hut(S, it, dt, ev) {
    if (S.down > 0 || S.air > 0) return null;
    if (Math.abs(S.x - it.hx) < 3.6 * HUT_SIZE && S.y > it.hy - 3.5 && S.y < it.hy + 1.2 && !(it.hitAt > S.time - 1)) { it.hitAt = S.time; return { knock: { x: it.hx, y: it.hy }, kind: 'hut' }; }
    if (!it.used && Math.hypot((S.x - it.x) / YARD.rx, (S.y - it.y) / YARD.ry) < 1) {
      it.used = true;
      const lost = S.missed + S.falls - (S.warm || 0);
      if (!S.free && lost > 0) { S.warm = (S.warm || 0) + 1; ev.push({ visit: 'warm' }); }
      else ev.push({ visit: 'yard' });
    }
    return null;
  },
  stash(S, it, dt, ev) {
    if (S.down > 0 || S.air > 0) return null;
    for (const t of it.trees) if (!t.hit && Math.abs(t.y - S.y) < 3 && Math.abs(t.x - S.x) < t.r + 0.6) { if (IMPACT.on) t.hit = true; return { knock: { x: t.x, y: t.y }, kind: 'tree' }; }
    const inside = S.y > it.y0 && S.y < it.y1 && Math.abs(S.x - it.x) < it.rx + 2;
    if (inside) { S.lifeTop = VISITS.stash.slow; S.powder = S.time; if (!it.in) { it.in = true; ev.push({ visit: 'stash' }); } }
    for (const g of it.gates) {
      if (g.got || g.passed || S.y < g.y) continue;
      g.passed = true;
      if (Math.abs(S.x - g.x) < g.w / 2) { g.got = true; g.at = S.time; S.stash = (S.stash || 0) + 1; ev.push({ visit: 'bonus' }); }
    }
    return null;
  },
};

// for the drawing
export const herdOf = (S, it) => herd(it, it.t0 == null ? 0 : S.time - it.t0);
