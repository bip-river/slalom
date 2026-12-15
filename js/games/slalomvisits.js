// Visitors to the Open hill (Jack's picks on the wild Open hill page, 2026-12-15 3:24 PM MT): things
// that happen only out there, now and then, each in its own way.
//
//   birds  ptarmigan, white on white, burst up as you pass close (no effect: the hill is alive)
//   fox    a red fox runs alongside a few gates when you're skiing well, then peels off (company)
//   moose  a moose, or a few elk, amble across the run: a big, slow, moving thing to go round
//   cat    at night, a groomer working down one side, lights on: behind it a strip of fresh
//          corduroy, faster snow, but the cat itself is in the way at its bottom end
//   sluff  loose snow pours down across the run from one side, ahead of you: in it while it flows,
//          it drags you and slows you right down; then it settles (just before the hint line
//          gets there: go faster than that and you're in it)
//   hut    a lit warming hut off to one side, a short spur to its yard: ski through the yard to
//          win back a chance you've lost
//   stash  an untracked powder field off to one side behind a line of trees, its way in at the
//          top: deep, quiet, a touch slower, with bonus gates (each one a gate on your score)
//
// Where each goes is found as a den is (slalomwild.js): a copy of the run skis ahead on the hint
// line, and the visitor is set off that line, or timed to cross it ahead or behind (moose, sluff), so
// the hint line never meets one and never needs to. Nothing here is random: it all comes from the
// run's seed, so a saved run comes back the same. The setter's skier never sees a visitor.

import { clamp } from '../core/util.js';
import { lightOpen } from './slalomhill.js';

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const r1 = v => Math.round(v * 10) / 10;

