// A Free ride's company (Jack, 2026-12-17, from the Zen sketch): an arctic fox that comes now and
// then and runs with her for a while, snowshoe hares, a few caribou, a snowy owl gliding across;
// the little things on the snow (slalomdecor.js); and after
// dark a faint moonlit look of their own over the night's shade, so a white fox on white snow can
// still be followed away from her lamp. Free ride only (FREE_RIDE in slalomhill.js), and only to
// look at: nothing here touches the run. They keep clear of her: none runs over or under her.
//
// Each animal is a spine that follows its head, so it bends through a turn; its legs step in the
// gait of its kind for its speed (slalombeast.js draws them). Sizes in hill units (the skier is
// about 3 across), drawn LOOK.size times true to life so they read on a phone. Heading 0 = straight
// down the hill.
//
// (Jack, 2026-12-18: no ravens; the fox the rarest of all, the rest rarer than they were; the fox
// "robotic", its tail over her now and then; the caribou rigid. Now: each kind comes on its own
// clock, in minutes (slalomwildlife.js RARE). The fox is an encounter, not a leash (foxStep): she
// comes on it off to one side, mousing, sitting or trotting about its own business; it watches her
// come; then, as often as not, it springs after her and gallops alongside a little way, surging and
// dropping back, never over or under her, tail and all, until it tires, stops and watches her go.
// Caribou walk each at its own pace, loosely, stopping to paw through the snow for lichen, heads
// coming up to watch her, trotting off if she comes close.)

import { BEASTS, BIRDS, drawQuad, drawBird, birdShadow, drawPrints } from './slalombeast.js';
import { decorIn, drawDecor } from './slalomdecor.js';
import { FREE_RIDE, inPatch } from './slalomhill.js';
import { WILDLIFE, setRare, vn } from './slalomwildlife.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rand = (a, b) => a + Math.random() * (b - a);

// size: how big they are drawn (1 = true to life next to her); clear: how near her any body may
// come (hill units, from her middle to any point of its spine or head); fox: how long it stays
// with her and how long it's gone (seconds; 'visits' = now and then), and when it first comes;
// gap: seconds between the company's visits ('some' = now and then); firstAt: the first.
// every: (set from slalomwildlife.js RARE) seconds on average between visits of each kind, and
// foxEvery the fox's; room: how much snow any part of an animal leaves between it and her skis
// (nose to tail tip), in hill units. (fox.visits / gap: as through 0.29.0, with WILDLIFE off)
export const COMPANY = { size: 1.5, clear: 4.5, room: 2, fox: { visits: { first: [12, 30], stay: [25, 45], gone: [50, 90] }, stays: { first: [3, 6], stay: [70, 140], gone: [14, 26] } },
  gap: { often: [10, 22], some: [35, 70], none: [1e9, 1e9] }, firstAt: 10, every: null, foxEvery: 1800 };
setRare(null, null, COMPANY);
// (an often company comes three times as often)
const OFTEN = { often: 1 / 3, some: 1, none: Infinity };

export const companyOn = S => !!(S && S.mode === 'open' && S.free && FREE_RIDE.on);
// how dark for the animals, 0 by day to 1 at night
const nightOf = S => (S.light === 'cycle' ? clamp(((S.dark || 0) - 0.3) / 0.5, 0, 1) : 0);

// ---------- each run's world ----------
const WORLDS = new WeakMap();
function worldOf(S) {
  let W = WORLDS.get(S);
  if (!W) {
    const F = COMPANY.fox[FREE_RIDE.fox];
    W = { t: 0, fox: null, foxAt: F ? rand(...F.first) : Infinity, awayAt: 0, list: [], nextAt: COMPANY.firstAt, dust: [], shown: [], view: null, px: S.x, py: S.y, vx: 0, vy: 0, at: {} };
    // (life-like: each kind on its own clock, the fox seldom; the first of each some way into the ride)
    if (WILDLIFE.on && F) W.foxAt = COMPANY.foxEvery * rand(0.25, 1.4);
    WORLDS.set(S, W);
  }
  return W;
}
// (for tests and the preview)
export const companyOf = S => WORLDS.get(S) || null;
// (slalomheart.js moves the one fox you come to know with these)
export { makeQuad as quadOf, stepQuad as quadStep };
// bring one now (the options page and the tests): 'fox' or a kind of the company
export function bring(S, kind) {
  const W = worldOf(S);
  if (kind === 'fox') { if (W.fox) W.fox.gone = true; W.fox = null; W.foxAt = W.t; return; }
  W.want = kind;
}

