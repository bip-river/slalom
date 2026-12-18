// The Open hill's wild things (Jack, 2026-12-15 1:10 PM MT): things that happen only out there.
//
// A grizzly denning under the snow. A den is a low drift you'd barely notice, always on the hint
// line (look hard and you can see it, and ski round it). Ski over it and the snow gives way; she
// wakes (snow off her head, a shake, a roar) and comes after you, faster than you are. She can't
// turn the way you can: carve hard as she lunges and she goes past. After a while she gives up and
// lumbers off into the trees. If she reaches you, down you go: it costs a chance.
//
// Dens are few (WILD.gap gates apart at least, and only WILD.chance of those). Where one goes is
// found by skiing ahead on a copy of the run with the hint line, a few gates past what you can see,
// so it's always on that line. The setter's skier never meets a bear (S.planner).
// Nothing here is random: where dens go and how she runs come from the run's seed, so a saved run
// comes back the same.

import { clamp } from '../core/util.js';

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// on: dens at all. from: no den before this gate. gap: gates between chances of a den, at least
// (and up to twice that); chance: how many of those chances get one (with gap 160 and chance .67,
// about one den every 360 gates: Jack's pick, 2026-12-15 3:24 PM MT). near: how close you pass to
// break it. wake: seconds from the snow giving way to her running. pace: her speed against yours
// while she closes in; min/max: never slower / faster than this (hill units a second). grip: how
// fast she can change direction across the hill (you're five times quicker).
// The chase (Jack: "it's not always possible to avoid getting caught and still go through all the
// gates; this needs to be possible for really good players; if a player is not really good, they
// can still get lucky"): she closes in, then stalks you a few lengths back (spring: how close).
// She springs only just after you pass a gate, so there's always room before the next one: she
// gathers herself (gather: seconds, a crouch and a growl you can see and hear), then leaps for where
// you'd be if you kept on for the next gate (fly: seconds in the air). Jink off that line while she
// crouches and she sails past; keep going straight for the gate and she has you, unless she
// misjudges (miss: how far off she can be, from the run's seed: luck). reach: how close a leap has
// to come. lane: gates after the den with nothing but gates and open snow (no things), and clear:
// trees and rocks cleared each side of the line down them, so there is room to jink. tries: leaps
// before she gives up; chase: seconds of running before she gives up anyway. track: how much
// quicker she turns running along your tracks than off them (in the leap, not at all).
// look: how easy the den is to see (1 as built). view: how far down the screen you ride while she's
// after you, so you can see her coming. force: (the options page) a den soon, every time.
// (Jack's round-2 dials, 2026-12-15 5:48 PM MT, "a little kinder": a longer crouch .56 s, a shorter
// reach 2.6, one leap, six seconds of chase. Round 3, 6:43 PM MT, "rarer still": about one den
// every 500 gates.)
export const WILD = {
  on: true, from: 90, gap: 200, chance: 0.6, near: 3.6, wake: 1.3, pace: 1.7, min: 38, max: 130, grip: 60,
  spring: 15, gather: 0.56, fly: 0.24, room: 0.3, reach: 2.6, miss: 2.2, lane: 8, clear: 14, tries: 1, chase: 6, track: 4,
  force: false, look: 1, view: 0.2,
};
export const setWild = o => Object.assign(WILD, o);

