// Slalom's skier, seen from above in cut paper. Ways of drawing them, picked by
// SKIER.style; 'today' is the skier as it was through 0.50.0 (SKIER_V1), kept exactly.
//   style     'today' | 'racer' (a low tuck) | 'carver' (upright, carving, planting poles)
//             | 'auto' (carves in turns, drops into the tuck running straight and fast)
//   jacket, helmet   colors
//   size      how big the skier is drawn (TUNE.pole, the pole touch, is sized for 1)
//   heading   how far the skis turn toward where the skier is going (1 = all the way, as real skis)
//   counter   how much the upper body keeps facing down the hill while the skis turn (0 none)
//   plant     the inside pole touches the snow as each turn begins
//   lean      how far the body shifts to the inside of a turn
// Nothing here knows the rules.

import * as P from './slalompaper.js';

const INK = '#1c1917', NAVY = '#213a5c', POLE = '#675d4f', SHADE = 'rgba(126,150,172,.42)';
export const SKIER_V1 = { style: 'today', jacket: '#a52a21', helmet: '#c9a55b', size: 1, heading: 0.9, counter: 0, plant: false, lean: 0 };
// Jack's picks (2026-12-12): the carver that tucks, plum jacket (the red and navy are the
// gates' own), brass helmet, skis all the way along the heading, shoulders half back toward
// the fall line, a little lean, pole plants on, today's size.
export const SKIER_PICK = { style: 'auto', jacket: '#5e3557', helmet: '#c9a55b', size: 1, heading: 1, counter: 0.5, plant: true, lean: 0.35, who: 'woman', shoulders: 2.15, hips: 1.4 };
export const SKIER = { ...SKIER_PICK };
export const setSkier = o => Object.assign(SKIER, o);
// Who skis (Jack, 2026-12-14: "give user option in the menu to choose either male or female
// skier"). Seen from above, what tells them apart is the build (her shoulders narrower and hips a
// little wider, his shoulders broad), a braid swinging out from under her helmet, and their own
// colours: hers plum with a gold helmet (the skier Jack picked), his deep teal with a silver one.
export const WHO = {
  woman: { who: 'woman', jacket: '#5e3557', helmet: '#c9a55b', shoulders: 1.95, hips: 1.5 },
  man: { who: 'man', jacket: '#1f6a66', helmet: '#c3c8cf', shoulders: 2.35, hips: 1.35 },
};
export const setWho = w => Object.assign(SKIER, WHO[w] || WHO.woman);
// How the skier is painted (2026-12-14, the last of the things on the snow, Jack: "redo all"):
// 'paint' gives the skis a top sheet, lit edge and turned-up tips, the poles grips and baskets,
// the jacket and helmet light from the upper left, dark gloves, a stripe across the back and
// goggles; 'today' is the flat cut-paper skier of 0.4.0.
export const DRESS_V1 = { look: 'today' };
export const DRESS = { look: 'paint' };
export const setDress = o => Object.assign(DRESS, o);
// A fallen skier. look: 'today' (skis crossed, poles flung, as through 0.50.0), 'sit' (sat
// back in the snow, skis across the hill), 'yard' (face down, skis and poles strewn back up
// the slide, gathered up again while getting up), 'speed' (yard when the fall was fast, else
// sit). The rules say when they are down and where (FALL in slalom.js).
export const FALLEN_V1 = { look: 'today' };
export const FALLEN = { look: 'speed' };   // Jack's pick, 2026-12-12
export const setFallen = o => Object.assign(FALLEN, o);
const ease = q => q * q * (3 - 2 * q);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// How gracefully the skier moves (Jack, 2026-12-13: "incredibly graceful", and something that
// flows with speed and turns). GRACE_V1 is the skier as through 0.55.0, kept exactly; GRACE
// starts as Jack's picks (GRACE_READ).
//   lean   'snap' (body and lead ski jump to the new inside in one frame, a moment after the
//          turn begins) | 'glide' (they follow how hard the skier is turning, crossing the
//          middle as the skis go flat between turns)
//   swift  seconds the body takes to follow (glide)
//   poles  'pop' (a pole appears planted, then snaps back) | 'swing' (the next pole reaches
//          forward as a turn ends, touches, the skier rides past it, it swings back)
//   tuck   'fade' (the upright skier fades into the tucked one) | 'fold' (the body folds down)
//   rise   how much the skier stands tall between turns and sinks low through each (0 none)
//   flow   what trails in the wind: 'none' | 'scarf' | 'tassel' (a knit hat's tail and bobble)
//          | 'ponytail' (out the back of the helmet)
//   len    how long it is (1 as drawn)   color  the scarf's or hat's color
//   react  'turns' (speed and turns only) | 'all' (also jumps, landings, slush, falls)
export const GRACE_V1 = { lean: 'snap', swift: 0.12, poles: 'pop', tuck: 'fade', rise: 0, flow: 'none', len: 1, color: '#d9822b', react: 'turns' };
// my read on the options page, and Jack's picks (2026-12-13: all of it)
export const GRACE_READ = { lean: 'glide', swift: 0.12, poles: 'swing', tuck: 'fold', rise: 0.5, flow: 'scarf', len: 1, color: '#d9822b', react: 'all' };
export const GRACE_PICK = { ...GRACE_READ, flow: 'hair' };   // the scarf off (Jack, 2026-12-14): her braid, nothing for him
export const GRACE = { ...GRACE_PICK };
export const setGrace = o => Object.assign(GRACE, o);
const graceful = () => GRACE.lean !== 'snap' || GRACE.poles !== 'pop' || GRACE.tuck !== 'fade' || GRACE.rise > 0;
// what flows: segments, length in skier units, width at the root and the tip
const FLOWS = { scarf: { n: 6, len: 4.6, w0: 0.7, w1: 0.5 }, tassel: { n: 4, len: 2.6, w0: 0.5, w1: 0.3 }, ponytail: { n: 5, len: 3.4, w0: 0.75, w1: 0.12 }, braid: { n: 4, len: 2.3, w0: 0.78, w1: 0.32 } };
// What flows behind the skier: GRACE.flow, where 'hair' (Jack, 2026-12-14: no scarf) is her
// braid and nothing for him.
const flowOf = () => (GRACE.flow === 'hair' ? (SKIER.who === 'man' ? 'none' : 'braid') : GRACE.flow);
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
  pf: 0, ln: 0, flex: 0, tips: null, next: 0, px: null, py: null, wx: 0, wy: 0, rope: null, whip: null, land: null, grab: null });