// ---------- a four-legged body ----------
function makeQuad(kind, x, y, heading) {
  const K = BEASTS[kind], n = K.widths.length, z = COMPANY.size, spine = [], tail = [];
  for (let i = 0; i < n; i++) spine.push({ x: x - Math.sin(heading) * K.seg * z * i, y: y - Math.cos(heading) * K.seg * z * i });
  const last = spine[n - 1];
  for (let i = 1; i <= K.tail.n; i++) tail.push({ x: last.x - Math.sin(heading) * K.tail.seg * z * i, y: last.y - Math.cos(heading) * K.tail.seg * z * i });
  return { kind, K, sc: z, x, y, heading, speed: 0, spine, tail, phase: Math.random(), z: 0, look: 0, lookT: 0, t: 0, time: 0, i: Math.floor(Math.random() * 9), gait: 'walk', stretch: 1, alpha: 0, prints: [], printAt: 0, sitting: 0, dive: 0 };
}
const follow = (p, q, L) => { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1e-6; p.x = q.x + dx / d * L; p.y = q.y + dy / d * L; };
const STRIDE = { walk: 0.9, trot: 1.5, gallop: 2.6, bound: 2.2 }, CAP = { walk: 1.6, trot: 2.8, gallop: 3.1, bound: 3.4 }, STEPS = { walk: 1.8, trot: 3.2, gallop: 4, bound: 3 };
// move the head toward a heading at a speed; the body follows
function stepQuad(a, dt, wantHeading, wantSpeed, turnRate = 3) {
  const K = a.K;
  a.heading += clamp(angDiff(a.heading, wantHeading), -turnRate * dt, turnRate * dt);
  a.speed += (wantSpeed - a.speed) * Math.min(1, dt * 2.2);
  a.x += Math.sin(a.heading) * a.speed * dt; a.y += Math.cos(a.heading) * a.speed * dt;
  a.t += dt; a.time = a.t;
  // the gait for this speed
  const G = K.gaits, s = a.speed;
  const gait = G.gallop && s > G.gallop ? 'gallop' : G.bound != null && s > G.bound ? 'bound' : G.trot && s > G.trot ? 'trot' : 'walk';
  a.gait = s < 0.4 ? 'stand' : gait;
  const BL = K.seg * a.sc * (K.widths.length - 1);
  const hz = a.gait === 'stand' ? 0 : clamp(s / (STRIDE[a.gait] * BL), 0.6, CAP[a.gait]);
  a.phase = (a.phase + hz * dt) % 1;
  // a bound or a gallop gathers and stretches the back, and lifts off the snow
  const flex = a.gait === 'bound' ? 0.22 : a.gait === 'gallop' ? 0.12 : 0;
  a.stretch = 1 + flex * Math.sin(a.phase * TAU);
  if (!a.dive && !a.leap) a.z = (a.gait === 'bound' || a.gait === 'gallop') ? Math.max(0, Math.sin(a.phase * TAU - 0.6)) * (a.gait === 'bound' ? 0.55 : 0.25) * (K.seg * 2) : 0;
  // the spine: each point keeps its distance behind the one ahead
  a.spine[0].x = a.x; a.spine[0].y = a.y;
  for (let i = 1; i < a.spine.length; i++) follow(a.spine[i], a.spine[i - 1], K.seg * a.sc * a.stretch);
  // the tail trails with a lag and sways with the gait
  let prev = a.spine[a.spine.length - 1];
  const sway = K.sway || 0.15, still = a.gait === 'stand';
  for (let i = 0; i < a.tail.length; i++) {
    const p = a.tail[i], dx = p.x - prev.x, dy = p.y - prev.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    const w = Math.sin(a.t * (still ? 1.6 : 4.5) - i * 0.7) * sway * (i / a.tail.length) * (still ? 0.5 : 1);
    p.x += nx * w * dt * 6; p.y += ny * w * dt * 6;
    follow(p, prev, K.tail.seg * a.sc);
    prev = p;
  }
  // the head looks about now and then
  a.lookT -= dt;
  if (a.lookT <= 0) { a.lookT = rand(1, 4); a.lookTo = (Math.random() - 0.5) * (still ? 1.6 : 0.7); }
  a.look += ((a.lookTo || 0) - a.look) * Math.min(1, dt * 3);
  // prints in the snow, one per footfall (a hare's in pairs)
  if (!still && !a.dive && a.z < 0.05 && a.t - a.printAt > 0.5 / (STEPS[a.gait] || 2)) {
    a.printAt = a.t;
    const side = a.prints.length % 2 ? 1 : -1, h = a.heading;
    a.prints.push({ x: a.x + Math.cos(h) * side * 0.25 * K.widths[1] * a.sc, y: a.y - Math.sin(h) * side * 0.25 * K.widths[1] * a.sc, h, pair: a.gait === 'bound' || a.kind === 'hare' });
    if (a.prints.length > 260) a.prints.shift();
  }
}
// turn a little away from trees, rocks and logs just ahead
function avoid(a, S, h, look = 7) {
  for (const t of S.obs || []) {
    if (Math.abs(t.y - a.y) > look + 4) continue;
    const ox = t.x - a.x, oy = t.y - a.y, d = Math.hypot(ox, oy), r = (t.r || 2) + 1.5;
    if (d > look + r) continue;
    const ahead = ox * Math.sin(a.heading) + oy * Math.cos(a.heading), side = ox * Math.cos(a.heading) - oy * Math.sin(a.heading);
    if (ahead > 0 && Math.abs(side) < r + 1.5) h += (side > 0 ? -1 : 1) * (1 - d / (look + r)) * 1.1;
  }
  return h;
}
// never over or under her: any body that comes too near is set aside, away from her
// (life-like, WILDLIFE.on: every part of it, nose to tail tip, against her skis and poles, as a
// segment along the way she's going: Jack, 2026-12-18, "the fox tail still overlaps the skier")
const SKIS = { back: 4.6, front: 5.5, half: 2.2 };
function skiSeg(S) {
  const vx = S.down > 0 ? 0 : S.vx || 0, vy = Math.max(20, S.speed || 0), d = Math.hypot(vx, vy), ux = vx / d, uy = vy / d;
  return [S.x - ux * SKIS.back, S.y - uy * SKIS.back, S.x + ux * SKIS.front, S.y + uy * SKIS.front];
}
function nearOnSeg(px, py, q) {
  const dx = q[2] - q[0], dy = q[3] - q[1], L = dx * dx + dy * dy || 1, t = clamp(((px - q[0]) * dx + (py - q[1]) * dy) / L, 0, 1);
  return [q[0] + dx * t, q[1] + dy * t];
}
// the parts of a body: [x, y, r] for its nose, each point of its spine and each of its tail
export function bodyParts(a) {
  const K = a.K, sp = a.spine, z = a.sc || 1, out = [];
  const fx = sp[0].x - sp[1].x, fy = sp[0].y - sp[1].y, fl = Math.hypot(fx, fy) || 1;
  out.push([sp[0].x + fx / fl * K.head[0] * z * 0.95, sp[0].y + fy / fl * K.head[0] * z * 0.95, K.head[1] * z * 0.4]);
  sp.forEach((p, i) => out.push([p.x, p.y, K.widths[i] * z * 0.5]));
  a.tail.forEach((p, i) => out.push([p.x, p.y, K.tail.w[i] * z * 0.5]));
  return out;
}
export function bodyGap(a, S) {
  const q = skiSeg(S);
  let gap = Infinity, at = null;
  for (const [x, y, r] of bodyParts(a)) { const [nx, ny] = nearOnSeg(x, y, q), d = Math.hypot(x - nx, y - ny) - r - SKIS.half; if (d < gap) { gap = d; at = [x, y, nx, ny]; } }
  return { gap, at };
}
export function keepClear(a, S) {
  if (WILDLIFE.on) {
    const room = COMPANY.room;
    for (let k = 0; k < 6; k++) {
      const { gap, at } = bodyGap(a, S);
      if (gap >= room) return;
      let ux = at[0] - at[2], uy = at[1] - at[3]; const L = Math.hypot(ux, uy);
      if (L < 1e-3) { ux = Math.sign(a.x - S.x) || 1; uy = 0; } else { ux /= L; uy /= L; }
      const push = room - gap + 0.01;
      a.x += ux * push; a.y += uy * push;
      for (const p of [...a.spine, ...a.tail]) { p.x += ux * push; p.y += uy * push; }
    }
    return;
  }
  const R = COMPANY.clear + 0.01, sp = a.spine;
  for (let k = 0; k < 4; k++) {
    const h = { x: sp[0].x + (sp[0].x - sp[1].x) * 1.6, y: sp[0].y + (sp[0].y - sp[1].y) * 1.6 };
    let near = null, d = Infinity;
    for (const p of [h, ...sp]) { const e = Math.hypot(p.x - S.x, p.y - S.y); if (e < d) { d = e; near = p; } }
    if (d >= R) return;
    let ux = near.x - S.x, uy = near.y - S.y; const L = Math.hypot(ux, uy);
    if (L < 1e-3) { ux = Math.sign(a.x - S.x) || 1; uy = 0; } else { ux /= L; uy /= L; }
    const push = R - d;
    a.x += ux * push; a.y += uy * push;
    for (const p of [...sp, ...a.tail]) { p.x += ux * push; p.y += uy * push; }
  }
}

