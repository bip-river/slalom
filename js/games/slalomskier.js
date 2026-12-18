// Slalom's skier, seen from above in cut paper and painted (2026-12-14): she carves through the
// turns, planting her poles, and folds down into a tuck running straight and fast. Jack's picks
// (2026-12-12 to 12-14): a plum jacket (the red and navy are the gates' own) and a brass helmet,
// skis all the way along the heading, shoulders half back toward the fall line, a little lean,
// her braid swinging out from under the helmet. Moving gracefully (2026-12-13: "incredibly
// graceful"): the body leans as hard as she turns and crosses the middle as the skis go flat,
// the next pole reaches forward as a turn ends and she rides past it, and what she wears reacts
// to jumps, landings and slush as well as speed and turns. A fall is face down with the skis and
// poles strewn back up the slide when it was fast, else sat back in the snow.
//   jacket, helmet   colors
//   size      how big the skier is drawn (TUNE.pole, the pole touch, is sized for 1)
//   heading   how far the skis turn toward where the skier is going (1 = all the way, as real skis)
//   counter   how much the upper body keeps facing down the hill while the skis turn (0 none)
//   lean      how far the body shifts to the inside of a turn
//   shoulders, hips   her build, seen from above
// Nothing here knows the rules.

import { REAL } from './slalomreal.js';
import * as P from './slalompaper.js';
import { LIFE, stopAt } from './slalomlife.js';

const INK = '#1c1917', NAVY = '#213a5c', POLE = '#675d4f', SHADE = 'rgba(126,150,172,.42)';
export const SKIER = { jacket: '#5e3557', helmet: '#c9a55b', size: 1, heading: 1, counter: 0.5, lean: 0.35, shoulders: 1.95, hips: 1.5 };
export const setSkier = o => Object.assign(SKIER, o);
const ease = q => q * q * (3 - 2 * q);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// How gracefully the skier moves. swift: seconds the body takes to follow the turn. rise: how
// much she stands tall between turns and sinks low through each (0 none). len: how long her
// braid is (1 as drawn).
export const GRACE = { swift: 0.12, rise: 0.5, len: 1 };
export const setGrace = o => Object.assign(GRACE, o);
// her braid: segments, length in skier units, width at the root and the tip
const BRAID = { n: 4, len: 2.3, w0: 0.78, w1: 0.32 };
const HAIR = '#5a3b24';

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
};

const BLEND = 0.22;               // seconds to go down into the tuck or come up out of it
// What the skier is doing, kept from frame to frame: which way they are turning, and when
// the last pole plant began. A turn begins when the pull across the hill changes side.
const fresh = () => ({ t: -1, vx: 0, pull: 0, side: 0, plant: null, calm: 0, tuck: false, mix: 0,
  // grace: a quicker pull, the body's lean (-1 to 1), how bent it is (0 to 1), each pole's tip,
  // where the skier is (hill units) and the flowing piece's points there
  pf: 0, ln: 0, flex: 0, tips: null, next: 0, px: null, py: null, wx: 0, wy: 0, rope: null, whip: null, land: null, grab: null,
  // the life-like pass (slalomlife.js): where she looks, a glance back, a skid, snow on her, a
  // skating step, how hard she's working
  look: null, glance: null, skid: 0, skidSide: 0, snow: null, skate: null, wasDown: false, fallV: 0, effort: 0, seen: null, near: null });
const mine = fresh();
export const skierState = fresh;
export function skierStep(S, st = mine) {
  // (waiting through 3, 2, 1 the clock stands still: her braid still hangs from her helmet)
  if (st.rope == null && LIFE.act.wait && typeof S.x === 'number') flowStep(S, st, 1 / 60);
  if (S.time === st.t) return st;
  const dt = S.time - st.t;
  if (dt <= 0 || dt > 0.25) { Object.assign(st, fresh(), { t: S.time, vx: S.vx }); return st; }
  flowStep(S, st, dt);
  lifeStep(S, st, dt);
  if (S.down > 0) { Object.assign(st, { t: S.time, vx: S.vx, pull: 0, side: 0, plant: null, calm: 0, tuck: false, mix: 0, pf: 0, ln: 0, flex: 0, tips: null }); return st; }
  const a = (S.vx - st.vx) / dt;
  st.pull += (a - st.pull) * Math.min(1, dt * 10);
  st.pf += (a - st.pf) * Math.min(1, dt * 22);
  // the plant comes as the turn really changes side
  const pull = st.pf, edge = 15;
  const side = Math.abs(pull) > edge ? Math.sign(pull) : st.side;
  if (side && side !== st.side && S.speed > 10 && !(S.air > 0)) st.plant = { side, at: S.time };
  // running straight and fast for a moment: tuck; any real turn: stand up
  const straight = Math.abs(S.vx) < 9 && Math.abs(st.pull) < 30 && S.speed > 24;
  st.calm = straight ? (st.calm || 0) + dt : 0;
  st.tuck = st.tuck ? st.calm > 0 || Math.abs(S.vx) < 14 : st.calm > 0.45;
  st.mix = Math.max(0, Math.min(1, st.mix + (st.tuck ? dt : -dt) / BLEND));
  // the body leans as hard as the skier turns, and bends lowest where the turn pulls hardest
  const k = Math.min(1, dt / Math.max(0.02, GRACE.swift));
  st.ln += (clamp(st.pf / 70, -1, 1) - st.ln) * k;
  st.flex += (clamp(Math.abs(st.pf) / 90, 0, 1) - st.flex) * k;
  poleStep(S, st, dt);
  st.side = side; st.vx = S.vx; st.t = S.time;
  return st;
}
// The life-like pass, kept frame to frame (only when LIFE asks for it): where her head looks
// (the next gate, a moment before her body turns there), a glance back at a gate she missed or a
// tree she shaved, a skid when she turns harder than the skis carve, a skating push, snow on her
// after a fall, and how hard she's working (her breath follows it).
function lifeStep(S, st, dt) {
  const L = LIFE;
  if (!(L.look.head || L.act.glance || L.move.skid || L.move.skate || L.act.snowy || L.breath.show)) return;
  const down = S.down > 0;
  // the next gate: her head turns to it (an angle as the skier's heading is: 0 straight down)
  const g = S.gates && S.gates[S.next];
  if (g && typeof S.x === 'number') {
    const gx = g.kind === 'single' ? g.pole + g.pass * 1.5 : g.x, dy = Math.max(6, g.y - S.y);
    const want = Math.atan2(-(gx - S.x), dy);
    st.look = st.look == null ? want : st.look + (want - st.look) * Math.min(1, dt / 0.18);
  }
  // a glance back: at a gate just missed, or a tree or rock passed close without touching it
  if (L.act.glance && !down && typeof S.x === 'number') {
    const last = S.gates && S.gates[S.next - 1];
    if (last && last.state === 2 && last.at != null && last !== st.seen && S.time - last.at < 0.2) {
      st.seen = last;
      const gx = last.kind === 'single' ? last.pole : last.x;
      st.glance = { at: S.time, side: Math.sign(gx - S.x) || 1, k: 1 };
    }
    if (!st.glance || S.time - st.glance.at > 1.2) {
      for (const o of S.obs || []) {
        if (o.hit || o.bend || Math.abs(o.y - S.y) > 0.9 || (o.kind !== 'tree' && o.kind !== 'rock' && o.kind !== 'birch')) continue;
        const gap = Math.abs(o.x - S.x) - (o.r || 1.5) - 1.6;
        if (gap > 0 && gap < 1.6 && o !== st.near && S.speed > 20) { st.near = o; st.glance = { at: S.time + 0.1, side: Math.sign(o.x - S.x) || 1, k: 0.75 }; break; }
      }
    }
  }
  // a skid: turning harder than the skis can carve at this speed, they swing across
  if (L.move.skid && !down && !(S.air > 0)) {
    // (the skis carve up to about 300 across a second, TUNE.carve: past nearly all of it, with the
    // thumb still asking for much more, they let go and slide)
    const sat = Math.max(0, Math.min(1, (Math.abs(st.pf) - 262) / 30)), ask = typeof S.tx === 'number' ? Math.max(0, Math.min(1, (Math.abs(S.tx - S.x) - 9) / 10)) : 0;
    // (and whenever the rules have her skidding a sharp late turn: REAL.skid)
    const want = Math.max(sat * ask * Math.min(1, (S.speed || 0) / 12), REAL.skid.on ? Math.min(1, (S.pivot || 0) * 1.4) : 0);
    st.skid += (want - st.skid) * Math.min(1, dt / (want > st.skid ? 0.06 : 0.22));
    if (want > 0.05) st.skidSide = Math.sign(st.pf);
  } else st.skid = Math.max(0, st.skid - dt * 4);
  // a skating push (on a flat), or the push out of the start: double poles and a skate step
  if (L.move.skate && S.skates && S.skates.length) {
    const k = S.skates[S.skates.length - 1];
    if (k.t !== (st.skate && st.skate.t) && S.time - k.t < 0.1) st.skate = { t: k.t, at: S.time, dir: k.dir };
  }
  // out of a race start (REAL.start): after the double-pole push, three skating steps
  if (REAL.start.on && L.move.skate && S.started && S.mode !== 'open' && !down) {
    const i = [0.95, 1.37, 1.79].findIndex(a => S.time >= a && S.time < a + 0.12);
    if (i >= 0 && !(st.skate && st.skate.t === -1 - i)) st.skate = { t: -1 - i, at: S.time, dir: i % 2 ? 1 : -1 };
  }
  // up again after a fall: snow on her, by how hard she went down
  if (st.wasDown && !down && L.act.snowy) st.snow = { at: S.time, k: Math.max(0.35, Math.min(1, (st.fallV || 30) / 55)), seed: Math.floor(S.time * 7) };
  if (down && S.fall) st.fallV = S.fall.v || st.fallV;
  st.wasDown = down;
  // how hard she's working (0..1): speed, how hard she's turning, a skating push, a skid
  const sk = st.skate && S.time - st.skate.at < 0.6 ? 0.5 : 0;
  const work = down ? 0.7 : Math.min(1, 0.22 * Math.min(1, (S.speed || 0) / 60) + 0.55 * Math.min(1, Math.abs(st.pf) / 110) + sk + 0.3 * st.skid);
  st.effort += (work - st.effort) * Math.min(1, dt / 1.5);
}
// Each pole's tip in the body's own frame (carving pose). Trailing behind; the next inside
// pole reaches forward as the turn runs out; at the plant it touches ahead and the skier
// rides past it (the tip slides back as the body passes); then it swings back.
const TRAIL = [3.1, -2.6], REACH = [2.6, 3.0], TOUCH = [2.5, 3.9];
function poleStep(S, st, dt) {
  if (!st.tips) st.tips = [[-TRAIL[0], TRAIL[1]], [TRAIL[0], TRAIL[1]]];
  // the next inside pole is the one on the outside now; running straight, neither reaches
  if (Math.abs(st.ln) > 0.06) st.next = -Math.sign(st.ln);
  const next = st.calm > 0.2 ? 0 : st.next || 0, out = clamp(1 - Math.abs(st.pf) / 70 * 1.6, 0, 1);
  st.tips.forEach((tip, i) => {
    const sd = i ? 1 : -1, pl = st.plant && st.plant.side === sd && S.time - st.plant.at < PLANT ? S.time - st.plant.at : -1;
    let to, tau;
    if (pl >= 0) { to = [sd * TOUCH[0], TOUCH[1] - 2.6 * (pl / PLANT)]; tau = pl < 0.06 ? 0.045 : 0.012; }
    else {
      const r = sd === next ? ease(out) * 0.75 : 0;
      to = [sd * (TRAIL[0] + (REACH[0] - TRAIL[0]) * r), TRAIL[1] + (REACH[1] - TRAIL[1]) * r]; tau = 0.11;
    }
    const q = Math.min(1, dt / tau);
    tip[0] += (to[0] - tip[0]) * q; tip[1] += (to[1] - tip[1]) * q;
  });
}
// Her braid, kept in hill units where the skier is: each point stays where the air
// holds it, is pulled straight out behind by the wind of the skier's own speed, and kept its
// length from the one before. Slow, it droops (seen from above, shorter); fast, it streams.
function flowStep(S, st, dt) {
  const F = BRAID;
  const hx = typeof S.x === 'number' ? S.x : (st.px ?? 0) + S.vx * dt, hy = typeof S.y === 'number' ? S.y : (st.py ?? 0) + S.speed * dt;
  const jump = st.px == null || Math.hypot(hx - st.px, hy - st.py) > 25;
  const vx = jump ? 0 : (hx - st.px) / dt, vy = jump ? 0 : (hy - st.py) / dt;
  st.wx += (vx - st.wx) * Math.min(1, dt * 8); st.wy += (vy - st.wy) * Math.min(1, dt * 8);
  st.px = hx; st.py = hy;
  if (S.landAt != null && S.landAt !== st.land) { st.land = S.landAt; if (S.time - S.landAt < 0.1) st.whip = { at: S.time, k: 1 }; }
  if (S.grabAt != null && S.grabAt !== st.grab) { st.grab = S.grabAt; if (S.time - S.grabAt < 0.1) st.whip = { at: S.time, k: 0.7 }; }
  const sz = 1.4 * SKIER.size * (LIFE.look.size || 1), seg = F.len * GRACE.len / F.n * sz;
  const v = Math.hypot(st.wx, st.wy), ux = v > 0.5 ? -st.wx / v : 0, uy = v > 0.5 ? -st.wy / v : -1;
  // the root, at the back of the neck (or helmet), turned with the body
  const head = -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading * (1 - SKIER.counter);
  const back = S.down > 0 ? 0 : -0.2 + (st.mix || 0) * 1.4;
  const side = LIFE.move.lean ? (st.ln || 0) * LEAN_BODY * LIFE.move.lean * (1 - 0.7 * (st.mix || 0)) : -(st.ln || 0) * SKIER.lean;
  const ax = hx + (Math.sin(-head) * back + side) * sz, ay = hy + Math.cos(head) * back * sz;
  if (jump || !st.rope || st.rope.length !== F.n + 1) st.rope = Array.from({ length: F.n + 1 }, (_, i) => [ax + ux * seg * i, ay + uy * seg * i]);
  const p = st.rope, still = S.down > 0 ? 0 : clamp(v / 38, 0, 1), L = seg * (0.35 + 0.65 * still);
  const stiff = Math.min(1, dt * (2 + 9 * still));
  p[0][0] = ax; p[0][1] = ay;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i];
    b[0] += (a[0] + ux * L - b[0]) * stiff; b[1] += (a[1] + uy * L - b[1]) * stiff;
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    b[0] = a[0] + dx / d * L; b[1] = a[1] + dy / d * L;
  }
}
const PLANT = 0.32;               // seconds a pole stays in the snow
// the life-like pass: how far (skier units, at a full turn and LIFE.move.lean 1) her body moves
// over the inside of a turn, and her skis out the other way
const LEAN_BODY = 1.1, LEAN_SKIS = 0.85;
const PANTS = '#4a5470', BOOT = '#2f3238';

