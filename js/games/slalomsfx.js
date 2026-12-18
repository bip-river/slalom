// What each moment of a run sounds like, by how fast, how hard and what was hit (Jack,
// 2026-12-17: "sound effects that vary with the speed, severity, intensity of actions").
// Every sound is a real recording (core/sfx.js). VARY.mode picks how much follows the action:
//   fixed   0.18.0: one sound per kind of moment, the same each time
//   shape   that same sound, louder, brighter and heavier the faster or harder
//   tiers   a lighter or heavier recording of it, by how hard
//   layers  tiers, plus what was hit (a trunk, a rock, a log, an animal), skis clattering on a
//           big fall, a slide that lasts as long as the slide, snow off the boughs after
// What stays fixed whatever the mode: a missed gate, the start-hut beeps, the finish beep and a
// button's tick. They tell you something, so they always sound the same.
//
// The collisions work (slalomski.js and friends) puts a `hit` on each impact:
//   { what, speed, force 0..1, glance, size 0..1, side, outcome, knocked }
// with S.fall.how ('sit', 'side', 'tumble', 'face', 'spin', 'yard') and S.fall.hit on a fall.
// Until those arrive, force comes from what the game knows today (the speed, a pole's squareness).
import { sound } from '../core/sound.js';
import { play, VARY, loopAt } from '../core/sfx.js';
import { REAL } from './slalomreal.js';
import { under } from './slalomski.js';
import { onSlush } from './slalomhill.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// a run's speed, 0 (crawling) .. 1 (flat out). Runs go about 10 to 60 in the game's units.
export const SPEED = { slow: 10, fast: 60 };
const fast = v => clamp(((v || 0) - SPEED.slow) / (SPEED.fast - SPEED.slow), 0, 1);

// how force moves a sound in 'shape' (and lightly within a tier): quieter and duller when soft,
// a touch lower (heavier) when hard. range scales it all.
export const SHAPE = { quiet: 0.35, dull: 1100, open: 14000, heavy: 0.06 };
function shaped(f, o = {}) {
  const r = VARY.range, j = VARY.jitter;
  const k = 1 - r + r * f;                          // range 0: every hit as a full one
  const jr = j ? 1 + (Math.random() * 2 - 1) * j : 1, jg = j ? 1 - Math.random() * j * 3 : 1;
  return {
    ...o,
    gain: (o.gain ?? 1) * (SHAPE.quiet + (1 - SHAPE.quiet) * k) * jg * (VARY.gain ?? 1),
    lp: SHAPE.dull * Math.pow(SHAPE.open / SHAPE.dull, k),
    rate: (o.rate ?? 1) * (1 + SHAPE.heavy * r * (0.5 - f)) * jr,
  };
}
// a family's recording by force (light .. hard), then shaped lightly within it
function tier(names, f) {
  const i = clamp(Math.floor(f * names.length), 0, names.length - 1);
  // inside a tier the force still moves it a little (half the shaping)
  const lo = i / names.length, hi = (i + 1) / names.length, inner = clamp((f - lo) / (hi - lo), 0, 1);
  return [names[i], 0.6 + 0.4 * inner];
}
function hitT(names, f, o = {}) {
  const [name, inner] = tier(names, f);
  play(name, shaped(0.5 + 0.5 * inner, o));
}

// the families
const BODY = ['body1', 'body2', 'body3'];
const TRUNK = ['trunk1', 'trunk2', 'trunk3'];
const ROCK = ['rock1', 'rock2'];
const LOG = ['log1', 'log2'];
const THUD = ['thud1', 'thud2', 'thud3'];
// into a pond, dry and outdoors (Jack's round 2 pick): a lake splash lighter, a big splash harder
const PLUNGE = ['plunge1', 'plunge2'];
const plunge = (f, o) => hitT(PLUNGE, f, o);

// What's underfoot for the skis' sound (core/sfx.js SURFACE): skimming a pond, slush, or the
// patch she's on (ice, deep powder, moguls, a tree well), or plain snow (null)
export function surfaceOf(S) {
  if (S.inPond) return 'water';
  if (S.air > 0) return null;
  try { if (onSlush(S)) return 'slush'; return under(S); } catch { return null; }
}
const BIG = new Set(['moose', 'elk', 'bear', 'cat']);