// A whiteout: now and then a cloud comes down on the hill for a few gates and you can see only a
// little way ahead (the gates and trees come at you out of the white). from: none before this gate;
// gap, chance: as for dens; len: how many gates it lasts; thick: how white at its thickest (0..1);
// see: how far ahead you can still make things out, in hill units.
// Off (Jack, 2026-12-15 8:46 PM MT: "let's remove the white out conditions"); on: true brings it back.
export const FOG = { on: false, from: 90, gap: 60, chance: 0.5, len: 5, thick: 0.93, see: 24, force: false };
export const setFog = o => Object.assign(FOG, o);
// The northern lights. Through 0.24.0: on six nights in ten, green and violet curtains the whole
// night. Now (Jack, 2026-12-17: "should be more rare, varied, and realistic"): on few nights (sky:
// how many), each its own display that comes, builds and goes over part of the night, as real
// aurora does: a quiet arc, a folded band with rays, curtains one behind another, or now and then
// a storm (bright, quick, its lower edge pink, red above). kinds: how often each, among them.
// A shooting star now and then on such a night. Only to look at.
// force: one kind all night, every night (for the preview page and tests)
export const SKY = { on: true, sky: 0.25, v1: false, force: '', kinds: { arc: 0.4, band: 0.3, curtains: 0.2, storm: 0.1 } };
export const SKY_V1 = { on: true, sky: 0.6, v1: true };
export const setSky = o => Object.assign(SKY, o);
// how thick the white is at y on the hill (0 none .. FOG.thick)
export const fogAt = (S, y) => {
  let k = 0;
  for (const f of S.fogs || []) { if (y < f.y0 - 30 || y > f.y1 + 30) continue; k = Math.max(k, Math.min(1, (y - (f.y0 - 30)) / 30, ((f.y1 + 30) - y) / 30)); }
  return k * FOG.thick;
};
// Tonight's display, where you are in the Open hill's day (n: dayN, slalomhill.js), or null:
// { kind, k: how bright now (0..1, it comes and goes), act: how lively (a surge: quicker, brighter,
// taller), night } (each night of the Open hill's day has its own)
const DAY = 250, DARK0 = 132, DARK1 = 232;   // (where it's dark enough to see them: mid-dusk to mid-predawn)
export function auroraOf(S, n) {
  if (!SKY.on) return null;
  const night = Math.floor(n / DAY), p = n - night * DAY, r = i => hash(S.seed * 0.31 + night * 7.1 + i * 1.37);
  if (SKY.force) return { kind: SKY.force, k: 1, act: SKY.force === 'storm' ? 0.8 : SKY.force === 'arc' ? 0 : 0.3 + 0.3 * Math.sin(n * 0.2), night, seed: Math.floor(r(4) * 97) };
  if (hash(S.seed * 0.17 + night * 3.3) >= SKY.sky) return null;
  if (SKY.v1) return p > DARK0 && p < DARK1 ? { kind: 'v1', k: 1, act: 0, night } : null;
  let pick = r(0) * Object.values(SKY.kinds).reduce((a, b) => a + b, 0), kind = 'arc';
  for (const [k, w] of Object.entries(SKY.kinds)) { pick -= w; if (pick <= 0) { kind = k; break; } }
  // when it shows: from a little after dark for part of the night (a storm is short)
  const len = kind === 'storm' ? 22 + r(2) * 20 : 34 + r(2) * 40, start = DARK0 + r(1) * (DARK1 - DARK0 - len);
  const q = (p - start) / len;
  if (q <= 0 || q >= 1) return null;
  const env = Math.min(1, q / 0.22) * Math.min(1, (1 - q) / 0.3);
  // a surge, part way through (not in a quiet arc): it brightens, quickens and stands taller
  const sq = kind === 'arc' ? -1 : 0.3 + 0.35 * r(3), act = kind === 'storm' ? 0.6 + 0.4 * Math.max(0, 1 - Math.abs(q - sq) / 0.2) : Math.max(0, 1 - Math.abs(q - sq) / 0.12);
  return { kind, k: env * (1 + 0.35 * act), act, night, seed: Math.floor(r(4) * 97) };
}
export const auroraOn = (S, n) => !!auroraOf(S, n);

function fogStep(S) {
  if (!FOG.on) return;
  const W = S.wild, at = gateNo(S);
  if (W.fog == null) W.fog = FOG.from + Math.floor(hash(S.seed * 0.53) * FOG.gap);
  if (FOG.force && !W.fogForced) { W.fog = at; W.fogForced = true; }
  if (at < W.fog) return;
  if (FOG.force || hash(S.seed * 2.11 + W.fog * 0.29) < FOG.chance) {
    const a = S.gates.find(g => g.n === at + 3), b = S.gates.find(g => g.n === at + 3 + FOG.len);
    if (!a || !b) { W.fog = at + 1; return; }
    (S.fogs = S.fogs || []).push({ y0: a.y - 10, y1: b.y + 10, n: at + 3 });
    if (FOG.force) W.fogForced = false;
  }
  W.fog = at + Math.round(FOG.gap * (1 + hash(S.seed + at * 0.61)));
}

// ---------- placing dens ----------