// ---------- birds ----------
function makeBird(kind, x, y, heading, z) {
  return { kind, K: BIRDS[kind], bird: true, sc: COMPANY.size, x, y, heading, speed: 0, z, flap: Math.random(), flapping: 0, alpha: 0, t: 0, bank: 0 };
}
function stepBird(b, dt, wantHeading, wantSpeed, flap, turnRate = 1.2) {
  const d = clamp(angDiff(b.heading, wantHeading), -turnRate * dt, turnRate * dt);
  b.bank += (d / Math.max(dt, 1e-3) * 0.25 - b.bank) * Math.min(1, dt * 3);
  b.heading += d;
  b.speed += (wantSpeed - b.speed) * Math.min(1, dt * 1.5);
  b.x += Math.sin(b.heading) * b.speed * dt; b.y += Math.cos(b.heading) * b.speed * dt;
  b.flapping += ((flap ? 1 : 0) - b.flapping) * Math.min(1, dt * 4);
  b.flap = (b.flap + dt * (b.kind === 'owl' ? 1.4 : 2) * (0.3 + 0.7 * b.flapping)) % 1;
  b.t += dt;
}

// ---------- each frame of a Free ride (slalom.js, after the run's own step) ----------
// Returns what a phone might tick for: { tick: 'animals' } when the company comes, { tick: 'fox' }
// when the fox comes back to her.
export function companyStep(S, dt) {
  const W = worldOf(S), ev = [];
  if (!(dt > 0)) return ev;
  W.t += dt;
  // how fast she's going (smoothed): the animals keep pace
  W.vx += ((S.x - W.px) / dt - W.vx) * Math.min(1, dt * 4); W.vy += ((S.y - W.py) / dt - W.vy) * Math.min(1, dt * 4);
  W.px = S.x; W.py = S.y;
  if (Math.abs(W.vx) > 200 || Math.abs(W.vy) > 200) W.vx = W.vy = 0;   // (a jump to a new place: a restart)
  const v = W.view;
  if (!v) return ev;
  // the fox
  const F = COMPANY.fox[FREE_RIDE.fox];
  if (F && WILDLIFE.on) {
    // seldom, and then an encounter (foxLife)
    if (!W.fox && W.t > W.foxAt) {
      W.fox = foxArrive(W, S, 'fox');
      if (W.fox) { W.foxAt = Infinity; ev.push({ tick: 'fox' }); } else W.foxAt = W.t + 0.5;
    }
    if (W.fox) {
      foxLife(W, W.fox, S, dt, { x: W.vx, y: W.vy }, { chase: 0.7 });
      if (W.fox.gone) { W.fox = null; W.foxAt = W.t + COMPANY.foxEvery * rand(0.5, 1.5) * (FREE_RIDE.fox === 'stays' ? 1 / 30 : 1); }
    }
  } else if (F) {
    if (!W.fox && W.t > W.foxAt) {
      const side = Math.random() < 0.5 ? -1 : 1;
      W.fox = makeQuad('fox', side < 0 ? -6 : 106, S.y + 18, side < 0 ? 1.2 : -1.2);
      Object.assign(W.fox, { mode: 'join', side, modeT: 0, dx: 16, dy: 2 });
      W.awayAt = W.t + rand(...F.stay);
      ev.push({ tick: 'fox' });
    }
    if (W.fox) foxStep(W, W.fox, S, F, dt, ev);
  }
  // the company: each kind on its own clock (life-like), or now and then any of them
  const kinds = (FREE_RIDE.animals || []).filter(k => BEASTS[k] || BIRDS[k]);
  if (WILDLIFE.on) {
    const f = OFTEN[FREE_RIDE.company] ?? 1;
    for (const k of kinds) {
      const every = ((COMPANY.every && COMPANY.every[k]) || 600) * f;
      if (W.at[k] == null) W.at[k] = every * rand(0.3, 1.3);
      if ((W.t > W.at[k] || W.want === k) && W.list.length < 3) {
        spawn(W, S, k); ev.push({ tick: 'animals', kind: k });
        W.at[k] = W.t + every * rand(0.5, 1.5);
        if (W.want === k) W.want = null;
      }
    }
  } else if ((W.t > W.nextAt || W.want) && W.list.length < 3) {
    const [a, b] = COMPANY.gap[FREE_RIDE.company] || COMPANY.gap.some;
    W.nextAt = W.t + rand(a, b);
    if (kinds.length) { const k = W.want && kinds.includes(W.want) ? W.want : kinds[Math.floor(Math.random() * kinds.length)]; W.want = null; spawn(W, S, k); ev.push({ tick: 'animals', kind: k }); }
  }
  for (const c of W.list) visitorStep(W, c, S, dt);
  W.list = W.list.filter(c => !c.gone);
  // snow thrown up by a pounce
  for (const d of W.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.97; d.vy *= 0.97; }
  W.dust = W.dust.filter(d => d.age < d.life);
  // prints long behind are forgotten
  for (const a of [W.fox, ...W.list]) if (a && a.prints) while (a.prints.length && a.prints[0].y < v.top - 20) a.prints.shift();
  // little things she skis past sway, as if brushed
  for (const it of W.shown) {
    if (it.passed || S.y < it.y) continue;
    it.passed = true;
    if (it.kind !== 'ripples' && it.kind !== 'tracks' && Math.abs(S.x - it.x) < 2.6 * it.s) it.hit = S.time;
  }
  return ev;
}