// felt (the vibration hears the old names) but not played: our own sounds play instead
const felt = name => sound.play(name, { quiet: true });

// The object's own sound at the moment of contact
function objectSound(what, f, o, size = 0.5) {
  const pan = o.pan || 0;
  if (what === 'tree') {
    hitT(TRUNK, f, { pan });
    play('needles', shaped(0.4 + 0.6 * size, { pan, delay: 0.03 }));
    if (f > 0.55) play('treehit', shaped(f, { pan, delay: 0.01 }));
    play(size > 0.5 || f > 0.6 ? 'plop2' : 'plop1', shaped(clamp(size * (0.5 + f), 0, 1), { pan, delay: 0.25 + 0.25 * Math.random() }));
  } else if (what === 'sapling') {
    play('shake', shaped(clamp(0.3 + 0.7 * size * (0.4 + 0.6 * f), 0, 1), { pan }));
    if (f > 0.5) play(f > 0.8 && size > 0.5 ? 'snap' : 'twigs', shaped(f, { pan, delay: 0.04 }));
    play('plop1', shaped(clamp(size * (0.4 + 0.6 * f), 0, 1), { pan, delay: 0.18 + 0.2 * Math.random() }));
  } else if (what === 'rock') {
    hitT(ROCK, f, { pan });
    if (f < 0.6) play('scrape', shaped(0.4 + 0.6 * f, { pan, delay: 0.02 }));
  } else if (what === 'log') {
    hitT(LOG, f, { pan });
  } else if (what === 'pole') {
    if (f < 0.35) play('poletick', shaped(0.4 + f, { pan }));
    else play('thwack', shaped(f, { pan }));
  } else if (what === 'slush') {
    play('slush', shaped(0.5 + 0.5 * f, { pan }));
  } else if (what === 'pond' || what === 'water') {
    plunge(f, { pan });
  } else if (what === 'creek') {
    play('splash1', shaped(0.4 + 0.5 * f, { pan, delay: 0.12 }));
  } else if (BIG.has(what)) {
    hitT(THUD, f, { pan });
    if (what === 'moose' || what === 'elk') play('grunt', shaped(0.5 + 0.5 * f, { pan, delay: 0.08, rate: what === 'elk' ? 1.12 : 0.94 }));
  }
}

// A fall: the thing, the body into the snow, skis and poles clattering, the slide.
function fallSound(S, e, o) {
  const F = S.fall || {}, h = F.hit || e.hit || {};
  const what = h.what || (e.slush ? 'slush' : e.sink ? 'pond' : e.creek ? 'creek' : e.ridge ? 'ridge' : e.pole ? 'pole' : (e.fall && e.fall.kind) || F.what || 'snow');
  const f = clamp(h.force ?? fast(F.v ?? h.speed) * 1.05, 0, 1), size = h.size ?? 0.5;
  const how = F.how || (f > 0.85 ? 'tumble' : f < 0.25 ? 'sit' : 'side');
  // what came loose (the collisions work: S.fall.gear [{ what: 'ski' | 'pole' }]); without it, by force
  const gear = Array.isArray(F.gear) ? F.gear : null;
  const pan = o.pan || 0, mode = VARY.mode;
  if (mode === 'shape') { play('fall', shaped(f, { pan })); return; }
  if (mode === 'tiers') { if (what === 'pond') plunge(f, { pan }); else if (how === 'tumble') play('tumble', shaped(f, { pan })); else hitT(BODY, f, { pan }); return; }
  // layers
  const late = what === 'snow' || what === 'slush' || what === 'ridge' ? 0 : 0.05;
  objectSound(what, f, { pan }, size);
  if (what === 'pond') return;                     // into the water: the splash is all of it
  if (how === 'tumble' || how === 'yard' || what === 'ridge') play('tumble', shaped(f, { pan, delay: late }));
  else if (how === 'sit') play('body1', shaped(0.3 + 0.4 * f, { pan, delay: late }));
  else if (how === 'bounce') { play('body1', shaped(0.5 + 0.3 * f, { pan, delay: late })); play('skid', shaped(f, { pan, delay: late + 0.05 })); }
  else hitT(BODY, how === 'face' ? Math.max(f, 0.6) : f, { pan, delay: late });
  if (how === 'spin') play('skid', shaped(f, { pan }));
  if (gear) gear.forEach((g, i) => play(g.what === 'pole' ? 'poletick' : i ? 'clatter1' : 'clatter2', shaped(f, { pan: (i % 2 ? 1 : -1) * 0.5, delay: late + 0.1 + 0.12 * i + 0.05 * Math.random() })));
  else {
    if (f > 0.45 || how === 'yard') play(f > 0.75 || how === 'yard' ? 'clatter2' : 'clatter1', shaped(f, { pan: -pan * 0.6, delay: late + 0.1 + 0.1 * Math.random() }));
    if (how === 'yard') play('clatter1', shaped(f, { pan: pan * 0.8, delay: late + 0.35 }));
  }
  // the slide: exactly as long as she slides, fading as she slows
  if (F.t > 0.25 && how !== 'sit' && how !== 'bounce') play('slide', shaped(f, { pan, delay: late + 0.08, dur: F.t, loop: F.t > 2.3 }));
}