// The skier at (0, 0), u a unit; info: { vx, speed, down, lift, time, st, fall, p, back,
// getup, stumble, shade }: st from skierStep; fall the rules' S.fall; p how far through getting up
// (0 to 1); back the way to where they fell, in the skier's own units.
export function drawSkier(g, u, info) {
  const k = SKIER, lift = info.lift || 0, rise = info.rise || 1;   // rise: how high a lift of 1 is (1 as through 0.50.0)
  u *= k.size * (LIFE.look.size || 1);
  const life = LIFE.look.arms || LIFE.look.skis || LIFE.look.legs || LIFE.look.head || LIFE.look.build || LIFE.move.lean || LIFE.move.stance || LIFE.move.skid || LIFE.move.skate || LIFE.move.air || LIFE.act.wait || LIFE.act.glance || LIFE.act.snowy || LIFE.act.stop;
  // the hockey stop past the line (LIFE.act.stop): her heading swings to the fall line as she stops
  const stp = LIFE.act.stop && info.stop && !info.down ? info.stop : null;
  const head = -Math.atan2(info.vx, Math.max(20, info.speed)) * k.heading * (stp ? 1 - stp.k : 1);
  if (stp) stopMarks(g, u, stp, head);
  // its shadow: down and to the right as through 0.50.0, or (shade) cast away from the light
  // there is ({ a, k, alpha } as for trees; none by dark, where the skier's own lamp is the light)
  const sh = info.shade === undefined ? null : info.shade;
  if (!sh || sh.alpha > 0.02) {
    const ox = sh ? Math.sin(sh.a) * 1.5 * sh.k : 1.1, oy = sh ? Math.cos(sh.a) * 1.5 * sh.k : 1.0;
    g.save(); if (sh) g.globalAlpha *= Math.min(1, sh.alpha);
    g.fillStyle = SHADE;
    if (LIFE.look.shadow && !info.down) {
      // her own shape on the snow: the two skis and her body over them, cast away from the light
      const st0 = info.st || mine, ins = st0.ln || 0, sp = st0.mix > 0.5 ? 0.75 : 1.05;
      const bx = LIFE.move.lean ? ins * LEAN_BODY * LIFE.move.lean : 0, kx = LIFE.move.lean ? -ins * LEAN_SKIS * LIFE.move.lean : 0;
      g.translate((ox * 0.6 + lift * 2.4 * rise) * u, (oy * 0.6 + lift * 4.2 * rise) * u);
      g.rotate(head - (stp ? stp.side * 1.45 * stp.k : 0));
      g.globalAlpha *= 0.55;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse((kx + sd * sp) * u, 0.3 * u, 0.36 * u, 3.9 * u, 0, 0, 7); g.fill(); }
      g.globalAlpha /= 0.55;
      const bw = 2.1 - 0.5 * (LIFE.look.build || 0);
      g.beginPath(); g.ellipse(bx * u, 0.4 * u, bw * u, 1.4 * u, 0, 0, 7); g.fill();
    } else {
      g.beginPath(); g.ellipse((ox + lift * 2.4 * rise) * u, (oy + lift * 4.2 * rise) * u, 2.6 * u, 1.5 * u, sh ? -sh.a + 0.83 : 0, 0, 7); g.fill();
    }
    g.restore();
  }
  if (lift) { g.translate(0, -lift * 1.6 * rise * u); g.scale(1 + lift * 0.28 * Math.sqrt(rise), 1 + lift * 0.28 * Math.sqrt(rise)); }
  g.save();
  let strip = (x0, y0, x1, y1, w, color) => P.layer(g, u, () => {
    const a = Math.atan2(y1 - y0, x1 - x0), dx = Math.sin(a) * w / 2, dy = -Math.cos(a) * w / 2;
    g.moveTo((x0 + dx) * u, (y0 + dy) * u); g.lineTo((x1 + dx) * u, (y1 + dy) * u); g.lineTo((x1 - dx) * u, (y1 - dy) * u); g.lineTo((x0 - dx) * u, (y0 - dy) * u); g.closePath();
  }, 'base', color, 0.5);
  let blob = (x, y, rx, ry, color, kind = 'accent', lf = 0.3) => P.layer(g, u, () => g.ellipse(x * u, y * u, rx * u, ry * u, 0, 0, 7), kind, color, lf);
  // painted: every piece lit from the upper left; skis, poles and gloves as the real things
  const flat = blob, flatStrip = strip;
  blob = (x, y, rx, ry, color, kind = 'accent', lf = 0.3) => {
    if (color === INK) {
      // a ski's turned-up tip: a little lighter where it curls up into the light
      flat(x, y, rx, ry, '#2a2c33', kind, lf);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse((x - rx * 0.25) * u, (y - ry * 0.1) * u, rx * 0.45 * u, ry * 0.55 * u, 0, 0, 7); g.fill();
      return;
    }
    if (color === '#ffffff' || color === POLE) return flat(x, y, rx, ry, color, kind, lf);
    const r = Math.max(rx, ry) * u, gr = g.createRadialGradient((x - rx * 0.4) * u, (y - ry * 0.45) * u, 0, x * u, y * u, r * 1.15);
    if (!gr) return flat(x, y, rx, ry, color, kind, lf);   // (a context that makes no gradients)
    gr.addColorStop(0, shade(color, 1.45)); gr.addColorStop(0.5, color); gr.addColorStop(1, shade(color, 0.7));
    flat(x, y, rx, ry, gr, kind, lf);
  };
  strip = (x0, y0, x1, y1, w, color) => {
    const a = Math.atan2(y1 - y0, x1 - x0), nx = Math.sin(a), ny = -Math.cos(a);
    if (color === INK && w >= 0.6) {
      // a ski: dark top sheet, a stripe down it, its left edge catching the light
      flatStrip(x0, y0, x1, y1, w, '#2a2c33');
      g.lineCap = 'butt';
      g.strokeStyle = shade(k.helmet, 0.95); g.lineWidth = 0.14 * u;
      g.beginPath(); g.moveTo((x0 + (x1 - x0) * 0.08) * u, (y0 + (y1 - y0) * 0.08) * u); g.lineTo((x0 + (x1 - x0) * 0.92) * u, (y0 + (y1 - y0) * 0.92) * u); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.09 * u;
      const e = Math.sign(nx || 1) * w * 0.38, ex = nx * e, ey = ny * e;
      g.beginPath(); g.moveTo((x0 + ex) * u, (y0 + ey) * u); g.lineTo((x1 + ex) * u, (y1 + ey) * u); g.stroke();
      return;
    }
    if (color === POLE) {
      // a pole: thin bright alloy, a black grip at the hand, a basket near the tip
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(30,50,80,.22)'; g.lineWidth = 0.22 * u; g.beginPath(); g.moveTo((x0 + 0.25) * u, (y0 + 0.3) * u); g.lineTo((x1 + 0.25) * u, (y1 + 0.3) * u); g.stroke();
      g.strokeStyle = '#8f969f'; g.lineWidth = 0.2 * u; g.beginPath(); g.moveTo(x0 * u, y0 * u); g.lineTo(x1 * u, y1 * u); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.07 * u; g.beginPath(); g.moveTo((x0 - 0.05) * u, y0 * u); g.lineTo((x1 - 0.05) * u, y1 * u); g.stroke();
      g.strokeStyle = '#1f2125'; g.lineWidth = 0.34 * u; g.beginPath(); g.moveTo(x0 * u, y0 * u); g.lineTo((x0 + (x1 - x0) * 0.16) * u, (y0 + (y1 - y0) * 0.16) * u); g.stroke();
      const bx = x0 + (x1 - x0) * 0.9, by = y0 + (y1 - y0) * 0.9;
      g.strokeStyle = 'rgba(31,33,37,.8)'; g.lineWidth = 0.09 * u; g.beginPath(); g.arc(bx * u, by * u, 0.26 * u, 0, 7); g.stroke();
      return;
    }
    flatStrip(x0, y0, x1, y1, w, color);
  };
  // the helmet's top: a shine, two vents, and the goggles across its front
  const helmetTop = (hy, color) => {
    blob(0, hy, 0.95, 0.95, color, 'accent', 0.4);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-0.35 * u, (hy - 0.35) * u, 0.22 * u, 0.14 * u, -0.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.08 * u; g.lineCap = 'round';
    g.beginPath(); for (const x of [-0.28, 0.28]) { g.moveTo(x * u, (hy - 0.55) * u); g.lineTo(x * u, (hy + 0.05) * u); } g.stroke();
    // the goggles: a dark frame round the front of the helmet, a mirror lens (orange into violet)
    g.strokeStyle = NAVY; g.lineWidth = 0.22 * u; g.beginPath(); g.ellipse(0, hy * u, 0.92 * u, 0.92 * u, 0, 0.15, Math.PI - 0.15); g.stroke();
    const lg = g.createLinearGradient(-0.7 * u, 0, 0.7 * u, 0);
    if (!lg) return;
    lg.addColorStop(0, '#f2a33a'); lg.addColorStop(0.55, '#c8504a'); lg.addColorStop(1, '#5b3a8a');
    g.fillStyle = lg; g.beginPath(); g.ellipse(0, (hy + 0.72) * u, 0.72 * u, 0.26 * u, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-0.3 * u, (hy + 0.66) * u, 0.18 * u, 0.06 * u, 0, 0, 7); g.fill();
  };
  // gloves on the poles: dark, with a cuff in the jacket's colour
  const glove = (x, y, color) => { blob(x, y, 0.45, 0.45, shade(color, 0.6)); blob(x, y + 0.08, 0.34, 0.34, '#2b2d33', 'accent', 0.1); };
  const f = info.fall, look = f && f.how ? f.how : f && f.hard ? 'yard' : 'sit';
  const standing = info.down && info.p > 0.55;
  const s = info.st || mine;
  // her skis and poles where they came off, up the slide (a fall with a way down: f.gear)
  if (info.down && f && f.gear && f.gear.length) strewn();
  if (info.down && !standing) {
    // down: the fall itself (sliding, coming to rest, lying still a moment), then up onto her knees
    // with her skis across the hill, crossfading so nothing pops (the life-like pass, Jack's ask
    // 2026-12-17 6:15 PM MT)
    const p = info.p || 0, kq = f && f.how ? clamp((p - 0.3) / 0.1, 0, 1) : 0;
    if (kq < 1) { g.save(); g.globalAlpha *= 1 - kq; alive(); fallen(look); g.restore(); }
    if (kq > 0) { g.save(); g.globalAlpha *= kq; kneel(clamp((p - 0.3) / 0.25, 0, 1)); g.restore(); }
    g.restore(); return;
  }
  if (standing) {
    // up again, stepping sideways across: skis square to the hill, one foot then the other
    const q = (info.p - 0.55) / 0.45, step = Math.sin(q * Math.PI * 6) * 0.35;
    // (up from her knees with her skis across the hill, she steps them round to point down it)
    if (f && f.how) g.rotate((Math.sign(f.dx || f.vx) || 1) * Math.PI / 2 * (1 - ease(Math.min(1, q * 1.7))));
    for (const [x, d] of [[-1.1, step], [1.1, -step]]) { strip(x, -3.3 + d, x, 3.9 + d, 0.7, INK); blob(x, 4.1 + d, 0.36, 0.42, INK, 'base', 0.5); }
    for (const sd of [-1, 1]) strip(sd * 1.9, 1.3, sd * 2.8, 3.0, 0.28, POLE);
    blob(0, -0.2, 1.4, 1.1, shade(k.jacket, 0.7), 'base', 0.4);
    blob(0, 0.4, 2.15, 1.25, k.jacket, 'base', 0.6);
    blob(-1.9, 1.3, 0.45, 0.45, shade(k.jacket, 0.55)); blob(1.9, 1.3, 0.45, 0.45, shade(k.jacket, 0.55));
    blob(0, 0.7, 0.95, 0.95, k.helmet, 'accent', 0.4);
    flow();
    g.restore();
    return;
  }
  // a stagger, by its kind (info.wob, slalomimpact.js): wk { style, side, a (how much, now), e }
  const wb = info.wob, we = wb ? info.time - wb.at : -1;
  const wk = wb && we >= 0 && we < wb.dur ? { style: wb.style, side: wb.side || 1, a: wb.amp * (1 - we / wb.dur) * (1 - we / wb.dur), e: we, q: we / wb.dur } : null;
  if (wk) {
    const { style, side, a, e } = wk, amp = wb.amp, swing = Math.sin(e * Math.PI * 2 * 2.8);
    // the jolt: her knees take it (a quick squash), then the catch: each kind springs back past
    // where it started and settles, as a body does, rather than easing out in a straight line
    const jolt = e < 0.12 ? Math.sin((e / 0.12) * Math.PI) * Math.min(1, amp * 1.6) : 0;
    if (jolt) g.scale(1 + 0.07 * jolt, 1 - 0.12 * jolt);
    const spring = (t0, k = 6, w = 8) => (e < t0 ? e / t0 : Math.exp(-(e - t0) * k) * Math.cos((e - t0) * w));
    if (style === 'quiver') g.rotate(Math.sin(e * 46) * 0.09 * Math.max(0.35, a / 0.3) + Math.sin(e * 17) * 0.03 * a);
    else if (style === 'rock') g.rotate(side * Math.sin(e * Math.PI * 2 * (3.2 - 1.2 * wk.q)) * 0.34 * a);   // (slowing as she finds her balance)
    else if (style === 'twist') g.rotate(side * 0.85 * amp * spring(0.12, 4.5, 9));
    else if (style === 'ski') g.rotate(-side * 0.16 * amp * spring(0.08, 5, 10) + swing * 0.08 * a);
    else if (style === 'hand') { const h = spring(0.1, 3.5, 6); g.translate(side * 0.9 * amp * Math.max(0, h) * u, 0.2 * a * u); g.rotate(side * 0.28 * amp * h); }
    else if (style === 'back') { const h = spring(0.1, 4, 8); g.translate(0, -0.5 * amp * h * u); g.rotate(swing * 0.1 * a); }
  } else if (info.stumble) {
    // a graze: a quick wobble away from the tree, settling in under half a second
    const a = info.time - info.stumble.at;
    if (a >= 0 && a < 0.45) g.rotate(Math.sin(a * 28) * 0.22 * (1 - a / 0.45) * info.stumble.side);
  }
  const plant = s.plant && info.time - s.plant.at < PLANT ? s.plant : null;
  const body = -head * k.counter;            // the upper body turned back toward the fall line
  // she carves, and folds down into the tuck running straight and fast (s.mix 0 to 1)
  const frame = g.getTransform ? g.getTransform() : null;
  let flowed = false;
  if (life) gposeLife(ease(s.mix)); else gpose(ease(s.mix), 1);
  if (!flowed) flow();
  g.restore();
  // Her braid, from the points kept by skierStep (hill units round the skier), with a flutter
  // along it that quickens and grows with speed, and a whip on landing or a slush grab.
  function flow() {
    const F = BRAID, p = s.rope;
    if (info.down) return;   // down in the snow, her braid is under her
    if (!p || s.px == null) return;
    const sz = 1.4 * k.size, v = Math.hypot(s.wx, s.wy), fast = clamp(v / 60, 0, 1);
    const air = lift > 0 ? 1 : 0;
    const wh = s.whip && info.time - s.whip.at < 0.5 ? s.whip.k * (1 - (info.time - s.whip.at) / 0.5) : 0;
    const amp = (0.06 + 0.2 * fast) * (1 + 0.8 * air) + 0.9 * wh, w = 9 + 16 * fast - 4 * air;
    const pts = p.map(([x, y], i) => [(x - s.px) / sz, (y - s.py) / sz, i / (p.length - 1)]);
    // flutter across the line it streams along
    const out = pts.map(([x, y, q], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      const f = amp * q * q * Math.sin(info.time * w - i * 1.25) * 0.35;
      return [x - dy / d * f, y + dx / d * f, q];
    });
    const width = q => (F.w0 + (F.w1 - F.w0) * q) / 2;
    const ribbon = () => {
      const L = [], R = [];
      out.forEach(([x, y, q], i) => {
        const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = width(q);
        L.push([x - dy / d * h, y + dx / d * h]); R.push([x + dy / d * h, y - dx / d * h]);
      });
      const all = L.concat(R.reverse());
      g.moveTo(all[0][0] * u, all[0][1] * u);
      for (let i = 1; i < all.length; i++) g.lineTo(all[i][0] * u, all[i][1] * u);
      g.closePath();
    };
    P.layer(g, u, ribbon, 'accent', HAIR, 0.35 + 0.4 * lift);
    // the braid's plaits: short light ticks across it, and a band at its end
    g.strokeStyle = 'rgba(255,230,200,.35)'; g.lineWidth = 0.09 * u; g.lineCap = 'round';
    g.beginPath();
    for (let i = 1; i < out.length; i++) {
      const [x0, y0] = out[i - 1], [x1, y1] = out[i], dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, h = width(out[i][2]) * 0.8;
      for (const f of [0.3, 0.75]) { const x = x0 + dx * f, y = y0 + dy * f; g.moveTo((x - dy / d * h) * u, (y + dx / d * h) * u); g.lineTo((x + dy / d * h + dx / d * 0.15) * u, (y - dx / d * h + dy / d * 0.15) * u); }
    }
    g.stroke();
    const e = out[out.length - 1];
    blob(e[0], e[1], 0.22, 0.22, k.jacket, 'accent', 0.1);
  }
  // skis and poles off in the fall (f.gear: at, the share of the slide where each came off; off,
  // how far to the side; a, its angle), left lying up the slide, gathered in as she gets up
  function strewn() {
    const back = info.back || { x: 0, y: 0 }, slid = info.slid ?? 1, p = info.p || 0;
    const keep = 1 - ease(clamp((p - 0.1) / 0.45, 0, 1));
    for (const q of f.gear) {
      if (slid < q.at) continue;
      const along = 1 - q.at, x = (back.x * along + q.off * 0.5) * keep + (q.off > 0 ? 1.4 : -1.4) * (1 - keep), y = back.y * along * keep;
      const L = q.what === 'ski' ? 7.2 : 5.2, c = Math.cos(q.a) / 2, sn = Math.sin(q.a) / 2;
      // (a little snow thrown up where it landed)
      if (keep > 0.95) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x * u, (y + 0.4) * u, 1.3 * u, 0.7 * u, q.a, 0, 7); g.fill(); }
      strip(x - c * L, y - sn * L, x + c * L, y + sn * L, q.what === 'ski' ? 0.7 : 0.28, q.what === 'ski' ? INK : POLE);
    }
  }
  // the fall alive: while she slides, snow piles up ahead of her and she rocks over the bumps;
  // as she stops, a last settle; lying still, a breath or two (none of it in the old falls)
  function alive() {
    if (!f || !f.how) return;
    const slid = info.slid ?? 1, e = info.time - f.at, stop = e - (f.t || 0);
    if (slid < 1) {
      const go = 1 - slid;
      // (the snow she plows: a bow of white ahead, down the hill, the faster the bigger)
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 6; i++) {
        const a = -0.9 + i * 0.36, r = (0.45 + 0.35 * go) * (0.8 + 0.4 * Math.sin(i * 2.1 + e * 9));
        g.beginPath(); g.arc(Math.sin(a) * 2.6 * u, (3.2 + Math.cos(a) * 0.8 - go * 0.3) * u, r * u, 0, 7); g.fill();
      }
      g.rotate(Math.sin(e * 11) * 0.06 * go);
    } else if (stop < 0.3) {
      const q = stop / 0.3;
      g.scale(1 + 0.05 * Math.sin(q * Math.PI) * (1 - q), 1 - 0.07 * Math.sin(q * Math.PI) * (1 - q));
    } else {
      const b = Math.sin(info.time * 2.6) * 0.018;
      g.scale(1 + b, 1 + b * 0.6);
    }
  }
  // up onto her knees, skis across the hill below her, the uphill pole planted, pushing up (q 0 to 1)
  function kneel(q) {
    const side = Math.sign(f.dx || f.vx) || 1, skisOn = f.gear ? 2 - f.gear.filter(x => x.what === 'ski').length : 2;
    const r = 0.84 + 0.16 * ease(q), sway = Math.sin(info.time * 5) * 0.04 * (1 - q);
    g.rotate(sway);
    for (let i = 0; i < Math.max(1, skisOn); i++) { const y = 1.3 + i * 0.9; strip(-3.4 * side, y, 3.4 * side, y + 0.15, 0.7, INK); blob(3.6 * side, y + 0.15, 0.42, 0.36, INK, 'base', 0.4); }
    // the pole she pushes on, planted uphill; the other hand on her knee
    strip(-1.5 * side, -0.4 * r, -2.6 * side, -2.4, 0.28, POLE);
    g.save(); g.scale(r, r);
    blob(0, 0.2, 1.7, 1.15, shade(k.jacket, 0.72), 'base', 0.4);
    blob(0, 0.5, 1.95, 1.2, k.jacket, 'base', 0.55);
    glove(-1.6 * side, -0.4, k.jacket); glove(1.3 * side, 1.1, k.jacket);
    helmetTop(0.4 + 0.3 * q, k.helmet);
    g.restore();
  }
  function fallen(look) {
    const side = Math.sign(f.dx || f.vx) || 1, p = info.p || 0, back = info.back || { x: 0, y: 0 };
    const slid = info.slid ?? 1, skisOn = f.gear ? 2 - f.gear.filter(q => q.what === 'ski').length : 2;
    if (f.how) {
      // turned as she slid (spin), and rolling over and over in a tumble until she stops
      const sp = f.spin || 0;
      g.rotate(sp * (1 - (1 - slid) * (1 - slid)));
      if (look === 'tumble' && slid < 1) {
        const roll = slid * Math.abs(sp) * 2.2, c = Math.cos(roll);
        g.scale(0.5 + 0.5 * Math.abs(c), 1);
        // curled: a ball of jacket, her helmet tucked, arms in
        blob(0, 0, 1.9, 1.7, c > 0 ? k.jacket : shade(k.jacket, 0.7), 'base', 0.5);
        if (c > 0) blob(0, 1.2, 0.95, 0.95, k.helmet, 'accent', 0.3);
        for (const sd of [-1, 1]) blob(sd * 1.5, -0.4 + Math.sin(roll + sd) * 0.6, 0.5, 0.5, shade(k.jacket, 0.55));
        if (skisOn) strip(-2.6, -2.2 * Math.sin(roll), 2.6, 2.2 * Math.sin(roll), 0.7, INK);
        // snow thrown up off her as she goes over
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 0; i < 7; i++) { const a = roll * 1.3 + i * 0.9; g.beginPath(); g.arc(Math.cos(a) * 2.6 * u, Math.sin(a) * 2.4 * u, (0.35 + 0.25 * Math.sin(i * 3 + roll)) * u, 0, 7); g.fill(); }
        return;
      }
      if (look === 'side' || look === 'spin') {
        // down on her hip, along the slope: her skis still on and together below her, one arm
        // up out of the snow, the other under her, helmet uphill
        const sd = side;
        for (let i = 0; i < skisOn; i++) { const y = 1.4 + i * 0.85; strip(-3.8 * sd, y, 3.4 * sd, y - 0.5, 0.7, INK); blob(3.6 * sd, y - 0.5, 0.42, 0.36, INK, 'base', 0.4); }
        strip(-1.6 * sd, -0.2, -3.4 * sd, -1.8, 0.6, k.jacket); glove(-3.5 * sd, -1.9, k.jacket);
        strip(-0.2 * sd, -0.6, -3.6 * sd, -2.5, 0.28, POLE);
        blob(0.9 * sd, 0.4, 1.7, 1.25, shade(k.jacket, 0.75), 'base', 0.4);
        blob(-0.8 * sd, -0.1, 1.9, 1.3, k.jacket, 'base', 0.5);
        blob(-2.6 * sd, -0.3, 0.95, 0.95, k.helmet, 'accent', 0.3);
        return;
      }
      if (look === 'bounce') {
        // knocked back off it and sat down facing it: skis splayed downhill in a V, poles out
        for (const sd of [-1, 1]) if (skisOn > (sd < 0 ? 0 : 1)) { strip(sd * 0.8, 0.6, sd * 2.4, 6.8, 0.7, INK); blob(sd * 2.45, 7, 0.36, 0.42, INK, 'base', 0.5); }
        for (const sd of [-1, 1]) { strip(sd * 1.7, -0.4, sd * 3.9, -1.6, 0.28, POLE); glove(sd * 1.8, -0.3, k.jacket); }
        blob(0, -0.9, 1.6, 1.2, shade(k.jacket, 0.7), 'base', 0.4);
        blob(0, -0.3, 2.0, 1.2, k.jacket, 'base', 0.5);
        blob(0, 0.6, 0.95, 0.95, k.helmet, 'accent', 0.3);
        return;
      }
      if (look === 'tumble') {
        // come to rest sprawled, on her back, arms and legs out
        for (const sd of [-1, 1]) { strip(sd * 0.7, -1.2, sd * 1.6, -3.8, 0.75, shade(k.jacket, 0.45)); strip(sd * 1.2, 0.7, sd * 3.1, 2.1, 0.6, k.jacket); glove(sd * 3.2, 2.2, k.jacket); }
        if (skisOn) { strip(1.2, -3.0, 2.6, -8.6, 0.7, INK); }
        blob(0, 0, 1.7, 2.0, k.jacket, 'base', 0.4);
        blob(0, 2.2, 0.95, 0.95, k.helmet, 'accent', 0.3);
        return;
      }
      if (look === 'face') {
        // pitched over onto her front, head down the hill, arms out; skis that stayed on behind
        g.rotate(-side * 0.25);
        if (skisOn) for (const sd of [-1, 1].slice(0, skisOn)) { strip(sd * 0.9, -2.6, sd * 1.4, -9.4, 0.7, INK); blob(sd * 1.45, -9.6, 0.36, 0.42, INK, 'base', 0.5); }
        strip(-0.6, -1.0, -1.1, -3.0, 0.75, shade(k.jacket, 0.45)); strip(0.6, -1.0, 1.2, -2.8, 0.75, shade(k.jacket, 0.45));
        strip(-1.2, 0.5, -3.0, 1.4, 0.6, k.jacket); strip(1.2, 0.5, 2.9, 0.9, 0.6, k.jacket);
        blob(0, 0, 1.6, 1.9, k.jacket, 'base', 0.4);
        blob(0, 2.0, 0.95, 0.95, k.helmet, 'accent', 0.3);
        return;
      }
      // 'sit' falls through to sat back in the snow
    }
    if (look === 'yard') {
      // skis and poles where they came off, back up the slide; gathered in while getting up
      const keep = 1 - ease(Math.min(1, p / 0.55));
      [[0.15, 'ski', 0.9], [0.4, 'pole', -0.5], [0.65, 'ski', 2.2], [0.9, 'pole', 1.4]].forEach(([at, what, a], i) => {
        const x = back.x * at * keep + (i % 2 ? -1.4 : 1.4) * (1 - keep), y = back.y * at * keep, c = Math.cos(a) / 2, sn = Math.sin(a) / 2;
        const L = what === 'ski' ? 7.2 : 5.2;
        strip(x - c * L, y - sn * L, x + c * L, y + sn * L, what === 'ski' ? 0.7 : 0.28, what === 'ski' ? INK : POLE);
      });
      // face down, head first down the hill, arms out
      g.rotate(-side * 0.35);
      strip(-0.6, -1.0, -1.1, -3.0, 0.75, shade(k.jacket, 0.45)); strip(0.6, -1.0, 1.2, -2.8, 0.75, shade(k.jacket, 0.45));
      strip(-1.2, 0.5, -3.0, 1.4, 0.6, k.jacket); strip(1.2, 0.5, 2.9, 0.9, 0.6, k.jacket);
      blob(0, 0, 1.6, 1.9, k.jacket, 'base', 0.4);
      blob(0, 2.0, 0.95, 0.95, k.helmet, 'accent', 0.3);
      return;
    }
    // sat back in the snow: skis across the hill, tips the way they slid, a pole stuck beside
    for (const y of [1.0, 1.9]) { strip(-3.4 * side, y, 3.4 * side, y + 0.2, 0.7, INK); blob(3.6 * side, y + 0.2, 0.42, 0.36, INK, 'base', 0.4); }
    strip(-2.4 * side, -0.4, -3.6 * side, 1.8, 0.28, POLE);
    blob(2.6 * side, -0.8, 0.3, 0.3, POLE, 'base', 0.8);
    blob(0, -0.2, 1.8, 1.3, k.jacket, 'base', 0.4);
    blob(-1.7 * side, 0.2, 0.45, 0.45, shade(k.jacket, 0.55));
    blob(0, -1.5, 0.95, 0.95, k.helmet, 'accent', 0.3);
  }
  // The graceful skier: one body that folds from carving (m 0) into the tuck (m 1), leaning as
  // hard as it turns, rising between turns and sinking through them, poles swinging.
  function gpose(m, alpha) {
    const lerp = (a, b) => a + (b - a) * m;
    g.save(); g.globalAlpha *= alpha;
    g.rotate(head);
    const ins = s.ln || 0;
    const lead = (1 - m) * 0.5, sx = lerp(1.1, 0.7), t0 = lerp(-3.3, -3.8), t1 = lerp(3.9, 4.4);
    for (const sd of [-1, 1]) {
      const d = lead * Math.max(0, ins * sd);
      // (a stagger: the ski on the side she was hit kicked out wide, off the snow, and back)
      const kick = wk && wk.style === 'ski' && sd === -wk.side ? Math.min(1, wk.e / 0.1) * wk.a : 0;
      const tip = wk && wk.style === 'back' ? 0.5 * wk.a : 0;
      if (kick) {
        g.save(); g.translate(sd * (sx + 0.9 * kick) * u, 0.3 * u); g.rotate(sd * 0.7 * kick);
        g.fillStyle = SHADE; g.beginPath(); g.ellipse(0.9 * kick * u, 1.4 * kick * u, 0.5 * u, 3.6 * u, 0, 0, 7); g.fill();
        strip(0, t0 + d - 0.3, 0, t1 + d - 0.3, 0.7, INK); blob(0, t1 - 0.1 + d, 0.36, 0.42, INK, 'base', 0.5);
        g.restore();
        continue;
      }
      strip(sd * sx, t0 + d, sd * sx, t1 + d, 0.7, INK);
      blob(sd * sx, t1 + 0.2 + d, 0.36 + tip * 0.3, 0.42 + tip * 0.3, INK, 'base', 0.5 + tip);
    }
    g.rotate(body);
    g.translate(-ins * k.lean * u, 0);
    // poles: hands from the carving reach to tucked under the arms
    const tips = s.tips || null;
    for (const sd of [-1, 1]) {
      const hx = sd * lerp((k.shoulders || 2.15) - 0.25, 1.0), hy = lerp(1.3, 1.9);
      let tx, ty, touch = false;
      if (tips) { tx = tips[sd > 0 ? 1 : 0][0]; ty = tips[sd > 0 ? 1 : 0][1]; touch = plant && plant.side === sd; }
      else if (plant && plant.side === sd) { tx = sd * 2.5; ty = 3.9; touch = true; }
      else { tx = sd * 3.1; ty = -2.6; }
      tx = lerp(tx, sd * 1.7); ty = lerp(ty, -3.6);
      // (staggering, her arms go out for balance: the poles flung wide; sat back, forward)
      if (wk && wk.style !== 'quiver') {
        const out = Math.min(1, wk.a * 1.6) * (wk.style === 'hand' && sd === wk.side ? 0 : 1);
        const [ax, ay] = wk.style === 'back' ? [sd * 2.6, 4.8] : [sd * (4.4 + 0.8 * Math.sin(wk.e * 17 + sd)), 0.6 + 1.2 * Math.sin(wk.e * 11 + sd * 2)];
        tx += (ax - tx) * out; ty += (ay - ty) * out;
      }
      strip(hx, hy, tx, ty, 0.28, POLE);
      if (touch && m < 0.5) blob(tx, ty + 0.1, 0.45, 0.3, '#ffffff', 'accent', 0);
    }
    // rise and sink: tall (a touch bigger, seen from above) across the middle of the turn
    // change, low and forward over the skis where the turn pulls hardest
    const fl = s.flex || 0, up = 1 + GRACE.rise * 0.16 * (0.5 - fl) * (1 - m), fwd = GRACE.rise * 0.9 * fl * (1 - m);
    g.scale(up, up);
    blob(0, lerp(-0.2, 0.1), lerp(k.hips || 1.4, 1.5), lerp(1.1, 2.1), shade(k.jacket, lerp(0.7, 1)), 'base', 0.4);   // hips (into the tucked back)
    blob(0, lerp(0.4, 0.1) + fwd * 0.5, lerp(k.shoulders || 2.15, 1.5), lerp(1.25, 2.1), k.jacket, 'base', 0.6);            // shoulders
    if (m > 0.02) { g.save(); g.globalAlpha *= m; for (const x of [-0.75, 0.55]) P.layer(g, u, () => g.rect(x * u, -1.5 * u, 0.2 * u, 2.9 * u), 'accent', '#f3f1ea', 0.1); g.restore(); }
    if (m < 0.98) {
      // a light stripe across the back of the shoulders, as on a race jacket
      g.save(); g.globalAlpha *= 1 - m; g.strokeStyle = 'rgba(243,241,234,.85)'; g.lineWidth = 0.24 * u; g.lineCap = 'round';
      g.beginPath(); g.ellipse(0, (0.4 + fwd * 0.5) * u, ((k.shoulders || 2.15) - 0.4) * u, 0.95 * u, 0, Math.PI + 0.45, 2 * Math.PI - 0.45); g.stroke(); g.restore();
    }
    const arm = (k.shoulders || 2.15) - 0.25;
    for (const sd of [-1, 1]) {
      glove(sd * lerp(arm, 1.0), lerp(1.3, 2.0) + fwd * 0.6, k.jacket);
    }
    // (a hand down: her glove drags in the snow out to the side, snow thrown up behind it)
    if (wk && wk.style === 'hand' && wk.a > 0.05) {
      const sd = wk.side, gx = sd * (arm + 1.4), gy = 1.6;
      g.save(); g.fillStyle = 'rgba(255,255,255,.9)';
      const ga = g.globalAlpha;
      for (let i = 0; i < 6; i++) { const b = (wk.e * 3 + i / 6) % 1; g.globalAlpha = ga * (1 - b) * Math.min(1, wk.a * 2); g.beginPath(); g.arc((gx + sd * 0.4 * Math.sin(i * 2.1)) * u, (gy - 1 - b * 3.5) * u, (0.25 + 0.3 * b) * u, 0, 7); g.fill(); }
      g.restore();
      strip(sd * (arm - 0.3), 1.2, gx, gy, 0.55, k.jacket);
      glove(gx, gy, k.jacket);
    }
    const hy = lerp(0.7, 2.2) + fwd;
    // what flows goes under the helmet: it starts at the back of the neck
    if (frame && !flowed) { g.save(); g.setTransform(frame); flow(); g.restore(); flowed = true; }
    helmetTop(hy, k.helmet);
    g.restore();
  }

  // The life-like skier (LIFE, slalomlife.js; Jack 2026-12-18). The same body as gpose, with: her
  // body over the inside of a turn and the skis out to the side, legs between them (long outside,
  // bent inside); shaped skis that narrow as they roll onto their edges; boots; arms from her
  // shoulders to her hands, the hand reaching forward with each pole plant; her head turning to
  // the next gate first; a skid when she turns harder than the skis carve; skating pushes and a
  // double-pole push out of the start; arms out in the air; waiting through 3, 2, 1; a glance back;
  // snow on her after a fall. Each piece only when LIFE asks for it.
  function gposeLife(m) {
    const L = LIFE, lerp = (a, b, q = m) => a + (b - a) * q, t = info.time || 0;
    // her build: as drawn through 0.21.0 (0), or truer to a real skier's (1): narrower shoulders
    // and hips and a smaller head against the length of the skis, so her arms and legs show
    const B = L.look.build || 0, SH = (k.shoulders || 2.15) + (1.5 - (k.shoulders || 2.15)) * B, HP = (k.hips || 1.4) + (1.12 - (k.hips || 1.4)) * B, HD = 1 - 0.2 * B;
    const idle = L.act.wait && info.idle != null ? info.idle : null;
    const air = L.move.air && lift > 0.04 ? Math.min(1, lift * 2.2) : 0;
    const skid = L.move.skid && !stp ? s.skid || 0 : 0;
    // the hockey stop: skis thrown across the hill (side: the way she was drifting), on their edges,
    // her body leaning up the hill while she's still sliding, then standing
    const sK = stp ? stp.k : 0, sV = stp ? stp.v : 0, sStand = stp && stp.t > stp.T ? Math.max(0, 1 - (stp.t - stp.T) / 0.5) : 1;
    const skidA = stp ? stp.side * 1.45 * sK : skid * 0.55 * (s.skidSide || 0);
    const push = L.move.skate && info.push != null && info.push < 0.95 ? info.push / 0.95 : -1;
    const sk = L.move.skate && s.skate && t - s.skate.at < 0.42 && t >= s.skate.at ? { q: (t - s.skate.at) / 0.42, dir: s.skate.dir || 1 } : null;
    const ins = idle != null ? 0 : stp ? stp.side * sK * (0.3 + 0.7 * sV) * sStand : s.ln || 0;
    const ln = L.move.lean * (1 - 0.7 * m) * (1 - air);
    const bodyX = L.move.lean ? ins * LEAN_BODY * ln : -ins * k.lean, skisX = L.move.lean ? -ins * LEAN_SKIS * ln : 0;
    const fl = s.flex || 0, up0 = 1 + GRACE.rise * 0.16 * (0.5 - fl) * (1 - m), fwd0 = GRACE.rise * 0.9 * fl * (1 - m);
    // the double-pole push out of the start: she folds forward over her poles, then comes up
    const pushK = push >= 0 ? Math.sin(Math.min(1, push / 0.7) * Math.PI) : 0;
    const fwd = fwd0 + 0.8 * pushK, up = up0 * (1 - 0.05 * pushK) * (idle != null ? 1 + 0.022 * Math.sin(idle * Math.PI * 2 * 1.1) : 1) * (1 - 0.05 * air);
    g.save();
    if (stp) stopSpray(g, u, stp);
    g.rotate(head - skidA);
    // ---- skis (and the fan of snow off them in a skid) ----
    const speed = info.speed || 0;
    const sx0 = L.move.stance ? lerp(1.35 - 0.5 * Math.min(1, speed / 55), 0.72) : lerp(1.1, 0.7);
    const sx = sx0 + (0.72 - sx0) * air;
    const t0 = lerp(-3.3, -3.8), t1 = lerp(3.9, 4.4), lead = (1 - m) * (L.move.stance ? 0.9 : 0.5);
    const tilt = L.look.skis ? Math.min(1, Math.abs(ins) * 1.15 + skid * 0.5 + sK * (0.25 + 0.6 * sV)) : 0;
    if (skid > 0.08) {
      // snow thrown out from the edges, the way she was sliding (the outside of the turn)
      const sd = -(s.skidSide || 1), ga = g.globalAlpha;
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 9; i++) {
        const b = ((t * 2.6 + i / 9) % 1), y = -2.6 + i * 0.75;
        g.globalAlpha = ga * skid * (1 - b) * 0.9;
        g.beginPath(); g.arc((skisX + sd * (sx + 0.8 + b * 3.2)) * u, (y - b * 1.6) * u, (0.3 + 0.45 * b) * u, 0, 7); g.fill();
      }
      g.globalAlpha = ga;
    }
    const skiAt = sd => {
      let d = lead * Math.max(0, ins * sd);
      if (idle != null && idle < 2.2) d += 0.6 * Math.sin(idle * Math.PI * 2 * 1.35 + (sd > 0 ? Math.PI : 0)) * Math.max(0, 1 - idle / 2.2);
      let x = skisX + sd * sx, a = 0, lift2 = 0;
      if (sk && sd === -sk.dir) { const e = Math.sin(sk.q * Math.PI); a = sd * 0.6 * e; x += sd * 0.9 * e; lift2 = e; d -= 0.8 * e; }
      return { x, d, a, lift: lift2 };
    };
    const shaped = (x, y0, y1, w, a) => {
      // a ski's outline: wide at the tip and tail, narrow at the waist, the tip rounded
      const n = 7, L2 = [], R = [];
      for (let i = 0; i <= n; i++) {
        const q = i / n, y = y0 + (y1 - y0) * q, ww = w * (0.86 + 0.16 * Math.pow(Math.abs(q - 0.48) * 2, 2)) * (q > 0.94 ? 0.75 : 1);
        L2.push([x - ww / 2, y]); R.push([x + ww / 2, y]);
      }
      g.save(); g.translate(x * u, ((y0 + y1) / 2) * u); g.rotate(a); g.translate(-x * u, -((y0 + y1) / 2) * u);
      P.layer(g, u, () => {
        g.moveTo(L2[0][0] * u, L2[0][1] * u);
        for (const p of L2) g.lineTo(p[0] * u, p[1] * u);
        g.quadraticCurveTo(x * u, (y1 + 0.55) * u, R[n][0] * u, R[n][1] * u);
        for (let i = n; i >= 0; i--) g.lineTo(R[i][0] * u, R[i][1] * u);
        g.closePath();
      }, 'base', '#2a2c33', 0.5);
      // its stripe, and on its edge the base showing as it rolls over (lighter, the outside edge)
      g.lineCap = 'butt';
      g.strokeStyle = shade(k.helmet, 0.95); g.lineWidth = 0.13 * u;
      g.beginPath(); g.moveTo(x * u, (y0 + 0.5) * u); g.lineTo(x * u, (y1 - 0.4) * u); g.stroke();
      g.strokeStyle = tilt > 0.15 ? `rgba(220,228,236,${0.25 + 0.5 * tilt})` : 'rgba(255,255,255,.3)'; g.lineWidth = (0.08 + 0.12 * tilt) * u;
      const e = (ins >= 0 ? -1 : 1) * w * 0.4;
      g.beginPath(); g.moveTo((x + e) * u, y0 * u); g.lineTo((x + e) * u, y1 * u); g.stroke();
      g.restore();
    };
    const skis = [-1, 1].map(sd => ({ sd, ...skiAt(sd) }));
    for (const q of skis) {
      const len = 1 - 0.12 * air, y0 = t0 * len + q.d, y1 = t1 * len + q.d;
      if (q.lift) { g.fillStyle = SHADE; g.beginPath(); g.ellipse((q.x + 0.5 * q.lift) * u, (q.d + 1.0 * q.lift) * u, 0.5 * u, 3.4 * u, q.a, 0, 7); g.fill(); }
      if (wk && wk.style === 'ski' && q.sd === -wk.side) {
        const kick = Math.min(1, wk.e / 0.1) * wk.a;
        g.save(); g.translate((q.x + q.sd * 0.9 * kick) * u, 0.3 * u); g.rotate(q.sd * 0.7 * kick);
        g.fillStyle = SHADE; g.beginPath(); g.ellipse(0.9 * kick * u, 1.4 * kick * u, 0.5 * u, 3.6 * u, 0, 0, 7); g.fill();
        if (L.look.skis) shaped(0, y0 - 0.3, y1 - 0.3, 0.72, 0); else { strip(0, y0 - 0.3, 0, y1 - 0.3, 0.7, INK); blob(0, y1 - 0.1, 0.36, 0.42, INK, 'base', 0.5); }
        g.restore(); continue;
      }
      if (L.look.skis) shaped(q.x, y0, y1, 0.74 * (1 - 0.3 * tilt), q.a);
      else { g.save(); g.translate(q.x * u, 0); g.rotate(q.a); strip(0, y0, 0, y1, 0.7, INK); blob(0, y1 + 0.2, 0.36, 0.42, INK, 'base', 0.5); g.restore(); }
    }
    // ---- boots and legs: hips over the inside, feet out on the skis ----
    const bootAt = q => ({ x: q.x + Math.sin(-q.a) * 0.2, y: 0.25 + q.d * 0.4 });
    if (L.look.skis) for (const q of skis) {
      const b = bootAt(q);
      g.save(); g.translate(b.x * u, b.y * u); g.rotate(q.a);
      P.layer(g, u, () => g.roundRect(-0.42 * u, -0.85 * u, 0.84 * u, 1.85 * u, 0.36 * u), 'base', BOOT, 0.4);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.08 * u;
      g.beginPath(); for (const y of [-0.35, 0.15]) { g.moveTo(-0.38 * u, y * u); g.lineTo(0.38 * u, y * u); } g.stroke();
      g.restore();
    }
    g.rotate(body);
    if (L.look.legs) {
      for (const q of skis) {
        const b = bootAt(q), hipX = bodyX + q.sd * 0.6, hipY = -0.25;
        // the inside leg is the bent one: its knee forward and in; the outside one long
        const inside = ins * q.sd > 0.05, bend = inside ? 0.55 + 0.6 * Math.abs(ins) : 0.25 + 0.2 * fl;
        const kx = (hipX + b.x) / 2 + q.sd * 0.15 + (inside ? 0.15 * Math.sign(ins) : 0), ky = (hipY + b.y) / 2 + 0.45 + bend * 0.7 + 0.4 * m;
        strip(hipX, hipY, kx, ky, 0.82, PANTS);
        strip(kx, ky, b.x, b.y - 0.35, 0.68, shade(PANTS, 1.15));
        blob(kx, ky, 0.42, 0.42, shade(PANTS, 1.25), 'base', 0.3);
      }
    }
    g.translate(bodyX * u, 0);
    if (stp) g.rotate(stp.side * 1.45 * sK * 0.72);   // her body still faces down the hill
    if (sk) g.translate(sk.dir * 0.45 * Math.sin(sk.q * Math.PI) * u, 0);
    // ---- where her head looks: the next gate (ahead of her body), a glance back ----
    let look = 0, gl = 0;
    if (L.look.head && s.look != null && idle == null) look = Math.max(-1.1, Math.min(1.1, s.look - (head - skidA) - body)) * L.look.head;
    if (idle != null) look = (s.look != null ? Math.max(-0.8, Math.min(0.8, s.look - head)) : 0) * (idle < 1.1 ? 1 : 0.4) + (idle > 1.1 && idle < 2.3 ? -0.55 * Math.sin((idle - 1.1) / 1.2 * Math.PI) : 0);
    if (L.act.glance && s.glance) {
      const e = t - s.glance.at;
      if (e >= 0 && e < 0.8) { gl = Math.sin(e / 0.8 * Math.PI); look = look * (1 - gl) - s.glance.side * 2.0 * s.glance.k * gl; }
    }
    if (gl) g.rotate(-s.glance.side * 0.3 * gl * s.glance.k);
    // ---- poles and hands ----
    const tips = s.tips || null, arm = SH - 0.25;
    const hands = [-1, 1].map(sd => {
      // (with arms drawn: hands carried forward and out, as a racer does, so the arms show)
      let hx = sd * lerp(L.look.arms ? arm + 0.45 : arm, 1.0), hy = lerp(L.look.arms ? 1.95 : 1.3, 1.9) + fwd * 0.6;
      let tx, ty, touch = false;
      if (tips) { tx = tips[sd > 0 ? 1 : 0][0]; ty = tips[sd > 0 ? 1 : 0][1]; touch = plant && plant.side === sd; }
      else if (plant && plant.side === sd) { tx = sd * 2.5; ty = 3.9; touch = true; }
      else { tx = sd * 3.1; ty = -2.6; }
      tx = lerp(tx, sd * 1.7); ty = lerp(ty, -3.6);
      // the hand goes with the pole: forward as it reaches for the plant, back as she rides past
      if (L.look.arms) hy += (1 - m) * 0.3 * Math.max(-0.6, Math.min(1.3, ty / 3));
      if (idle != null) { hx = sd * 1.95; hy = 1.5; tx = sd * 2.7; ty = 3.1; touch = false; }
      if (pushK > 0 || (push >= 0 && push < 0.25)) {
        // double-pole: tips planted ahead, then shoved back past her feet
        const q = Math.max(0, push);
        const ty2 = q < 0.2 ? 3.2 : 3.2 - 7.2 * Math.min(1, (q - 0.2) / 0.5);
        hx = sd * 1.6; hy = 1.6 + 0.9 * (1 - Math.min(1, q / 0.6)); tx = sd * 2.0; ty = ty2; touch = q > 0.15 && q < 0.6;
      }
      if (air) { hx += (sd * 3.0 - hx) * air; hy += (0.9 - hy) * air; tx += (sd * 4.2 - tx) * air; ty += (-1.8 - ty) * air; }
      if (sk) { const e = Math.sin(sk.q * Math.PI); if (sd === sk.dir) { hy += 0.8 * e; } else { hx += sd * 0.6 * e; hy -= 0.6 * e; } }
      if (wk && wk.style !== 'quiver') {
        const out = Math.min(1, wk.a * 1.6) * (wk.style === 'hand' && sd === wk.side ? 0 : 1);
        const [ax, ay] = wk.style === 'back' ? [sd * 2.6, 4.8] : [sd * (4.4 + 0.8 * Math.sin(wk.e * 17 + sd)), 0.6 + 1.2 * Math.sin(wk.e * 11 + sd * 2)];
        tx += (ax - tx) * out; ty += (ay - ty) * out;
        if (L.look.arms) { hx += (sd * 2.9 - hx) * out * 0.6; hy += (0.9 - hy) * out * 0.5; }
      }
      return { sd, hx, hy, tx, ty, touch };
    });
    for (const h of hands) {
      strip(h.hx, h.hy, h.tx, h.ty, 0.28, POLE);
      if (h.touch && m < 0.5) blob(h.tx, h.ty + 0.1, 0.45, 0.3, '#ffffff', 'accent', 0);
    }
    g.scale(up, up);
    blob(0, lerp(-0.2, 0.1), lerp(k.hips || 1.4, 1.5), lerp(1.1, 2.1), shade(k.jacket, lerp(0.7, 1)), 'base', 0.4);
    blob(0, lerp(0.4, 0.1) + fwd * 0.5, lerp(k.shoulders || 2.15, 1.5), lerp(1.25, 2.1), k.jacket, 'base', 0.6);
    if (m > 0.02) { g.save(); g.globalAlpha *= m; for (const x of [-0.75, 0.55]) P.layer(g, u, () => g.rect(x * u, -1.5 * u, 0.2 * u, 2.9 * u), 'accent', '#f3f1ea', 0.1); g.restore(); }
    if (m < 0.98) {
      g.save(); g.globalAlpha *= 1 - m; g.strokeStyle = 'rgba(243,241,234,.85)'; g.lineWidth = 0.24 * u; g.lineCap = 'round';
      g.beginPath(); g.ellipse(0, (0.4 + fwd * 0.5) * u, (SH - 0.4) * u, 0.95 * u, 0, Math.PI + 0.45, 2 * Math.PI - 0.45); g.stroke(); g.restore();
    }
    // arms: a sleeve from each shoulder, out to the elbow and in to the hand (scaled hands: the
    // body is drawn at its rise; the hands hold the poles where they were)
    for (const h of hands) {
      const hx = h.hx / up, hy = h.hy / up;
      if (L.look.arms) {
        const shx = h.sd * lerp(SH - 0.45, 1.0), shy = lerp(0.35, 0.6) + fwd * 0.5;
        const ex = (shx + hx) / 2 + h.sd * lerp(0.75, 0.35), ey = (shy + hy) / 2 - 0.25;
        strip(shx, shy, ex, ey, 0.72, shade(k.jacket, 0.88));
        strip(ex, ey, hx, hy, 0.6, shade(k.jacket, 0.95));
      }
      glove(hx, hy, k.jacket);
    }
    if (wk && wk.style === 'hand' && wk.a > 0.05) {
      const sd = wk.side, gx = sd * (arm + 1.4), gy = 1.6;
      g.save(); g.fillStyle = 'rgba(255,255,255,.9)';
      const ga = g.globalAlpha;
      for (let i = 0; i < 6; i++) { const b = (wk.e * 3 + i / 6) % 1; g.globalAlpha = ga * (1 - b) * Math.min(1, wk.a * 2); g.beginPath(); g.arc((gx + sd * 0.4 * Math.sin(i * 2.1)) * u, (gy - 1 - b * 3.5) * u, (0.25 + 0.3 * b) * u, 0, 7); g.fill(); }
      g.restore();
      strip(sd * (arm - 0.3), 1.2, gx, gy, 0.55, k.jacket);
      glove(gx, gy, k.jacket);
    }
    const hy = lerp(0.7, 2.2) + fwd;
    if (frame && !flowed) { g.save(); g.setTransform(frame); flow(); g.restore(); flowed = true; }
    // snow stuck on her after a fall: clumps on her shoulders, back and helmet that shake loose
    // and fall away as she skis on
    const sn = L.act.snowy && s.snow ? s.snow : null, se = sn ? t - sn.at : 99;
    if (sn && se < 6.5) {
      const n = Math.round(3 + 6 * sn.k);
      for (let i = 0; i < n; i++) {
        const r1 = ((sn.seed * 31 + i * 17) % 97) / 97, r2 = ((sn.seed * 13 + i * 29) % 89) / 89;
        const gone = 0.5 + i * 0.6 + r1 * 1.4, fall = Math.max(0, se - gone);
        if (fall > 0.5) continue;
        const onHelmet = i % 4 === 3;
        const x = onHelmet ? (r1 - 0.5) * 1.1 : (r1 - 0.5) * 2 * (SH - 0.4), y = onHelmet ? hy - 0.3 + r2 * 0.6 : -0.9 + r2 * 1.8 + fwd * 0.3;
        g.save(); g.globalAlpha *= 1 - fall / 0.5;
        const dx = fall * 2.4 * (r2 - 0.5), dy = -fall * 3.5;
        blob(x + dx, y + dy, 0.4 + 0.2 * r2, 0.33 + 0.15 * r1, '#ffffff', 'accent', 0.2);
        g.fillStyle = 'rgba(150,170,190,.35)'; g.beginPath(); g.arc((x + dx + 0.1) * u, (y + dy + 0.12) * u, 0.22 * u, 0, 7); g.fill();
        g.restore();
      }
    }
    // her head: turned to where she looks (her goggles face it)
    g.save(); g.translate(0, hy * u); g.rotate(look); if (HD !== 1) g.scale(HD, HD); helmetTop(0, k.helmet); g.restore();
    // where her mouth is, for her breath (skier units round her feet, and the way it faces)
    const ca = Math.cos(head - skidA + body), sa = Math.sin(head - skidA + body), la = head - skidA + body + look;
    const mx = (bodyX + (sk ? sk.dir * 0.45 * Math.sin(sk.q * Math.PI) : 0) - Math.sin(look) * 1.2) * up, my = (hy + Math.cos(look) * 1.2) * up;
    s.face = { x: mx * ca - my * sa, y: mx * sa + my * ca, ux: -Math.sin(la), uy: Math.cos(la) };
    g.restore();
  }
}