function foxStep(W, f, S, F, dt, ev) {
  f.modeT += dt;
  const vS = { x: W.vx, y: W.vy };
  let tx, ty, sp = null;
  const want = (mode, dur) => { f.mode = mode; f.modeT = 0; f.dur = dur; };
  // off on its own for a while, then back
  if (f.mode === 'beside' && W.t > W.awayAt) { want('away', 0); f.awayFor = rand(...F.gone); }
  if (f.mode === 'away') {
    tx = f.side < 0 ? -14 : 114; ty = S.y + 6;
    if (f.modeT > f.awayFor) {
      want('join', 0); W.awayAt = W.t + rand(...F.stay);
      f.x = f.side < 0 ? -8 : 108; f.y = S.y + 20; for (const p of [...f.spine, ...f.tail]) { p.x = f.x; p.y = f.y; }
      f.prints.length = 0;
      ev.push({ tick: 'fox' });
    }
  } else if (f.mode === 'join') {
    if (S.x + f.side * f.dx > 94 || S.x + f.side * f.dx < 6) f.side = -f.side;
    tx = S.x + f.side * f.dx; ty = S.y + f.dy;
    if (Math.hypot(f.x - tx, f.y - ty) < 4) want('beside', rand(6, 12));
  } else if (f.mode === 'beside') {
    // trotting alongside, drifting a little in and out, a little ahead or behind
    f.dx = 13 + 5 * Math.sin(W.t * 0.23); f.dy = 3 * Math.sin(W.t * 0.17 + 1);
    tx = S.x + f.side * f.dx; ty = S.y + f.dy;
    // no room this side (she's near the edge of the hill): it crosses over, well in front of her
    if ((tx < 6 || tx > 94) && f.modeT > 0.5) { want('cross', 0); f.crossTo = -f.side; }
    else if (f.modeT > f.dur) {
      const r = Math.random();
      if (r < 0.3) want('ahead', rand(4, 7));
      else if (r < 0.55) want('mouse', 0);
      else if (r < 0.75) { want('cross', 0); f.crossTo = -f.side; }
      else want('beside', rand(5, 11));
    }
  } else if (f.mode === 'ahead') {
    // runs on ahead, glancing back
    tx = S.x + f.side * 7; ty = S.y + 16; f.lookTo = f.side * 1.2;
    if (f.modeT > f.dur) want('beside', rand(5, 10));
  } else if (f.mode === 'cross') {
    // crosses in front of her in a long arc to the other side
    tx = clamp(S.x + f.crossTo * 14, 4, 96); ty = S.y + 12;
    if (f.modeT > 5 || Math.abs(f.x - tx) < 3) { f.side = f.crossTo; want('beside', rand(4, 10)); }
  } else if (f.mode === 'mouse') {
    // hears a vole: slows, stops, listens, leaps high, dives headfirst, tail waving; then gallops
    // to catch up (and gives it up if she comes straight at it)
    const t = f.modeT;
    if (Math.hypot(f.x - S.x, f.y - S.y) < 10 && t < 2.7) { f.sitting = 0; f.leap = 0; f.z = 0; want('join', 0); f.dx = 14; f.dy = 0; }
    else if (t < 0.6) { tx = f.x + Math.sin(f.heading) * 3; ty = f.y + Math.cos(f.heading) * 3; sp = Math.max(0, f.speed * (1 - t / 0.6)); }
    else if (t < 1.9) { tx = f.x + Math.sin(f.heading); ty = f.y + Math.cos(f.heading); sp = 0; f.speed *= 0.85; f.lookT = 1; f.lookTo = t < 1.25 ? 0.45 : t < 1.6 ? -0.4 : 0; f.sitting = t > 1.6 ? 0.8 : 0.4; }
    else if (t < 2.7) { f.sitting = 0; tx = f.x + Math.sin(f.heading) * 4; ty = f.y + Math.cos(f.heading) * 4; sp = 9; if (f.speed < 6) f.speed = 7; f.z = Math.sin((t - 1.9) / 0.8 * Math.PI) * 3.2; f.leap = 1; }
    else if (t < 4.3) { if (!f.dive) { f.dive = 1; f.z = 0; f.leap = 0; burst(W, f.x, f.y, 26); } sp = 0; tx = f.x; ty = f.y + 1; }
    else { f.dive = 0; burst(W, f.x, f.y, 10); want('join', 0); f.dx = 14; f.dy = 0; }
    if (tx == null) { tx = S.x + f.side * 14; ty = S.y; }
  }
  // speed: keep up with her, plus a little to close the gap, never faster than a fox can run
  const dx = tx - f.x, dy = ty - f.y;
  const vx = vS.x * 0.4 + dx * 1.4, vy = vS.y + dy * 1.4;
  const heading = Math.atan2(vx, vy), speed = sp != null ? sp : clamp(Math.hypot(vx, vy), 0, Math.max(vS.y * 1.6, 30));
  if (!f.dive) stepQuad(f, dt, f.mode === 'mouse' ? heading : avoid(f, S, heading), speed, f.mode === 'cross' ? 2.2 : 2.6);
  else { f.t += dt; f.time = f.t; }
  f.alpha = Math.min(1, f.alpha + dt * 2);
  if (f.mode !== 'mouse') f.sitting = 0;
  if (f.mode !== 'away') keepClear(f, S);
  // left far behind (after a dive): it gallops back from nearer
  if (f.y < S.y - 40 && f.mode !== 'away') { const d = S.y - 30 - f.y; f.y += d; for (const p of [...f.spine, ...f.tail]) p.y += d; }
}
// ---------- the fox, as a fox (life-like) ----------
// She comes on it ahead and off to one side, about its own business: mousing (crouched, head
// cocked, listening, then a high pounce and a dive headfirst into the snow), sitting, or trotting
// along nose down. It watches her come. Then, as often as not (o.chase), it springs up and gallops
// after her and alongside a little way, out to its own side (never across her), surging ahead and
// dropping back, round the trees, until it tires, slows, stops and watches her go, then trots off.
// If she comes straight at it, it bolts. H: what holds its world (view, dust); vS: her velocity.
// kind: 'fox' (the arctic fox) or 'redfoxH' (the game's red fox, Scored).
export const FOX_LIFE = { max: 72, near: 40, chase: [5, 10] };
export function foxArrive(H, S, kind = 'fox', o = {}) {
  const v = H.view;
  if (!v) return null;
  for (const side of Math.random() < 0.5 ? [-1, 1] : [1, -1]) {
    const x = clamp(S.x + side * rand(15, 26), 6, 94), y = v.bottom + rand(2, 8);
    if (Math.abs(x - S.x) < 12) continue;
    if ((S.obs || []).some(t => Math.hypot(t.x - x, t.y - y) < (t.r || 2) + 6)) continue;
    const act = o.act || ['mouse', 'sit', 'trot', 'mouse'][Math.floor(Math.random() * 4)];
    const h = act === 'trot' ? side * rand(0.9, 2.0) : rand(-2.6, 2.6);
    const f = makeQuad(kind, x, y, h);
    Object.assign(f, { mode: 'spot', act, side, modeT: 0, alpha: 1, surge: 0, surgeTo: 0, surgeAt: 0, sniff: 0 });
    if (act === 'trot') f.speed = 7;
    return f;
  }
  return null;
}
// (the head turned to her, as far as a neck turns)
function lookAtHer(f, S, most = 1.3) {
  const ang = Math.atan2(S.x - f.x, S.y - f.y);
  f.lookT = 1; f.lookTo = clamp(angDiff(f.heading, ang), -most, most);
}
export function foxLife(H, f, S, dt, vS, o = {}) {
  const L = FOX_LIFE, v = H.view || { top: S.y - 30, bottom: S.y + 80 };
  f.modeT += dt;
  const t = f.modeT, dS = Math.hypot(f.x - S.x, f.y - S.y);
  const want = (m, dur = 0) => { f.mode = m; f.modeT = 0; f.dur = dur; f.sitting = 0; f.graze = 0; f.leap = 0; if (!f.dive) f.z = 0; };
  let h = f.heading, sp = 0, turn = 3;
  if (f.mode === 'spot') {
    // about its own business till she's near
    if (f.act === 'trot') { sp = 7 + 2 * vn(t / 2, f.i); h = f.heading + vn(t / 1.7, f.i + 3) * 0.6 * dt * 3; f.graze = vn(t / 1.3, f.i + 9) > 0.1 ? 0.7 : 0; }
    else if (f.act === 'sit') { f.sitting = 0.9; }
    else {
      // mousing: crouched and listening, head cocked one way then the other; then the pounce
      if (t < 1.4 || f.pounced) { f.sitting = 0.4; f.lookT = 1; f.lookTo = Math.sin(t * 2.2) * 0.45; f.graze = 0.5; }
      else if (t < 2.2) { f.sitting = 0; f.graze = 0; f.leap = 1; f.z = Math.sin((t - 1.4) / 0.8 * Math.PI) * 3.2; sp = 8; if (f.speed < 6) f.speed = 7; }
      else if (t < 3.6) { if (!f.dive) { f.dive = 1; f.z = 0; f.leap = 0; burst(H, f.x, f.y, 24); } }
      else { if (f.dive) { f.dive = 0; burst(H, f.x, f.y, 10); } f.pounced = 1; f.modeT = 0.2; }
    }
    if (!f.dive && dS < L.near && S.y < f.y + 4) lookAtHer(f, S);
    // she's here: it bolts if she's coming straight at it; else it follows her, or it doesn't
    if (!f.dive && !o.stay && Math.abs(S.x - f.x) < 9 && f.y - S.y < 22 && f.y > S.y) { f.side = Math.sign(f.x - S.x) || f.side; want('flee', rand(0.9, 1.4)); }
    else if (!f.dive && f.y - S.y < 10) { f.side = Math.sign(f.x - S.x) || f.side; if (Math.random() < (o.chase ?? 0.7)) want('chase', o.until ? 1e9 : rand(...L.chase)); else want('watch', rand(1.4, 2.6)); }
  } else if (f.mode === 'chase') {
    // beside her, out on its own side: in and out a little, surging on ahead and falling back
    if (W_t(f) > f.surgeAt) { f.surgeAt = W_t(f) + rand(1.6, 3.4); f.surgeTo = [9, -7, 0, 3, -3][Math.floor(Math.random() * 5)]; }
    f.surge += (f.surgeTo - f.surge) * Math.min(1, dt * 1.3);
    const dx = 12.5 + 3.5 * vn(t / 2.2, f.i + 1), dy = 2.5 * vn(t / 2.9, f.i + 5) + f.surge;
    let tx = S.x + f.side * dx, ty = S.y + dy;
    // no room out on its side: it runs on behind her, in her tracks a little off to its side
    if (tx < 5 || tx > 95) { tx = clamp(S.x + f.side * 6, 4, 96); ty = S.y - 17; }
    const vx = vS.x * 0.5 + (tx - f.x) * 1.6, vy = vS.y + (ty - f.y) * 1.2;
    h = avoid(f, S, Math.atan2(vx, vy)); sp = clamp(Math.hypot(vx, vy), 0, L.max); turn = f.speed > 30 ? 2.4 : 3.5;
    // tired out, or she's too quick for it
    const done = o.until ? o.until() : t > f.dur;
    if (done || (f.y < S.y - 26 && vS.y > L.max * 0.9)) want('tire');
    if (dS < 40 && Math.random() < dt * 0.6) lookAtHer(f, S, 0.7);
  } else if (f.mode === 'tire') {
    // slowing to a trot and a walk, edging off away from her line
    h = f.heading + clamp(angDiff(f.heading, f.side * 1.4), -0.6, 0.6) * dt * 2; sp = f.speed * Math.max(0, 1 - dt * 1.6);
    if (f.speed < 5) want('watch', rand(1.4, 3));
  } else if (f.mode === 'flee') {
    // away from her, out to its side and up the hill a little, at a gallop
    h = f.side * 2.0; sp = 40; turn = 6;
    if (t > f.dur) want('watch', rand(1.2, 2.4));
  } else if (f.mode === 'watch') {
    // stands, then sits, watching her go
    sp = 0; if (t > 0.6) f.sitting = 0.85;
    lookAtHer(f, S, 1.5);
    if (t > f.dur) want('leave');
  } else if (f.mode === 'leave') {
    // trots off about its business, nose down now and then
    h = f.heading + clamp(angDiff(f.heading, f.side * 1.9), -1, 1) * dt * 2; sp = 9; f.graze = vn(t / 1.3, f.i + 4) > 0.3 ? 0.6 : 0;
  }
  if (!f.dive) stepQuad(f, dt, h, sp, turn);
  else { f.t += dt; f.time = f.t; }
  f.alpha = Math.min(1, f.alpha + dt * 2);
  if (!f.dive) keepClear(f, S);
  // out of sight behind her, or off the side: gone
  if (f.y < v.top - 18 || f.x < -18 || f.x > 118 || (f.mode !== 'spot' && f.y > v.bottom + 40)) f.gone = true;
}
const W_t = f => f.t;
function burst(W, x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rand(2, 8); W.dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rand(0.5, 1.1) }); } }

