// Life (Jack, 2026-12-18: "refine the look, all movements, and behaviors of the skier and make
// them more life-like. Add breath to the skier as well. Add various snowfall to the game too
// (ebbs and flows)"). Three things live here: the switches for the skier's life-like pass (drawn
// in slalomskier.js), her breath in the cold, and falling snow that comes and goes.
//
// LIFE_V1 is the game as through 0.21.0, exactly: nothing here draws and the skier is as she was.
// LIFE_READ is my read. Nothing here knows the rules or changes a run: a run skis the same, gate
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
//   act.stop     at the finish she skids to a stop past the line before the card comes (adds 1 s)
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
export const LIFE = structuredClone(LIFE_V1);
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
// Each kind: level (how much snow on average, 0..1) and swing (how far it comes and goes round
// that: 1 is bursts with clear lulls between). 'build' starts light and grows down the course.
export const WEATHERS = {
  clear: { level: 0, swing: 0, name: 'Clear' },
  light: { level: 0.22, swing: 0.8, name: 'A few flakes' },
  flurries: { level: 0.4, swing: 1, name: 'Flurries' },
  steady: { level: 0.62, swing: 0.4, name: 'Steady snow' },
  heavy: { level: 0.88, swing: 0.35, name: 'Heavy snow' },
  build: { level: 0.3, swing: 0.4, name: 'Snow coming on', build: 1 },
};
// My read on each course's weather (its own, the same every time): about half the hill snows.
// Spring stays clear (warm afternoon snow), the night course snows in the lamp, the Powder Bowl
// is a powder day, the ridge is wild, the summit's nightfall brings a storm on.
export const WEATHER_OF = {
  open: 'flurries', birch: 'clear', rhythm: 'light', lift: 'flurries', giant: 'clear', narrowing: 'light',
  single: 'clear', deep: 'steady', lake: 'clear', tight: 'flurries', jump: 'clear', dawn: 'light',
  field: 'clear', alley: 'flurries', fork3: 'steady', rollers: 'clear', gully: 'flurries', cornice: 'steady',
  narrows: 'clear', kickers: 'clear', lamp: 'steady', ridge: 'heavy', superg: 'clear', summit: 'build',
  delay: 'flurries', bridge: 'steady', camber: 'clear', wall: 'heavy', flat: 'clear', slush: 'clear', pond: 'clear', gust: 'light',
};
const KINDS = ['clear', 'clear', 'light', 'flurries', 'flurries', 'steady', 'heavy'];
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
// How much snow is falling now, 0..1. On the Open hill the weather drifts as you go: a long
// slow change from clear through flurries to snow and back, every few hundred gates.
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
  // comes and goes: a slow swell over the ebb, and quicker gusts of flakes on top of it
  const n = 0.7 * vnoise(t / ebb, seed) + 0.3 * vnoise(t / (ebb * 0.27), seed + 9);
  let level = w.level;
  if (w.build && S.finish) level = clamp(0.25 + 0.85 * ((S.y || 0) / S.finish), 0, 1);
  const a = level * (1 - w.swing) + level * w.swing * 2 * n;
  return clamp(a, 0, 1) * clamp(sn.most ?? 0.8, 0, 1);
}