// the gate you're heading for
const gateNo = S => (S.gates[S.next] ? S.gates[S.next].n : 0);
const AREAS = ['ponds', 'chutes', 'walls', 'flats', 'slush', 'ridges', 'lakes', 'gusts'];
const LINES = ['ramps', 'crests', 'cornices', 'creeks'];
// is the hill between y0 and y1 open snow, with nothing on it but gates and trees: no water, ice,
// ramp, crest, chute, lift...? (somewhere to be chased)
function open(S, y0, y1) {
  for (const k of AREAS) for (const p of S[k] || []) if (p.y0 != null && p.y1 > y0 - 12 && p.y0 < y1 + 12) return false;
  for (const k of LINES) for (const p of S[k] || []) if (p.y > y0 - 30 && p.y < y1 + 12) return false;
  for (const p of S.patches || []) if (p.y + (p.ry || 0) > y0 - 6 && p.y - (p.ry || 0) < y1 + 6) return false;
  for (const l of S.lifts || []) if (l.y1 > y0 - 25 && l.y0 < y1 + 25) return false;
  for (const v of (S.visits && S.visits.items) || []) if (v.y1 > y0 - 20 && v.y0 < y1 + 20 && v.kind !== 'birds' && v.kind !== 'fox') return false;
  return true;
}
// a plain gate: two flags, no fork, no flush, no pond to set up for
const plain = g => g && !g.kind && !g.alt && !g.setup && !g.single;
// Ski ahead on a copy (the hint line) and put a den on that line between two gates well out of
// sight, at the top of a lane of plain gates. sim: { step, follow, steer } (slalomski's, passed in
// so the two files don't need each other). The copy skis a little each frame (JOB.per steps), so a
// den costs no dropped frame; it is kept beside the run, never in it (a save doesn't carry it: it
// starts again).
const JOB = { per: 90, most: 60 * 20 };
const jobs = new WeakMap();
function denJob(S, n0) {
  const { look, ...rest } = S;
  const C = structuredClone(rest);
  C.planner = true; C.look = null; C.gen = { ...C.gen, y: 1e9 }; C.bear = null; C.dens = []; C.wild = null;
  return { C, n0, path: [], i: 0 };
}
// on: undefined while it skis on, null if there's no den to be had, else the den
function denOn(S, J, sim) {
  const C = J.C, end = J.n0 + 2 + WILD.lane;
  for (let k = 0; k < JOB.per; k++, J.i++) {
    if (C.ended || J.i >= JOB.most || gateNo(C) > end || !C.gates[C.next]) return denAt(S, J);
    sim.steer(C, sim.follow(C));
    const ev = sim.step(C, 1 / 60);
    if (ev.some(e => e.fall || (e.gate && !e.made))) return null;   // (a line the copy couldn't ski: not here)
    if (!(C.air > 0)) J.path.push([C.x, C.y]);
  }
  return undefined;
}
// Ask the setter for a lane: the next few gates it lays out are plain (addGate, G.den).
function askLane(S) {
  const G = S.look ? S.look.P.gen : S.gen;
  G.den = WILD.lane + 3;
}
// the first gate of a lane the setter has laid out, far enough ahead of you (or null)
function laneOf(S, at) {
  let run = 0, first = null;
  for (const g of S.gates) {
    if (g.n < at + 3) continue;
    if (g.den && plain(g)) { if (!run) first = g; run++; if (run >= WILD.lane + 2) return first; } else run = 0;
  }
  return null;
}
// where the copy was at y
const pathX = (path, y) => { const i = path.findIndex(q => q[1] >= y); return i < 0 ? null : path[i][0]; };
function denAt(S, J) {
  const k = J.n0;
  const a = S.gates.find(g => g.n === k), b = S.gates.find(g => g.n === k + 1), z = S.gates.find(g => g.n === k + 1 + WILD.lane);
  if (!a || !b || !z || !open(S, a.y - 8, z.y + 4)) return null;
  const y = a.y + (b.y - a.y) * (0.45 + 0.15 * hash(S.seed * 0.7 + k));
  const x = pathX(J.path, y), xz = pathX(J.path, z.y);
  if (x == null || xz == null || x < 10 || x > 90) return null;
  // room to jink: the trees and rocks near the line down the lane go (out of sight, never seen)
  const clear = { y0: Math.round(y - 6), y1: Math.round(z.y + 4), pts: J.path.filter((q, i) => q[1] >= y - 8 && q[1] <= z.y + 6 && i % 6 === 0).map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]) };
  (S.clears || (S.clears = [])).push(clear);
  clearOut(S);
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, n: k, state: 'sleep', lane: z.n };
}
// what stands in a den's lane goes (each step, as the setter may lay the same trees out again)
function clearOut(S) {
  if (!S.clears || !S.clears.length) return;
  S.clears = S.clears.filter(c => c.y1 > S.y - 20);
  for (const c of S.clears) {
    S.obs = S.obs.filter(o => {
      if (o.kind === 'block' || o.kind === 'tower' || o.y < c.y0 || o.y > c.y1) return true;
      if (c.box) return o.x < c.box[0] - (o.r || 2) || o.x > c.box[1] + (o.r || 2);   // (a visitor's clearing: slalomvisits.js)
      let near = Infinity;
      for (const q of c.pts) if (Math.abs(q[1] - o.y) < 8) near = Math.min(near, Math.abs(q[0] - o.x));
      return near > WILD.clear + (o.r || 2);
    });
  }
}