function spawn(W, S, kind) {
  const { bottom } = W.view, side = Math.random() < 0.5 ? -1 : 1;
  const ahead = S.y + (bottom - S.y) * rand(0.4, 0.9);
  // walkers come up from below the screen as she skis on, already out on the hill on the side away
  // from her and going away from her line (at her speed they'd never get in from the edge), so
  // they're seen crossing and never cross her path. side: the side they came from (-1 the left)
  const far = S.x < 50 ? 1 : -1, below = bottom + rand(3, 14);
  if (kind === 'hare') { const a = makeQuad('hare', 50 + far * rand(8, 24), below, far * 1.4); Object.assign(a, { side: -far, pauseAt: rand(1, 3), sitT: 0 }); W.list.push(a); }
  else if (kind === 'caribou' && WILDLIFE.on) {
    // a few, loosely, each at its own pace and its own way off the leader's line (life-like)
    const n = 2 + Math.floor(Math.random() * 3), x0 = 50 + far * rand(14, 26), slope = rand(-0.35, 0.35);
    let lead = null;
    for (let i = 0; i < n; i++) {
      const a = makeQuad('caribou', x0 - far * i * rand(6, 9), below + i * rand(-2, 4), far * (1.25 - slope));
      Object.assign(a, { side: -far, lead, first: !lead, walkSp: rand(4.2, 6.6), gap: rand(6.5, 10), off: rand(-3.5, 3.5), slope, bull: i === 0 && Math.random() < 0.6, stopT: 0, nextStop: rand(1.5, 6), seed: Math.random() * 100 });
      W.list.push(a); lead = a;
    }
  }
  else if (kind === 'caribou') {
    // a few in file, each following the one ahead
    const n = 2 + Math.floor(Math.random() * 3), x0 = 50 + far * rand(14, 26);
    let lead = null;
    for (let i = 0; i < n; i++) { const a = makeQuad('caribou', x0 - far * i * 5.5, below + i * 2.5, far * 1.25); Object.assign(a, { side: -far, lead, walkSp: rand(5, 6), bull: i === 0 }); W.list.push(a); lead = a; }
  } else if (kind === 'owl') { const b = makeBird('owl', side < 0 ? -10 : 110, ahead - 4, side < 0 ? 1.6 : -1.6, 8); b.side = side; b.plan = 'glide'; W.list.push(b); }
}
function visitorStep(W, c, S, dt) {
  const { top, bottom } = W.view, vS = { x: W.vx, y: W.vy };
  c.alpha = Math.min(1, c.alpha + dt * 1.5);
  if (!c.bird) {
    let h = c.heading, sp = 0;
    if (c.kind === 'hare') {
      // hop, hop, sit up and listen, then on; zigzag away if she comes close
      c.pauseAt -= dt;
      const close = Math.hypot(c.x - S.x, c.y - S.y) < 14;
      if (c.sitT > 0) { c.sitT -= dt; sp = 0; c.sitting = 1; if (close) c.sitT = 0; }
      else {
        c.sitting = 0; sp = close ? 22 : 13;
        h = (c.side < 0 ? 1.3 : -1.3) + (close ? Math.sin(c.t * 5) * 0.7 : Math.sin(c.t * 0.8) * 0.3);
        if (c.pauseAt < 0 && !close) { c.sitT = rand(0.8, 2.2); c.pauseAt = rand(1.5, 4); }
      }
      stepQuad(c, dt, avoid(c, S, h, 5), sp, 4);
    } else if (c.kind === 'caribou' && WILDLIFE.on) {
      caribouStep(c, S, dt);
    } else if (c.kind === 'caribou') {
      // walking in file across the slope, heads nodding; a trot if she comes close
      const close = Math.hypot(c.x - S.x, c.y - S.y) < 18;
      if (c.lead && !c.lead.gone) { const L = c.lead.spine[c.lead.spine.length - 1]; h = Math.atan2(L.x - c.x, L.y - c.y); sp = Math.hypot(L.x - c.x, L.y - c.y) > 2.5 ? c.lead.speed * 1.05 : c.lead.speed * 0.6; }
      else { h = (c.side < 0 ? 1.35 : -1.35) + Math.sin(c.t * 0.3) * 0.15; sp = close ? 19 : c.walkSp; }
      stepQuad(c, dt, c.lead ? h : avoid(c, S, h, 9), sp, 1.6);
    }
    keepClear(c, S);
    if (c.x < -20 || c.x > 120 || c.y < top - 40) c.gone = true;
  } else if (c.plan === 'glide') {
    // low across the hill on broad wings, a few slow beats, keeping pace with her down the hill
    const vx = c.side < 0 ? 13 : -13, vy = vS.y * 0.92 + Math.sin(c.t * 0.4) * 2;
    stepBird(c, dt, Math.atan2(vx, vy), Math.hypot(vx, vy), (c.t % 4) < 0.9, 0.8);
    if (c.x < -20 || c.x > 120 || c.y < top - 30 || c.y > bottom + 40) c.gone = true;
  }
}