// Called for each of the run's events (slalom.js tick). ctx: { side(x) -> -1|1 }
export function actionSound(e, S, ctx) {
  const mode = VARY.mode, side = x => ctx.side(x);
  crowdSound(e, S);
  if (mode === 'fixed') return fixed(e, S, ctx);
  const sp = fast(S.speed);
  if (e.gate) {
    if (!e.made) { sound.play('gatemiss'); return; }
    // a gate made: the whoosh grows with the speed (and is a touch brighter)
    const pan = side(e.gate.x) * 0.45;
    felt('gate');
    if (mode === 'shape' || mode === 'tiers' || mode === 'layers') play('swish', shaped(sp, { pan, rate: 0.96 + 0.08 * sp }));
  }
  if (e.jump) {
    felt('skijump');
    // a bigger, faster jump: a longer, deeper rush of air
    const air = clamp((S.air || 0) / 1.2, 0, 1), f = clamp(0.5 * sp + 0.5 * air, 0, 1);
    ctx.air = S.air || 0;
    // (real skis leaving the snow: Jack's round 2 pick)
    play('jump', shaped(f, { rate: 1.02 - 0.04 * air }));
  }
  if (e.land) {
    // how hard: how long she was up, a short (knuckle) landing, minus a clean one in the zone
    const air = clamp((ctx.air || 0.6) / 1.2, 0, 1);
    const f = clamp(0.2 + 0.45 * air + (e.hard ? 0.35 : 0) - (e.zone ? 0.1 : 0), 0, 1);
    play('land', shaped(f, { rate: e.zone ? 1.06 : 0.94 }));
    if (mode === 'layers' && f > 0.55) play(f > 0.8 ? 'body2' : 'body1', shaped(f * 0.7, { delay: 0.02 }));
    if (mode === 'layers' && e.hard) play('skid', shaped(f * 0.8, { delay: 0.05 }));
    ctx.air = 0;
  }
  if (e.pole && !e.fall) {
    felt('brush');
    const h = e.hit || {}, k = e.square ?? 0.5;
    const f = clamp(h.force ?? sp * (0.3 + 0.7 * k), 0, 1), pan = side(e.pole.hit ? e.pole.hit.x : e.pole.x) * 0.45;
    if (mode === 'shape') play('thwack', shaped(f, { pan }));
    else objectSound('pole', h.glance ? Math.min(f, 0.3) : f, { pan });
  }
  if (e.fall) {
    felt('spill');
    fallSound(S, e, { pan: side(S.x) * 0.3 });
  }
  if (e.stumble && !e.animal) {
    felt('brush');
    // a graze: lighter than a fall, the thing's own sound
    const o = e.stumble, h = e.hit || {}, f = clamp((h.force ?? 0.5 * sp) * (h.glance ? 0.6 : 1), 0, 1), pan = side(o.x) * 0.45;
    if (mode === 'shape') play('thwack', shaped(f, { pan }));
    else if (mode === 'tiers') objectSound(o.kind === 'rock' ? 'rock' : o.kind === 'log' ? 'log' : 'tree', f * 0.7, { pan }, 0.3);
    else { objectSound(h.what || o.kind || 'tree', Math.min(f, 0.6), { pan }, h.size ?? 0.4); play('skid', shaped(f, { pan, delay: 0.03 })); }
  }
  if (e.bend) {
    // a small tree bent under her (the collisions work): branches, a twig or two, snow off it
    const h = e.hit || {}, f = clamp(h.force ?? sp, 0, 1);
    objectSound('sapling', f, { pan: side(e.bend.x ?? S.x) * 0.45 }, h.size ?? 0.4);
  }
  if (e.animal && !e.fall) {
    // a glancing blow, a stagger: a thud (heavier on the shoulder or head, lighter on the rump),
    // the animal's grunt, hooves as it goes down or makes off. When she fell too, her fall
    // already played the thud and grunt: only the hooves here.
    const h = e.hit || {}, where = { head: 0.15, shoulder: 0.08, flank: 0, rump: -0.12 }[e.where] || 0;
    const f = clamp((h.force ?? sp) + where, 0, 1), pan = side(h.x ?? S.x) * 0.45;
    if (h.outcome !== 'fall') objectSound(e.animal, h.glance ? f * 0.6 : f, { pan });
    if (mode === 'layers' && e.animal !== 'bear' && (e.react === 'down' || e.react === 'stagger' || e.react === 'bolt' || h.knocked)) play('hooves', shaped(e.react === 'down' || h.knocked ? f : f * 0.6, { pan, delay: 0.25 }));
  }
  if (e.wobble && !e.stumble && !e.bend && !e.animal) {
    felt('brush');
    // a wobble: snow sprayed off the edges, wet on slush, harder the faster
    const pan = side(S.x) * 0.3, f = clamp(sp * (e.skid ? 1 : 0.8), 0, 1);
    if (mode === 'shape') play('thwack', shaped(f * 0.7, { pan }));
    else if (e.grab && mode === 'layers') play('slush', shaped(f, { pan }));
    else play('skid', shaped(f, { pan }));
  }
  if (e.edge) {
    felt('brush');
    const f = clamp(sp, 0, 1), pan = (e.side || 1) * 0.45;
    if (mode === 'shape') play('thwack', shaped(f, { pan }));
    else { play('skid', shaped(f, { pan })); if (mode === 'layers') play('poletick', shaped(f * 0.6, { pan, delay: 0.04 })); }
  }
  // a sharp late turn that skids (REAL.skid): the skis scrape across, softer than a wobble
  if (e.pivot && mode !== 'shape') play('skid', shaped(clamp(e.pivot * (0.4 + 0.6 * sp), 0, 1), { pan: side(S.x) * 0.3, gain: 0.55 }));
  if (e.skim && mode === 'layers') play('splash1', shaped(clamp(fast(e.speed), 0, 1) * 0.8, { pan: side(S.x) * 0.3 }));
  if (e.flow) sound.play('glow');
}