const mine = fresh();
export const skierState = fresh;
export function skierStep(S, st = mine) {
  if (S.time === st.t) return st;
  const dt = S.time - st.t;
  if (dt <= 0 || dt > 0.25) { Object.assign(st, fresh(), { t: S.time, vx: S.vx }); return st; }
  flowStep(S, st, dt);
  if (S.down > 0) { Object.assign(st, { t: S.time, vx: S.vx, pull: 0, side: 0, plant: null, calm: 0, tuck: false, mix: 0, pf: 0, ln: 0, flex: 0, tips: null }); return st; }
  const a = (S.vx - st.vx) / dt;
  st.pull += (a - st.pull) * Math.min(1, dt * 10);
  st.pf += (a - st.pf) * Math.min(1, dt * 22);
  const glide = GRACE.lean === 'glide';
  // glide: the plant comes as the turn really changes side, not a moment after
  const pull = glide ? st.pf : st.pull, edge = glide ? 15 : 25;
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
  if (GRACE.poles === 'swing') poleStep(S, st, dt);
  st.side = side; st.vx = S.vx; st.t = S.time;
  return st;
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
      const r = SKIER.plant && sd === next ? ease(out) * 0.75 : 0;
      to = [sd * (TRAIL[0] + (REACH[0] - TRAIL[0]) * r), TRAIL[1] + (REACH[1] - TRAIL[1]) * r]; tau = 0.11;
    }
    const q = Math.min(1, dt / tau);
    tip[0] += (to[0] - tip[0]) * q; tip[1] += (to[1] - tip[1]) * q;
  });
}
// The flowing piece, kept in hill units where the skier is: each point stays where the air
// holds it, is pulled straight out behind by the wind of the skier's own speed, and kept its
// length from the one before. Slow, it droops (seen from above, shorter); fast, it streams.
function flowStep(S, st, dt) {
  const F = FLOWS[flowOf()];
  const hx = typeof S.x === 'number' ? S.x : (st.px ?? 0) + S.vx * dt, hy = typeof S.y === 'number' ? S.y : (st.py ?? 0) + S.speed * dt;
  const jump = st.px == null || Math.hypot(hx - st.px, hy - st.py) > 25;
  const vx = jump ? 0 : (hx - st.px) / dt, vy = jump ? 0 : (hy - st.py) / dt;
  st.wx += (vx - st.wx) * Math.min(1, dt * 8); st.wy += (vy - st.wy) * Math.min(1, dt * 8);
  st.px = hx; st.py = hy;
  const all = GRACE.react === 'all';
  if (all && S.landAt != null && S.landAt !== st.land) { st.land = S.landAt; if (S.time - S.landAt < 0.1) st.whip = { at: S.time, k: 1 }; }
  if (all && S.grabAt != null && S.grabAt !== st.grab) { st.grab = S.grabAt; if (S.time - S.grabAt < 0.1) st.whip = { at: S.time, k: 0.7 }; }
  if (!F) { st.rope = null; return; }
  const sz = 1.4 * SKIER.size, seg = F.len * GRACE.len / F.n * sz;
  const v = Math.hypot(st.wx, st.wy), ux = v > 0.5 ? -st.wx / v : 0, uy = v > 0.5 ? -st.wy / v : -1;
  // the root, at the back of the neck (or helmet), turned with the body
  const head = -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading * (1 - SKIER.counter);
  const back = S.down > 0 ? 0 : -0.2 + (st.mix || 0) * 1.4;
  const ax = hx + (Math.sin(-head) * back + (-(st.ln || 0) * SKIER.lean)) * sz, ay = hy + Math.cos(head) * back * sz;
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

// The skier at (0, 0), u a unit; info: { vx, speed, down, lift, time, st, fall, p, back,
// getup, stumble, shade }: st from skierStep; fall the rules' S.fall; p how far through getting up
// (0 to 1); back the way to where they fell, in the skier's own units.
export function drawSkier(g, u, info) {
  const k = SKIER, lift = info.lift || 0, rise = info.rise || 1;   // rise: how high a lift of 1 is (1 as through 0.50.0)
  u *= k.size;
  const head = -Math.atan2(info.vx, Math.max(20, info.speed)) * k.heading;
  // its shadow: down and to the right as through 0.50.0, or (shade) cast away from the light
  // there is ({ a, k, alpha } as for trees; none by dark, where the skier's own lamp is the light)
  const sh = info.shade === undefined ? null : info.shade;
  if (!sh || sh.alpha > 0.02) {
    const ox = sh ? Math.sin(sh.a) * 1.5 * sh.k : 1.1, oy = sh ? Math.cos(sh.a) * 1.5 * sh.k : 1.0;
    g.save(); if (sh) g.globalAlpha *= Math.min(1, sh.alpha);
    g.fillStyle = SHADE;
    g.beginPath(); g.ellipse((ox + lift * 2.4 * rise) * u, (oy + lift * 4.2 * rise) * u, 2.6 * u, 1.5 * u, sh ? -sh.a + 0.83 : 0, 0, 7); g.fill();
    g.restore();
  }
  if (lift) { g.translate(0, -lift * 1.6 * rise * u); g.scale(1 + lift * 0.28 * Math.sqrt(rise), 1 + lift * 0.28 * Math.sqrt(rise)); }
  g.save();
  let strip = (x0, y0, x1, y1, w, color) => P.layer(g, u, () => {
    const a = Math.atan2(y1 - y0, x1 - x0), dx = Math.sin(a) * w / 2, dy = -Math.cos(a) * w / 2;
    g.moveTo((x0 + dx) * u, (y0 + dy) * u); g.lineTo((x1 + dx) * u, (y1 + dy) * u); g.lineTo((x1 - dx) * u, (y1 - dy) * u); g.lineTo((x0 - dx) * u, (y0 - dy) * u); g.closePath();
  }, 'base', color, 0.5);
  let blob = (x, y, rx, ry, color, kind = 'accent', lf = 0.3) => P.layer(g, u, () => g.ellipse(x * u, y * u, rx * u, ry * u, 0, 0, 7), kind, color, lf);
  const painted = DRESS.look === 'paint' && k.style !== 'today';
  if (painted) {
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
  }
  // the helmet's top: a shine, two vents, and the goggles across its front (painted)
  const helmetTop = (hy, color) => {
    if (!painted) return false;
    blob(0, hy, 0.95, 0.95, color, 'accent', 0.4);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-0.35 * u, (hy - 0.35) * u, 0.22 * u, 0.14 * u, -0.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.08 * u; g.lineCap = 'round';
    g.beginPath(); for (const x of [-0.28, 0.28]) { g.moveTo(x * u, (hy - 0.55) * u); g.lineTo(x * u, (hy + 0.05) * u); } g.stroke();
    // the goggles: a dark frame round the front of the helmet, a mirror lens (orange into violet)
    g.strokeStyle = NAVY; g.lineWidth = 0.22 * u; g.beginPath(); g.ellipse(0, hy * u, 0.92 * u, 0.92 * u, 0, 0.15, Math.PI - 0.15); g.stroke();
    const lg = g.createLinearGradient(-0.7 * u, 0, 0.7 * u, 0);
    if (!lg) return true;
    lg.addColorStop(0, '#f2a33a'); lg.addColorStop(0.55, '#c8504a'); lg.addColorStop(1, '#5b3a8a');
    g.fillStyle = lg; g.beginPath(); g.ellipse(0, (hy + 0.72) * u, 0.72 * u, 0.26 * u, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-0.3 * u, (hy + 0.66) * u, 0.18 * u, 0.06 * u, 0, 0, 7); g.fill();
    return true;
  };
  // gloves on the poles (painted): dark, with a cuff in the jacket's colour
  const glove = (x, y, color) => { blob(x, y, 0.45, 0.45, shade(color, 0.6)); if (painted) blob(x, y + 0.08, 0.34, 0.34, '#2b2d33', 'accent', 0.1); };
  const f = info.fall, look = !f ? 'today' : FALLEN.look === 'speed' ? (f.hard ? 'yard' : 'sit') : FALLEN.look;
  const standing = info.down && look !== 'today' && info.getup === 'steps' && info.p > 0.55;
  const s = info.st || mine;
  if (info.down && look !== 'today' && !standing) { g.save(); fallen(look); g.restore(); flow(); g.restore(); return; }
  if (info.down && look === 'today') {
    // on the snow: skis crossed, poles flung
    strip(-3.2, -2.2, 2.6, 2.6, 0.75, INK); strip(3.0, -2.4, -1.6, 3.0, 0.75, INK);
    strip(-4.2, 1.2, -1.4, 3.6, 0.3, POLE); strip(3.6, 0.6, 4.6, 3.4, 0.3, POLE);
    g.rotate(1.1);
    blob(0, 0, 1.9, 1.5, k.jacket, 'base', 0.6);
    blob(0, 0.6, 1.0, 1.0, k.helmet, 'accent', 0.4);
    g.restore();
    flow();
    return;
  }
  if (standing) {
    // up again, stepping sideways across: skis square to the hill, one foot then the other
    const q = (info.p - 0.55) / 0.45, step = Math.sin(q * Math.PI * 6) * 0.35;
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
  if (info.stumble) {
    // a graze: a quick wobble away from the tree, settling in under half a second
    const a = info.time - info.stumble.at;
    if (a >= 0 && a < 0.45) g.rotate(Math.sin(a * 28) * 0.22 * (1 - a / 0.45) * info.stumble.side);
  }
  const plant = k.plant && s.plant && info.time - s.plant.at < PLANT ? s.plant : null;
  const inside = GRACE.lean === 'glide' ? s.ln || 0 : s.side || 0;
  if (k.style === 'today') {
    g.rotate(head);
    for (const x of [-0.9, 0.9]) { strip(x, -3.1, x, 4.0, 0.75, INK); blob(x, -3.2, 0.38, 0.5, INK, 'base', 0.5); }
    strip(-2.3, -0.4, -3.0, -3.2, 0.3, POLE); strip(2.3, -0.4, 3.0, -3.2, 0.3, POLE);
    blob(0, 0, 1.9, 1.5, k.jacket, 'base', 0.6);
    blob(0, 1.0, 1.7, 0.5, shade(k.jacket, 0.75), 'accent', 0.2);
    blob(0, 0.6, 1.0, 1.0, k.helmet, 'accent', 0.4);
    P.layer(g, u, () => g.rect(-1.0 * u, 0.45 * u, 2.0 * u, 0.32 * u), 'accent', NAVY, 0.15);
    g.restore();
    flow();
    return;
  }
  const body = -head * k.counter;            // the upper body turned back toward the fall line
  const shift = -inside * k.lean;            // and moved to the inside of the turn
  // 'auto' carves, and blends into the tuck running straight and fast (s.mix 0 to 1)
  const poses = k.style !== 'auto' ? [[k.style, 1]] : s.mix <= 0 ? [['carver', 1]] : s.mix >= 1 ? [['racer', 1]] : [['carver', 1 - s.mix], ['racer', s.mix]];
  const frame = g.getTransform ? g.getTransform() : null;
  let flowed = false;
  if (!graceful()) for (const [style, alpha] of poses) pose(style, alpha);
  else if (GRACE.tuck === 'fold' && k.style === 'auto') gpose(ease(s.mix), 1);
  else for (const [style, alpha] of poses) gpose(style === 'racer' ? 1 : 0, alpha);
  if (!flowed) flow();
  g.restore();
  // The flowing piece, from the points kept by skierStep (hill units round the skier), with a
  // flutter along it that quickens and grows with speed, and a whip on landing or a slush grab.
  function flow() {
    const fk = flowOf(), F = FLOWS[fk], p = s.rope;
    if (fk === 'braid' && info.down) return;   // down in the snow, her braid is under her
    if (!F || !p || s.px == null) return;
    const sz = 1.4 * k.size, v = Math.hypot(s.wx, s.wy), fast = clamp(v / 60, 0, 1);
    const air = GRACE.react === 'all' && lift > 0 ? 1 : 0;
    const wh = s.whip && info.time - s.whip.at < 0.5 ? s.whip.k * (1 - (info.time - s.whip.at) / 0.5) : 0;
    const amp = (0.06 + 0.2 * fast) * (1 + 0.8 * air) + 0.9 * wh, w = 9 + 16 * fast - 4 * air;
    const pts = p.map(([x, y], i) => [(x - s.px) / sz, (y - s.py) / sz, i / (p.length - 1)]);
    // flutter across the line it streams along
    const out = pts.map(([x, y, q], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      const f = amp * q * q * Math.sin(info.time * w - i * 1.25) * (fk === 'ponytail' ? 0.5 : fk === 'braid' ? 0.35 : 1);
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
    const color = fk === 'ponytail' || fk === 'braid' ? HAIR : GRACE.color;
    P.layer(g, u, ribbon, 'accent', color, 0.35 + 0.4 * lift);
    if (fk === 'braid') {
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
    } else if (fk === 'scarf') {
      // the tail's end, frayed a little, and the wrap round the neck
      const e = out[out.length - 1];
      blob(e[0], e[1], 0.32, 0.32, shade(color, 0.8), 'accent', 0.2);
      blob(out[0][0], out[0][1], 0.7, 0.45, color, 'accent', 0.2);
    } else if (fk === 'tassel') {
      const e = out[out.length - 1];
      blob(e[0], e[1], 0.62, 0.62, '#f3f1ea', 'accent', 0.35);
    }
  }
  function fallen(look) {
    const side = Math.sign(f.dx || f.vx) || 1, p = info.p || 0, back = info.back || { x: 0, y: 0 };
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
  function pose(style, alpha) {
    // Skis first, turned all the way with the heading, tips (turned up) down the hill.
    g.save(); g.globalAlpha *= alpha;
    g.rotate(head);
    if (style === 'racer') {
      // A low tuck: long skis close together, poles tucked back under the arms, the body a
      // compact oval with the helmet out in front, two white race-suit stripes down the back.
      for (const x of [-0.7, 0.7]) { strip(x, -3.8, x, 4.4, 0.7, INK); blob(x, 4.6, 0.36, 0.42, INK, 'base', 0.5); }
      g.rotate(body);
      if (plant) strip(plant.side * 1.2, 1.6, plant.side * 2.4, 4.0, 0.28, POLE);
      strip(-1.0, 1.9, -1.7, -3.6, 0.28, POLE); strip(1.0, 1.9, 1.7, -3.6, 0.28, POLE);
      g.translate(shift * u, 0);
      blob(0, 0.1, 1.5, 2.1, k.jacket, 'base', 0.6);
      for (const x of [-0.75, 0.55]) P.layer(g, u, () => g.rect(x * u, -1.5 * u, 0.2 * u, 2.9 * u), 'accent', '#f3f1ea', 0.1);
      blob(-1.0, 2.0, 0.42, 0.42, shade(k.jacket, 0.6)); blob(1.0, 2.0, 0.42, 0.42, shade(k.jacket, 0.6));
      blob(0, 2.2, 0.95, 0.95, k.helmet, 'accent', 0.4);
      P.layer(g, u, () => g.rect(-0.95 * u, 2.45 * u, 1.9 * u, 0.3 * u), 'accent', NAVY, 0.12);
    } else {
      // Upright and carving: skis a little apart, the inside one a little ahead; shoulders
      // square to the hill, hands forward, poles trailing until one plants at a turn.
      const lead = inside * 0.5;
      strip(-1.1, -3.3 + (inside < 0 ? lead * -1 : 0), -1.1, 3.9 + (inside < 0 ? -lead : 0), 0.7, INK);
      strip(1.1, -3.3 + (inside > 0 ? lead : 0), 1.1, 3.9 + (inside > 0 ? lead : 0), 0.7, INK);
      blob(-1.1, 4.1 + (inside < 0 ? -lead : 0), 0.36, 0.42, INK, 'base', 0.5); blob(1.1, 4.1 + (inside > 0 ? lead : 0), 0.36, 0.42, INK, 'base', 0.5);
      g.rotate(body);
      g.translate(shift * u, 0);
      for (const sd of [-1, 1]) {
        if (plant && plant.side === sd) {
          strip(sd * 1.9, 1.3, sd * 2.5, 3.9, 0.28, POLE);
          blob(sd * 2.5, 4.0, 0.45, 0.3, '#ffffff', 'accent', 0);
        } else strip(sd * 1.9, 1.3, sd * 3.1, -2.6, 0.28, POLE);
      }
      blob(0, -0.2, 1.4, 1.1, shade(k.jacket, 0.7), 'base', 0.4);        // hips, a shade darker
      blob(0, 0.4, 2.15, 1.25, k.jacket, 'base', 0.6);                      // shoulders
      blob(-1.9, 1.3, 0.45, 0.45, shade(k.jacket, 0.55)); blob(1.9, 1.3, 0.45, 0.45, shade(k.jacket, 0.55));
      blob(0, 0.7, 0.95, 0.95, k.helmet, 'accent', 0.4);
      P.layer(g, u, () => g.rect(-0.95 * u, 1.0 * u, 1.9 * u, 0.3 * u), 'accent', NAVY, 0.12);
    }
    g.restore();
  }
  // The graceful skier: one body that folds from carving (m 0) into the tuck (m 1), leaning as
  // hard as it turns, rising between turns and sinking through them, poles swinging.
  function gpose(m, alpha) {
    const lerp = (a, b) => a + (b - a) * m;
    g.save(); g.globalAlpha *= alpha;
    g.rotate(head);
    const ins = GRACE.lean === 'glide' ? s.ln || 0 : inside;
    const lead = (1 - m) * 0.5, sx = lerp(1.1, 0.7), t0 = lerp(-3.3, -3.8), t1 = lerp(3.9, 4.4);
    for (const sd of [-1, 1]) {
      const d = lead * Math.max(0, ins * sd);
      strip(sd * sx, t0 + d, sd * sx, t1 + d, 0.7, INK);
      blob(sd * sx, t1 + 0.2 + d, 0.36, 0.42, INK, 'base', 0.5);
    }
    g.rotate(body);
    g.translate(-ins * k.lean * u, 0);
    // poles: hands from the carving reach to tucked under the arms
    const tips = GRACE.poles === 'swing' && s.tips ? s.tips : null;
    for (const sd of [-1, 1]) {
      const hx = sd * lerp((k.shoulders || 2.15) - 0.25, 1.0), hy = lerp(1.3, 1.9);
      let tx, ty, touch = false;
      if (tips) { tx = tips[sd > 0 ? 1 : 0][0]; ty = tips[sd > 0 ? 1 : 0][1]; touch = plant && plant.side === sd; }
      else if (plant && plant.side === sd) { tx = sd * 2.5; ty = 3.9; touch = true; }
      else { tx = sd * 3.1; ty = -2.6; }
      tx = lerp(tx, sd * 1.7); ty = lerp(ty, -3.6);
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
    if (painted && m < 0.98) {
      // a light stripe across the back of the shoulders, as on a race jacket
      g.save(); g.globalAlpha *= 1 - m; g.strokeStyle = 'rgba(243,241,234,.85)'; g.lineWidth = 0.24 * u; g.lineCap = 'round';
      g.beginPath(); g.ellipse(0, (0.4 + fwd * 0.5) * u, ((k.shoulders || 2.15) - 0.4) * u, 0.95 * u, 0, Math.PI + 0.45, 2 * Math.PI - 0.45); g.stroke(); g.restore();
    }
    const arm = (k.shoulders || 2.15) - 0.25;
    for (const sd of [-1, 1]) {
      if (painted) glove(sd * lerp(arm, 1.0), lerp(1.3, 2.0) + fwd * 0.6, k.jacket);
      else blob(sd * lerp(arm, 1.0), lerp(1.3, 2.0) + fwd * 0.6, lerp(0.45, 0.42), lerp(0.45, 0.42), shade(k.jacket, lerp(0.55, 0.6)));
    }
    const hy = lerp(0.7, 2.2) + fwd;
    // what flows goes under the helmet: it starts at the back of the neck
    if (frame && !flowed) { g.save(); g.setTransform(frame); flow(); g.restore(); flowed = true; }
    if (GRACE.flow !== 'tassel' && helmetTop(hy, k.helmet)) { g.restore(); return; }
    blob(0, hy, 0.95, 0.95, GRACE.flow === 'tassel' ? GRACE.color : k.helmet, 'accent', 0.4);
    if (GRACE.flow === 'tassel') for (let i = -2; i <= 2; i++) P.layer(g, u, () => g.rect((i * 0.36 - 0.06) * u, (hy - 0.75) * u, 0.12 * u, 1.5 * u), 'accent', shade(GRACE.color, 0.82), 0);
    P.layer(g, u, () => g.rect(-0.95 * u, (hy + 0.3) * u, 1.9 * u, 0.3 * u), 'accent', NAVY, 0.12);
    g.restore();
  }
}