// ---------- falling snow ----------
// Flakes kept in screen pixels. Each has a height z (0 near the snow, 1 near the eye): high flakes
// are bigger and softer and stream past faster than the slope as the view follows her down (the
// parallax that makes speed feel like speed); low ones nearly ride with the snow, drift, and land.
// Drawn from a few soft discs made once, so a heavy fall costs a handful of image draws.
const SNOW = new WeakMap();
const NMAX = 260;                      // flakes in a full storm on a 390 x 700 screen
let SPRITES = null, SPRITE_DPR = 0;
function sprites(dpr) {
  if (SPRITES && SPRITE_DPR === dpr) return SPRITES;
  const mk = (px, soft) => {
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(px, px) : (typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: px, height: px }) : null);
    if (!c) return null;
    const g = c.getContext('2d'); if (!g || !g.createRadialGradient) return null;
    const r = px / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    // white with a cool edge, so a flake still reads over white snow
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(soft ? 0.3 : 0.4, 'rgba(255,255,255,.9)');
    gr.addColorStop(soft ? 0.62 : 0.68, 'rgba(150,168,190,.38)');
    gr.addColorStop(1, 'rgba(150,168,190,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill();
    return c;
  };
  SPRITES = { crisp: mk(Math.round(16 * dpr), false), soft: mk(Math.round(32 * dpr), true) };
  SPRITE_DPR = dpr;
  return SPRITES;
}
const flakeOf = (w, h, z) => ({ x: Math.random() * w, y: Math.random() * h, z, ph: Math.random() * 6.28, age: 0, life: 2.5 + Math.random() * 4 + z * 3, k: 0.7 + Math.random() * 0.6 });
// Draw the falling snow over the scene. view {w, h, dpr, unit}; top: the hill's distance at the
// top of the screen; lit(x, y) the light at a place by dark (null by day); calm: Reduce Motion.
export function drawSnow(g, view, S, top, lit, calm) {
  const sn = LIFE.snow;
  if (sn.weather === 'off' || calm || !S) return;
  const { w, h, dpr, unit: u } = view;
  let st = SNOW.get(S);
  const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  if (!st) { st = { flakes: [], top, at: now, sp: 0 }; SNOW.set(S, st); }
  const dt = clamp(now - st.at, 0, 0.05); st.at = now;
  const want = snowAmount(S, S.time || 0);
  const area = (w * h) / (390 * 700);
  const target = Math.round(NMAX * want * area);
  let dTop = (top - st.top) * u; st.top = top;
  if (Math.abs(dTop) > h * 0.8) { st.flakes = []; dTop = 0; }   // a new run or a jump of the view
  // the wind: a slow drift across, changing now and then, with gusts
  const t = S.time || 0, seed = ((S.seed || 5) % 53) + 0.25;
  const wind = sn.wind * ((vnoise(t / 9, seed) - 0.45) * 2.2 + (S.gusts && S.gusts.length ? 0.6 : 0));
  // new flakes come in where there are fewer than the weather wants: across the screen while it
  // thickens (faded in, so none pops), mostly from the bottom edge (the way the slope comes)
  const F = st.flakes;
  let born = 0;
  while (F.length < target && born < 9) {
    const z = Math.pow(Math.random(), 1.6);
    const f = flakeOf(w, h, z);
    if (Math.random() < 0.5 && dTop > 0) f.y = h + Math.random() * 20;
    F.push(f); born++;
  }
  if (!F.length) return;
  const sp = sprites(dpr);
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const night = !!lit;
  // the air thick with snow: a pale veil over the hill as it comes down hard (never enough to
  // hide a gate), so far things soften the way they do in a snowfall
  const veil = (sn.veil ?? 0.11) * Math.min(1, F.length / Math.max(1, NMAX * area)) * (night ? 0.4 : 1);
  if (veil > 0.005) { g.globalAlpha = veil; g.fillStyle = night ? '#9fb0c6' : '#eef3f8'; g.fillRect(0, 0, w, h); }
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    f.age += dt;
    const par = 1 + 0.75 * f.z;
    f.y -= dTop * par;
    f.x += (wind * (5 + 12 * f.z) * u + Math.sin(f.ph + f.age * (1.1 + f.z)) * (3 + 9 * f.z)) * dt * f.k;
    f.y += (1.2 + 2.5 * f.z) * u * dt * 0.4;
    // gone: landed (its life over) or off the screen; a flake off one side comes in the other
    // while the weather still wants it
    const off = f.y < -30 || f.y > h + 40;
    if (f.x < -20) f.x += w + 40; else if (f.x > w + 20) f.x -= w + 40;
    if (f.age > f.life || off) {
      if (F.length <= target && !off) { Object.assign(f, flakeOf(w, h, f.z)); continue; }
      if (F.length <= target && off) { const z = f.z; Object.assign(f, flakeOf(w, h, z)); f.y = dTop >= 0 ? h + Math.random() * 30 : -Math.random() * 20; continue; }
      F.splice(i, 1); continue;
    }
    // fade in, and a low flake shrinks into the snow as it lands
    const fin = clamp(f.age / 0.5, 0, 1), fout = clamp((f.life - f.age) / 0.6, 0, 1);
    let a = fin * fout * (0.55 + 0.45 * (1 - f.z * 0.5));
    if (night) a *= clamp(lit(f.x / u, top + f.y / u) * (f.z > 0.5 ? 1.15 : 1), 0.2, 1);
    if (a < 0.02) continue;
    const r = (0.3 + 1.05 * f.z * f.z + 0.12 * f.z) * u * sn.size * (0.6 + 0.4 * fout);
    g.globalAlpha = a * (f.z > 0.75 ? 0.7 : 1);
    const img = f.z > 0.6 ? sp.soft : sp.crisp;
    if (img) g.drawImage(img, f.x - r * (f.z > 0.6 ? 1.6 : 1.25), f.y - r * (f.z > 0.6 ? 1.6 : 1.25), r * (f.z > 0.6 ? 3.2 : 2.5), r * (f.z > 0.6 ? 3.2 : 2.5));
    else { g.fillStyle = '#fff'; g.fillRect(f.x - r, f.y - r, r * 2, r * 2); }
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
  const wind = LIFE.snow.weather === 'off' ? 0.6 : 1.2;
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