// 0.18.0 exactly: one sound per kind of moment
function fixed(e, S, ctx) {
  const side = x => ctx.side(x);
  if (e.gate) {
    if (e.made) sound.play('gate', { streak: e.streak, last: e.last, side: side(e.gate.x) });
    else sound.play('gatemiss');
  }
  if (e.jump) sound.play('skijump');
  if (e.land) play('land', e.zone ? { gain: 0.75, rate: 1.08 } : { gain: 1, rate: 0.92 });
  if (e.pole) sound.play('brush', { side: side(e.pole.hit ? e.pole.hit.x : e.pole.x) });
  if (e.fall) sound.play('spill');
  if (e.stumble) sound.play('brush', { side: side(e.stumble.x) });
  if (e.wobble) sound.play('brush', { side: side(S.x) });
  if (e.edge) sound.play('brush', { side: e.side });
  if (e.flow) sound.play('glow');
}

// The options page's sound lab: one moment at a chosen force, as the game would play it.
// kind: 'gate', 'pole', 'jump', 'land', 'wobble', 'fall:<what>:<how>', 'stumble:<what>',
// 'bend', 'animal:<kind>:<react>'
export function sample(kind, f, o = {}) {
  const [k, what, how] = kind.split(':');
  const speed = SPEED.slow + f * (SPEED.fast - SPEED.slow);
  const S = { speed, x: 50, air: 0.3 + f * 0.9 };
  const ctx = { side: x => (x < 50 ? -1 : 1), air: S.air };
  const hit = { what, force: f, speed, size: o.size ?? 0.5, glance: !!o.glance };
  const e = {};
  if (k === 'gate') Object.assign(e, { gate: { x: 40 }, made: true });
  if (k === 'miss') Object.assign(e, { gate: { x: 40 }, made: false });
  if (k === 'pole') Object.assign(e, { pole: { x: 52 }, square: o.glance ? 0.1 : 0.4 + 0.6 * f, hit });
  if (k === 'jump') e.jump = {};
  if (k === 'land') Object.assign(e, { land: true, zone: !o.hard, hard: o.hard ? 0.12 : 0 });
  if (k === 'wobble') Object.assign(e, { wobble: true, skid: what === 'ice', grab: what === 'slush' });
  if (k === 'stumble') Object.assign(e, { stumble: { x: 54, kind: what }, hit });
  if (k === 'bend') Object.assign(e, { bend: { x: 54 }, hit });
  if (k === 'animal') Object.assign(e, { animal: what, react: how, hit: { ...hit, knocked: how === 'down' } });
  if (k === 'skim') Object.assign(e, { skim: {}, speed });
  if (k === 'fall') {
    const v = speed;
    S.fall = { v, what, how, hit, t: how === 'sit' ? 0 : clamp(0.3 + f * 1.6, 0, 2.4) };
    Object.assign(e, { fall: { kind: what }, sink: what === 'pond', slush: what === 'slush', creek: what === 'creek', ridge: what === 'ridge' });
  }
  if (k === 'jump' || k === 'land') { if (k === 'land') ctx.air = S.air; }
  actionSound(e, S, ctx);
}

