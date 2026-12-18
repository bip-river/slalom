// Life (Jack, 2026-12-18: "refine the look, all movements, and behaviors of the skier and make
// them more life-like. Add breath to the skier as well. Add various snowfall to the game too
// (ebbs and flows)"). Three things live here: the switches for the skier's life-like pass (drawn
// in slalomskier.js), her breath in the cold, and falling snow that comes and goes.
//
// LIFE_V1 is the game as through 0.21.0, exactly: nothing here draws and the skier is as she was.
// LIFE_READ is my read; LIFE_PICK, what the game plays, is Jack's pick (my read and the hockey stop). Nothing here knows the rules or changes a run: a run skis the same, gate
// for gate and to the hundredth, with all of it on (tests/slalom-life.test.mjs).
//
//   look.arms    sleeves from her shoulders to her gloves, the pole arm reaching to each plant
//   look.skis    shaped skis (wide tip and tail, narrow waist), boots, and the ski narrowing as it
//                rolls onto its edge in a turn
//   look.legs    her legs: in a turn the body is over the inside and the skis out to the side,
//                long outside leg, bent inside leg (seen from above, the strongest sign of a carve)
//   look.head    0..1: her head turns to look at the next gate before her body does
//   look.shadow  her shadow is her shape (skis, body) instead of a soft oval
//   look.build   0..1: her build as drawn through 0.21.0 (0) or truer to a real skier (1): narrower
//                shoulders and hips and a smaller head against her skis, so arms and legs show
//   look.size    how big she is drawn (1 as through 0.21.0; the hit circle never changes)
//   move.lean    0..1: how far her body moves inside a turn over the skis (0 as through 0.21.0)
//   move.stance  feet wider when slow, together when fast; the inside ski light and a little ahead
//   move.skid    turning harder than the skis can carve, they skid: the skis swing across ahead
//                of where she's going and throw a fan of snow
//   move.skate   skating steps she pushes off on (flats, and out of the start) and a double-pole push
//   move.air     in the air: arms out for balance, skis together, knees up
//   act.wait     waiting through 3, 2, 1: shuffles her skis, sets her poles, looks down the course
//   act.glance   a quick look back at a gate she missed or a tree she just shaved
//   act.snowy    after a fall, snow stuck to her jacket and helmet, shaken off and falling away
//   act.stop     at the finish she skids to a stop past the line in a spray, then the card comes
//   breath.show  0..1: how plainly her breath shows (0 none)
//   breath.pace  'effort': quick when she works hard, slow when easy; 'steady': one pace
//   snow.weather 'course': each course has its own weather, the same every time; 'random': new
//                weather each run; 'always': snow on every course; 'off'
//   snow.most    0..1: the heaviest it ever gets (1 is a real snowstorm, never enough to hide a gate)
//   snow.ebb     seconds over which it comes and goes (lulls and bursts)
//   snow.size    flake size (1 as drawn)
//   snow.wind    how hard the wind drifts the flakes
//   snow.veil    how pale the air turns at the heaviest (0 none; 0.11 a soft veil)
//   snow.night   'lamp': by dark, flakes show only where her lamp or a lantern lights them; 'all'

import { windOf } from './slalomreal.js';