// A caribou (life-like): walking at its own pace, a little off the line of the one ahead and
// keeping its own distance from it (closing up, falling behind); now and then stopping to paw down
// through the snow for lichen, head low, then on (trotting a few strides to catch up); its head
// coming up to watch her as she comes near, and off at a trot, away from her, if she comes close.
function caribouStep(c, S, dt) {
  const d = Math.hypot(c.x - S.x, c.y - S.y), close = d < 16, near = d < 34;
  let h = c.heading, sp = 0;
  c.graze = 0; c.paw = 0;
  if (close) c.spooked = Math.max(c.spooked || 0, 2.5);
  if (c.spooked > 0) {
    // trotting off away from her (and on across the slope)
    c.spooked -= dt; c.stopT = 0;
    const away = Math.atan2(c.x - S.x, c.y - S.y), across = c.side < 0 ? 1.3 : -1.3;
    h = across + clamp(angDiff(across, away), -0.8, 0.8); sp = 17;
  } else {
    // its own stops: digging for lichen (or just standing, looking about)
    if (c.stopT <= 0 && c.t > c.nextStop) { c.stopT = rand(1.4, 3.4); c.digs = Math.random() < 0.7; c.nextStop = c.t + c.stopT + rand(3, 9); }
    if (c.stopT > 0 && !near) { c.stopT -= dt; sp = 0; if (c.digs) { if (vn(c.t * 0.8, c.seed) > 0.1) c.paw = 1; else c.graze = 1; } }
    else if (c.lead && !c.lead.gone) {
      // keeping its own place: on the leader's line (a little off it), at its own distance
      const L = c.lead.spine[c.lead.spine.length - 1], lh = c.lead.heading, nx = Math.cos(lh), ny = -Math.sin(lh);
      const gx = L.x - Math.sin(lh) * c.gap + nx * c.off * (0.7 + 0.3 * vn(c.t / 6, c.seed)), gy = L.y - Math.cos(lh) * c.gap + ny * c.off;
      const dist = Math.hypot(gx - c.x, gy - c.y), ahead = (gx - c.x) * Math.sin(c.heading) + (gy - c.y) * Math.cos(c.heading);
      h = Math.atan2(gx - c.x, gy - c.y);
      sp = dist < 1.5 || ahead < -1 ? Math.min(c.lead.speed, c.walkSp * 0.5) : clamp(c.walkSp * (0.8 + dist * 0.12), 0, 16);
      if (dist < 1.5) h = c.heading + clamp(angDiff(c.heading, lh), -1, 1) * dt;
    } else {
      // the leader: across the slope and a little up or down it, wandering
      h = (c.side < 0 ? 1.3 : -1.3) - c.slope * (c.side < 0 ? 1 : -1) + vn(c.t / 5, c.seed) * 0.35;
      sp = c.walkSp * (1 + 0.25 * vn(c.t / 4, c.seed + 2));
    }
    // heads up to watch her as she comes near
    if (near) { c.graze = 0; c.paw = 0; const ang = Math.atan2(S.x - c.x, S.y - c.y); c.lookT = 1; c.lookTo = clamp(angDiff(c.heading, ang), -1.1, 1.1); }
  }
  stepQuad(c, dt, avoid(c, S, h, 9), sp, 1.8);
}