// ---------- the air and the people (REAL.rush, REAL.crowd) ----------
// Every frame of a run (slalom.js tick). The wind past her ears rises with her speed, drops near
// silent in the air off a jump and comes back on landing, and settles back the longer it holds
// steady (as the surface loops do: EASE.settle). A race course's finish area: the crowd under
// it all and cowbells shaken as the finish comes into view, fading out after the line.
const air = { calm: 0, endAt: null };
export const RUSH = { from: 28, full: 95, curve: 1.6, low: 900, high: 3400, settle: { after: 5, over: 12, low: 0.6 } };
export function placeSound(S, dt) {
  if (REAL.rush.on) {
    const x = clamp(((S.speed || 0) - RUSH.from) / (RUSH.full - RUSH.from), 0, 1) ** RUSH.curve;
    const up = S.air > 0, down = S.down > 0 || S.ended;
    // (how long it has run steady: back to fresh off a jump, a fall or a slow stretch)
    if (up || down || x < 0.15) air.calm = 0; else air.calm += dt;
    const st = RUSH.settle, settle = 1 - (1 - st.low) * clamp((air.calm - st.after) / st.over, 0, 1);
    const k = down ? 0 : x * settle * (up ? 0.08 : 1) * REAL.rush.gain * 2;
    loopAt('rush', k, RUSH.low * Math.pow(RUSH.high / RUSH.low, x), up ? 0.12 : 0.3);
  }
  const C = REAL.crowd;
  if (C.on && C.level > 0 && S.mode !== 'open' && S.finish != null) {
    const d = S.finish - S.y;
    if (S.ended) { if (air.endAt == null) air.endAt = S.time; } else air.endAt = null;
    const after = air.endAt == null ? 1 : clamp(1 - (S.time - air.endAt) / 4, 0, 1);
    const loud = C.level > 1 ? 1.5 : 1;
    const bed = clamp(1 - (d - 12) / 110, 0, 1) ** 1.3 * after * loud;
    const bells = clamp(1 - (d - 25) / 85, 0, 1) * after * loud;
    if (bed > 0.001 || bells > 0.001) { loopAt('crowd', bed, 5000, 0.5); loopAt('cowbell', bells * 0.9, 4500, 0.5); }
  }
}
// a cheer at the line, an "ohh" at a fall near the end (on a race course, when the crowd is there)
export function crowdSound(e, S) {
  const C = REAL.crowd;
  if (!C.on || !(C.level > 0) || S.mode === 'open' || S.finish == null) return;
  const loud = C.level > 1 ? 1.4 : 1;
  if (e.finish) play('cheer', { gain: 0.8 * loud, lp: 5500 });
  else if (e.fall && S.finish - S.y < 70) play('ohh', { gain: 0.8 * loud * clamp(1 - (S.finish - S.y - 20) / 50, 0.4, 1), lp: 4500 });
}
