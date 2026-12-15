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

// on: dens at all. from: no den before this gate. gap: gates between dens, at least (and up to
// twice that). chance: how many of those chances get a den. near: how close you pass to break it.
// wake: seconds from the snow giving way to her running. pace: her speed against yours. min/max:
// her speed, in hill units a second, never less / more. grip: how fast she can change direction
// across the hill (you're quicker). lunge: how close she gets before she lunges; reach: how close
// a lunge has to come to knock you down. chase: how long she keeps it up (seconds of running).
// tries: lunges before she gives up. look: how easy the den is to see (1 as built; the options
// page can turn it up). view: how far down the screen you ride while she's after you, so you
// can see her coming (0.2: a fifth of the screen lower). force: (the options page) the next chance always a den, soon.
export const WILD = { on: true, from: 60, gap: 50, chance: 0.55, near: 3.6, wake: 1.5, pace: 1.45, min: 38, max: 115, grip: 60, lunge: 9, reach: 3.2, chase: 8, tries: 3, force: false, look: 1, view: 0.2 };
export const setWild = o => Object.assign(WILD, o);

// A whiteout: now and then a cloud comes down on the hill for a few gates and you can see only a
// little way ahead (the gates and trees come at you out of the white). from: none before this gate;
// gap, chance: as for dens; len: how many gates it lasts; thick: how white at its thickest (0..1);
// see: how far ahead you can still make things out, in hill units.
export const FOG = { on: true, from: 90, gap: 60, chance: 0.5, len: 5, thick: 0.93, see: 24, force: false };
export const setFog = o => Object.assign(FOG, o);
// The northern lights: on some nights (sky: how many), green and violet curtains over the hill,
// and a shooting star now and then. Only to look at.
export const SKY = { on: true, sky: 0.6, stars: 9 };
export const setSky = o => Object.assign(SKY, o);
// how thick the white is at y on the hill (0 none .. FOG.thick)
export const fogAt = (S, y) => {
  let k = 0;
  for (const f of S.fogs || []) { if (y < f.y0 - 30 || y > f.y1 + 30) continue; k = Math.max(k, Math.min(1, (y - (f.y0 - 30)) / 30, ((f.y1 + 30) - y) / 30)); }
  return k * FOG.thick;
};
// is tonight one with the northern lights? (each night of the Open hill's day has its own)
export const auroraOn = (S, n) => SKY.on && hash(S.seed * 0.17 + Math.floor(n / 250) * 3.3) < SKY.sky;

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

// the gate number you're heading for
const gateNo = S => (S.gates[S.next] ? S.gates[S.next].n : 0);
// is (x, y) a quiet bit of open snow: nothing standing near, not on water, ice, a ramp, a crest?
function quiet(S, x, y) {
  if (x < 10 || x > 90) return false;
  for (const o of S.obs) if (Math.abs(o.y - y) < 12 && Math.hypot(o.x - x, o.y - y) < (o.r || 2) + 7) return false;
  for (const g of S.gates) if (Math.abs(g.y - y) < 9) return false;
  for (const k of ['ponds', 'chutes', 'walls', 'flats', 'slush', 'ridges']) for (const p of S[k] || []) if (p.y0 != null && y > p.y0 - 12 && y < p.y1 + 12) return false;
  for (const k of ['ramps', 'crests', 'cornices', 'creeks']) for (const p of S[k] || []) if (Math.abs(p.y - y) < 30) return false;
  for (const p of S.patches || []) if (Math.abs(p.y - y) < (p.ry || 0) + 6 && Math.abs(p.x - x) < (p.rx || 0) + 6) return false;
  for (const l of S.lakes || []) if (y > l.y0 - 10 && y < l.y1 + 10) return false;
  for (const l of S.lifts || []) if (y > l.y0 - 25 && y < l.y1 + 25) return false;
  return true;
}
// Ski ahead on a copy (the hint line) and put a den on that line between two gates well out of
// sight. sim: { step, follow, steer } (slalomski's, passed in so the two files don't need each
// other). The copy skis a little each frame (JOB.per steps), so a den costs no dropped frame; it
// is kept beside the run, never in it (a save doesn't carry it: it starts again).
const JOB = { per: 90, most: 60 * 12 };
const jobs = new WeakMap();
function denJob(S) {
  const { look, ...rest } = S;
  const C = structuredClone(rest);
  C.planner = true; C.look = null; C.gen = { ...C.gen, y: 1e9 }; C.bear = null; C.dens = []; C.wild = null;
  return { C, n0: gateNo(S) + 4, path: [], i: 0 };
}
// on: undefined while it skis on, null if there's no den to be had, else the den
function denOn(S, J, sim) {
  const C = J.C;
  for (let k = 0; k < JOB.per; k++, J.i++) {
    if (C.ended || J.i >= JOB.most || gateNo(C) > J.n0 + 3) return denAt(S, J);
    sim.steer(C, sim.follow(C));
    const ev = sim.step(C, 1 / 60);
    if (ev.some(e => e.fall || (e.gate && !e.made))) return null;   // (a line the copy couldn't ski: not here)
    if (!(C.air > 0)) J.path.push([C.x, C.y]);
  }
  return undefined;
}
function denAt(S, J) {
  for (let k = J.n0; k < J.n0 + 3; k++) {
    const a = S.gates.find(g => g.n === k), b = S.gates.find(g => g.n === k + 1);
    if (!a || !b || a.kind === 'closed' || b.kind === 'closed' || a.alt || b.alt) continue;
    const y = a.y + (b.y - a.y) * (0.45 + 0.15 * hash(S.seed * 0.7 + k));
    const p = J.path.find(q => q[1] >= y);
    if (!p || !quiet(S, p[0], p[1])) continue;
    return { x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10, n: k, state: 'sleep' };
  }
  return null;
}