// ---------- drawing (slalomart.js) ----------
// On the snow, under the gates and trees: the little things off her line, and the animals' prints.
// (It also notes what's in view, which the next step needs.)
export function drawGround(g, S, sx, sy, u, top, bottom, calm) {
  const W = worldOf(S);
  W.view = { top, bottom };
  const T = calm ? 0 : S.time, night = nightOf(S);
  if (FREE_RIDE.decor && FREE_RIDE.decor !== 'none' && (FREE_RIDE.kinds || []).length) {
    W.shown = decorIn(S, top, bottom, { density: FREE_RIDE.decor, kinds: FREE_RIDE.kinds, clear: FREE_RIDE.clear, inPatch });
    for (const it of W.shown) drawDecor(g, it, sx(it.x), sy(it.y), u, T, calm ? 0 : Math.max(0, 1 - (S.time - it.hit) / 0.8));
  } else W.shown = [];
  for (const a of [W.fox, ...W.list]) if (a && a.prints && a.prints.length) drawPrints(g, a, sx, sy, u * a.sc, { night: night > 0.5 });
}
const inView = (a, top, bottom) => a && a.y > top - 15 && a.y < bottom + 15 && a.alpha > 0.01;
// standing on the snow, sorted with everything else by how far down
export function things(S, sx, sy, u, top, bottom) {
  const W = WORLDS.get(S), out = [];
  if (!W) return out;
  const light = { night: nightOf(S), T: S.time };
  for (const a of [W.fox, ...W.list]) if (a && !a.bird && inView(a, top, bottom)) out.push({ y: a.y, visit: { draw: g => drawQuad(g, a, sx, sy, u * a.sc, light) } });
  return out;
}
// in the air over everything: the owl (its shadow on the snow), snow thrown up
export function drawAir(g, S, sx, sy, u, top, bottom) {
  const W = WORLDS.get(S);
  if (!W) return;
  const light = { night: nightOf(S) };
  for (const b of W.list) if (b.bird && b.alpha > 0.01) placeBird(g, b, sx, sy, u, light);
  if (W.dust.length) {
    g.save(); g.fillStyle = '#ffffff';
    for (const d of W.dust) { g.globalAlpha = 0.9 * (1 - d.age / d.life); g.beginPath(); g.arc(sx(d.x), sy(d.y), 0.28 * u, 0, TAU); g.fill(); }
    g.restore();
  }
}
function placeBird(g, b, sx, sy, u, light) {
  const K = b.K, U = u * b.sc, x = sx(b.x), y = sy(b.y), sc = K.high ? 0.7 : 1 + b.z * 0.012;
  g.save(); g.globalAlpha *= b.alpha;
  if (!light.noShadow) {
    const off = (0.3 + b.z * (K.high ? 0.25 : 0.35)) * U;
    g.save(); g.translate(x + off * 0.9, y + off * 0.6); g.rotate(-b.heading); g.scale(sc * 0.95, sc * 0.95); birdShadow(g, b, U, light); g.restore();
  }
  g.translate(x, y); g.rotate(-b.heading); g.scale(sc, sc); drawBird(g, b, U, light);
  g.restore();
}
// moonlit: after dark the animals keep a faint pale look of their own over the night's shade, so
// the fox (white on snow) can still be followed away from her lamp (drawn after the night's lights)
export function drawMoon(g, S, sx, sy, u, top, bottom) {
  const W = WORLDS.get(S), night = nightOf(S);
  if (!W || !(night > 0) || !(FREE_RIDE.moon > 0)) return;
  g.save(); g.globalAlpha = FREE_RIDE.moon * night;
  const light = { night, T: S.time, noShadow: 1 };
  for (const a of [W.fox, ...W.list]) if (a && !a.bird && inView(a, top, bottom)) { g.save(); drawQuad(g, a, sx, sy, u * a.sc, light); g.restore(); }
  for (const b of W.list) if (b.bird && b.alpha > 0.01) placeBird(g, b, sx, sy, u, light);
  g.restore();
}