// on: any visitors. Each: on, from (none before this gate), gap (gates between chances of one, at
// least, up to twice that), chance (how many chances bring one). force: (the options page) this
// one next, soon, every time ('birds', 'moose'...).
// birds: near, how close you pass to put them up. fox: streak, gates made in a row before it
// comes; gates, how many it runs with you. moose: walk, its pace (units a second); herd, how many
// times it's a few elk instead. cat: dark, how dark it must be; drive, its pace down the hill;
// fast, how much faster the corduroy is. sluff: flow, how fast it pours; last, seconds it keeps pouring once its front has run its
// length (across most of the run);
// drag, how hard it slows you (a share of your speed a second); push, how hard it carries you
// across. hut: one chance back, once per hut. stash: slow, how much slower the deep powder is;
// bonus, bonus gates in it.
export const VISITS = {
  on: true, force: '',
  birds: { on: true, from: 12, gap: 14, chance: 0.6, near: 12 },
  fox: { on: true, from: 40, gap: 45, chance: 0.7, streak: 8, gates: 5 },
  moose: { on: true, from: 50, gap: 70, chance: 0.6, walk: 7, herd: 0.35 },
  cat: { on: true, from: 60, gap: 40, chance: 0.8, dark: 0.55, drive: 7, fast: 1.08 },
  sluff: { on: true, from: 110, gap: 80, chance: 0.55, flow: 30, last: 0.35, drag: 1.6, push: 16 },
  hut: { on: true, from: 100, gap: 140, chance: 0.6 },
  stash: { on: true, from: 80, gap: 120, chance: 0.6, slow: 0.92, bonus: 2 },
};
// the groomer's size against its first plan (blade 9.2 across, 12 long): drawn and run into alike
export const CAT_SIZE = 1.35;
// the warming hut's size (its plan is 7.2 across) and its yard's (how near its middle counts)
export const HUT_SIZE = 1.85, YARD = { rx: 7.5, ry: 6.5 };
export const KINDS = ['birds', 'fox', 'moose', 'cat', 'sluff', 'hut', 'stash'];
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
      const elk = hash(s * 0.9 + k) < M.herd, n = elk ? 3 + Math.floor(hash(s + k * 3) * 2) : 1, sp = elk ? 7 : 5.5, walk = M.walk * (elk ? 1.25 : 1);
      const dir = hash(s * 1.3 + k) < 0.5 ? 1 : -1, len = sp * (n - 1), T = h.t - h0.t;
      // across just ahead of the hint line (the last of them 10 past it as it comes by), or not yet there
      const ahead = hash(s * 2.9 + k) < 0.55, X = ahead ? h.x + dir * (12 + len) : h.x - dir * 17;
      const it = { kind: 'moose', x0: r1(X - dir * walk * T), y: r1(y), y0: y - 30, y1: y + 20, dir, walk, n, sp, elk, trig: r1(y - D), t0: null, seed: k };
      // check it against the hint line, the whole way across
      let ok = true;
      for (const q of P) { if (q[1] < y - 40 || q[1] > y + 30) continue; for (const m of herd(it, q[2] - h0.t)) if (onDeer(it, m, q[0], q[1], 4)) ok = false; }
      // and never through a gate's flags (they'd stand in them, or walk through the flags drawn
      // standing up from the pole's foot), the whole time they're in sight
      const poles = S.gates.filter(g => Math.abs(g.y - y) < 30).flatMap(g => g.kind === 'single' ? [[g.pole, g.y]] : g.kind === 'closed' ? [[g.x, g.y - g.h / 2], [g.x, g.y + g.h / 2]] : [g, g.alt, g.alt2].filter(Boolean).flatMap(o => [o.x - o.w / 2, o.x + o.w / 2]).map(x => [x, g.y]));
      for (let t = 0; ok && t < T + 120 / walk; t += 0.25) for (const m of herd(it, t)) if (m.x > -5 && m.x < 105 && poles.some(([px, py]) => Math.abs(m.x - px) < 5.5 && m.y > py - 8.5 && m.y < py + 3)) ok = false;
      if (!ok) continue;
      clearZone(S, [Math.min(it.x0, X) - 8, Math.max(it.x0, X) + 8, y - 6, y + 10]);
      return it;
    }
    return null;
  },
  cat(S, P, at, s) {
    const C = VISITS.cat, n0 = (S.from || 0) + S.made + S.missed;
    if (lightOpen(n0 + 3).dark < C.dark || lightOpen(n0 + 12).dark < C.dark) return null;
    // (its working stretch: four gates or more ahead, its lane down one side)
    const a = gateAt(S, at + 3), z = gateAt(S, at + 8) || S.gates[S.gates.length - 1];
    if (!a || !z || z.y - a.y < 240) return null;
    for (const side of hash(s) < 0.5 ? [-1, 1] : [1, -1]) {
      const x = side < 0 ? 11 + 3 * hash(s * 3) : 89 - 3 * hash(s * 3);
      if (!open(S, a.y, z.y, x - 8, x + 8, true)) continue;
      if (P.some(q => q[1] > a.y - 20 && q[1] < z.y + 20 && Math.abs(q[0] - x) < 19)) continue;
      if (S.gates.some(g => g.y > a.y - 20 && g.y < z.y + 20 && Math.abs(g.x - x) < (g.w || 0) / 2 + 17)) continue;
      clearZone(S, [x - 11, x + 11, a.y - 10, z.y + 160]);
      return { kind: 'cat', x: r1(x), y: r1(a.y + 160), top: r1(a.y), y0: a.y, y1: z.y + 160, end: r1(z.y + 150), side, seed: at };
    }
    return null;
  },
  sluff(S, P, at, s) {
    const F = VISITS.sluff;
    for (let k = at + 7; k < at + 11; k++) {
      const a = gateAt(S, k), b = gateAt(S, k + 1);
      if (!a || !b) continue;
      const yc = a.y + (b.y - a.y) * (0.4 + 0.2 * hash(s + k)), h = hintAt(P, yc);
      if (!h) continue;
      const side = h.x < 50 ? 1 : -1, ang = 0.42 + 0.2 * hash(s * 1.9 + k), dx = -side * Math.cos(ang), dy = Math.sin(ang);
      const ox = side < 0 ? -4 : 104, L = Math.abs(h.x - ox) / Math.abs(dx), oy = yc - L * dy;
      const len = (Math.abs(h.x - ox) + 14) / Math.abs(dx);   // it runs on a little past the line, then settles
      if (!open(S, oy - 6, oy + len * dy + 8)) continue;
      // when to set it off: so that it pours across the line in plain sight ahead, and has stopped
      // pouring half a second before the hint line comes by (anyone ahead of that gets caught in it)
      const tc = h.t - 0.5 - (len / F.flow + F.last);
      const tr = P.find(q => q[2] >= tc);
      if (!tr || tr[1] < S.y + 40) continue;
      const it = { kind: 'sluff', ox: r1(ox), oy: r1(oy), dx, dy, len: r1(len), trig: r1(tr[1]), t0: null, y0: oy - 10, y1: oy + len * dy + 10, seed: k, side };
      let ok = true;
      for (const q of P) { if (q[2] < tr[2]) continue; const d = sluffDist(it, q[0], q[1], q[2] - tr[2]); if (d < 7) { ok = false; break; } }
      if (!ok) continue;
      return it;
    }
    return null;
  },
  hut(S, P, at, s) {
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

// the size a moose and an elk are drawn (slalomvisitart.js), and their bodies, rump to nose, as
// the drawing has them: is (x, y) on this one (m: where it is), give or take pad?
export const DEER = { moose: 1.3, elk: 1.25 };
function onDeer(it, m, x, y, pad) {
  const k = it.elk ? DEER.elk : DEER.moose, along = (x - m.x) * it.dir;
  return along > -3.4 * k - 0.6 - pad && along < (it.elk ? 5.0 : 5.4) * k + 0.4 + pad && Math.abs(y - m.y) < 1.3 * k + 0.9 + pad;
}
// the herd where they are t seconds after setting off
function herd(it, t) {
  const out = [];
  for (let i = 0; i < it.n; i++) out.push({ x: it.x0 + it.dir * it.walk * t - it.dir * it.sp * i, y: it.y + 0.7 * t + i * 1.3 * (i % 2 ? 1 : -1) });
  return out;
}
// the sluff t seconds after it set off: front and tail along its way (tail moves once it settles)
function sluffAt(it, t) {
  const F = VISITS.sluff, f = Math.min(it.len, F.flow * t), end = it.len / F.flow + F.last;
  return { f, tail: 0, end, flowing: t < end && t >= 0 };
}
// how far (x, y) is from the moving sluff (Infinity once it has settled)
function sluffDist(it, x, y, t) {
  const b = sluffAt(it, t);
  if (!b.flowing) return Infinity;
  const px = x - it.ox, py = y - it.oy, u = clamp(px * it.dx + py * it.dy, b.tail, b.f);
  return Math.hypot(px - u * it.dx, py - u * it.dy) - 4;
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
  // the fox: not set out ahead, it comes when you're skiing well
  const fx = dials('fox');
  if (fx.on && !V.items.some(v => v.kind === 'fox') && !S.bear && S.down === 0) {
    if (V.next.fox == null || V.next.fox > at + fx.gap * 2) V.next.fox = Math.max(at, fx.from) + Math.floor(hash(S.seed * 0.77) * fx.gap);
    if (at >= V.next.fox && (S.streak || 0) >= fx.streak) {
      if (hash(S.seed * 2.7 + at) < fx.chance) {
        const side = S.x < 50 ? 1 : -1;
        V.items.push({ kind: 'fox', x: r1(side < 0 ? -6 : 106), y: r1(S.y - 4), vx: 0, vy: S.speed, side, until: at + fx.gates, phase: 'run', gait: 0, y0: S.y, y1: S.y, seed: at });
        ev.push({ visit: 'fox' });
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

const STEP = {
  birds(S, it, dt, ev) {
    if (it.state === 'hid' && S.down === 0 && Math.abs(S.y - it.y) < VISITS.birds.near * 0.8 && Math.abs(S.x - it.x) < VISITS.birds.near) {
      it.state = 'up'; it.at = S.time; it.dir = it.x < S.x ? -1 : 1; ev.push({ visit: 'birds', x: it.x });
    }
    if (it.state === 'up' && S.time - it.at > 4) it.gone = true;
    return null;
  },
  fox(S, it, dt, ev, at) {
    let want = it.phase === 'run' ? { x: clamp(S.x + it.side * 14, 5, 95), y: S.y + 1 + 2.5 * Math.sin(S.time * 1.3 + it.seed) } : { x: it.side * 140 + 50, y: it.y + 30 };
    // (pressed to the edge on its side, it drops back and runs in your tracks a little way behind)
    if (it.phase === 'run' && Math.abs(want.x - S.x) < 11) want = { x: S.x + it.side * 4, y: S.y - 10 };
    // (and it runs round the trees and rocks, not through them, out in the open where you can see it)
    if (it.phase === 'run') for (const o of S.obs) {
      if (o.kind === 'block' || Math.abs(o.y - it.y - 2) > 6) continue;
      const d = it.x - o.x, room = (o.r || 2) + 3;
      if (Math.abs(d) < room) want.x += (d >= 0 ? 1 : -1) * (room - Math.abs(d)) * 2;
    }
    if (it.phase === 'run' && (at > it.until || S.down > 0 || S.bear)) { it.phase = 'off'; it.at = S.time; }
    const sp = it.phase === 'run' ? Math.max(20, S.speed) : Math.max(10, S.speed * 0.5);
    const dx = want.x - it.x, dy = want.y - it.y, d = Math.hypot(dx, dy) || 1;
    const k = it.phase === 'run' ? Math.min(1, dt * 3) : Math.min(1, dt * 2);
    it.vx += ((dx / d) * Math.min(sp * 1.4, d * 4 + sp * 0.3) - it.vx) * k;
    it.vy += ((it.phase === 'run' ? S.speed + dy * 2 : (dy / d) * sp) - it.vy) * k;
    it.x += it.vx * dt; it.y += it.vy * dt; it.gait += dt * (3 + Math.hypot(it.vx, it.vy) * 0.08);
    it.y0 = it.y1 = it.y;
    if (it.phase === 'off' && (it.x < -15 || it.x > 115 || S.y - it.y > 120)) it.gone = true;
    return null;
  },
  moose(S, it, dt, ev) {
    if (it.t0 == null && S.y >= it.trig) { it.t0 = S.time; ev.push({ visit: 'moose', elk: !!it.elk }); }
    if (it.t0 == null || S.down > 0 || S.air > 0) return null;
    for (const m of herd(it, S.time - it.t0)) if (onDeer(it, m, S.x, S.y, 0)) return { knock: { x: m.x, y: m.y }, kind: it.elk ? 'elk' : 'moose' };
    return null;
  },
  cat(S, it, dt) {
    if (it.y < it.end) it.y = Math.min(it.end, it.y + VISITS.cat.drive * dt);
    if (S.down > 0 || S.air > 0) return null;
    const dx = Math.abs(S.x - it.x);
    if (dx < 4.6 * CAT_SIZE && S.y > it.y - 6.5 * CAT_SIZE && S.y < it.y + 5.8 * CAT_SIZE) return { knock: { x: it.x, y: it.y }, kind: 'snowcat' };
    // the corduroy behind it
    if (dx < 4 * CAT_SIZE && S.y > it.top && S.y < it.y - 6.5 * CAT_SIZE) { S.lifeTop = VISITS.cat.fast; S.cord = S.time; }
    return null;
  },
  sluff(S, it, dt, ev) {
    if (it.t0 == null && S.y >= it.trig) { it.t0 = S.time; ev.push({ visit: 'sluff' }); }
    if (it.t0 == null || S.down > 0 || S.air > 0) return null;
    const t = S.time - it.t0, d = sluffDist(it, S.x, S.y, t);
    if (d < 0) {
      const F = VISITS.sluff;
      // heavy snow round your boots: it drags you back and carries you its way
      S.speed *= Math.max(0, 1 - F.drag * dt);
      S.vx += it.dx * F.push * dt * 4;
      if (!it.caught) { it.caught = true; ev.push({ visit: 'sluffed' }); }
    }
    return null;
  },
  hut(S, it, dt, ev) {
    if (S.down > 0 || S.air > 0) return null;
    if (Math.abs(S.x - it.hx) < 3.6 * HUT_SIZE && S.y > it.hy - 3.5 && S.y < it.hy + 1.2) return { knock: { x: it.hx, y: it.hy }, kind: 'hut' };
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
    for (const t of it.trees) if (Math.abs(t.y - S.y) < 3 && Math.abs(t.x - S.x) < t.r + 0.6) return { knock: { x: t.x, y: t.y }, kind: 'tree' };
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
export const sluffOf = (S, it) => (it.t0 == null ? null : { ...sluffAt(it, S.time - it.t0), t: S.time - it.t0 });