// ---------- each step ----------

// Moves the dens and the bear on. Returns { knock } when she reaches you.
export function wildStep(S, dt, ev, sim) {
  if (S.mode !== 'open' || S.planner) return null;
  const W = S.wild || (S.wild = { next: WILD.from + Math.floor(hash(S.seed * 0.31) * WILD.gap) });
  fogStep(S);
  if (S.fogs) S.fogs = S.fogs.filter(f => f.y1 > S.y - 120);
  if (!WILD.on) return null;
  S.dens = S.dens || [];
  // a den ahead, now and then
  const at = gateNo(S);
  if (WILD.force && !W.forced && S.started && !S.bear && !S.dens.some(d => d.state === 'sleep')) { W.next = at; W.forced = true; }
  if (at >= W.next && !S.bear) {
    const lucky = WILD.force || hash(S.seed * 1.37 + W.next * 0.71) < WILD.chance;
    let J = jobs.get(S);
    if (lucky && !J) jobs.set(S, J = denJob(S));
    const den = lucky ? denOn(S, J, sim) : null;
    if (den === undefined) return bearOn(S, dt, ev);
    jobs.delete(S);
    if (den) S.dens.push(den);
    if (den || !lucky) W.next = at + Math.round(WILD.gap * (1 + hash(S.seed + at * 0.37)));
    else W.next = at + 1;   // (nowhere quiet on the line just there: try again at the next gate)
    if (den && WILD.force) W.forced = false;   // (the page's button: another after this, if asked again)
  }
  return bearOn(S, dt, ev);
}
function bearOn(S, dt, ev) {
  // ski over one and it breaks
  for (const d of S.dens) {
    if (d.state !== 'sleep' || S.down > 0 || S.air > 0 || S.bear) continue;
    if (Math.abs(S.y - d.y) < 2.2 && Math.abs(S.x - d.x) < WILD.near) {
      d.state = 'broke'; d.at = S.time;
      S.bear = { x: d.x, y: d.y, vx: 0, vy: 0, phase: 'wake', at: S.time, ran: 0, tries: 0, face: 0, gait: 0, seed: d.n };
      ev.push({ den: d });
    }
  }
  // what's well behind goes
  S.dens = S.dens.filter(d => d.y > S.y - 140);
  const B = S.bear;
  if (!B) return null;
  return bearStep(S, B, dt, ev);
}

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
  if (sp > 3) B.face = Math.atan2(B.vx, B.vy);
  if (B.phase === 'wake') {
    if (e >= WILD.wake) { B.phase = 'run'; B.at = S.time; B.vy = 12; ev.push({ bear: 'run' }); }
    else if (e >= WILD.wake * 0.72 && !B.roared) { B.roared = true; ev.push({ bear: 'roar' }); }
    return null;
  }
  const want = clamp(Math.max(WILD.min, S.speed * WILD.pace), 0, WILD.max);
  const d = Math.hypot(S.x - B.x, S.y - B.y);
  if (B.phase === 'run') {
    B.ran += dt;
    // aim a little ahead of you
    toward(S.x + S.vx * 0.25, S.y + S.speed * 0.2, want, WILD.grip);
    if (S.down === 0 && !(S.air > 0) && d < WILD.lunge && B.y < S.y) {
      // the lunge: she commits to where you'll be in a moment, and goes for it
      const lead = 0.3, tx = S.x + S.vx * lead, ty = S.y + S.speed * lead, dd = Math.hypot(tx - B.x, ty - B.y) || 1, v = Math.max(want, S.speed) * 1.3;
      B.vx = (tx - B.x) / dd * v; B.vy = (ty - B.y) / dd * v;
      B.phase = 'lunge'; B.at = S.time; B.tries++;
      ev.push({ bear: 'lunge' });
    }
    if (B.ran > WILD.chase || S.down > 0) { B.phase = 'leave'; B.at = S.time; B.side = B.x < 50 ? -1 : 1; ev.push({ bear: 'leave' }); }
  } else if (B.phase === 'lunge') {
    if (S.down === 0 && !(S.air > 0) && d < WILD.reach) {
      B.phase = 'leave'; B.at = S.time; B.side = B.x < 50 ? -1 : 1; B.got = true;
      ev.push({ bear: 'knock' });
      B.x += B.vx * dt; B.y += B.vy * dt;
      return { knock: B };
    }
    if (S.time - B.at > 0.42) {
      // missed: she skids, loses her footing a moment
      B.phase = 'miss'; B.at = S.time; ev.push({ bear: 'miss' });
    }
  } else if (B.phase === 'miss') {
    toward(B.x + B.vx, B.y + 10, Math.max(8, sp * 0.4), WILD.grip * 2);
    if (S.time - B.at > 0.75) { B.phase = B.tries >= WILD.tries || B.ran > WILD.chase ? 'leave' : 'run'; B.at = S.time; B.side = B.x < 50 ? -1 : 1; if (B.phase === 'leave') ev.push({ bear: 'leave' }); }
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