export const LIFE_V1 = {
  look: { arms: 0, skis: 0, legs: 0, head: 0, shadow: 0, build: 0, size: 1 },
  move: { lean: 0, stance: 0, skid: 0, skate: 0, air: 0 },
  act: { wait: 0, glance: 0, snowy: 0, stop: 0 },
  breath: { show: 0, pace: 'effort' },
  snow: { weather: 'off', most: 0.8, ebb: 22, size: 1, wind: 1, veil: 0.11, night: 'lamp' },
};
export const LIFE_READ = {
  look: { arms: 1, skis: 1, legs: 1, head: 0.8, shadow: 1, build: 0.6, size: 1.1 },
  move: { lean: 0.8, stance: 1, skid: 1, skate: 1, air: 1 },
  act: { wait: 1, glance: 1, snowy: 1, stop: 0 },
  breath: { show: 0.7, pace: 'effort' },
  snow: { weather: 'course', most: 0.8, ebb: 22, size: 1, wind: 1, veil: 0.11, night: 'lamp' },
};
// Jack's picks, round 1 (2026-12-18): every piece kept, my read on every dial, and the hockey stop.
export const LIFE_PICK = { ...structuredClone(LIFE_READ), act: { ...LIFE_READ.act, stop: 1 } };
export const LIFE = structuredClone(LIFE_PICK);
export function setLife(o) {
  for (const k of Object.keys(o || {})) {
    if (o[k] && typeof o[k] === 'object' && LIFE[k] && typeof LIFE[k] === 'object') Object.assign(LIFE[k], o[k]);
  }
  return LIFE;
}
export const lifeOn = () => {
  const L = LIFE;
  return !!(L.look.arms || L.look.skis || L.look.legs || L.look.head || L.look.shadow || L.look.build || L.look.size !== 1 || L.move.lean || L.move.stance || L.move.skid || L.move.skate || L.move.air || L.act.wait || L.act.glance || L.act.snowy || L.act.stop || L.breath.show || L.snow.weather !== 'off');
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = q => q * q * (3 - 2 * q);
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// smooth noise in time, 0..1 (value noise with a smoothstep between whole numbers)
const vnoise = (t, seed) => { const i = Math.floor(t), f = t - i; return hash(i + seed * 17.3) + (hash(i + 1 + seed * 17.3) - hash(i + seed * 17.3)) * smooth(f); };

// ---------- weather ----------
// Each kind has an amount (level 0..1, and swing: how far it comes and goes round that: 1 is
// bursts with clear lulls) and a character, so the snow on one course isn't the snow on the next
// (Jack, round 1: "Snow needs more realism and variation"):
//   size     flake size (1 a usual flake)        fall     how fast they fall (1 usual)
//   flutter  how much they swing and tumble       clump    0..1 share that are clumps of crystals
//   wind     how hard the wind pushes them        gusts    0..1 how often a gust sweeps them across
//   drift    0..1 snow blown along the ground in wisps (a windy ridge)
//   glint    0..1 tiny ice crystals glinting in the sun (diamond dust on a cold clear morning)
//   near     0..1 share falling close past the eye, big and out of focus
// 'build' starts light and grows down the course.
export const WEATHERS = {
  clear: { level: 0, swing: 0, name: 'Clear' },
  dust: { level: 0.32, swing: 0.5, name: 'Diamond dust', size: 0.3, fall: 0.22, flutter: 0.3, clump: 0, wind: 0.35, gusts: 0, drift: 0, glint: 1, near: 0 },
  light: { level: 0.22, swing: 0.8, name: 'A few big flakes', size: 1.25, fall: 0.7, flutter: 1.3, clump: 0.6, wind: 0.6, gusts: 0.1, drift: 0, glint: 0, near: 0.06 },
  flurries: { level: 0.4, swing: 1, name: 'Flurries', size: 1, fall: 1, flutter: 1, clump: 0.35, wind: 1, gusts: 0.55, drift: 0.15, glint: 0, near: 0.05 },
  steady: { level: 0.62, swing: 0.4, name: 'Steady snow', size: 0.85, fall: 1, flutter: 0.8, clump: 0.3, wind: 0.7, gusts: 0.2, drift: 0, glint: 0, near: 0.04 },
  heavy: { level: 0.88, swing: 0.35, name: 'Heavy wet snow', size: 1.3, fall: 1.25, flutter: 0.65, clump: 0.85, wind: 0.8, gusts: 0.3, drift: 0, glint: 0, near: 0.07 },
  powder: { level: 0.72, swing: 0.45, name: 'Big soft flakes', size: 1.55, fall: 0.55, flutter: 1.25, clump: 0.95, wind: 0.5, gusts: 0.1, drift: 0, glint: 0, near: 0.08 },
  blowing: { level: 0.55, swing: 0.6, name: 'Blowing snow', size: 0.8, fall: 1.3, flutter: 0.5, clump: 0.2, wind: 2.6, gusts: 0.9, drift: 1, glint: 0, near: 0.03 },
  graupel: { level: 0.5, swing: 0.85, name: 'Graupel (soft hail)', size: 0.55, fall: 2.3, flutter: 0.15, clump: 0, wind: 0.8, gusts: 0.3, drift: 0, glint: 0, near: 0 },
  build: { level: 0.3, swing: 0.4, name: 'Snow coming on', build: 1, size: 1, fall: 1, flutter: 0.9, clump: 0.5, wind: 1.2, gusts: 0.5, drift: 0.4, glint: 0, near: 0.05 },
};
// Each course's weather (its own, the same every time; Jack picked my read in round 1, then asked
// for more variety): the Powder Bowl a powder day, the ridge and the gusty course blowing snow,
// the dawn course and the frozen lake diamond dust, the gully soft hail; Spring stays clear (warm
// afternoon), the night course snows in the lamp, the summit's nightfall brings a storm on.
export const WEATHER_OF = {
  open: 'flurries', birch: 'clear', rhythm: 'light', lift: 'flurries', giant: 'clear', narrowing: 'light',
  single: 'clear', deep: 'powder', lake: 'dust', tight: 'flurries', jump: 'clear', dawn: 'dust',
  field: 'clear', alley: 'flurries', fork3: 'steady', rollers: 'clear', gully: 'graupel', cornice: 'steady',
  narrows: 'clear', kickers: 'clear', lamp: 'steady', ridge: 'blowing', superg: 'clear', summit: 'build',
  delay: 'flurries', bridge: 'steady', camber: 'clear', wall: 'heavy', flat: 'clear', slush: 'clear', pond: 'clear', gust: 'blowing',
};
const KINDS = ['clear', 'clear', 'dust', 'light', 'flurries', 'flurries', 'steady', 'heavy', 'powder', 'blowing', 'graupel'];
const OPEN_KINDS = ['light', 'flurries', 'steady', 'powder', 'flurries', 'blowing', 'graupel', 'heavy'];
// The weather a run has (by LIFE.snow.weather): a kind name.
export function weatherOf(S) {
  const W = LIFE.snow.weather;
  if (W === 'off' || !S) return 'clear';
  if (S.weather) return S.weather;   // (set by the preview, or kept for the run)
  if (W === 'always') return S.mode === 'open' ? 'flurries' : (WEATHER_OF[S.sig] && WEATHER_OF[S.sig] !== 'clear' ? WEATHER_OF[S.sig] : 'flurries');
  if (W === 'random') return KINDS[Math.floor(hash((S.seed || 1) * 0.37 + (S.course || 0)) * KINDS.length)];
  if (S.mode === 'open') return 'open';
  if (S.mode === 'daily') return KINDS[Math.floor(hash((S.seed || 1) * 0.11) * KINDS.length)];
  return WEATHER_OF[S.sig] || 'clear';
}
// The character of the snow falling now (a WEATHERS entry). On the Open hill it changes every few
// hundred gates, so one stretch is big soft flakes and the next blowing snow.
export function snowKind(S) {
  const kind = weatherOf(S);
  if (kind !== 'open') return WEATHERS[kind] || WEATHERS.clear;
  const seg = Math.floor((S.y || 0) / 900 + 0.5);
  return WEATHERS[OPEN_KINDS[Math.floor(hash(seg * 3.1 + ((S.seed || 3) % 89)) * OPEN_KINDS.length)]];
}
// How much snow is falling now, 0..1. On the Open hill the amount drifts as you go: a long slow
// change from clear through flurries to snow and back, every few hundred gates.
export function snowAmount(S, t) {
  const kind = weatherOf(S), sn = LIFE.snow;
  let w = WEATHERS[kind];
  if (kind === 'open') {
    const d = (S.y || 0) / 900;
    const lv = clamp(vnoise(d, (S.seed || 3) % 89) * 1.5 - 0.35, 0, 1);
    w = { level: lv * 0.85, swing: 0.6 };
  }
  if (!w || w.level <= 0) return 0;
  const ebb = Math.max(4, sn.ebb || 22), seed = ((S.seed || 7) % 97) + 0.5;
  // comes and goes: a slow swell over the ebb, and quicker bursts on top of it
  const n = 0.7 * vnoise(t / ebb, seed) + 0.3 * vnoise(t / (ebb * 0.27), seed + 9);
  let level = w.level;
  if (w.build && S.finish) level = clamp(0.25 + 0.85 * ((S.y || 0) / S.finish), 0, 1);
  const a = level * (1 - w.swing) + level * w.swing * 2 * n;
  return clamp(a, 0, 1) * clamp(sn.most ?? 0.8, 0, 1);
}
// A gust now, 0..1: most of the time none; now and then the wind picks up for a few seconds and
// sweeps the flakes across (C.gusts: how often).
export function gustNow(S, t, C) {
  const g = C && C.gusts ? C.gusts : 0;
  if (!g) return 0;
  const seed = ((S.seed || 5) % 61) + 0.75;
  return smooth(clamp((vnoise(t / 3.2, seed + 5) - (1 - 0.42 * g)) / 0.16, 0, 1));
}

// ---------- falling snow ----------
// The Settings switch (Jack's pick, round 1: Settings › Look › Falling snow, on unless turned off).
export const FALLING = { on: true };
export const setFalling = on => { FALLING.on = !!on; };
// Flakes kept in screen pixels. Each has a height z (0 near the snow, 1 near the eye): high flakes
// are bigger and softer and stream past faster than the slope as the view follows her down (the
// parallax that makes speed feel like speed), stretched along the way they fly when they go fast;
// low ones nearly ride with the snow, drift, and land. Each flake is born with the snow's
// character then (size, fall, flutter, a grain or a clump of crystals tumbling as it falls), so
// as the weather turns the new snow comes in among the old. The wind is one wind with eddies in
// it, so neighbouring flakes swing together; it gusts; heavier and lighter curtains of snow pass
// across. On a windy course snow blows along the ground in wisps; on a cold clear morning tiny
// crystals glint in the sun. Drawn from a few soft shapes made once.
const SNOW = new WeakMap();
const NMAX = 260;                      // flakes in a full storm on a 390 x 700 screen
let SPRITES = null, SPRITE_DPR = 0;
function canvasOf(px) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(px, px) : (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: px, height: px }) : null);
  if (!c) return null;
  const g = c.getContext('2d');
  return g && g.createRadialGradient ? [c, g] : null;
}
function sprites(dpr) {
  if (SPRITES && SPRITE_DPR === dpr) return SPRITES;
  // white, lit from the upper left, with a soft cool shade off its lower right, so a flake still
  // reads over white snow and looks round rather than a ring (two passes: all the shade, then
  // all the white, so a clump has no lines inside it)
  const shadeOf = (g, x, y, r, a = 1) => {
    const sx = x + r * 0.14, sy = y + r * 0.2, gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, `rgba(118,138,166,${0.36 * a})`); gr.addColorStop(0.6, `rgba(118,138,166,${0.22 * a})`); gr.addColorStop(1, 'rgba(118,138,166,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
  };
  const whiteOf = (g, x, y, r, soft, a = 1) => {
    const gr = g.createRadialGradient(x - r * 0.1, y - r * 0.12, 0, x, y, r * 0.82);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(soft ? 0.35 : 0.55, `rgba(255,255,255,${0.92 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 0.82, 0, 7); g.fill();
  };
  const lobe = (g, x, y, r, soft, a = 1) => { shadeOf(g, x, y, r, a); whiteOf(g, x, y, r, soft, a); };
  const disc = (px, soft) => { const m = canvasOf(px); if (!m) return null; lobe(m[1], px / 2, px / 2, px / 2, soft); return m[0]; };
  // a clump: a few crystals stuck together, lumpy and a little flat (it tumbles as it falls)
  const clump = (px, n, seed) => {
    const m = canvasOf(px); if (!m) return null;
    const [c, g] = m, r = px / 2;
    const L = Array.from({ length: n }, (_, i) => { const a = hash(seed + i * 7.1) * 6.283, d = (i ? 0.2 + 0.25 * hash(seed + i * 3.3) : 0) * r; return [r + Math.cos(a) * d, r + Math.sin(a) * d * 0.75, r * (0.42 + 0.16 * hash(seed + i * 5.7))]; });
    for (const [x, y, rr] of L) shadeOf(g, x, y, rr, 0.7);
    for (const [x, y, rr] of L) whiteOf(g, x, y, rr, false);
    return c;
  };
  // a glint: a speck of ice catching the sun, a tiny four-pointed star with a cool halo
  const glint = px => {
    const m = canvasOf(px); if (!m) return null;
    const [c, g] = m, r = px / 2;
    // (its rays edged in a cool blue so it glints over white snow too)
    const ray = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(r, r * 0.08); g.lineTo(r, r * 1.92); g.moveTo(r * 0.22, r); g.lineTo(r * 1.78, r); g.stroke(); };
    shadeOf(g, r, r, r * 0.6, 1.2);
    ray(Math.max(2, px / 6), 'rgba(96,124,168,.55)');
    ray(Math.max(1, px / 14), 'rgba(255,255,255,1)');
    whiteOf(g, r, r, r * 0.45, false);
    return c;
  };
  SPRITES = {
    crisp: disc(Math.round(16 * dpr), false), soft: disc(Math.round(32 * dpr), true),
    clumps: [clump(Math.round(28 * dpr), 4, 1.3), clump(Math.round(28 * dpr), 5, 4.9), clump(Math.round(28 * dpr), 6, 8.2)],
    glint: glint(Math.round(20 * dpr)),
  };
  SPRITE_DPR = dpr;
  return SPRITES;
}
function flakeOf(w, h, z, C) {
  const near = C.near && Math.random() < C.near;
  if (near) z = 0.94 + 0.06 * Math.random();
  const glint = C.glint && Math.random() < C.glint * 0.8;
  const clump = !glint && !near && Math.random() < (C.clump || 0) * (0.45 + 0.75 * z);
  return {
    x: Math.random() * w, y: Math.random() * h, z, ph: Math.random() * 6.28, age: 0,
    life: near ? 1.2 + Math.random() : 2.5 + Math.random() * 4 + z * 3,
    k: 0.7 + Math.random() * 0.6,
    size: (C.size || 1) * (0.7 + 0.6 * Math.random()) * (near ? 2.3 : 1),
    fall: (C.fall || 1) * (0.75 + 0.5 * Math.random()), fl: C.flutter ?? 1,
    fq: 0.7 + 0.9 * Math.random(),
    type: glint ? 'glint' : near ? 'near' : clump ? 'clump' : z > 0.6 ? 'soft' : 'crisp',
    c: Math.floor(Math.random() * 3), rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 2.4 * (0.5 + (C.flutter ?? 1)),
  };
}
const wispOf = (w, h, dir) => ({ x: dir > 0 ? -60 - Math.random() * w * 0.4 : w + 60 + Math.random() * w * 0.4, y: Math.random() * h, age: 0, life: 1.4 + Math.random() * 1.6, len: 26 + Math.random() * 60, th: 3 + Math.random() * 4, v: 0.7 + Math.random() * 0.6, ph: Math.random() * 6.28 });
// Draw the falling snow over the scene. view {w, h, dpr, unit}; top: the hill's distance at the
// top of the screen; lit(x, y) the light at a place by dark (null by day); calm: Reduce Motion.
export function drawSnow(g, view, S, top, lit, calm) {
  const sn = LIFE.snow;
  if (sn.weather === 'off' || !FALLING.on || calm || !S) return;
  const { w, h, dpr, unit: u } = view;
  let st = SNOW.get(S);
  const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  if (!st) { st = { flakes: [], wisps: [], top, at: now }; SNOW.set(S, st); }
  const dt = clamp(now - st.at, 0, 0.05); st.at = now;
  const t = S.time || 0, seed = ((S.seed || 5) % 53) + 0.25;
  const C = snowKind(S); let gust = gustNow(S, t, C);
  const want = snowAmount(S, t) * (1 + 0.25 * gust);
  const area = (w * h) / (390 * 700);
  const target = Math.round(NMAX * Math.min(1, want) * area);
  let dTop = (top - st.top) * u; st.top = top;
  if (Math.abs(dTop) > h * 0.8) { st.flakes = []; st.wisps = []; dTop = 0; }   // a new run or a jump of the view
  // the wind: a slow drift across that changes now and then, harder on a windy course, and gusts
  // that sweep the flakes across the way it was already blowing
  // (REAL.wind: the run's one wind, which the flags and her breath follow too)
  const one = windOf(S, t);
  if (one) gust = Math.max(gust, one.gust * (C.gusts ? 1 : 0.5));
  const base = one ? one.x * 1.1 + (S.gusts && S.gusts.length ? 0.6 * Math.sign(one.x || 1) : 0) : (vnoise(t / 9, seed) - 0.45) * 2.2 + (S.gusts && S.gusts.length ? 0.6 : 0);
  const dir = Math.sign(base) || 1;
  const wind = sn.wind * (C.wind ?? 1) * (base + dir * 1.6 * gust);
  // new flakes come in where there are fewer than the weather wants: across the screen while it
  // thickens (faded in, so none pops), mostly from the bottom edge (the way the slope comes) and
  // from upwind in a gust
  const F = st.flakes;
  let born = 0;
  while (F.length < target && born < 9) {
    const f = flakeOf(w, h, Math.pow(Math.random(), 1.6), C);
    if (Math.random() < 0.5 && dTop > 0) f.y = h + Math.random() * 20;
    else if (gust > 0.3 && Math.random() < 0.5) f.x = wind > 0 ? -10 : w + 10;
    F.push(f); born++;
  }
  // snow blown along the ground: wisps that stream with the wind, more in a gust
  const W = st.wisps, wispWant = C.drift ? Math.round(30 * area * C.drift * (0.25 + 0.75 * gust) * Math.min(1, 0.4 + want)) : 0;
  if (W.length < wispWant && Math.random() < 0.5) W.push(wispOf(w, h, Math.sign(wind) || 1));
  if (!F.length && !W.length) return;
  const sp = sprites(dpr);
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const night = !!lit;
  // the air thick with snow: a pale veil over the hill as it comes down hard (never enough to
  // hide a gate), so far things soften the way they do in a snowfall
  const veil = (sn.veil ?? 0.11) * Math.min(1, F.length / Math.max(1, NMAX * area)) * (night ? 0.4 : 1) * (C.glint ? 0.3 : 1) * (1 + 0.4 * gust * (C.drift || 0));
  if (veil > 0.005) { g.globalAlpha = Math.min(0.2, veil); g.fillStyle = night ? '#9fb0c6' : '#eef3f8'; g.fillRect(0, 0, w, h); }
  // wisps first: they're on the ground, under the falling snow
  for (let i = W.length - 1; i >= 0; i--) {
    const q = W[i];
    q.age += dt; q.y -= dTop;
    q.x += wind * (30 + 25 * q.v) * u * 0.5 * dt;
    if (q.age > q.life || q.y < -20 || q.y > h + 20 || q.x < -w * 0.6 || q.x > w * 1.6) { W.splice(i, 1); continue; }
    let a = 0.32 * Math.sin(Math.PI * q.age / q.life);
    if (night) a *= clamp(lit(q.x / u, top + q.y / u), 0.15, 1);
    if (a < 0.02 || !sp.soft) continue;
    const ang = Math.atan2(Math.sin(q.ph + q.age * 2) * 0.12, Math.sign(wind) || 1), ca = Math.cos(ang) * dpr, sa = Math.sin(ang) * dpr, L = q.len * (0.6 + 0.4 * Math.sin(Math.PI * q.age / q.life));
    g.globalAlpha = a;
    g.setTransform(ca * L / q.th, sa * L / q.th, -sa, ca, q.x * dpr, q.y * dpr);
    g.drawImage(sp.soft, -q.th, -q.th, q.th * 2, q.th * 2);
  }
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    f.age += dt;
    const par = 1 + 0.75 * f.z;
    f.y -= dTop * par;
    // the wind where this flake is: the one wind, with eddies that swing neighbours together
    const eddy = Math.sin(f.x * 0.011 + t * 0.9 + f.y * 0.006) * 0.6 + Math.sin(f.y * 0.017 - t * 1.3 + f.x * 0.004) * 0.4;
    const vx = ((wind + eddy * 0.45 * (0.5 + f.fl * 0.5)) * (5 + 12 * f.z) * u + Math.sin(f.ph + f.age * (1.1 + f.z) * f.fq) * (3 + 9 * f.z) * f.fl) * f.k;
    const vy = ((1.2 + 2.5 * f.z) * u * 0.4 * f.fall - Math.abs(eddy) * gust * 0.6 * u) * f.k;
    f.x += vx * dt; f.y += vy * dt;
    // gone: landed (its life over) or off the screen; a flake off one side comes in the other
    // while the weather still wants it
    const off = f.y < -30 || f.y > h + 40;
    if (f.x < -20) f.x += w + 40; else if (f.x > w + 20) f.x -= w + 40;
    if (f.age > f.life || off) {
      if (F.length <= target) { const nf = flakeOf(w, h, f.type === 'near' ? Math.pow(Math.random(), 1.6) : f.z, C); if (off) nf.y = dTop >= 0 ? h + Math.random() * 30 : -Math.random() * 20; F[i] = nf; continue; }
      F.splice(i, 1); continue;
    }
    // fade in, and a low flake shrinks into the snow as it lands
    const fin = clamp(f.age / (f.type === 'near' ? 0.25 : 0.5), 0, 1), fout = clamp((f.life - f.age) / 0.6, 0, 1);
    let a = fin * fout * (0.55 + 0.45 * (1 - f.z * 0.5));
    // heavier and lighter curtains of snow passing across
    a *= 0.6 + 0.8 * vnoise(f.x / w * 2.4 - t * 0.07 * (Math.sign(wind) || 1), seed + 3);
    if (f.type === 'glint') a *= 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(f.age * (6 + 5 * f.fq) + f.ph)), 6);
    else if (f.type === 'near') a *= 0.42;
    if (night) a *= clamp(lit(f.x / u, top + f.y / u) * (f.z > 0.5 ? 1.15 : 1), f.type === 'glint' ? 0 : 0.2, 1);
    if (a < 0.02) continue;
    let r = (0.3 + 1.05 * f.z * f.z + 0.12 * f.z) * u * sn.size * f.size * (0.6 + 0.4 * fout);
    // how it looks going by: stretched along the way it flies on screen when that's fast (the
    // view rushing down the hill), else turning over as it falls (a clump tumbles, flat then edge-on)
    const svx = vx, svy = vy - (dt > 0 ? dTop * par / dt : 0), spd = Math.hypot(svx, svy);
    const stretch = f.type === 'glint' ? 1 : 1 + clamp((spd - 200) / 420, 0, 1.2) * (0.3 + 0.7 * f.z);
    let ang, sx = 1;
    if (stretch > 1.04) { ang = Math.atan2(svy, svx); sx = stretch; }
    else { ang = f.rot + f.age * f.spin; if (f.type === 'clump') sx = 0.55 + 0.45 * Math.abs(Math.cos(f.age * f.spin * 1.3 + f.ph)); }
    let img = sp.crisp, R = r * 1.25;
    if (f.type === 'soft' || f.type === 'near') { img = sp.soft; R = r * 1.6; }
    else if (f.type === 'clump') { img = sp.clumps[f.c]; R = r * 1.7; }
    else if (f.type === 'glint') { img = sp.glint; R = Math.max(3, r * 3.4); }
    g.globalAlpha = Math.min(1, a * (f.z > 0.75 && f.type !== 'near' ? 0.7 : 1));
    if (!img) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#fff'; g.fillRect(f.x - r, f.y - r, r * 2, r * 2); continue; }
    const ca = Math.cos(ang) * dpr, sa = Math.sin(ang) * dpr;
    g.setTransform(ca * sx, sa * sx, -sa, ca, f.x * dpr, f.y * dpr);
    g.drawImage(img, -R, -R, R * 2, R * 2);
  }
  g.restore();
}
export const snowCount = S => { const st = SNOW.get(S); return st ? st.flakes.length : 0; };

// ---------- breath ----------
// Her breath in the cold: each breath out a few small soft puffs from her mouth that swell and
// fade in a second or so. They stay in the air where she breathed them (the air is still; she
// skis on), drifting a little with the wind. Quick and short when she works hard (turning hard,
// skating, after a fall, at the finish), slow and long when it's easy or she waits.
const BREATH = new WeakMap();
const breathOf = S => { let b = BREATH.get(S); if (!b) BREATH.set(S, (b = { ph: Math.random(), puffs: [], pant: 0, t: null, out: 0 })); return b; };
// How cold it looks (breath shows more): night and dusk most, Spring's warm afternoon least.
const coldOf = S => (S.light === 'night' || S.light === 'nightfall' ? 1.2 : S.light === 'dusk' || S.light === 'dawn' ? 1.1 : ['flat', 'slush', 'pond'].includes(S.sig) ? 0.45 : 1);
// Step her breathing. mouth: { x, y } where her mouth is (hill units); ux, uy: the way she faces;
// effort 0..1; tt: the clock to breathe by (the run's, or real time while she waits).
export function breathStep(S, mouth, ux, uy, effort, tt) {
  const B = LIFE.breath;
  if (!B.show || !S) return null;
  const b = breathOf(S);
  if (b.t == null) { b.t = tt; return b; }
  if (tt - b.t > 0.5 || tt < b.t) { const d = tt - b.t; for (const p of b.puffs) p.t += d; b.t = tt; return b; }   // (a new clock: from waiting to the run)
  const dt = tt - b.t; b.t = tt;
  b.pant = Math.max(0, b.pant - dt / 6);
  const e = B.pace === 'steady' ? 0.35 : clamp(Math.max(effort, b.pant), 0, 1);
  const period = 3.6 - 2.6 * e;                       // seconds per breath: 3.6 at rest, 1.0 flat out
  const was = b.ph;
  b.ph = (b.ph + dt / period) % 1;
  // the breath out is the first 30% of each breath: puffs come out through it
  if (b.ph < 0.3) {
    b.out += dt;
    const every = 0.07 + 0.05 * (1 - e);
    while (b.out > every) {
      b.out -= every;
      const v = 7 + 5 * e, q = b.ph / 0.3;
      b.puffs.push({ x: mouth.x + ux * 0.3, y: mouth.y + uy * 0.3, vx: ux * v * (1 - q * 0.6) + (S.vx || 0) * 0.15, vy: uy * v * (1 - q * 0.6) + (S.speed || 0) * 0.15, t: tt, life: 1.1 + 0.6 * (1 - e) + Math.random() * 0.3, r: 0.25 + 0.15 * Math.random(), big: 0.9 + 0.5 * (1 - q) });
    }
  } else b.out = 0;
  if (was > b.ph) b.out = 0;
  // the puffs: the air stops them fast, they swell and drift with the wind
  const W = windOf(S, tt), wind = (LIFE.snow.weather === 'off' ? 0.6 : 1.2) * (W ? W.x * 1.4 : 1);
  for (const p of b.puffs) {
    const k = Math.exp(-dt * 3.2);
    p.vx *= k; p.vy *= k;
    p.x += (p.vx + wind) * dt; p.y += p.vy * dt;
  }
  while (b.puffs.length && tt - b.puffs[0].t > b.puffs[0].life) b.puffs.shift();
  if (b.puffs.length > 40) b.puffs.splice(0, b.puffs.length - 40);
  return b;
}
// After a fall, at the finish: out of breath for a while.
export const breathHard = (S, k = 1) => { if (!LIFE.breath.show || !S) return; const b = breathOf(S); b.pant = Math.max(b.pant, k); };
let PUFF = null, PUFF_DPR = 0;
function puffSprite(dpr) {
  if (PUFF && PUFF_DPR === dpr) return PUFF;
  const px = Math.round(40 * dpr);
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(px, px) : (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: px, height: px }) : null);
  if (!c) return null;
  const g = c.getContext('2d'); if (!g || !g.createRadialGradient) return null;
  const r = px / 2, gr = g.createRadialGradient(r * 0.9, r * 0.9, 0, r, r, r);
  // a wisp: white in the middle, a cool grey at the edge so it shows over the snow
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(250,252,254,.85)');
  gr.addColorStop(0.7, 'rgba(138,158,184,.42)');
  gr.addColorStop(1, 'rgba(138,158,184,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill();
  PUFF = c; PUFF_DPR = dpr;
  return c;
}
// Draw her breath. g is at the skier (o.x, o.y), u a hill unit in pixels; tt the breathing clock.
export function drawBreath(g, u, S, o, tt, dpr = 1) {
  const B = LIFE.breath;
  if (!B.show || !S) return;
  const b = BREATH.get(S);
  if (!b || !b.puffs.length) return;
  const img = puffSprite(dpr), cold = coldOf(S);
  g.save();
  for (const p of b.puffs) {
    const q = clamp((tt - p.t) / p.life, 0, 1);
    const a = B.show * cold * 0.95 * Math.pow(1 - q, 1.3) * clamp(q / 0.08, 0, 1);
    if (a < 0.02) continue;
    const r = (p.r + 1.5 * p.big * Math.sqrt(q)) * u * 1.4 * LIFE.look.size;
    const x = (p.x - o.x) * u, y = (p.y - o.y) * u;
    g.globalAlpha = Math.min(1, a);
    if (img) g.drawImage(img, x - r, y - r, r * 2, r * 2);
    else { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  g.restore();
}
export const breathPuffs = S => { const b = BREATH.get(S); return b ? b.puffs.length : 0; };

// ---------- the hockey stop ----------
// Over the line she throws her skis across and skids to a stop in a spray, leaning up the hill,
// her body still facing down it; then she stands, breathing hard. stopOf(S): how the stop goes,
// from her speed and drift as she crosses (null when there's nothing to stop: on the ground, in
// the air, or barely moving). stopAt(stop, t): where she is t s after the line, in hill units
// from where she crossed ({ x, y, v: how much of her speed is left, k: how far round the skis are }).
export function stopOf(S) {
  if (!LIFE.act.stop || !S || S.down > 0 || S.air > 0 || (S.speed || 0) < 10) return null;
  const v0 = S.speed, vx0 = S.vx || 0;
  return { v0, vx0, T: clamp(0.25 + v0 / 120, 0.4, 0.8), side: Math.sign(vx0) || 1 };
}
export function stopAt(st, t) {
  const T = st.T, q = clamp(t, 0, T), f = q - (q * q) / (2 * T);
  return { x: st.vx0 * 0.45 * f, y: Math.sqrt(Math.max(0, st.v0 * st.v0 - st.vx0 * st.vx0)) * f, v: t < T ? 1 - t / T : 0, k: smooth(clamp(t / 0.2, 0, 1)) };
}
// When the card comes once she has stopped (s after the line).
export const stopCard = st => (st ? st.T + 0.55 : 0);
