// What happens when she hits something (Jack, 2026-12-17): "Collisions ... need to be realistic and
// varied ... dependent on where she collided ... and how fast and how hard. Some might just be
// glancing blows." And: "Skier going over smaller live trees should just bend those trees ... and
// skier keeps going", with stumbles that "vary greatly" with the tree's size; falls with "much
// greater variety and greater detail".
//
// Through 0.18.0 a touch was one of two things: a graze (the outer 0.8 of a tree or rock) was a
// stumble that cost 30% of her speed; anything deeper, any log, any animal, was a fall, always the
// same two ways down. Here every contact is worked out from three things:
//
//   how fast   her speed against the thing's (an animal moves too)
//   how square the share of that speed straight into it (1 head on, 0 skimming past)
//   what       how hard and how heavy it is (a sapling gives, a rock doesn't, a moose is heavy
//              but soft and can be shoved, a snowcat is steel)
//
// and those make one number, how hard the hit is (sev, about 0 to 1.3). It picks what happens:
//
//   glance   under GLANCE: a brush, a quiver, a little speed
//   wobble   under STUMBLE: she rocks, arms out, loses some speed and some grip for a moment
//   stumble  under FALL: a real stagger (a ski kicks out, a hand goes down), she's pushed off,
//            loses a lot of speed and steers poorly until she's got it back
//   fall     FALL and over: down, in a way that follows from the hit (knocked back and sat down;
//            pitched forward onto her front; spun round onto her side; tumbling over and over
//            at speed), sliding on as far as the snow allows, maybe out of a ski or both
//
// A small live tree (a sapling, a young fir, birch or aspen) is never a wall: it bends under her
// and springs back, and how much it throws her depends on its size and how square she took it.
//
// Every choice is worked out from the run's own seed and where the thing stands, so a run skied
// the same way comes out the same. The hint line never touches anything, so medal times stay put.
// on: false is as through 0.18.0. The drawing is in slalomskier.js (her) and slalomart.js (the trees).

import { clamp } from '../core/util.js';
import { standOf } from './slalomtrees.js';