// ---------- each step ----------

// Moves the dens and the bear on. Returns { knock } when she reaches you.
export function wildStep(S, dt, ev, sim) {
  if (S.mode !== 'open' || S.planner) return null;
  const W = S.wild || (S.wild = { next: WILD.from + Math.floor(hash(S.seed * 0.31) * WILD.gap) });
  fogStep(S);
  if (S.fogs) S.fogs = S.fogs.filter(f => f.y1 > S.y - 120);
  // (the clearings are kept whether or not there are grizzlies: the visitors make them too)
  clearOut(S);
  if (!WILD.on) return null;
  S.dens = S.dens || [];
  // a den ahead, now and then: when one's due, the setter lays out a lane of plain gates, and the
  // den goes at its top, on the hint line
  const at = gateNo(S);
  if (WILD.force && !W.forced && S.started && !S.bear && !W.ask && !S.dens.some(d => d.state === 'sleep')) { W.next = at; W.forced = true; }
  if (at >= W.next && !S.bear && !W.ask) {
    if (WILD.force || hash(S.seed * 1.37 + W.next * 0.71) < WILD.chance) { askLane(S); W.ask = at; }
    else W.next = at + Math.round(WILD.gap * (1 + hash(S.seed + at * 0.37)));
  }
  if (W.ask != null && !S.bear) {
    let J = jobs.get(S);
    if (!J) { const L = laneOf(S, at); if (L) jobs.set(S, J = denJob(S, L.n)); }
    if (J) {
      const den = denOn(S, J, sim);
      if (den === undefined) return bearOn(S, dt, ev);
      jobs.delete(S);
      if (den) S.dens.push(den);
      W.ask = null;
      W.next = at + (den ? Math.round(WILD.gap * (1 + hash(S.seed + at * 0.37))) : 4);
      if (WILD.force) W.forced = false;   // (the page's button: another after this, if asked again)
    } else if (at > W.ask + 30) { W.ask = null; W.next = at; }   // (the setter never laid one out: ask again)
  }
  return bearOn(S, dt, ev);
}
function bearOn(S, dt, ev) {
  // ski over one and it breaks
  for (const d of S.dens) {
    if (d.state !== 'sleep' || S.down > 0 || S.air > 0 || S.bear) continue;
    if (Math.abs(S.y - d.y) < 2.2 && Math.abs(S.x - d.x) < WILD.near) {
      d.state = 'broke'; d.at = S.time;
      S.bear = { x: d.x, y: d.y, vx: 0, vy: 0, phase: 'wake', at: S.time, ran: 0, tries: 0, face: 0, gait: 0, seed: d.n, lane: d.lane };
      ev.push({ den: d });
    }
  }
  // what's well behind goes
  S.dens = S.dens.filter(d => d.y > S.y - 140);
  const B = S.bear;
  if (!B) return null;
  return bearStep(S, B, dt, ev);
}