// ---------- the hockey stop (LIFE.act.stop) ----------
// info.stop (from slalomart): stopAt(stop, t) and { t, T, side, v0, vx0 }, kk the hill units in
// one skier unit.
// The snow she scraped up and pushed into a little bank below her skis, drawn on the snow
// (under her shadow). g at the skier, world-aligned; u a skier unit.
function stopMarks(g, u, st, head) {
  const hu = st.kk || 1.5, P0 = stopAt(st, st.t);
  const grow = 1 - P0.v, ga = g.globalAlpha;
  g.save();
  // the scrape: from where her skis came round to where she stands, as long as her skis
  const P1 = stopAt(st, Math.min(st.t, 0.12)), ax = (P1.x - P0.x) / hu, ay = (P1.y - P0.y) / hu;
  if (ay < -0.5) {
    const gr = g.createLinearGradient ? g.createLinearGradient(0, ay * u, 0, 0.8 * u) : null;
    if (gr) { gr.addColorStop(0, 'rgba(176,192,212,0)'); gr.addColorStop(0.7, 'rgba(176,192,212,.13)'); gr.addColorStop(1, 'rgba(176,192,212,.2)'); }
    g.fillStyle = gr || 'rgba(176,192,212,.12)';
    g.beginPath();
    g.moveTo((ax - 2.6) * u, ay * u); g.lineTo((ax + 2.6) * u, ay * u);
    g.lineTo(4.2 * u, 0.8 * u); g.lineTo(-4.2 * u, 0.8 * u); g.closePath(); g.fill();
  }
  // the bank of snow pushed up below the skis, growing as she slows
  if (grow > 0.05) {
    g.globalAlpha = ga * Math.min(1, grow * 1.4);
    // a low ridge just below the downhill ski: lit on top, a cool shade on its far side
    const by = 2.35 + 0.3 * grow, bh = 0.18 + 0.42 * grow;
    g.fillStyle = 'rgba(150,168,190,.42)';
    g.beginPath(); g.ellipse(st.side * 0.4 * u, (by + 0.25) * u, 4.3 * u, (bh + 0.12) * u, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(st.side * 0.4 * u, by * u, 4.1 * u, bh * u, 0, 0, 7); g.fill();
  }
  g.globalAlpha = ga;
  g.restore();
}
// a soft clot of snow: white, its edge a cool grey so it reads over the snow (made once)
let PUFF = null;
function puff() {
  if (PUFF !== null) return PUFF || null;
  const px = 48, c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(px, px) : (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: px, height: px }) : null);
  const g = c && c.getContext('2d');
  if (!g || !g.createRadialGradient) { PUFF = false; return null; }
  const r = px / 2, gr = g.createRadialGradient(r * 0.85, r * 0.8, 0, r, r, r);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.92)');
  gr.addColorStop(0.72, 'rgba(146,164,188,.45)'); gr.addColorStop(1, 'rgba(146,164,188,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill();
  return (PUFF = c);
}
// The spray thrown off her skis, down the hill ahead of her, thick at first and thinning as she
// slows, then a cloud of it hanging and settling. Fixed in the air where it was thrown (she
// slides on through it). g at the skier, world-aligned; u a skier unit.
function stopSpray(g, u, st) {
  const hu = st.kk || 1.5, now = stopAt(st, st.t), ga = g.globalAlpha, N = 46;
  const H = n => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
  const img = puff();
  const dot = (x, y, r, a) => {
    if (img) { g.globalAlpha = ga * Math.min(1, a); g.drawImage(img, (x - r * 1.5) * u, (y - r * 1.5) * u, r * 3 * u, r * 3 * u); return; }
    g.globalAlpha = ga * a; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x * u, y * u, r * u, 0, 7); g.fill();
  };
  for (let i = 0; i < N; i++) {
    const te = (i / N) * st.T * 0.95, a = st.t - te, life = 0.55 + 0.4 * H(i);
    if (a < 0 || a > life) continue;
    const then = stopAt(st, te), str = 1 - te / st.T;
    if (str < 0.08) continue;
    // where it left the skis (along her downhill edge), and how it flew: on with her speed then,
    // and thrown out ahead and across
    // (one in three a fine crystal flung farther and faster, the rest clots of snow)
    const fine = i % 3 === 2, along = (H(i * 3 + 1) - 0.45) * 8.5 * st.side, ox = (then.x - now.x) / hu + along, oy = (then.y - now.y) / hu + 1.1;
    const vnow = (st.v0 * (1 - te / st.T)) / hu, out = (Math.abs(along) / 4.2) * Math.sign(along);
    const vy = vnow * 1.05 + (8 + 12 * H(i * 5 + 2)) * str * (fine ? 1.6 : 1), vx = (out * 7 + st.side * (1 + 3 * H(i * 7 + 3))) * str * (fine ? 1.5 : 1) + (st.vx0 / hu) * 0.3 * str;
    const c = fine ? 2 : 2.6, d = (1 - Math.exp(-c * a)) / c;
    const q = a / life;
    dot(ox + vx * d, oy + vy * d, (fine ? 0.16 + 0.2 * q : 0.28 + 0.85 * q + 0.3 * H(i * 11)) * (0.6 + 0.6 * str), Math.pow(1 - q, 1.4) * Math.min(1, str * 1.6) * (fine ? 1 : 0.95));
  }
  // the cloud: a few soft puffs hanging where she stopped, drifting down and settling
  if (st.t > st.T * 0.5) {
    const e = st.t - st.T * 0.5, life = 1.3;
    if (e < life) for (let j = 0; j < 5; j++) {
      const q = e / life, x = (H(j * 13 + 5) - 0.5) * 7 * st.side + st.side * 1.5, y = 2.8 + H(j * 17 + 9) * 2 + q * 1.5;
      dot(x, y, 1.1 + 1.6 * q + H(j) * 0.8, 0.45 * Math.pow(1 - q, 1.6) * Math.min(1, st.v0 / 40));
    }
  }
  g.globalAlpha = ga;
}