// vref: the speed that makes a square hit on a tree a full 1 (hill units a second, her speed
// across and down together; a Green run goes about 40, a Blue 55 to 67, a Double black 75 to 80,
// the Open hill's top near 90).
// glance, stumble, fall: where each outcome starts (on sev).
// loss: share of her speed a hit of sev 1 takes (a glance takes a little, a stumble up to this).
// push: how hard a hit throws her off sideways (share of her speed into it, bounced back across).
// grip: at its worst, how much of her steering a stumble takes away; sway: how far (hill units)
//   she rocks side to side in a big wobble; long: seconds a stumble of sev 1 lasts.
// vary: how much one hit differs from the next, the same in every other way (0: never).
// getup: 'same' as today (a fall costs what its slide and TUNE.down take), or 'varies': a hard
//   tumble out of both skis takes longer to come back from than a sit-down.
// bend: small live trees bend under her. tall: the tallest that bends (hill units drawn; a
//   sapling stands 8 to 11, a grown fir 14, a lodgepole 18); cost: share of her speed the biggest
//   of them takes, square on; kinds: which kinds can (saplings always, and the young of these).
// animals: an animal hit may go down (or stagger, or just flinch) by where and how hard; down:
//   how easily (1: as a ~70 kg skier into a moose or elk really would).
// feel: 'scaled' (haptics by how hard: a soft tick for a twig, a hard double knock and a rumble
//   for a fall) or 'today' (one feel per kind of event, as through 0.18.0).
// (Jack's picks, 2026-12-17 6:15 PM MT: my read on everything, so it's on: IMPACT_V1 is 0.20.0's game)
export const IMPACT = {
  on: true,
  vref: 60, glance: 0.12, stumble: 0.3, fall: 0.62,
  loss: 0.55, push: 0.45, grip: 0.6, sway: 1.8, long: 1.1, vary: 1,
  getup: 'varies',
  bend: { on: true, tall: 11.5, cost: 0.22, kinds: ['sapling', 'fir', 'spruce', 'lodgepole', 'bluespruce', 'pine', 'larch', 'aspen', 'birch'] },
  animals: { on: true, down: 1 },
  feel: 'scaled',
};
export const IMPACT_V1 = { ...structuredClone(IMPACT), on: false, getup: 'same' };
// my read (on the options page, picked): all of it on, a fall's get-up by how hard it was
export const IMPACT_READ = structuredClone(IMPACT);
export const setImpact = o => { for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object' && !Array.isArray(v) && IMPACT[k] && typeof IMPACT[k] === 'object') Object.assign(IMPACT[k], v); else IMPACT[k] = v; } };

// How hard and how heavy each kind of thing is to hit. hard: how much of the hit she takes (a
// rock gives nothing back, an animal's side gives a little); mass (kg) for what can be shoved.
export const STUFF = {
  tree: { hard: 1 }, birch: { hard: 0.95 }, rock: { hard: 1.15 }, tower: { hard: 1.2 }, log: { hard: 1.05 },
  hut: { hard: 1.2 }, snowcat: { hard: 1.3 },
  moose: { hard: 1.08, mass: 450 }, elk: { hard: 0.98, mass: 300 }, bear: { hard: 1, mass: 300 },
};
const SKIER_KG = 70;
// Falls, each its own: slide (share of the slide the snow allows), spin (turns she makes sliding),
// up (how long getting up takes, against TUNE.down), and the shape drawn (slalomskier.js).
//   bounce  knocked back off it, sat down facing up the hill
//   sit     sat back in the snow, skis across
//   side    the edge caught and she's down on her hip, sliding on her side
//   spin    spun round as she went down, and on round sliding
//   face    pitched forward onto her front, arms out
//   tumble  over and over at speed, a cloud of snow, skis and poles strewn up the slide
export const FALLS = {
  bounce: { slide: 0.25, spin: 0, up: 0.85 },
  sit: { slide: 0.6, spin: 0, up: 0.9 },
  side: { slide: 1, spin: 0.15, up: 1 },
  spin: { slide: 0.9, spin: 1, up: 1.1 },
  face: { slide: 1, spin: 0, up: 1.25 },
  tumble: { slide: 1.1, spin: 2, up: 1.5 },
};
// The stagger, by how it looks: quiver (a twig, a brush), rock (side to side, arms out), ski (one
// ski knocked out wide and back), hand (low, a glove down in the snow), back (sat back on her
// tails, arms forward), twist (turned half round and back).
export const STAGGERS = ['quiver', 'rock', 'ski', 'hand', 'back', 'twist'];

const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
// a run's own dice for a thing hit: the same thing hit the same way comes out the same
const dice = (S, x, y, k = 0) => hash((S.seed || 1) * 0.0131 + x * 7.13 + y * 0.317 + k * 3.7 + (S.falls || 0) * 0.71);

// ---------- what she hit ----------

// A small live tree that bends under her, or null: { kind, size } (size 0 the smallest sapling, 1
// as tall as bends).
export function bendable(S, o) {
  if (!IMPACT.on || !IMPACT.bend.on || o.big || (o.kind !== 'tree' && o.kind !== 'birch')) return null;
  const st = standOf(S, o);
  if (!IMPACT.bend.kinds.includes(st.kind)) return null;
  if (st.kind !== 'sapling' && st.tall > IMPACT.bend.tall) return null;
  return { kind: st.kind, size: clamp((st.tall - 7.5) / Math.max(0.5, IMPACT.bend.tall - 7.5), 0, 1), tall: st.tall };
}

// Where and how she meets something at (cx, cy) moving (ovx, ovy) (an animal), r its reach:
// the way from it to her (nx, ny), her speed against it (v), the share straight in (square),
// and which side of it she's on.
export function meet(S, cx, cy, ovx = 0, ovy = 0) {
  const rx = S.vx - ovx, ry = S.speed - ovy, v = Math.hypot(rx, ry) || 1e-6;
  let nx = S.x - cx, ny = S.y - cy;
  const d = Math.hypot(nx, ny) || 1;
  nx /= d; ny /= d;
  const vn = Math.max(0, -(rx * nx + ry * ny));
  return { v, vn, square: clamp(vn / v, 0, 1), nx, ny, side: Math.sign(nx) || 1 };
}

// How hard: sev from how fast, how square, how hard the thing is, and a little luck.
export function severity(S, m, hard, x, y) {
  const f = m.v / IMPACT.vref, sq = Math.pow(m.square, 1.3);
  const luck = 1 + (dice(S, x, y, 1) - 0.5) * 0.3 * IMPACT.vary;
  return Math.max(0, Math.pow(f, 0.9) * (0.15 + 0.85 * sq) * hard * luck);
}

// The hit, as the sounds and haptics read it (the sound thread's fields, 2026-12-17).
const hitOf = (what, m, sev, outcome, extra = {}) => ({
  what, speed: Math.round(m.v * 10) / 10, force: Math.round(clamp(sev, 0, 1) * 100) / 100, glance: m.square < 0.35, square: Math.round(clamp(m.square, 0, 1) * 100) / 100,
  size: extra.size ?? 1, side: m.side, outcome, knocked: !!extra.knocked, sev: Math.round(sev * 100) / 100,
});

// ---------- staying up ----------

// A stagger: S.wob { at, dur, amp (0 to 1), side, style }. Speed and a sideways shove at once;
// grip and her line come back over dur (wobStep).
function stagger(S, m, sev, what, x, y, small = false) {
  const amp = clamp(sev / IMPACT.fall, 0.08, 1);
  const k = dice(S, x, y, 2);
  let style;
  if (small || amp < 0.25) style = 'quiver';
  else if (amp < 0.5) style = k < 0.6 ? 'rock' : 'twist';
  else if (m.square > 0.65) style = k < 0.5 ? 'back' : 'hand';
  else style = k < 0.55 ? 'ski' : k < 0.8 ? 'hand' : 'rock';
  const dur = (0.25 + IMPACT.long * amp) * (0.85 + 0.3 * dice(S, x, y, 3) * IMPACT.vary);
  S.wob = { at: S.time, dur, amp, side: m.side, style, what };
  S.stumble = { at: S.time, side: m.side };   // (as through 0.18.0, for anything that reads it)
  S.flow = 0;
  return style;
}
// Each step on her feet: how much of her grip she has (1 all), and the rock of a wobble moves her.
export function wobStep(S, dt) {
  const w = S.wob;
  if (!w || !IMPACT.on) return 1;
  const e = S.time - w.at;
  if (e > w.dur || e < 0) { S.wob = null; return 1; }
  const q = e / w.dur, env = (1 - q) * (1 - q);
  // she sways side to side (about three swings a second), less each time
  const sway = (a, t) => w.side * IMPACT.sway * w.amp * Math.sin(t * 2 * Math.PI * 2.8) * Math.pow(1 - clamp(t / w.dur, 0, 1), 2) * a;
  if (w.style !== 'quiver') S.x += sway(1, e) - sway(1, Math.max(0, e - dt));
  return 1 - IMPACT.grip * w.amp * env;
}

// ---------- the trees, rocks, logs and towers ----------

// She has met thing o (a tree, birch, rock, log or tower; or a powder stash's tree). Returns what
// to do: null (she stays up; the events are pushed) or { fall: true, how, ... } for goDown.
export function hitThing(S, o, ev, r) {
  const what = o.kind === 'stashtree' ? 'tree' : (o.kind || 'tree');
  // a log: how square is across its length, not toward its middle
  let m;
  if (what === 'log') {
    const ax = o.tan ? 1 / Math.hypot(1, o.tan) : 1, ay = o.tan ? -o.tan / Math.hypot(1, o.tan) : 0;   // along it
    const v = Math.hypot(S.vx, S.speed) || 1e-6, along = Math.abs(S.vx * ax + S.speed * ay);
    const vn = Math.sqrt(Math.max(0, v * v - along * along));
    m = { v, vn, square: clamp(vn / v, 0, 1), nx: 0, ny: -1, side: Math.sign(S.vx) || 1 };
  } else m = meet(S, o.x, o.y);
  // a small live tree: it bends under her
  const b = what === 'log' ? null : bendable(S, o);
  if (b) {
    const k = m.square, f = clamp(m.v / IMPACT.vref, 0, 1.4);
    const sev = (0.1 + 0.6 * b.size) * (0.35 + 0.65 * k) * (0.5 + 0.5 * f) * (0.8 + 0.4 * dice(S, o.x, o.y, 4) * IMPACT.vary);
    S.speed *= 1 - IMPACT.bend.cost * clamp(sev / 0.7, 0, 1);
    S.vx += (Math.sign(S.x - o.x) || 1) * 6 * b.size * (1 - k);
    const style = stagger(S, m, sev * IMPACT.fall / 0.62 * 0.9, what, o.x, o.y, b.size < 0.2);
    o.bend = { at: S.time, dx: S.vx / (Math.hypot(S.vx, S.speed) || 1), amp: 0.55 + 0.45 * k, size: b.size, sev };
    (S.bent || (S.bent = [])).push(o);   // (for the snow it sheds: slalompaper.js lifeStep)
    const hit = hitOf('sapling', m, sev, 'bend', { size: b.size });
    hit.style = style;
    ev.push({ bend: o, hit, wobble: sev > 0.25 });
    return null;
  }
  const sev = severity(S, m, (STUFF[what] || STUFF.tree).hard, o.x, o.y);
  if (what === 'tree' || what === 'birch') o.shook = S.time;   // (it shakes, snow drops off it)
  if (sev >= IMPACT.fall) return fallFrom(S, m, sev, what, o.x, o.y, ev, { size: r ? clamp(r / 3, 0, 1) : 1 });
  const outcome = sev < IMPACT.glance ? 'glance' : sev < IMPACT.stumble ? 'wobble' : 'stumble';
  S.speed *= 1 - clamp(IMPACT.loss * sev + 0.02, 0, 0.7);
  // thrown off it, across the hill (off a log: a hop, and on)
  if (what !== 'log') S.vx += m.nx * (m.vn * IMPACT.push + 6 * (1 - m.square));
  const style = stagger(S, m, sev, what, o.x, o.y, outcome === 'glance');
  const hit = hitOf(what, m, sev, outcome, { size: r ? clamp(r / 3, 0, 1) : 1 });
  hit.style = style;
  ev.push({ stumble: o, hit, ...(outcome !== 'glance' ? { wobble: true } : {}) });
  return null;
}

// ---------- going down ----------

// Down, in the way the hit makes: { fall: true, how, spin, slide, up, gear, dx, hit }.
export function fallFrom(S, m, sev, what, x, y, ev, extra = {}) {
  const k = dice(S, x, y, 5), v = m.v;
  let how;
  // (square on and slow: knocked back; square on and fast: pitched over, and over and over if
  // very fast; at an angle: spun or on her side; skimming past: the edge caught, on her side)
  const r = v / IMPACT.vref;
  if (what === 'pole') how = 'side';
  else if (m.square > 0.72 && r < 0.72) how = k < 0.55 ? 'bounce' : 'sit';
  else if (m.square > 0.55) how = (r > 1.2 || sev > 1.25) && k < 0.5 ? 'tumble' : k < 0.42 ? 'face' : k < 0.6 ? 'spin' : k < 0.77 ? 'side' : k < 0.9 ? 'bounce' : 'sit';
  else if (m.square > 0.3) how = k < 0.5 ? 'spin' : k < 0.85 ? 'side' : r > 1.15 ? 'tumble' : 'face';
  else how = k < 0.6 ? 'side' : 'spin';
  if (!IMPACT.vary && how === 'spin') how = 'side';
  const F = FALLS[how];
  // out of her skis: the faster and harder, the likelier (a tumble always, a bounce never)
  const pop = how === 'tumble' ? 2 : how === 'bounce' || how === 'sit' ? 0 : r > 0.8 ? (dice(S, x, y, 6) < (r - 0.8) / 0.6 ? (dice(S, x, y, 7) < 0.4 ? 2 : 1) : 0) : 0;
  const gear = [];
  for (let i = 0; i < pop; i++) gear.push({ what: 'ski', at: 0.2 + 0.5 * dice(S, x, y, 8 + i), off: (dice(S, x, y, 10 + i) - 0.5) * 5, a: dice(S, x, y, 12 + i) * 3.1 });
  if (how === 'tumble' || (pop && dice(S, x, y, 14) < 0.5)) for (let i = 0; i < 2; i++) gear.push({ what: 'pole', at: 0.1 + 0.6 * dice(S, x, y, 15 + i), off: (dice(S, x, y, 17 + i) - 0.5) * 6, a: dice(S, x, y, 19 + i) * 3.1 });
  const spin = F.spin * (0.7 + 0.6 * dice(S, x, y, 21)) * (m.side || 1) * Math.PI * 2 * (IMPACT.vary ? 1 : 0.5);
  const hit = hitOf(what, m, sev, 'fall', extra);
  hit.how = how;
  return { fall: true, how, spin, slide: F.slide, up: F.up * (IMPACT.getup === 'varies' ? 1 + 0.25 * gear.filter(q => q.what === 'ski').length : 1), gear, dx: m.nx * Math.min(1, m.square + 0.2) * 0.45, hit, sev };
}

// ---------- the animals ----------

// She has run into a moose or an elk (one of a herd: m its spot, it its herd, i which one), or a
// grizzly (B). Where on it: 'rump', 'flank' (its middle), 'shoulder' or 'head', from along its body.
// What it does: 'flinch' (shies, on its way), 'stagger' (knocked sideways a step or two), 'down'
// (off its feet, a moment, then up and away at a run), then it bolts. Returns as hitThing does.
export function hitAnimal(S, kind, pos, ev, o = {}) {
  const A = STUFF[kind] || STUFF.moose;
  const m = meet(S, pos.x, pos.y, o.vx || 0, o.vy || 0);
  // where on its body: along its length, -1 rump to 1 head (dir: the way it faces across the hill)
  const along = o.dir ? clamp(((S.x - pos.x) * o.dir) / (o.len || 4), -1, 1) : 0;
  const where = along < -0.45 ? 'rump' : along < 0.3 ? 'flank' : along < 0.75 ? 'shoulder' : 'head';
  // a grizzly at her: the hit is its lunge into her, not hers into it
  let sev = severity(S, m, A.hard, pos.x, pos.y);
  if (kind === 'bear') sev = Math.max(sev, (o.lunge || 0.75) * (0.55 + 0.45 * m.square) + (m.square < 0.3 ? 0 : 0.15));
  // what it does: her push (kg x speed into it) against its weight, more where it's easiest to
  // knock off its feet (side on, low), less end on
  let react = 'flinch', knocked = false;
  if (IMPACT.animals.on && kind !== 'bear') {
    // (the change in its speed, m/s, were she to stop dead against it: vref is about 16 m/s)
    const shove = (SKIER_KG * (m.vn / IMPACT.vref) * 16) / (A.mass || 400) * IMPACT.animals.down;
    const place = { rump: 0.75, flank: 1.15, shoulder: 0.9, head: 0.55 }[where];
    const p = shove * place * (0.75 + 0.5 * dice(S, pos.x, pos.y, 22) * IMPACT.vary);
    react = p > 3.2 ? 'down' : p > 1.6 ? 'stagger' : 'flinch';
    knocked = react === 'down';
    // (bowling it over takes most of what she had: she doesn't sail on)
    if (knocked) sev = Math.max(sev, 0.5);
    else if (react === 'stagger') sev = Math.max(sev, 0.2);
  }
  const extra = { size: kind === 'moose' ? 1 : kind === 'elk' ? 0.75 : 0.85, knocked };
  const animal = { kind, react, where, at: S.time, from: Math.sign(S.x - pos.x) || 1, push: [S.vx * 0.15, S.speed * 0.1], sev };
  if (sev >= IMPACT.fall) {
    const f = fallFrom(S, m, sev, kind, pos.x, pos.y, ev, extra);
    f.animal = animal;
    ev.push({ animal: kind, react, where, hit: f.hit });
    return f;
  }
  const outcome = sev < IMPACT.glance ? 'glance' : sev < IMPACT.stumble ? 'wobble' : 'stumble';
  S.speed *= 1 - clamp(IMPACT.loss * sev + 0.04, 0, 0.7);
  S.vx += m.nx * (m.vn * IMPACT.push + 8 * (1 - m.square));
  const style = stagger(S, m, sev, kind, pos.x, pos.y, outcome === 'glance');
  const hit = hitOf(kind, m, sev, outcome, extra);
  hit.style = style;
  ev.push({ animal: kind, react, where, hit, stumble: { x: pos.x, y: pos.y }, ...(outcome !== 'glance' ? { wobble: true } : {}) });
  return { stay: true, animal };
}

// ---------- feeling it ----------

// What a hit feels like, as a short pattern: [{ at (ms), i (0 to 1, how strong), s (0 to 1, how
// sharp) }]. The web plays it as it can: an iPhone ticks once for each step of it strong enough
// (one strength, only while the thumb moves: core/dragtick.js), Android buzzes each for a length
// by its strength. An App Store build would play it as written (Core Haptics).
export function feelOfHit(h) {
  if (!h) return null;
  const f = clamp(h.force, 0, 1);
  switch (h.outcome) {
    case 'bend': return h.size < 0.25 ? [{ at: 0, i: 0.25 + 0.2 * f, s: 0.7 }] : [{ at: 0, i: 0.4 + 0.3 * h.size, s: 0.5 }, { at: 70 + 50 * h.size, i: 0.3 + 0.2 * h.size, s: 0.3 }];
    case 'glance': return [{ at: 0, i: 0.3 + 0.3 * f, s: 0.8 }];
    case 'wobble': return [{ at: 0, i: 0.55 + 0.25 * f, s: 0.6 }, { at: 160, i: 0.3, s: 0.4 }];
    case 'stumble': return [{ at: 0, i: 0.8, s: 0.6 }, { at: 120, i: 0.45, s: 0.4 }, { at: 260, i: 0.35, s: 0.3 }];
    case 'fall': {
      // the hit, the snow, then the slide's rumble thinning out
      const out = [{ at: 0, i: 1, s: 0.5 }, { at: 90, i: 0.75, s: 0.25 }];
      const n = h.how === 'tumble' ? 5 : h.how === 'bounce' || h.how === 'sit' ? 1 : 3;
      for (let k = 0; k < n; k++) out.push({ at: 220 + k * (h.how === 'tumble' ? 140 : 180), i: 0.55 - k * 0.08, s: 0.2 });
      return out;
    }
  }
  return null;
}