// where you'd be in `t` seconds if you kept on for the next gate (as she reads you: straight for
// it, through it on the side you're heading for)
export function headed(S, t) {
  const g = S.gates[S.next], py = S.y + S.speed * t;
  if (!g || g.y <= S.y + 1) return { x: S.x + S.vx * t, y: py };
  const win = Math.max(0, (g.w || 0) / 2 - 2.6);
  const gx = clamp(S.x + S.vx * (g.y - S.y) / Math.max(10, S.speed), g.x - win, g.x + win);
  // past this gate by then: on through it, then on toward the next one
  const h = S.gates[S.next + 1];
  if (py > g.y && h && h.y > g.y + 1) {
    const w2 = Math.max(0, (h.w || 0) / 2 - 2.6), hx = clamp(gx, h.x - w2, h.x + w2), k2 = clamp((py - g.y) / (h.y - g.y), 0, 1);
    return { x: gx + (hx - gx) * k2, y: py };
  }
  const k = clamp((py - S.y) / (g.y - S.y), 0, 1.2);
  return { x: S.x + (gx - S.x) * k, y: py };
}
// where she leaps for, read as she crouches: where you're headed. A long crouch that ends past the
// gate: halfway between keeping on as you're going and the line through the gate (AIM.past), so a
// skier who turns hard for the next gate as she leaps comes clear
export const AIM = { past: 0.98 };
function aimAt(S, t) {
  const g = S.gates[S.next], p = headed(S, t);
  if (!g || S.y + S.speed * t <= g.y) return p;
  const x = S.x + S.vx * t;
  return { x: x + (p.x - x) * AIM.past, y: p.y };
}
// a leap is fair now: it comes just after you pass a gate, with the next far enough off to jink and
// come back. Either you've just passed one and there's room before the next for the whole crouch and
// leap, or (a long crouch) she starts crouching as you come to a gate, so that she leaps just after
// you pass it, with room before the gate after for the leap (her crouch is your warning either way)
function fair(S) {
  const g = S.gates[S.next], p = S.gates[S.next - 1];
  if (!g || !plain(g) || S.speed < 5) return false;
  const left = (g.y - S.y) / S.speed;
  if (p && S.y - p.y < 14 && left >= WILD.gather + WILD.fly + WILD.room) return true;
  const h = S.gates[S.next + 1], late = WILD.gather - left;   // (how long after the gate she leaps)
  return !!h && plain(h) && late >= 0.2 && late <= 0.35 && (h.y - g.y) / S.speed >= late + WILD.fly + WILD.room;
}
const leave = (S, B, ev, got) => { B.phase = 'leave'; B.at = S.time; B.side = B.x < 50 ? -1 : 1; if (got) B.got = true; ev.push({ bear: got ? 'knock' : 'leave' }); };

function bearStep(S, B, dt, ev) {
  const e = S.time - B.at;
  const toward = (tx, ty, sp, grip) => {
    // turn toward (tx, ty) at speed sp, changing velocity no faster than grip
    const dx = tx - B.x, dy = ty - B.y, d = Math.hypot(dx, dy) || 1;
    const wx = (dx / d) * sp, wy = (dy / d) * sp;
    const ax = clamp(wx - B.vx, -grip * dt, grip * dt), ay = clamp(wy - B.vy, -grip * 1.6 * dt, grip * 1.6 * dt);
    B.vx += ax; B.vy += ay;
  };
  const sp = Math.hypot(B.vx, B.vy);
  B.gait += dt * (2 + sp * 0.09);
  if (sp > 3 && B.phase !== 'miss') B.face = Math.atan2(B.vx, B.vy);
  if (B.phase === 'wake') {
    if (e >= WILD.wake) { B.phase = 'run'; B.at = S.time; B.vy = 12; ev.push({ bear: 'run' }); }
    else if (e >= WILD.wake * 0.72 && !B.roared) { B.roared = true; ev.push({ bear: 'roar' }); }
    return null;
  }
  const d = Math.hypot(S.x - B.x, S.y - B.y), busy = S.down > 0 || S.air > 0;
  // your tracks: she runs along them (where you turned, she can turn), so she stays on your tail
  const tr = B.trail || (B.trail = []);
  if (!busy && (!tr.length || S.y - tr[tr.length - 1][1] > 4)) tr.push([Math.round(S.x * 10) / 10, Math.round(S.y * 10) / 10]);
  while (tr.length > 2 && tr[1][1] < B.y - 4) tr.shift();
  const onTrack = y => { for (let i = 1; i < tr.length; i++) if (tr[i][1] >= y) { const a = tr[i - 1], b = tr[i], k = clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1); return a[0] + (b[0] - a[0]) * k; } return S.x; };
  const tired = B.ran > WILD.chase || B.tries >= WILD.tries || (B.lane != null && gateNo(S) > B.lane - 1);
  if (B.phase === 'run') {
    B.ran += dt;
    if (S.down > 0 || (tired && B.phase === 'run')) { leave(S, B, ev); }
    else if (d < WILD.spring && B.y < S.y) {
      // close: she stalks a few lengths back, matching you, until it's fair to spring
      const ty = S.y - WILD.spring * 0.75;
      toward(onTrack(ty), ty, S.speed * (S.y - B.y > WILD.spring * 0.75 ? 1.06 : 0.97), WILD.grip * WILD.track);
      if (!busy && fair(S)) {
        const ct = WILD.gather + WILD.fly, p = aimAt(S, ct), off = (hash(B.seed * 3.1 + B.tries * 7.7 + S.seed * 0.01) - 0.5) * 2 * WILD.miss;
        B.tx = p.x + off; B.ty = p.y; B.phase = 'gather'; B.at = S.time; B.tries++;
        ev.push({ bear: 'gather' });
      }
    } else {
      // closing in: aim a little ahead of you, faster than you are
      const want = clamp(Math.max(WILD.min, S.speed * WILD.pace), 0, WILD.max), ty = Math.min(S.y - WILD.spring * 0.6, B.y + 12);
      toward(onTrack(ty), ty, want, WILD.grip * WILD.track);
    }
  } else if (B.phase === 'gather') {
    // the crouch: she keeps pace, low, then springs for where she read you'd be
    B.ran += dt;
    const ty = S.y - WILD.spring * 0.8;
    toward(onTrack(ty), ty, S.speed * 0.97, WILD.grip * WILD.track);
    if (e >= WILD.gather) {
      const ty = B.ty, tx = B.tx;
      B.vx = (tx - B.x) / WILD.fly; B.vy = (ty - B.y) / WILD.fly;
      B.face = Math.atan2(B.vx, B.vy);
      B.phase = 'lunge'; B.at = S.time; ev.push({ bear: 'lunge' });
    }
  } else if (B.phase === 'lunge') {
    // in the air: no turning now
    if (!busy && d < WILD.reach && e > WILD.fly * 0.7) {   // (she's in the air till she comes down on her mark)
      B.x += B.vx * dt; B.y += B.vy * dt;
      B.vx *= 0.15; B.vy = 0; B.phase = 'got'; B.at = S.time; B.got = true; ev.push({ bear: 'knock' });
      return { knock: B };
    }
    if (e > WILD.fly + 0.06) {
      // missed: she lands short of you, skids and loses her footing
      B.phase = 'miss'; B.at = S.time; B.vx *= 0.55; B.vy = Math.min(B.vy * 0.55, S.speed * 0.8); ev.push({ bear: 'miss' });
    }
  } else if (B.phase === 'miss') {
    B.vx *= Math.max(0, 1 - 3.2 * dt); B.vy *= Math.max(0, 1 - 2.2 * dt);
    if (e > 0.8) { if (tired || S.down > 0) leave(S, B, ev); else { B.phase = 'run'; B.at = S.time; } }
  } else if (B.phase === 'got') {
    // she has you: she stands over you a moment, huffs, and loses interest
    B.vx *= Math.max(0, 1 - 6 * dt); B.vy *= Math.max(0, 1 - 6 * dt);
    if (e > 1.4) leave(S, B, ev);
  } else if (B.phase === 'leave') {
    // off to the trees at the side, slowing to an amble
    toward(B.side < 0 ? -30 : 130, B.y + 18, B.got ? 14 : 20, WILD.grip);
    if (B.x < -12 || B.x > 112 || S.y - B.y > 160 || B.y - S.y > 200) { S.bear = null; return null; }
  }
  B.x += B.vx * dt; B.y += B.vy * dt;
  return null;
}

// how far into the wake she is, 0..1 (for the drawing)
export const wakeOf = (S, B) => (B.phase === 'wake' ? clamp((S.time - B.at) / WILD.wake, 0, 1) : 1);
// how far into the crouch (0..1) or the leap (0..1)
export const crouchOf = (S, B) => (B.phase === 'gather' ? clamp((S.time - B.at) / WILD.gather, 0, 1) : 0);
export const leapOf = (S, B) => (B.phase === 'lunge' ? clamp((S.time - B.at) / WILD.fly, 0, 1) : 0);
