// Slalom: a skier heads down a snowy slope, steered left and right by a thumb, through
// gates of flags and around trees and rocks. The rules come first, with nothing in them
// that touches the screen (so Node can test them); the screen is below.
//
// Three kinds of run:
//   course  twelve set courses, always the same. The clock runs from the first push to the
//           finish; a missed gate adds PENALTY seconds. Best time and a medal per course.
//           Courses 1 to 6 are plain gates, easy to hard. Courses 7 to 11 each bring one
//           new thing (FEATURES), and course 12 has them all.
//   daily   one more course, new each day and the same all day, with a mix of the new things.
//   open    one hill that never ends and gets faster. A missed gate or a fall uses up one
//           of CHANCES; the score is the number of gates made.
//
// Jack asked for a skier on snow "like SkiFree" (2026-12-07). This is that kind of game,
// with its own drawings, hazards and layout. After playing it he asked for more courses
// and more interesting challenges, and picked (2026-12-08): terrain, jumps, new kinds of
// gate, medals and a ghost; twelve courses and one of the day; one new thing per course.

import { el, fmtNum, clamp, randomSeed } from '../core/util.js';
import { store, stats } from '../core/store.js';
import { sound } from '../core/sound.js';
import { haptics } from '../core/haptics.js';
import { realtime, tapToGo } from '../core/realtime.js';
import { drawScene } from './slalomart.js';
import { drawnSize } from './slalompaper.js';
import * as CARD from './slalomcards.js';
import { runMark, trailMap } from './slalommap.js';

// The slope is WIDE units across; distance down the hill is in the same units.
export const WIDE = 100;
export const COURSES = 24;
export const PENALTY = 3;          // seconds a missed gate adds to a course time
export const CHANCES = 3;          // misses and falls an open hill run allows
export const SKIER = 1.6;          // the skier's radius
export const GRACE = 0.6;          // seconds a skier just up keeps to the clear way unsteered
// Touching a flag's pole. Jack's pick (2026-12-11): 'flex', it bends back like a real hinged
// gate and costs up to 4% of your speed (a square hit; a glancing one less); the gate still counts, and touching counts for nothing
// else. The rules also know 'none' (pass through, as before 0.48), 'down' (knocked flat for
// the run) and 'fall' (a spill), which he tried and didn't pick.
// A pole is touched as near as the skier is drawn wide (TUNE.pole; Jack, 2026-12-11: at 0.9
// a pole drawn right through the skier often did nothing). The hint line keeps 3 units from
// every pole. Nearer than TUNE.flap on the side the flag's cloth hangs, the cloth flaps as
// you go by: no cost, only a sign you were close.
export const FLAG_HIT = { mode: 'flex', cost: { down: 0.12 } };
// The poles a skier crossing gate's line at x would touch: [{ x, i }], i 0 the first pole.
export function polesAt(gate, x, near = TUNE.pole) {
  const xs = gate.kind === 'single' ? [gate.pole] : gate.kind === 'closed' ? [gate.x] : [gate, gate.alt, gate.alt2].filter(Boolean).flatMap(a => [a.x - a.w / 2, a.x + a.w / 2]);
  return xs.map((px, i) => ({ x: px, i })).filter(p => Math.abs(p.x - x) < near);
}
const EDGE = 3;                    // how near the sides the skier can go
// How the skier and the flags handle. One object, so a preview can tune it live; the game
// never changes it.
//   follow    how hard the skier heads for the thumb
//   maxv      fastest sideways, units a second
//   carve     how fast a turn builds
//   scrub     share of speed a full turn costs
//   push, brake   gaining and losing speed
//   down      seconds on the snow after a fall
//   pole      how near the skier's middle a pole must be to touch it
//   flap      how near, under a flag's cloth, to make it flap
//   hitCost   share of speed a square hit on a pole costs (a glancing one, less)
//   nudge     how hard a glancing hit pushes the skier off the pole
//   iceCarve, iceFast, deep, bermFast   ice turns poorly and runs fast; deep snow slows;
//   deepCarve how well skis turn in deep snow (1: as on the piste, as through 0.50.0);
//             a banked turn keeps your speed and a little more
export const TUNE = {
  follow: 7, maxv: 70, carve: 300, scrub: 0.22, push: 34, brake: 60, down: 1.1,
  pole: 2.2, flap: 4.4, hitCost: 0.04, nudge: 0.08,
  iceCarve: 0.45, iceFast: 1.16, deep: 0.55, bermFast: 1.06, deepCarve: 0.7,
};
// Through 0.50.0: iceCarve 0.2, iceFast 1.08, deepCarve 1. Ice and deep-snow feel are Jack's picks (2026-12-12).
export const TUNED = { ...TUNE };   // as the game has it
// How the thumb steers. 'move' (as through 0.50.0, at ratio 1.15): the skier moves across the slope as far
// as the thumb moves, times `ratio`, wherever the thumb starts. 'point': the skier heads for
// the spot across the slope under the thumb. 'hold': the thumb's distance from where it went
// down sets how far to the side the skier heads, so holding to one side keeps them going that
// way (`gain`). The screen reads it; the rules don't.
// Jack's pick (2026-12-12): 'move', with 1.4 travel (was 1.15), so crossing the slope takes
// about two thirds of the screen's width rather than 82%.
export const STEER = { mode: 'move', ratio: 1.4, gain: 1.6 };
export const STEERED = { ...STEER };
// What a fall does (Jack's picks, 2026-12-12): the skier slides on as real snow would allow,
// a graze up to 0.8 deep is a stumble, and they stay down, then get up and side-step over.
// A fall still costs only the time it takes.
//   slide    0 to 1: how much of the skier's speed carries on as a slide after the hit (1 is
//            what the snow would really allow); a slide always stops short of the next gate
//   stumble  how deep into a tree or rock a skier can graze it and stay up, losing some speed
//            (0: any touch is a fall)
export const FALL = { slide: 1, stumble: 0.8 };
// How big a tree or rock is to hit: as big as it is drawn, so a big pine is bigger to hit than
// a small one (Jack's pick, 2026-12-12). tower: how near a lift tower's middle counts as hitting it.
export const HIT = { tower: 2 };
const rOf = o => o.kind === 'tower' ? HIT.tower : ((o.kind === 'tree' || o.kind === 'rock' || o.kind === 'birch') && !o.big ? o.r * drawnSize(o.kind, o.x * 3 + o.y) / (o.kind === 'rock' ? 1.075 : 1.05) : o.r);
export { rOf as hitRadius };
const SLIDE_DECEL = 60;            // how hard sliding on snow slows a fallen skier
const STUMBLE_COST = 0.3;          // share of speed a stumble costs
const START = 70;                  // distance to the first gate
const RUNOUT = 45;                 // from the last gate to the finish
const FINALE_POND = 16;            // the Spring finale's runout is this much longer, for its pond
const AIR = 0.6;                   // seconds in the air off a ramp
const LONG_AIR = 0.85;             // and off a long jump's ramp
const TAKEOFF = 0.95;               // with flights by speed: a good skier's takeoff speed against the top, where zones are set for
export const BONUS = 0.3;          // seconds off for landing a long jump in its zone
export const BANK = { ride: 6 };               // how far wide of its line the hint rides a bank
const BERM_CARRY = 0.9;              // seconds a bank's extra speed takes to fade (to about a third)
// Moguls (Jack's picks, 2026-12-12, four rounds): a field of single mounds, staggered like real
// moguls, with troughs between them both ways: the gaps are where you turn, and the hint line
// and its yardstick bend through them. size: how far apart mounds are, in hill units (the
// skier's skis are about 10 long). turn: how well you can turn on top of a bump (in a trough,
// fully). push: how hard a mound's side shoves you sideways, down its slope. jolt: how much
// speed riding up a mound's face costs. Both are nothing in the troughs.
// flow: passing mound after mound cleanly in the troughs builds speed, as real skiers pump
//   through bumps; this is how much faster than flat snow a full flow (5 clean rows) is.
//   Riding up a face, a fall or a missed gate ends it. S.flow counts the clean rows.
// offline: every so many gates inside a field sit right on a mound, not in a trough, so you
//   either ride over it (slower) or swing to the gate's edge (longer). Only where a gate
//   falls inside a field: the Mogul field course's long field.
// wobble: hitting a face square on at full speed costs this share of speed in a short
//   wobble. Never a fall; glancing hits do nothing.
// build: a field's mounds grow down it, from this much smaller at its top to full size at
//   its bottom, so you ease in.
export const MOGULS = { size: 14, turn: 0.35, push: 400, jolt: 18, flow: 0.12, offline: 3, wobble: 0.12, build: 0.5 };
export const setMoguls = o => Object.assign(MOGULS, o);
// Banked turns (Jack's picks, 2026-12-12): a curved wall of snow whose low edge is where the
// line through the gate turns, so riding a little wide puts you on it, and the hint line rides
// its low side. bank: how hard the wall turns you back toward the inside, the higher up it you
// are. sling: speed gained riding high, as the wall turns your speed instead of scrubbing it.
export const BERM = { bank: 60, sling: 0.3 };
export const setBerm = o => Object.assign(BERM, o);
// Banks you need, with a band to ride (Jack, 2026-12-13: "banked turns don't really provide much
// challenge"; his picks). gap: the gate after a bank comes this much sooner, swing: and this much
// further back across, so the turn is a hairpin that only the bank's wall can turn you round in
// time. band: below this height up the wall it does nothing (no push, no carry: you're just
// turning on flat snow). lip: above this height you ride over the top, lose speed and stumble
// (0 = never). The band to ride is packed smooth and grey-blue by the skiers before you
// (slalomart.js). bend: how far the wall's inner edge bends out toward the apex.
// A gap below 1 makes the hint line fall on the gully; a swing past 1.15 breaks it on course 18.
export const BANKS = { gap: 1, swing: 1.15, band: 0.25, lip: 0.8, bend: 0 };
export const setBanks = o => Object.assign(BANKS, o);
// Jumps and landing zones (Jack's picks, 2026-12-12 to 12-14). As off a real kicker, the faster
// you hit the ramp the longer you fly (the distance grows with speed squared). In the air the
// skier flies higher (drawn), lands in a puff of snow, the zone is dye lines across the landing
// slope (slalomart.js). A thumb moved in the air counts for nothing ("no steering in the air");
// you steer again once you're down, from where the thumb is then, and a still thumb lands you
// going straight on. knuckle: on a long jump, landing short of the zone (on the flat before the
// landing slope) or past it costs speed, this share short and half of it long. runin: how far
// below the gate a long jump's ramp stands. rise: how high the skier flies, drawn.
export const JUMPS = { knuckle: 0.12, runin: 24, rise: 3 };
// Angled kickers (Jack, 2026-12-14: "user can simply just line it up straight on each ramp and land
// perfectly; there should be some more challenging jumps that require lining up and jumping off
// ramp at various angles"). From Black on (a course as hard as the end of Green and up), a long
// jump's ramp may be set turned up to `most` degrees (never under `least`), and its zone lies off
// that way, where you land if you fly the way it points. In the air you keep the line you took
// off on, so the skill is meeting the lip at its angle. Big Air goes straight, one way, the other
// way, in turn; elsewhere about one in `straight` stays straight. A ramp is turned at least `off`
// and at most `turn` (as tangents) from the way the line comes into the gate above it, so you
// always set its angle in that gate, and never need a hairpin to. 0 most: every ramp straight.
export const ANGLED = { most: 25, least: 12, straight: 4, from: 1, off: 0.15, turn: 0.4 };
export const setAngled = o => Object.assign(ANGLED, o);
// where (x, y) is against a zone: across it (u) and along the flight (v), each 1 at its edge;
// a turned ramp's zone turns with it
const zoneUV = (z, x, y) => {
  const dx = x - z.x, dy = y - z.y, t = z.tan || 0, c = 1 / Math.hypot(1, t);
  return { u: (dx - dy * t) * c / z.rx, v: (dy + dx * t) * c / z.ry };
};
// a log lying across a turned ramp's line: struck along its length, turned with it
const logHit = (o, S) => { const dx = S.x - o.x, dy = S.y - o.y, c = 1 / Math.hypot(1, o.tan); return Math.abs((dy + dx * o.tan) * c) < 1 + SKIER && Math.abs((dx - dy * o.tan) * c) < o.half + SKIER / 2; };
const inZoneAt = (z, x, y) => { const q = zoneUV(z, x, y); return q.u * q.u + q.v * q.v <= 1; };
// How a long jump's landing shows (Jack's picks, 2026-12-13: "successful or unsuccessful landing
// within zone is not clear"): the zone's dye lines flash gold when you land in it, and stay gold
// (a zone missed stays grey); a "−0.3 s" chip pops up where you touched down in the zone, "Short",
// "Long" or "Wide" where you missed it; a miss leaves a hard landing's gouge in the snow. The zone
// lies straight below its ramp, where a straight jump at full speed lands; the gate after a jump
// swings less, as on a real kicker line; slower lands short, sideways lands wide.
// size: how big the zones are (smaller asks for a straighter, faster takeoff).
export const LANDED = { size: 0.8 };
export const setLanded = o => Object.assign(LANDED, o);
// how a landing went against its zone: in, short, long, or wide (more off to the side than
// along: only with zones straight below the ramp, where wide is its own mistake)
const landHow = (z, S, inZone) => { const q = zoneUV(z, S.x, S.y); return inZone ? 'in'
  : Math.abs(q.u) > Math.abs(q.v) ? 'wide'
  : q.v < 0 ? 'short' : 'long'; };
// Ice (Jack, 2026-12-13: "ice doesn't really provide much challenge"; measured: the frozen lake
// cost late thumbs nothing, its gates swing only half as far). grip: how well the edges turn you
// on it (1 as before: TUNE.iceCarve). drift: real ice is slippery, not sluggish. When the
// skis turn, the body keeps sliding the old way, this share of the change, and dies away over
// hold seconds (off the ice the edges bite and it dies at once). scrape: speed lost sliding
// sideways (per unit of slide per second, as a share). turns: how far the lake's gates swing
// (1 = as on snow). On the lake the ice glares, with scrape marks where you slid (slalomart.js).
// skid: asking the skis for a sharper turn than the ice will hold (the thumb this far ahead of
// where the skis are going, in sideways speed) skids them: they slide out wide the way you were
// going (slide, in units per second, dying over hold), and the scrape takes loss of your speed.
// Start turns early and gently and they hold. (0 = never.)
export const ICE = { grip: 1, drift: 0.15, hold: 0.4, scrape: 0, skid: 0, slide: 9, loss: 0.12, turns: 1.4 };   // Jack's picks, 2026-12-13
export const setIce = o => Object.assign(ICE, o);
// Patches of ice and moguls (Jack, 2026-12-14: "small mogul and ice patches don't really seem to
// offer a challenge"; the hint line crossed most in under a second). size: times as big as
// through 0.4.0; at: where between the two gates they sit (null: 0.42 ice, 0.5 moguls, as then);
// swing: the gate after one sits this far across (times the hill's swing, from the middle of the
// way: 1 is the widest an ordinary gate swings; null as then), so the turn into it is made on
// the patch. from: only on courses this hard and up (1: Black on; Green and Blue keep theirs).
// The Mogul Field and Frozen Lake keep their own.
export const PATCH = { size: 1.5, at: 0.5, swing: 1, from: 1 };
export const setPatch = o => Object.assign(PATCH, o);
// how the hint line skis slippery ice: looking further ahead, and steering against the slide
export const ICE_AIM = { look: 0.16, counter: 1 };
const iceAt = (S, y) => (S.patches || []).some(p => p.kind === 'ice' && Math.abs(p.y - y) < p.ry && inPatch(p, S.x, y));
export const setJumps = o => Object.assign(JUMPS, o);
// Forks (Jack's picks, 2026-12-12): every way from each opening of the last gate to each opening
// of this one is kept clear of trees; a narrow island of trees and a rock above the gate parts
// the ways, so the split reads from further up, with a trail sign at its top (black diamond the
// narrow way, blue square the middle, green circle the wide; slalomart.js); narrow, middle, wide
// from the middle of the hill outward, so the narrow way is the short one. He found the narrow
// way "too easy": narrow is its width against an ordinary fork's, and its approach is packed
// to ice.
export const FORKS = { narrow: 0.85 };
export const setForks = o => Object.assign(FORKS, o);
// Tree chutes (Jack's picks, 2026-12-12): a lane through a wood. The inside row stands back a
// little, unevenly, with a second row of trees and birches behind it; the lane's own packed snow
// and old tracks are drawn down it (slalomart.js).
// Chutes that close in (Jack, 2026-12-14: "tree chutes often don't narrow enough to be a
// challenge"; they stayed 15 to 21 units between trunks all the way down). exit: units between the
// trunks at the bottom, as hard as the end of Green and up (a chute before then closes `soft` of
// the way); from: how far down (0 top, 1 bottom) it starts closing. bow: from Black on, the lane
// bends this far off the straight way and back, a dogleg to follow (0 straight). 0 exit: no closing.
export const CHUTE = { exit: 8, from: 0.3, soft: 0.4, bow: 6 };
export const setChute = o => Object.assign(CHUTE, o);
// Cornices (Jack's picks, 2026-12-12): the faster you go over, the further you fly, as off a
// jump, and wind lays deep snow under the lip, where flyers land. size: how big the drop is,
// drawn and flown.
export const CORNICE = { size: 1.3 };
export const setCornice = o => Object.assign(CORNICE, o);
// Blind crests, how they ski (the look is CREST in slalomcrest.js; Jack's picks, 2026-12-12 and
// 12-14). light: over the top the skis go light and barely turn, by how fast you go. hop: real
// air off the top, from `from` of the hill's speed up, longer the faster, hop seconds at full
// speed (to 1.3 times that over it). place: how far from the last gate to the next the top is
// (later = less time once you see the gate). A rock lies where a fast run that barely turned off
// the top comes down (2.5 the arrow's way of straight down, and kept 7.5 off the line through the
// gates), so go the arrow's way before the top.
export const CRESTS = { light: 0.6, hop: 0.45, place: 0.4, from: 0.6 };
export const setCrests = o => Object.assign(CRESTS, o);
// Ridges. half: half the lane's width. taper: the lane narrows along its length by this share.
// bow: the lane bends, out this far at its middle (0 = straight). edge: a band this wide inside
// each edge where the snow crumbles and slows you, a warning before the drop (0 = none).
export const RIDGES = { half: 4.5, taper: 0.3, bow: 0, edge: 1.2 };   // Jack's picks, 2026-12-12
export const setRidges = o => Object.assign(RIDGES, o);
// Where a ridge's lane is at hill distance y: its middle x and half width there.
export function ridgeAt(r, y) {
  const u = Math.min(1, Math.max(0, (y - r.y0) / ((r.y1 - r.y0) || 1)));
  return { x: r.x0 + (r.x1 - r.x0) * u + (r.bow || 0) * Math.sin(Math.PI * u) ** 2, half: r.half * (1 - (r.taper || 0) * u), u };
}
const hash01 = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// How high up a bank (x, y) is: 0 at its low inside edge, 1 at the lip.
// shape 'wedge' (as through 0.56.0): the same height reached further out toward the bank's ends,
// so its contours bent the wrong way, opening away from the turn. 'turn' (Jack, 2026-12-13: "the
// band and old ride lines appear to be opposite of what it should be"): contours run round the
// turn like the lip, furthest out at the apex and coming in toward the ends, where the wall tapers.
export function bankAt(p, x, y) {
  const v = (y - p.y) / p.ry, along = 1 - v * v;
  if (along <= 0) return 0;
  // between an inner arc and the lip, both furthest out at the apex
  const E = p.rx * Math.sqrt(along), z = -2 + BANKS.bend * E;
  return clamp(((x - p.x) * p.side - z) / (E - z || 1), 0, 1) * Math.min(1, along * 3);
}
// How high the snow is at (x, y) inside a mogul patch: 0 in a trough, 1 on top of a bump.
export function bumpAt(x, y) {
  const B = MOGULS.size;
  const R = 0.62 * B, k0 = Math.floor(y / B);
  let h = 0;
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const cy = k * B + B / 2, off = ((k % 2) + 2) % 2 ? B / 2 : 0, i = Math.round((x - WIDE / 2 - off) / B);
    for (let j = i - 1; j <= i + 1; j++) {
      const d = Math.hypot(x - (WIDE / 2 + off + j * B), y - cy);
      if (d < R) h = Math.max(h, 0.5 + 0.5 * Math.cos(Math.PI * d / R));
    }
  }
  return h;
}
// How big a field's mounds are at (x, y): 1 at full size; smaller near the top with build.
export function buildAt(S, x, y) {
  if (!MOGULS.build || !S.patches) return 1;
  const p = S.patches.find(q => q.kind === 'moguls' && inPatch(q, x, y));
  if (!p) return 1;
  return 1 - MOGULS.build * (1 - clamp((y - (p.y - p.ry)) / (2 * p.ry), 0, 1));
}
// The snow's height on moguls for this run: the mound shape times how big they are there.
export const heightAt = (S, x, y) => bumpAt(x, y) * buildAt(S, x, y);

// The new things, in the order the courses teach them: what each is called and the one
// line that says how to take it.
export const FEATURES = {
  single: { name: 'single flags', how: 'A gate with only one flag. Pass it on the side the flag points to.' },
  deep: { name: 'deep snow', how: 'It slows you down. Go around it when you can.' },
  ice: { name: 'ice', how: 'It’s fast, and your skis slide wide after every turn. Start each turn early.' },
  tight: { name: 'tight pairs', how: 'Two narrow gates close together. Set up for both at once.' },
  jump: { name: 'jumps', how: 'Hit the ramp to clear the log. You can’t steer in the air.' },
  moguls: { name: 'moguls', how: 'Bumps lift you, so you can only steer in the dips between them. Turn early.' },
  flush: { name: 'hairpins', how: 'Sideways gates: both flags stand one above the other. Cross between them from one side to the other, weaving down the line.' },
  fork: { name: 'forks', how: 'Trees split a gate in two. The narrow side is the short way; the wide side is easier but longer.' },
  crest: { name: 'blind crests', how: 'You can’t see over a crest until you’re on it. The sign on top points to the next gate. Fast over the top, you fly: go the arrow’s way before the top, because a rock waits where a straight line lands.' },
  berm: { name: 'banked turns', how: 'Ride high on the banked snow round the turn and you come out faster.' },
  chute: { name: 'tree chutes', how: 'A lane through the trees that closes in as it goes, and from Black on bends. Stay in the middle.' },
  landing: { name: 'landing zones', how: 'Long jumps. Keep your speed up to the ramp and land in the marked zone to take 0.3 seconds off your time. From Black on, some ramps are angled: ski off the lip the way it points, because that’s the way you fly.' },
  cornice: { name: 'cornices', how: 'A lip of snow over a drop, with no ramp. Wherever you cross it, you fly, so line up before the edge.' },
  ridge: { name: 'ridges', how: 'A raised lane with drops on both sides, narrowing as it goes. Crumbling snow warns you near the edge. Leave the lane and you fall.' },
  delay: { name: 'gates far across', how: 'Some gates sit far across the hill. Start the turn early and make one big round arc.' },
  wall: { name: 'the wall', how: 'A steep drop: you speed up fast and its gates sit far across. Start each turn early and make it round.' },
  pond: { name: 'meltwater ponds', how: 'Spring meltwater pools across the hill. Set your line before the water, then hold your thumb still and you skim across. Turn on the water, or come in slow, and you sink and wade out.' },
  slush: { name: 'slush', how: 'Soft wet spring snow. It slows you, and a sharp, jerky turn makes it grab your skis: you lurch and lose speed, or fall. Turn early, smooth and round.' },
  flat: { name: 'flats', how: 'A nearly level stretch: you slow down until you stop. Skate across it: flick your thumb a little one way, then the other, again and again. Each flick pushes you on.' },
  camber: { name: 'sidehills', how: 'The slope tilts away from the turn, so your skis slide out toward the outside. Come in high, start the turn early, and steer against the slide.' },
  gust: { name: 'squalls', how: 'Gusts of wind blow across the hill. Blowing snow streams sideways just before each one. Steer into the wind, or it pushes you off your line.' },
  bridge: { name: 'snow bridges', how: 'A creek crosses the hill. Cross it on a snow bridge: the narrow one is on the line, a wider one is off to the side. Miss and you drop into the creek.' },
};
// Each course's own idea (Jack said yes to all 24, 2026-12-11): what it is called and the
// line that says how to ski it. Names are trail names (Jack, 2026-12-14: "1a 2a 3b 4a 5b"):
// the name always shows in place of a number, a time sits beside it, and the how line shows
// only on the start card. Seven of them (1 to 6 and 9) change a course that was
// already there, so their ghosts start over (GHOST_V).
export const SIGS = {
  open: { name: 'Wide Open', how: 'The widest gates on the hill. Look ahead and enjoy the speed.' },
  birch: { name: 'Birch Glade', how: 'Gates among thin birches. They stand close, but never on the line.' },
  rhythm: { name: 'Metronome', how: 'Every gate the same distance and the same swing. Find a steady left, right.' },
  lift: { name: 'Lift Line', how: 'Chairlift towers stand down the middle. Swing round them.' },
  giant: { name: 'Giant Slalom', how: 'Fewer gates, far apart, and more speed. Make long, round turns.' },
  narrowing: { name: 'The Funnel', how: 'Each gate is a little narrower than the last.' },
  single: { name: 'Flag Alley', how: FEATURES.single.how },
  deep: { name: 'Powder Bowl', how: FEATURES.deep.how },
  lake: { name: 'Frozen Lake', how: 'One long crossing of ice, with gates on it. Your skis slide wide, so turn early.' },
  tight: { name: 'Twin Pines', how: FEATURES.tight.how },
  jump: { name: 'Log Hop', how: FEATURES.jump.how },
  dawn: { name: 'First Light', how: 'Everything from Green and Blue, in the first light.' },
  field: { name: 'Mogul Field', how: 'One long field of bumps with gates inside. Turn in the dips.' },
  alley: { name: 'Hairpin Alley', how: 'Sideways gates stacked straight down, again and again. Weave across between each pair of flags.' },
  fork3: { name: 'The Forks', how: 'Narrow, middle or wide. The narrow way is quickest.' },
  rollers: { name: 'Roller Coaster', how: 'Crest after crest, each hiding the next two gates. Trust the arrows.' },
  gully: { name: 'The Gully', how: 'Banked snow round every turn. Ride it high and keep your speed.' },
  cornice: { name: 'The Cornice', how: 'A lip of snow over a drop: you fly off it wherever you cross. At dusk.' },
  narrows: { name: 'The Narrows', how: 'Tree chutes that close in as you go.' },
  kickers: { name: 'Big Air', how: 'Long jumps one after another, and each landing zone is smaller.' },
  lamp: { name: 'Moonless', how: 'Night with no lanterns. Only your lamp lights the gates.' },
  ridge: { name: 'The Ridge', how: 'Raised lanes with drops on both sides. Leave one and you fall.' },
  superg: { name: 'Super-G', how: 'Big gates at top speed, with rollers, banks, ice and long jumps between them.' },
  summit: { name: 'The Summit', how: 'Everything, leg by leg, as dusk turns to night.' },
  delay: { name: 'Long Way Round', how: FEATURES.delay.how },
  bridge: { name: 'Creek Crossing', how: FEATURES.bridge.how },
  camber: { name: 'Sidehill', how: FEATURES.camber.how },
  wall: { name: 'The Wall', how: FEATURES.wall.how },
  flat: { name: 'Skate Meadow', how: FEATURES.flat.how },
  slush: { name: 'Mashed Potatoes', how: FEATURES.slush.how },
  pond: { name: 'Pond Skim', how: FEATURES.pond.how },
  gust: { name: 'Squall', how: 'Gusts sweep across an open ridge. Watch the blowing snow, and aim into the wind.' },
};
export const GHOST_V = { 1: 2, 2: 2, 3: 2, 4: 3, 5: 2, 6: 2, 9: 2, 11: 2, 12: 2, 13: 2, 15: 3, 16: 2, 17: 2, 18: 6, 19: 3, 20: 3, 21: 4, 22: 3, 23: 4, 24: 8 };   // 17-24: banks moved onto the line; 15, 18, 19, 24: forks and chutes relaid; 11, 12, 20, 23, 24: jumps fly by speed, long ramps moved; 18, 24: cornices; 16, 18, 21, 23, 24: a rock over each crest; 22, 24: ridges narrow; 2026-12-14 (challenge): 15, 18, 19, 20, 21, 22, 24 relaid by real crest air, turned kickers, closing chutes, bigger patches
// The four runs, six courses each. Jack's pick (2026-12-11): a run opens when every course
// of the run before has been finished. Today's twelve are Green and Blue.
export const RUNS = ['Green', 'Blue', 'Black', 'Double black'];
export const runOf = course => (course <= 24 ? Math.floor((course - 1) / 6) : RUNS.length + Math.max(0, AREAS.findIndex(a => a.courses.includes(course))));
// Every course: how hard (t; above 1 is harder than the end of Green), how many gates, what
// is on them, its own idea (sig), and any dials: fast (extra speed), wide (gate-width
// factor), p (share of gates with a new thing), dyx and swingx (gap and swing factors),
// gold (seconds over par that still win gold). Black and Double black use Jack's dials
// (2026-12-11) and climb a step each course.
const BLACK = { fast: 4, wide: 0.88, p: 0.65, gold: 0.8 }, DOUBLE = { fast: 7, wide: 0.8, p: 0.75, gold: 0.6 };
const SPECS = {
  1: { t: 0, gates: 16, feat: [], sig: 'open', wide: 1.25 },
  2: { t: 0.2, gates: 18, feat: [], sig: 'birch' },
  3: { t: 0.4, gates: 20, feat: [], sig: 'rhythm' },
  4: { t: 0.6, gates: 22, feat: [], sig: 'lift', swingx: 1.45 },
  5: { t: 0.8, gates: 14, feat: [], sig: 'giant', dyx: 1.6, wide: 1.15, fast: 6 },
  6: { t: 1, gates: 26, feat: [], sig: 'narrowing' },
  7: { t: 0.35, gates: 20, feat: ['single'], sig: 'single' },
  8: { t: 0.45, gates: 20, feat: ['deep'], sig: 'deep' },
  9: { t: 0.5, gates: 22, feat: [], sig: 'lake' },
  10: { t: 0.65, gates: 22, feat: ['tight'], sig: 'tight' },
  11: { t: 0.55, gates: 22, feat: ['jump'], sig: 'jump' },
  12: { t: 0.9, gates: 28, feat: ['single', 'deep', 'ice', 'tight', 'jump'], sig: 'dawn', light: 'dawn' },
  13: { ...BLACK, t: 1, gates: 22, feat: [], sig: 'field' },
  14: { ...BLACK, t: 1.04, gates: 34, feat: ['flush'], sig: 'alley' },
  15: { ...BLACK, t: 1.08, gates: 22, feat: ['fork'], sig: 'fork3' },
  16: { ...BLACK, t: 1.12, gates: 22, feat: ['crest'], sig: 'rollers' },
  17: { ...BLACK, t: 1.16, gates: 24, feat: ['berm'], sig: 'gully', p: 1 },
  18: { ...BLACK, t: 1.2, gates: 26, feat: ['cornice', 'moguls', 'flush', 'fork', 'crest', 'berm'], sig: 'cornice', light: 'dusk', mix: true },
  19: { ...DOUBLE, t: 1.15, gates: 24, feat: ['chute'], sig: 'narrows' },
  20: { ...DOUBLE, t: 1.19, gates: 24, feat: ['landing'], sig: 'kickers' },
  21: { ...DOUBLE, t: 1.23, gates: 24, feat: ['single', 'tight', 'crest', 'berm'], sig: 'lamp', light: 'night', mix: true },
  22: { ...DOUBLE, t: 1.27, gates: 24, feat: ['ridge'], sig: 'ridge' },
  // 23 and 24: Jack (2026-12-11) found them flat, so 23 has terrain between its big gates and
  // 24 runs in legs from dusk into night.
  23: { ...DOUBLE, t: 1.31, gates: 18, feat: ['ice', 'crest', 'landing', 'berm'], sig: 'superg', dyx: 1.7, fast: 12, wide: 0.75, p: 0.85, mix: true },
  24: { ...DOUBLE, t: 1.35, gates: 32, feat: Object.keys(FEATURES).filter(f => !['delay', 'bridge', 'camber', 'wall', 'flat', 'slush', 'pond', 'gust'].includes(f)), sig: 'summit', light: 'nightfall', mix: true, p: 0.85 },
};
// Side areas (Jack, 2026-12-12): Backcountry and Spring, each opening once Blue is finished,
// each course bringing one new thing.
SPECS[25] = { t: 0.7, gates: 21, feat: ['delay'], sig: 'delay' };
SPECS[26] = { t: 0.75, gates: 20, feat: ['bridge'], sig: 'bridge', p: 0.6 };
SPECS[27] = { t: 0.8, gates: 22, feat: ['camber'], sig: 'camber', p: 0.6 };
SPECS[28] = { t: 0.85, gates: 22, feat: ['wall'], sig: 'wall', p: 0.6 };
SPECS[29] = { t: 0.8, gates: 22, feat: ['flat'], sig: 'flat', p: 0.6 };
SPECS[30] = { t: 0.85, gates: 22, feat: ['slush'], sig: 'slush', p: 0.6 };
SPECS[31] = { t: 0.9, gates: 22, feat: ['pond'], sig: 'pond', p: 0.6 };
SPECS[32] = { t: 0.85, gates: 22, feat: ['gust'], sig: 'gust', p: 0.6 };   // Backcountry: squalls (Jack, 2026-12-13: this one course only)
const AREA_COURSES = [[25, 26, 27, 28, 32], [29, 30, 31]];
export const AREAS = [{ name: 'Backcountry', courses: AREA_COURSES[0] }, { name: 'Spring', courses: AREA_COURSES[1] }];
// things that stay on their own course: never on the Open hill or Today's course
const OWN_ONLY = ['gust'];
const thingsNow = () => Object.keys(FEATURES).filter(f => !OWN_ONLY.includes(f));
export const lastCourse = () => Math.max(COURSES, ...AREAS.flatMap(a => a.courses));
export const allRuns = () => [...RUNS, ...AREAS.map(a => a.name)];
export const coursesOf = r => (r < RUNS.length ? Array.from({ length: 6 }, (_, i) => r * 6 + i + 1) : (AREAS[r - RUNS.length] || { courses: [] }).courses);
// Delay gates: how far across (times the usual swing) and how much further down (times the gap).
export const DELAY = { across: 1.8, gap: 1.15 };
// Snow bridges (course 26): a creek across the whole slope between two gates, crossed on bridges;
// they come on the Open hill and Today's course too (Jack's picks, 2026-12-12, with wands).
// count: 1 (one bridge, on the line), 2 (and a wide one off to one side) or 3 (one each side).
// narrow: half the width of the bridge on the line. wide: half the width of the others.
// off: how far across from the line the others stand. soft: the bridge on the line is packed
// by everyone who skis it; the others are soft, untracked snow that takes this share of your
// speed as you cross. Miss them all and you drop into the creek bed and climb out the far bank:
// a fall.
export const BRIDGE = { count: 2, narrow: 2, wide: 4.5, off: 16, soft: 0.4 };
export const setBridge = o => Object.assign(BRIDGE, o);
// Off-camber turns (course 27): round a gate the slope tilts away toward the outside of the
// turn, so the skis slide out that way; they come on the Open hill and Today's course too
// (Jack's picks, 2026-12-12). slip: how fast the skis slide out at full speed (units a
// second). grip: how well the skis turn on the tilt (1 = as on the flat). size: how big the
// tilted patch is (round the gate). width: the gate on the tilt is this much of the usual
// width. A skier who doesn't steer against the slide ends up slip / TUNE.follow units further
// out, and more once slip passes what the skis can hold.
export const CAMBER = { slip: 50, grip: 0.6, size: 1, width: 0.75 };
export const setCamber = o => Object.assign(CAMBER, o);
// The wall (course 28): a steep pitch across the whole slope, from one gate to the next (two
// or more walls in a row make one long one); walls come on the Open hill and Today's course too
// (Jack's picks, 2026-12-12, round 2). steep: how much faster you run on it (top speed and
// how fast you gain it). scrub: how much speed a sideways skid sheds on it (0.22 is the
// usual; higher lets you check your speed by skidding a turn). swing: gates on a wall sit
// this much further across (times the usual swing), as setters turn a wall to check speed.
// width: gates on a wall are this much narrower (1 = as usual). gap: and this much closer
// together down the hill (1 = as usual), so they come at you quicker still.
// It is drawn as a shadowed face under a cut-paper step, hachured down the fall line, a bright
// runout at its foot. wind: streaks rushing past the skier on a wall, the faster the more (0 = none).
export const WALL = { steep: 1.6, scrub: 0.5, swing: 1.4, width: 0.9, gap: 1, wind: 1 };
export const setWall = o => Object.assign(WALL, o);
export const onWall = (S, y = S.y) => (S.walls || []).some(w => y >= w.y0 && y < w.y1);
// Flats (course 29, the first in Spring): a nearly level stretch from one gate to the next
// (flats back to back make one long one); flats come on the Open hill and Today's course too
// (Jack's picks, 2026-12-13, round 2). slow: the speed a flat lets you keep, as a share of the hill's
// (straight running; turning lowers it further by scrub). bleed: how fast you lose speed
// down to that, per second (the hill's own brake is 60, so a flat lets you glide). scrub:
// how much a sideways skid lowers it (the hill's is 0.22). line: gates on a flat swing only
// this much of the usual, nearly in a line, so the straight running line is the fast one.
// It is drawn in warm low sun, wide level lines, the break of the slope above it.
// Skating: on a flat, a quick flick of the thumb to one side and then the other skates: each
// flick (flick units of thumb in under 0.22 s, the other way from the last, at most one every
// 0.3 s) adds kick to your speed, up to cap of the hill's speed. The hint line skates too.
// (Round 1 kept half your speed, so gliding finished fine; Jack: skating must be needed to
// finish at all.) So now slow 0: a flat stops you dead. bleed: steady friction, per second;
// drag: more slowing the faster you go (share of speed per second). When you're slowing on a
// flat, arrows either side of the skier pulse left, right, to show the skating flick.
export const FLATS = { slow: 0, bleed: 6, drag: 0.15, scrub: 0.6, line: 0.35, kick: 7, cap: 0.85, flick: 3.5 };
export const setFlats = o => Object.assign(FLATS, o);
export const onFlat = (S, y = S.y) => (S.flats || []).some(w => y >= w.y0 && y < w.y1);
// Slush (course 30, Spring): soft wet afternoon snow from one gate to the next (back to back,
// one long stretch); slush comes on the Open hill and Today's course too (Jack's picks,
// 2026-12-13, round 2). drag: the top speed slush lets you keep; push: how fast you get speed back in it (a
// share of the hill's). grab: how hard a yank of the thumb (how fast the sideways speed it asks
// for changes, per tenth of a second, smoothed) the slush takes before it grabs your skis: you
// lurch and lose loss of your speed. fall: a yank this many times past grab throws you down,
// and so does a second grab within again seconds of the last. Slush heaps up at the ski tips as
// a yank nears a grab, so you can see it coming (slalomart.js: heaped wet snow, clumps, shine).
// swing: gates in slush sit this much further across, so you must turn. The hint line eases
// across in slush (SLUSH_AIM).
export const SLUSH = { drag: 0.85, push: 0.35, grab: 40, fall: 1.2, again: 1.2, loss: 0.35, swing: 1.1 };
export const setSlush = o => Object.assign(SLUSH, o);
const SLUSH_CALM = 0.8;
const SLUSH_FLOW = 1;    // seconds of smooth skiing in slush before the tracks glow   // seconds after getting up (past the grace) before slush can grab
export const SLUSH_AIM = { look: 0.35, lean: 0.3, tau: 0.15 };
export const onSlush = (S, y = S.y) => (S.slush || []).some(w => y >= w.y0 && y < w.y1);
// Pond skim (course 31, the Spring finale): a pool of meltwater across the whole hill between
// two gates; ponds come on the Open hill and Today's course too (Jack's picks, 2026-12-13).
// len: how much of the way from one gate to the next is water. On the water nothing pushes you
// on: you lose drag of speed a second, and more while you turn, edge times how hard (how fast
// your sideways speed changes, units a second each second, smoothed). Below sink you go in: down
// in the water and you wade out to the far bank, wade seconds more than a fall. line: the gate
// past a pond swings only this much of the usual, so you can set a straight line across it
// before the water. Course 31 ends with a long pond in the runout, ahead of the finish. The
// water is drawn blue and rippled, with a bright rim of wet snow, and a fan of spray off the
// skis while you skim, shrinking as you slow; the skis dip as you near sinking.
// help: after you sink, the ponds ahead show a lane of floats on the straight line across (and
// the game says what to do and shows the hint line), until you've skimmed help ponds clean
// (Jack, 2026-12-13: tricky is fine, but someone who struggles must see what's needed).
export const POND = { len: 0.55, drag: 30, edge: 0.4, sink: 28, wade: 1.2, line: 0.25, help: 2 };
// Squalls (course 32, Backcountry; Jack 2026-12-13: gusts that push you, on one course, the same
// every run). A gust is a band of wind across the hill on the way into a gate: it builds, peaks and
// dies away as you ski through it, pushing you sideways (push, hill units a second at its peak).
// len: how long the band is, as a share of the gap to the gate; at: where it peaks (0 last gate,
// 1 this gate). It blows against the way you're crossing, so you come up short of the gate
// unless you aim past it, and low blowing snow streams across the band, so you see each gust
// coming. The hint line aims into the wind. Jack's picks (2026-12-14).
export const GUST = { push: 45, len: 0.6, at: 0.75 };
export const setGust = o => Object.assign(GUST, o);
// How hard the wind pushes at y (signed, hill units a second): 0 outside a band.
export function gustAt(S, y = S.y) {
  for (const b of S.gusts || []) {
    if (y < b.y0 || y >= b.y1) continue;
    const u = (y - b.y0) / (b.y1 - b.y0);
    return b.dir * GUST.push * Math.sin(Math.PI * Math.pow(u, Math.log(0.5) / Math.log(b.pk || 0.5)));
  }
  return 0;
}
// How the gates are set (Jack, 2026-12-13 10:12 PM: "the player could simply go straight from one
// gate to another... I obtained Diamond this way with little effort"). A thumb held still and moved
// only when the next gate stopped lining up took Diamond on 21 of 31 courses. Two causes: gates in a
// row whose openings overlap (a straight run threads them), and Diamond measured against the hint
// line, which swings through the middle of each gate while cutting each at its near edge is faster.
//   gap: how far apart, across the hill, two gates in a row must be beyond touching: the next
//     gate's opening starts at least this many units past the last one's, so no straight run goes
//     through both (a course setter's rule; ponds, and gates set straight below a jump's ramp,
//     keep their straight line on purpose). after: how far below the last of a flush the next
//     gate sits, for each unit across.
//   Hairpins and flushes are real closed gates: the two flags stand one above the other, so you
//     cross between them sideways; the gates of a flush stand in one line down the hill, stack
//     units apart, each pole span h, and the line swings o units either side through them.
//   The gate before each pond sits far across (pondswing of the hill's swing), so the turn into
//     the pond is a hard one: finish it early and you run onto the water straight and fast,
//     finish it late and you arrive slow and on an edge. pondgap: how far below it the pond's gate
//     sits. sink: speed below which you sink (null: POND.sink).
//   Diamond (Jack, 2026-12-14: "darn near impossible... still challenging (more than gold), but
//     obtainable"; his picks, all my read): halfway (dpos) from gold to the fastest line the game
//     finds (the hint line, or a thumb that holds still and cuts each gate at its near edge,
//     whichever is quicker), and a clean run too (every gate, no falls). Tighter (Jack, 2026-12-14
//     1:22 PM: "a little too easy on the less technical courses"): dshare caps it at that share
//     above the fastest line, and dunder keeps it at least that many seconds under gold, so every
//     course leaves about the same room (0.35 to 0.45 s) over the fastest line. dfloor: never
//     closer than this to the fastest line. look, lean: how the fastest line skis.
export const SETTER = { gap: 1.5, stack: 32, h: 18, o: 7, look: 0.16, lean: 0.6, pondswing: 1.2, sink: null, after: 1.3, pondgap: 0.75, dpos: 0.5, dshare: 0.015, dunder: 0.3, dfloor: 0.15 };   // Jack's picks, 2026-12-13 (all my read), Diamond 2026-12-14
export const setSetter = o => Object.assign(SETTER, o);
export const setPond = o => Object.assign(POND, o);
export const TIGHT = { edge: 2.2, lean: 0.6 };   // the fastest line: how near a gate's flags it passes
export const POND_AIM = { on: true };   // the hint line holds the thumb still on the water
const POND_REF = 65;   // the hint line holds a straight line across a pond
export const pondAt = (S, y = S.y) => (S.ponds || []).find(w => y >= w.y0 && y < w.y1) || null;
export const onPond = (S, y = S.y) => !!pondAt(S, y);
// Where a creek runs at x: its middle, down the hill. It wanders, but crosses the line at c.y.
export const creekY = (c, x) => c.y + c.amp * (Math.sin(x * 0.07 + c.ph) - Math.sin(c.x * 0.07 + c.ph));
// The bridge a skier at x is on, or null.
export const bridgeAt = (c, x) => c.bridges.find(b => Math.abs(x - b.x) <= b.half) || null;
// The summit's legs, top to bottom (Jack, 2026-12-11: 24 felt samey).
const SUMMIT = [['moguls', 'flush'], ['fork', 'chute'], ['crest', 'berm'], ['cornice', 'ice'], ['ridge', 'tight'], ['landing', 'single']];
// The courses as a set (element 19; Jack's picks, 2026-12-12). Black and Double black are
// re-ordered by how hard they measured for a thumb that lags a quarter second and wanders,
// each run's mixed course kept last (CLIMB: course -> the course it was set from); how hard (t)
// stays with the place in the run, so each course is still a step harder. Gate counts are set so
// each run's courses take about as long (LENGTH, worked out by skiing them; a test holds them).
// New things come few early in a course, most late. Today's course goes by weekday: Monday
// easiest, Sunday hardest.
// Per-course dial overrides, for the options page: { 22: { p: 0.6 } }.
export const CTUNE = {};
const CLIMB = { 13: 17, 14: 14, 15: 16, 16: 13, 17: 15, 18: 18, 19: 23, 20: 19, 21: 20, 22: 21, 23: 22, 24: 24 };
// Gates per course: about 25 s on Green, 27 on Blue and Black, 29 on Double black, 3 s more
// on each run's last course (worked out by skiing the hint line).
export const LENGTH = { 1: 16, 2: 17, 3: 19, 4: 20, 5: 15, 6: 25, 7: 20, 8: 20, 9: 22, 10: 26, 11: 19, 12: 26, 13: 26, 14: 43, 15: 24, 16: 24, 17: 27, 18: 31, 19: 18, 20: 32, 21: 20, 22: 31, 23: 26, 24: 33, 25: 21, 26: 22, 27: 23, 28: 24, 29: 19, 30: 22, 31: 24, 32: 22 };
export const sourceOf = course => CLIMB[course] || course;
function specOf(course) {
  const src = sourceOf(course);
  let sp = src === course ? SPECS[course] : { ...SPECS[src], t: SPECS[course].t };
  if (LENGTH[course]) sp = { ...sp, gates: LENGTH[course] };
  if (CTUNE[course]) sp = { ...sp, ...CTUNE[course] };
  return sp;
}
// Anything that changed a course's layout tagged its stats and ghosts, so those of an old layout
// are kept apart from the new (Jack, 2026-12-12: losing bests never matters). The tag stays as
// the courses are now: re-ordered (o), even lengths (l), new things built up (s), set by the
// setter's rules (q).
export const courseSpec = n => ({ ...specOf(n) });
const layoutTag = course => (course > 12 ? 'o' : '') + 'l' + ((SPECS[course].feat || []).length ? 's' : '') + 'q';
export const gatesIn = course => specOf(course).gates;
export const featuresOf = course => specOf(course).feat;
export const lightOf = course => specOf(course).light || null;
export const sigOf = course => specOf(course).sig;
// The open hill brings the new things in the deeper you go (Jack's pick, 2026-12-11): one
// more every 15 gates from gate 25.
const OPEN_ORDER = ['single', 'tight', 'flush', 'moguls', 'deep', 'berm', 'fork', 'crest', 'ice', 'chute', 'jump', 'landing', 'cornice', 'ridge'];
export const openFeatures = n => OPEN_ORDER.slice(0, 3).concat(['delay'], OPEN_ORDER.slice(3, 6), ['bridge'], OPEN_ORDER.slice(6, 9), ['camber'], OPEN_ORDER.slice(9, 11), ['wall'], OPEN_ORDER.slice(11), ['flat', 'slush', 'pond']).slice(0, Math.max(0, Math.floor((n - 10) / 15)));

export const timed = S => S.mode !== 'open';
// Free ride on the Open hill (Jack, 2026-12-14 9:00 PM MT; lessons C4, my read): no chances, no
// score, nothing ends the run, the music plays. The hill settles at the pace of gate `cap` (between
// Green and Blue) and stops getting faster; the new things still come in for variety. Picked on
// the Open hill's start card or in the menu, and remembered.
export const FREE = { cap: 55 };
export const freeOn = () => store.get('opt:slalom:free', false) === true;
// OPEN_START (Jack, 2026-12-15, "your read" on the daily review): a Scored run on the Open hill
// can start deeper, once your best has reached that far: at the pace of Blue (gate 30), Black
// (gate 90) or Double black (gate 160). The gates above count toward the score, so a best stays a
// best however you started. goals: a goal done mid-run says so at once. card: the run's end is a
// calm card like a course's, with Retry.
export const OPEN_START = { at: [[0, 'Top'], [30, 'Blue'], [90, 'Black'], [160, 'Double black']] };
// the starts open to you, by your best score
export const openStarts = best => OPEN_START.at.filter(([n]) => n === 0 || (best || 0) >= n);
// the Open hill's score: the gates made, and the gates above a deeper start
export const openScore = S => (S.from || 0) + S.made;
const hardness = S => (S.t != null ? S.t : (S.course - 1) / 5);

// How hard the hill is, from 0 (course 1) to 1 (course 6); the open hill gets there by
// gate 90 and then only gets faster.
function grade(S, n) {
  if (S.free) n = Math.min(n, FREE.cap);   // free ride: the hill settles at an easy cruise
  const t = timed(S) ? hardness(S) : Math.min(1, n / 90);
  const extra = S.mode === 'open' ? Math.min(14, Math.max(0, n - 90) * 0.1) : 0;
  // the narrowing courses: gates go from a little wider than usual to much narrower
  const narrow = (S.sig === 'narrowing' || S.sig === 'narrows') && S.count ? 1.15 - 0.4 * Math.min(1, n / (S.count - 1)) : 1;
  return { t, speed: 40 + 28 * t + extra + (S.fast || 0), width: (22 - 6 * Math.min(1, t) - 3 * Math.max(0, t - 1)) * (S.wide || 1) * narrow,
    swing: (11 + 11 * Math.min(1, t) + 6 * Math.max(0, t - 1)) * (S.swingx || 1), dy: (56 + 8 * t + extra * 0.8) * (S.dyx || 1) };
}

export const gradeOf = (S, n) => grade(S, n);   // for tests
// A random number from the run's own seed, kept in the run so a saved run carries on the same.
function rnd(S) {
  const a = (S.rs = (S.rs + 0x6D2B79F5) | 0);
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - u * dx, py - ay - u * dy);
}
const r1 = v => Math.round(v * 10) / 10;
const inPatch = (p, x, y) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1 && !(p.cut && x > p.cut[0] && x < p.cut[1]);

// A tree chute's lane (CHUTE): from the gate above to this one, its middle bending out by bow and
// back, its half width (to the trunks' middles) closing from d0 to d1 down its lower part.
function chuteOf(S, G, g, gate) {
  const d0 = gate.w / 2 + 6, hard = g.t >= 1;
  const d1 = CHUTE.exit ? d0 + (CHUTE.exit / 2 + 3.2 - d0) * (hard ? 1 : CHUTE.soft) : d0;
  let bow = hard && CHUTE.bow ? CHUTE.bow * (hash01(G.y * 0.71 + 3.3) < 0.5 ? -1 : 1) : 0;
  // never bent into the edge of the hill
  const mid = (G.x + gate.x) / 2;
  if (mid + bow < d0 + 4 || mid + bow > WIDE - d0 - 4) bow = -bow;
  if (mid + bow < d0 + 4 || mid + bow > WIDE - d0 - 4) bow = 0;
  return { y0: r1(G.y), y1: r1(gate.y), x0: r1(G.x), x1: r1(gate.x), bow, d0: r1(d0), d1: r1(d1) };
}
// (the bend eases out of the gate above and is over by 75% of the way down, so the lane runs
// straight into its gate)
const bendOf = (c, y) => { const v = clamp((y - c.y0) / ((c.y1 - c.y0) * 0.75), 0, 1); return c.bow * (1 - Math.cos(2 * Math.PI * v)) / 2; };
export const chuteX = (c, y) => { const u = clamp((y - c.y0) / (c.y1 - c.y0), 0, 1); return c.x0 + (c.x1 - c.x0) * u + bendOf(c, y); };
export const chuteHalf = (c, y) => { const u = clamp((y - c.y0) / (c.y1 - c.y0), 0, 1), k = clamp((u - CHUTE.from) / (0.85 - CHUTE.from), 0, 1); return c.d0 + (c.d1 - c.d0) * k * k * (3 - 2 * k); };

// How far a long jump's ramp is turned (ANGLED), as the tangent of its angle from straight down
// (+ to the right): none before Black; Big Air goes straight, one way, the other way, in turn;
// elsewhere most are turned. Never so far that its zone or the gate below runs off the hill.
// (From a hash of where it stands, so courses keep every other random draw as they were.)
function rampTan(S, G, g, a, c, rx, gate) {
  if (!ANGLED.most || g.t < ANGLED.from) return 0;
  const h = hash01(a.y * 1.7 + a.x * 0.31), h2 = hash01(a.y * 0.53 + 9.1);
  if (S.sig === 'kickers' ? G.kick % 3 === 1 : h < 1 / ANGLED.straight) return 0;
  // the way the line comes into the gate above: a ramp turned within `turn` of it, but never
  // just that way (then there'd be nothing to line up), so the gate is where you set its angle
  const come = G.py != null && G.y > G.py ? (G.x - G.px) / (G.y - G.py) : 0;
  // the zone ends up G.x + tan * (c.y - G.y) across, and the gate below moves as far as it does
  const dG = c.y - G.y, shift = G.x - c.x;
  const room = sd => Math.min((sd > 0 ? WIDE - 8 - rx - G.x : G.x - 8 - rx) / dG, Math.max(0, (sd > 0 ? WIDE - gate.w / 2 - 6 - gate.x - shift : gate.x + shift - gate.w / 2 - 6)) / dG);
  const lo = Math.tan(ANGLED.least * Math.PI / 180), hi = Math.tan(ANGLED.most * Math.PI / 180);
  const ok = [];
  for (let k = 0; k <= 8; k++) for (const sd of [-1, 1]) {
    const t = sd * (lo + (hi - lo) * k / 8), d = Math.abs(t - come);
    if (Math.abs(t) <= room(sd) && d >= ANGLED.off && d <= ANGLED.turn) ok.push(t);
  }
  if (!ok.length) return 0;
  // Big Air: one way, then the other, in turn
  const want = S.sig === 'kickers' ? ok.filter(t => Math.sign(t) === (G.kick % 3 === 2 ? 1 : -1) * (h2 < 0.5 ? 1 : -1)) : ok;
  const pick = want.length ? want : ok;
  return pick[Math.floor(h2 * 997) % pick.length];
}

// Sets the next gate below the last, on the other side, and scatters trees and rocks
// beside the way to it. Nothing is ever put in the straight path between two gates, so
// every gate can be made. On a course with new things, the way to a gate may also have
// one of them on it. (A course with none asks for no extra random numbers, so courses
// 1 to 6 are exactly as they were before there were any.)
function addGate(S) {
  const G = S.gen, g = grade(S, G.n), feat = S.mode === 'open' ? openFeatures(G.n) : S.feat || [];
  const second = !!G.tight;                 // the second gate of a tight pair
  const stacked = G.flush > 0;              // a gate of a hairpin or flush, after its first
  G.tight = false;
  G.side = -G.side;
  let x, y, w = g.width;
  if (second) {
    w *= 0.75;
    x = clamp(G.x + G.side * (5 + 4 * rnd(S)), w / 2 + 6, WIDE - w / 2 - 6);
    y = G.y + g.dy * 0.5;
  } else if (stacked) {
    G.flush--;
    w *= 0.8;
    x = clamp(G.x + G.side * (2.5 + 2 * rnd(S)), w / 2 + 6, WIDE - w / 2 - 6);
    y = G.y + 17 + 4 * rnd(S);
    x = G.x; y = G.y + SETTER.stack;      // a flush: closed gates in one line down the hill
  } else if (S.sig === 'rhythm') {
    // every gate the same: the same gap, the same swing about the middle
    x = WIDE / 2 + G.side * g.swing * 0.9;
    y = G.y + (G.n ? g.dy : START);
  } else if (S.sig === 'lift') {
    // Lift towers stand evenly, as on a real lift: one level with every other gate, which
    // swings out wide round it. The gate between falls anywhere in the middle of the span.
    const span = 2 * g.dy;
    if (G.n % 2 === 0) { x = WIDE / 2 + G.side * g.swing * (0.8 + 0.2 * rnd(S)); y = START + (G.n / 2) * span; }
    else { x = WIDE / 2 + G.side * g.swing * (0.6 + 0.4 * rnd(S)); y = G.y + span * (0.4 + 0.2 * rnd(S)); }
  } else {
    const swing = g.swing * (S.sig === 'lake' && G.n >= 4 && G.n <= 9 ? ICE.turns : 1);
    const reach = swing + g.width / 2 + 6;
    G.c = clamp(G.c + (rnd(S) - 0.5) * 12, Math.min(reach, WIDE / 2), Math.max(WIDE - reach, WIDE / 2));
    const straight = g.t > 0.3 && rnd(S) < 0.12 && S.sig !== 'lift';
    x = G.c + (straight ? 0 : G.side * swing * (0.7 + 0.3 * rnd(S)));
    y = G.y + (G.n ? g.dy * (0.9 + 0.25 * rnd(S)) : START);
  }
  if (MOGULS.offline && !second && !stacked && G.n >= 2 && S.patches
    && S.patches.some(q => q.kind === 'moguls' && inPatch({ ...q, rx: q.rx - 8, ry: q.ry - 8 }, x, y))
    && (G.mog = (G.mog || 0) + 1) % MOGULS.offline === 0) {
    // this gate sits right on a mound: ride over it, or swing to the gate's edge
    const B = MOGULS.size, k = Math.round((y - B / 2) / B), off = ((k % 2) + 2) % 2 ? B / 2 : 0;
    const cx = WIDE / 2 + off + Math.round((x - WIDE / 2 - off) / B) * B;
    if (cx - w / 2 > 6 && cx + w / 2 < WIDE - 6 && k * B + B / 2 > G.y + 20) { x = cx; y = k * B + B / 2; G.onMound = true; }
  }
  let what = null;
  const share = (S.p || (S.mix ? 0.6 : 0.45)) * (S.count ? 0.5 + Math.min(1, G.n / (S.count - 1)) : 1);
  if (feat.length && !second && !stacked && G.n >= 2 && rnd(S) < Math.min(0.95, share)) {
    // A mixed course takes its things in turn, so each one comes up; the others draw one.
    what = S.mix ? feat[(G.k = (G.k || 0) + 1) % feat.length] : feat[Math.floor(rnd(S) * feat.length)];
    // The summit is a journey: a few gates of each pair of things, in turn, as night falls.
    if (S.sig === 'summit') { const c = SUMMIT[Math.min(SUMMIT.length - 1, Math.floor((G.n - 2) / 5))]; what = c[(G.k || 0) % c.length]; }
    if (what === 'tight' && S.count && G.n >= S.count - 1) what = null;      // a pair needs a gate after it
    if (what === 'flush' && S.count && G.n >= S.count - 4) what = null;
  }
  // the gate after a pond's setting-up gate is the pond's
  if (G.pondNext && !second && !stacked) { what = 'pond'; G.pondNext = false; }
  else if (what === 'pond' && !G.pond && !G.alt && !(S.count && G.n >= S.count - 1)) {
    // this gate sets the pond up: far across, so the turn into the pond is a hard one
    x = clamp(G.c + G.side * g.swing * SETTER.pondswing, w / 2 + 6, WIDE - w / 2 - 6);
    y = G.y + (y - G.y) * SETTER.pondgap;        // and sooner: no time to line up early
    what = null; G.pondNext = true; G.setup = true;
  }
  if (what === 'delay' && !G.alt) {
    // a delay gate: far across the hill and a little further down, so the turn starts early
    x = clamp(G.c + G.side * g.swing * DELAY.across, w / 2 + 6, WIDE - w / 2 - 6);
    y = G.y + (y - G.y) * DELAY.gap;
  } else if (what === 'delay') what = null;
  if (G.berm && !second && !stacked && !G.alt && (BANKS.gap !== 1 || BANKS.swing !== 1)) {
    // the gate after a bank: sooner and further back across, a hairpin round the bank
    x = clamp(G.x + (x - G.x) * BANKS.swing, w / 2 + 6, WIDE - w / 2 - 6);
    y = G.y + (y - G.y) * BANKS.gap;
  }
  G.berm = false;
  if (what === 'wall' && !G.alt) { x = clamp(G.c + G.side * g.swing * WALL.swing * (0.85 + 0.15 * rnd(S)), w / 2 + 6, WIDE - w / 2 - 6); y = G.y + (y - G.y) * WALL.gap; }
  // a patch of ice or moguls you have to turn on: the gate after it further across (PATCH)
  if ((what === 'ice' || what === 'moguls') && PATCH.swing != null && g.t >= PATCH.from && !G.alt) x = clamp(G.c + G.side * g.swing * PATCH.swing, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'landing' && !G.alt) x = clamp(G.x + (x - G.x) * 0.4, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'slush' && !G.alt) x = clamp(G.c + G.side * g.swing * SLUSH.swing * (0.85 + 0.15 * rnd(S)), w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'flat' && !G.alt) x = clamp(G.c + G.side * g.swing * FLATS.line, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'pond' && G.pond) what = null;       // never two ponds running: room to get your speed back
  if (what === 'pond' && !G.alt) x = clamp(G.x + (clamp(G.c + G.side * g.swing, w / 2 + 6, WIDE - w / 2 - 6) - G.x) * POND.line, w / 2 + 6, WIDE - w / 2 - 6);
  else if (what === 'pond') what = null;
  // no two gates in a row overlap across the hill (SETTER.gap): a straight run can't thread both
  const closedHere = stacked || what === 'flush';
  if (SETTER.gap != null && G.n > 0 && !closedHere && !G.closed && !G.single && what !== 'single' && what !== 'pond'
      && what !== 'landing' && !G.setup) {
    const need = ((G.w || w) + w) / 2 + SETTER.gap, d = x - G.x;
    if (Math.abs(d) < need) {
      const dir = Math.sign(d) || G.side, lo = w / 2 + 6, hi = WIDE - w / 2 - 6;
      const a = G.x + dir * need, b = G.x - dir * need;
      x = a >= lo && a <= hi ? a : b >= lo && b <= hi ? b : clamp(a, lo, hi);
    }
  }
  // the gate after a flush: room to come back across from where the line leaves the last closed gate
  if (G.closed && !closedHere && G.out) y = Math.max(y, G.out.y + Math.abs(x - G.out.x) * SETTER.after);
  if (what === 'jump') y += 34;
  if (what === 'landing') y += 62 + JUMPS.runin - 14;   // the run-in, the flight and the landing
  if (what === 'chute' && G.alt) what = null;   // a chute starts from one way, not a fork's
  if (what === 'chute') x = G.x + (x - G.x) * 0.5;     // a chute runs nearly straight down
  if (what === 'crest') y += S.sig === 'rollers' ? 4 : 12;
  if (what === 'cornice') y += 34;
  if (what === 'ridge') y += 10;
  if (what === 'bridge') y += 8;      // room for the creek between the gates
  let alt = null, alt2 = null;
  if (what === 'fork') {
    // The narrow side is on the straight way; the wide side is past a stand of trees. On
    // three-way forks the narrow side is narrower, with a middle one past trees on the other side.
    const three = S.sig === 'fork3', nw = w * (three ? 0.5 : 0.6) * FORKS.narrow, aw = w * 1.15, mw = w * 0.8;
    const fits = (cx, cw) => cx - cw / 2 > 6 && cx + cw / 2 < WIDE - 6;
    // narrow nearest the middle of the hill, then the middle way, then the wide way furthest
    // out: the quick way is the short one. The fork moves in from the edge to fit.
    // On a three-way fork the middle way goes on the inside, the narrow one between.
    const o = G.side, reach = nw / 2 + 13 + aw, inner = three ? nw / 2 + 13 + mw : nw / 2;
    x = o > 0 ? Math.min(x, WIDE - 6 - reach) : Math.max(x, 6 + reach);
    x = o > 0 ? Math.max(x, 6 + inner) : Math.min(x, WIDE - 6 - inner);
    alt = { x: r1(x + o * (nw / 2 + 13 + aw / 2)), w: r1(aw), o };
    if (three) alt2 = { x: r1(x - o * (nw / 2 + 13 + mw / 2)), w: r1(mw), o: -o };
    if (!fits(alt.x, aw) || (alt2 && !fits(alt2.x, mw))) alt = alt2 = null;
    if (alt) w = nw; else what = null;
  }
  const gate = { n: G.n + 1, x: r1(x), y: r1(y), w: r1(w), state: 0 };
  if (closedHere) {
    // a closed gate: its two flags one above the other; the line comes in from one side and leaves
    // on the other, crossing between them, halfway to the next gate of the flush each way
    const D = SETTER.stack, o = SETTER.o, sd = stacked && G.cs ? -G.cs : (Math.sign(G.x - gate.x) || -G.side);
    gate.kind = 'closed'; gate.h = SETTER.h; gate.w = 0;
    gate.in = stacked && G.out ? G.out : { x: r1(gate.x + sd * o * 1.6), y: r1(gate.y - D * 0.7) };   // the first: in wider, so a skier coming across from the last gate turns before crossing
    gate.out = { x: r1(gate.x - sd * o), y: r1(gate.y + D / 2) };
    G.cs = sd;
  }
  if (G.pondNext) gate.setup = true;       // the gate that sets a pond up
  if (G.onMound) { gate.mound = true; G.onMound = false; }
  if (what === 'delay') gate.delay = true;
  if (alt) gate.alt = { x: alt.x, w: alt.w };
  if (alt2) gate.alt2 = { x: alt2.x, w: alt2.w };
  const at = u => ({ x: G.x + (gate.x - G.x) * u, y: G.y + (gate.y - G.y) * u });
  const keep = [];                          // places nothing else may stand: [x, y, how near]
  if (gate.kind === 'closed') {
    // the way through a closed gate swings either side of it: keep the whole swing clear
    for (let k = 0; k <= 8; k++) { const u = k / 8; keep.push([gate.in.x + (gate.out.x - gate.in.x) * u, gate.in.y + (gate.out.y - gate.in.y) * u, 9]); }
    for (const e of [gate.in, gate.out]) keep.push([gate.x + (e.x - gate.x) * 1.5, e.y, 9]);
  }
  if (gate.kind === 'closed' || G.closed) {
    // and the way between: from where the line leaves the last gate to where it enters this one
    const a = G.closed && G.out ? G.out : { x: G.x, y: G.y }, b = gate.kind === 'closed' ? gate.in : gate;
    for (let k = 0; k <= 6; k++) { const u = k / 6; keep.push([a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 9]); }
  }
  if (what === 'single') {
    // One flag on the inside of the turn; the skier goes around the outside of it.
    gate.kind = 'single';
    gate.pass = G.side;
    gate.pole = r1(gate.x - G.side * gate.w / 2);
  } else if (what === 'tight') {
    gate.w = r1(gate.w * 0.75);
    G.tight = true;
  } else if (what === 'deep') {
    const p = at(0.45 + 0.2 * rnd(S)), rx = 8 + 3 * rnd(S), side = rnd(S) < 0.5 ? -1 : 1;
    S.patches.push({ kind: 'deep', x: r1(p.x + side * rx * 0.5), y: r1(p.y), rx: r1(rx), ry: r1(6 + 2 * rnd(S)) });
  } else if (what === 'ice') {
    const big = g.t >= PATCH.from, p = at((big && PATCH.at) || 0.42), k = big ? PATCH.size : 1;
    S.patches.push({ kind: 'ice', x: r1(p.x), y: r1(p.y), rx: r1((11 + 4 * rnd(S)) * k), ry: r1((9 + 3 * rnd(S)) * k) });
  } else if (what === 'jump') {
    // A ramp on the line, and a log lying across the line a little below it.
    const a = at(14 / (gate.y - G.y)), b = at(31 / (gate.y - G.y));
    S.ramps.push({ x: r1(a.x), y: r1(a.y), half: 5 });
    S.obs.push({ kind: 'log', x: r1(b.x), y: r1(b.y), half: 10, r: 10 });
    keep.push([a.x, a.y, 9], [b.x, b.y, 15]);
  } else if (what === 'landing') {
    // A long jump: the ramp, a log below it, and a zone where a skier at full speed lands.
    const run = JUMPS.runin, dy = gate.y - G.y, a = at(run / dy), b = at((run + 20) / dy), land = run + g.speed * LONG_AIR * TAKEOFF ** 2, c = at(land / dy);
    const k = S.sig === 'kickers' ? (G.kick = (G.kick || 0) + 1) % 3 : 0;      // a kicker line's zones get smaller
    let tan = 0;
    // straight below the ramp, where a straight jump at full speed comes down (a little short
    // of the zone's far edge, so full speed lands in it and a slower takeoff lands short)
    const ry = (6 - k) * LANDED.size, rx = (9 - 1.5 * k) * LANDED.size;
    c.x = a.x; c.y = a.y + g.speed * LONG_AIR - 0.4 * ry;
    // a turned ramp (ANGLED): its zone lies off the way it points, and the gate below moves with it
    tan = rampTan(S, G, g, a, c, rx, gate);
    if (tan) {
      // going across the hill scrubs speed off (TUNE.scrub), so a turned jump flies a little shorter
      const f = 1 - TUNE.scrub * g.speed * Math.abs(tan) / TUNE.maxv;
      c.y = a.y + g.speed * LONG_AIR * f * f + 1.2;      // centred where the line's takeoff lands
      // the ramp on the line out of the gate above, turned its way: take that gate already
      // going the ramp's way, and it's straight on to the lip
      const cx0 = c.x;
      a.x = G.x + tan * (a.y - G.y);
      c.x = a.x + tan * (c.y - a.y);
      const dz = c.x - cx0;
      gate.x = r1(clamp(gate.x + dz, gate.w / 2 + 6, WIDE - gate.w / 2 - 6));
      // the way in, along the ramp's line from above, kept clear
      for (let q = 1; q <= 3; q++) keep.push([a.x - tan * 9 * q, a.y - 9 * q, 8]);
      for (let q = 1; q <= 4; q++) keep.push([a.x + tan * (c.y - a.y) * q / 5, a.y + (c.y - a.y) * q / 5, 9]);
    }
    b.x = a.x + tan * (b.y - a.y);
    S.ramps.push({ x: r1(a.x), y: r1(a.y), half: 5.5, air: LONG_AIR, ...(tan ? { tan: Math.round(tan * 1000) / 1000 } : {}), zone: { x: r1(c.x), y: r1(c.y), rx: r1((9 - 1.5 * k) * LANDED.size), ry: r1((6 - k) * LANDED.size), ...(tan ? { tan: Math.round(tan * 1000) / 1000 } : {}) } });
    S.obs.push({ kind: 'log', x: r1(b.x), y: r1(b.y), half: 10, r: 10, ...(tan ? { tan: Math.round(tan * 1000) / 1000 } : {}) });
    keep.push([a.x, a.y, 9], [b.x, b.y, 15], [c.x, c.y, 13]);
  } else if (what === 'moguls') {
    const big = g.t >= PATCH.from, p = at((big && PATCH.at) || 0.5), k = big ? PATCH.size : 1;
    S.patches.push({ kind: 'moguls', x: r1(p.x), y: r1(p.y), rx: r1((15 + 3 * rnd(S)) * k), ry: r1((13 + 3 * rnd(S)) * k) });
  } else if (what === 'flush') {
    G.flush = S.sig === 'alley' ? 3 : 1 + Math.floor(rnd(S) * 3);   // a hairpin is two gates, a flush three or four
  } else if (what === 'berm') {
    // banked snow round the outside of the turn this gate is on
    const p = { x: gate.x, y: gate.y + 5 };
    S.patches.push({ kind: 'berm', x: r1(p.x), y: r1(p.y), rx: 12, ry: 17, side: G.side });
    G.berm = true;
    keep.push([p.x + G.side * 6, p.y, 15]);
  } else if (what === 'crest') {
    const c = at(CRESTS.place), side = gate.x < c.x ? -1 : 1;
    S.crests.push({ x: r1(c.x), y: r1(c.y), side, ...(S.sig === 'rollers' ? { far: 1 } : {}) });
    // just over the top, on the far side from the arrow: clear of the straight way by a skier and more
    const y = Math.min(c.y + g.speed * CRESTS.hop * (0.85 + 0.1 * hash01(c.y)), gate.y - 8), lx = G.x + (gate.x - G.x) * (y - G.y) / (gate.y - G.y);
    const x = clamp(side > 0 ? Math.min(c.x + 2.5, lx - 7.5) : Math.max(c.x - 2.5, lx + 7.5), 4, WIDE - 4);
    S.obs.push({ x: r1(x), y: r1(y), r: 2.4, kind: 'rock', crest: true });
  } else if (what === 'fork') {
    // An island of trees between each two neighboring ways, bending with the ways into them
    // (from the last gate), each tree only where every way from every opening of the last gate
    // to every opening of this one stays clear.
    const ways = [{ x: gate.x, w: gate.w }, alt, alt2].filter(Boolean).sort((p, q) => p.x - q.x);
    const from = [G.x, G.alt && G.alt.x, G.alt2 && G.alt2.x].filter(v => v != null), to = ways.map(o => o.x);
    const pathX = (edge, y) => G.x + (edge - G.x) * (y - G.y) / ((gate.y - G.y) || 1);
    const ups = [1, 6.5, 12.5, 18];
    for (let i = 0; i + 1 < ways.length; i++) {
      const A = ways[i], B = ways[i + 1], n = gate.n * 7 + i;
      ups.forEach((up, k) => {
        const y = gate.y - up, x = (pathX(A.x + A.w / 2, y) + pathX(B.x - B.w / 2, y)) / 2 + (hash01(n + k) - 0.5) * 1.2;
        const o = k === 3 ? { x, y, r: 2.4, kind: 'rock' } : { x, y, r: 3.2, kind: 'tree' };
        if (from.some(f => to.some(t => distToSegment(o.x, o.y, f, G.y, t, gate.y) < o.r * 1.4 + SKIER + 1))) return;
        S.obs.push({ ...o, x: r1(o.x), y: r1(o.y) });
        keep.push([x, y, 7]);
      });
    }
  } else if (what === 'cornice') {
    // An edge across the whole slope: whoever crosses it flies. Nothing stands where they land.
    const c = at(26 / (gate.y - G.y)), air = 0.55 * CORNICE.size, far = 1.3;
    const corn = { y: r1(c.y), air: r1(air * 100) / 100, size: CORNICE.size, clear: r1(c.y + g.speed * air * far + 10) };
    // the drift under the lip, where flyers come down
    const y0 = c.y + 8, y1 = corn.clear - 4, cy = r1((y0 + y1) / 2), ry = r1((y1 - y0) / 2);
    S.patches.push({ kind: 'deep', x: 50, y: cy, rx: 62, ry, lip: true });
    S.cornices.push(corn);
  } else if (what === 'ridge') {
    // A raised lane along the straight way, with drops on both sides.
    const a = at(0.12), b = at(0.8);
    const bow = RIDGES.bow ? r1(RIDGES.bow * (hash01(a.y) < 0.5 ? -1 : 1)) : 0;
    S.ridges.push({ x0: r1(a.x), y0: r1(a.y), x1: r1(b.x), y1: r1(b.y), half: RIDGES.half, ...(RIDGES.taper ? { taper: RIDGES.taper } : {}), ...(bow ? { bow } : {}), ...(RIDGES.edge ? { edge: RIDGES.edge } : {}) });
  } else if (what === 'pond') {
    // meltwater across the whole hill, between the last gate and this one, banks either side
    const dy = gate.y - G.y, a = G.y + dy * (1 - POND.len) * 0.55, b = gate.y - dy * (1 - POND.len) * 0.45;
    S.ponds.push({ y0: r1(a), y1: r1(b), ph: r1(6.28 * hash01(a)) });
  } else if (what === 'slush') {
    // wet snow from the last gate down to this one
    S.slush.push({ y0: r1(G.y), y1: r1(gate.y) });
  } else if (what === 'flat') {
    // a nearly level stretch from the last gate down to this one
    S.flats.push({ y0: r1(G.y), y1: r1(gate.y) });
  } else if (what === 'gust') {
    // a band of wind across the way into this gate, peaking at GUST.at of the gap
    const gap = gate.y - G.y, mid = G.y + gap * GUST.at, half = gap * GUST.len / 2;
    const y0 = Math.max(G.y + 4, mid - half), y1 = mid + half;
    const across = Math.sign(gate.x - G.x) || G.side;
    const dir = -across;
    S.gusts.push({ y0: r1(y0), y1: r1(y1), pk: r1((mid - y0) / (y1 - y0)), dir });
  } else if (what === 'wall') {
    // a steep pitch from the last gate down to this one
    S.walls.push({ y0: r1(G.y), y1: r1(gate.y) });
    if (WALL.width !== 1) gate.w = r1(gate.w * WALL.width);
  } else if (what === 'camber') {
    // The slope round this gate tilts away toward the outside of the turn (this gate's side).
    const k = CAMBER.size;
    gate.w = r1(gate.w * CAMBER.width);
    S.patches.push({ kind: 'camber', x: r1(gate.x + G.side * 2), y: r1(gate.y - 4 * k), rx: r1(15 * k), ry: r1(12 * k), side: G.side });
  } else if (what === 'bridge') {
    // A creek across the whole slope halfway down, crossing the straight way at c. The narrow
    // bridge sits on the straight way; the wide ones stand off to the side, a longer way round.
    const c = at(0.5), amp = r1(1.2 + 1.6 * hash01(c.y)), ph = r1(6.28 * hash01(c.y + 3));
    const creek = { x: r1(c.x), y: r1(c.y), amp, ph, h: 2.2, bridges: [{ x: r1(c.x), half: BRIDGE.narrow, line: true }] };
    const fits = x => x - BRIDGE.wide > 5 && x + BRIDGE.wide < WIDE - 5;
    const first = hash01(c.y + 7) < 0.5 ? -1 : 1;
    const sides = BRIDGE.count >= 3 ? [first, -first] : BRIDGE.count === 2 ? [first, -first] : [];
    for (const sd of sides) {
      const x = c.x + sd * BRIDGE.off;
      if (!fits(x)) continue;
      creek.bridges.push({ x: r1(x), half: BRIDGE.wide });
      if (BRIDGE.count === 2) break;
    }
    // nothing on the way to or from any bridge, or on the banks beside it
    for (const b of creek.bridges) {
      const by = creekY(creek, b.x);
      keep.push([b.x, by - 5, b.half + 5], [b.x, by + 5, b.half + 5]);
      if (!b.line) for (const f of [0.35, 0.7]) keep.push([G.x + (b.x - G.x) * f, G.y + (by - G.y) * f, 6], [b.x + (gate.x - b.x) * f, by + (gate.y - by) * f, 6]);
    }
    S.creeks.push(creek); S.creekCount = (S.creekCount || 0) + 1;
  } else if (what === 'chute') {
    const c = chuteOf(S, G, g, gate);
    (S.chutes || (S.chutes = [])).push(c);
    for (let yy = G.y + 12; yy < gate.y - 7; yy += 6.5) {
      const p = { x: chuteX(c, yy) }, d = chuteHalf(c, yy);
      if (Math.hypot(d, gate.y - yy) < gate.w / 2 + 5) continue;    // the lane opens out to its gate
      if (c.bow) keep.push([p.x, yy, Math.max(4, d - 2)]);       // nothing else stands in a bent lane
      for (const side of [-1, 1]) {
        // a lane through a wood: the inside row stands back unevenly (never closer), a second row behind
        const n = Math.round(yy * 3) + side, ix = p.x + side * (d + 1.4 * hash01(n)), ox = p.x + side * (d + 6 + 2.5 * hash01(n + 5));
        S.obs.push({ x: r1(ix), y: r1(yy), r: 3.2, kind: 'tree', lane: 1 });
        if (ox > 2 && ox < WIDE - 2) S.obs.push(hash01(n + 9) < 0.3 ? { x: r1(ox), y: r1(yy + 3.2), r: 1.6, kind: 'birch', lane: 2 } : { x: r1(ox), y: r1(yy + 3.2), r: 3.2, kind: 'tree', lane: 2 });
      }
    }
  }
  if (what === 'fork') {
    // the narrow way's approach, packed to ice by everyone taking it: fast, but you can hardly
    // turn on it, so line up before you reach it
    const p = at(0.72);
    S.patches.push({ kind: 'ice', x: r1(p.x), y: r1(p.y), rx: 5.5, ry: 10 });
  }
  if (S.sig === 'field' && G.n === 3) {
    // one long field of moguls, wall to wall, over the middle of the course
    const len = g.dy * (S.count - 7);
    S.patches.push({ kind: 'moguls', x: WIDE / 2, y: r1(G.y + len / 2 + g.dy * 0.4), rx: 56, ry: r1(len / 2) });
  }
  if (S.sig === 'lake' && G.n === 4) {
    // one long frozen lake under gates 5 to 9
    S.patches.push({ kind: 'ice', x: r1(G.c), y: r1(G.y + g.dy * 3), rx: 34, ry: r1(g.dy * 2.7) });
  }
  if (S.sig === 'lift' && G.n % 2 === 0) {
    // a chairlift tower in the middle, level with the gate the line swings out to
    S.obs.push({ kind: 'tower', x: WIDE / 2, y: r1(gate.y), r: 2 });
  }
  if (S.sig === 'open' && G.n === 0) {
    // one lone pine, off the line, on the way to the first gate
    S.obs.push({ kind: 'tree', big: 1, x: r1(gate.x < WIDE / 2 ? 74 : 26), y: 38, r: 4 });
  }
  const clear = gate.w / 2 + 5.5 + Math.max(0, 1 - g.t) * 7 + (S.sig === 'birch' ? -1.5 : 0);
  const tries = Math.round((3 + 5 * Math.min(1, g.t)) * (S.sig === 'open' ? 0.3 : S.sig === 'birch' ? 2.4 : 1));
  for (let k = 0; k < tries; k++) {
    const ox = 3 + 94 * rnd(S), oy = G.y + rnd(S) * (gate.y - G.y), rock = rnd(S) < 0.25;
    if (oy < 28) continue;
    if (distToSegment(ox, oy, G.x, G.y, gate.x, gate.y) < clear) continue;
    if (gate.alt && distToSegment(ox, oy, G.x, G.y, gate.alt.x, gate.y) < clear) continue;          // the long way round a fork
    if (G.alt && distToSegment(ox, oy, G.alt.x, G.y, gate.x, gate.y) < clear) continue;            // and on from it
    if (G.alt || gate.alt) {
      // every way: from each opening of the last gate to each opening of this one
      const from = [G.x, G.alt && G.alt.x, G.alt2 && G.alt2.x].filter(v => v != null), to = [gate.x, gate.alt && gate.alt.x, gate.alt2 && gate.alt2.x].filter(v => v != null);
      if (from.some(a => to.some(b => distToSegment(ox, oy, a, G.y, b, gate.y) < clear))) continue;
    }
    if (S.obs.some(o => o.kind !== 'log' && Math.hypot(o.x - ox, o.y - oy) < 8)) continue;
    if (keep.some(([kx, ky, near]) => Math.hypot(kx - ox, ky - oy) < near)) continue;
    if ((S.cornices || []).some(c => oy > c.y - 3 && oy < c.clear)) continue;          // where a cornice's flyers land
    if ((S.ridges || []).some(r => oy > r.y0 - 4 && oy < r.y1 + 4)) continue;           // beside a ridge is the drop
    if ((S.creeks || []).some(c => Math.abs(oy - creekY(c, ox)) < c.h + 4)) continue;     // nor in or on the edge of a creek
    if ((S.ponds || []).some(w => oy > w.y0 - 5 && oy < w.y1 + 5)) continue;              // nor in a pond or on its shore
    if (what && S.patches.length && inPatch({ ...S.patches[S.patches.length - 1], rx: S.patches[S.patches.length - 1].rx + 3, ry: S.patches[S.patches.length - 1].ry + 3 }, ox, oy)) continue;
    if (S.sig === 'birch' && !rock) S.obs.push({ x: r1(ox), y: r1(oy), r: 1.6, kind: 'birch' });
    else S.obs.push({ x: r1(ox), y: r1(oy), r: rock ? 2.4 : 3.2, kind: rock ? 'rock' : 'tree' });
  }
  if (what || S.sig === 'lift' || S.sig === 'open') S.obs.sort((p, q) => p.y - q.y);
  S.gates.push(gate);
  G.px = G.x; G.py = G.y; G.x = gate.x; G.y = gate.y; G.n++;
  G.w = gate.w; G.single = gate.kind === 'single'; G.closed = gate.kind === 'closed'; G.out = gate.out || null;
  if (!G.pondNext) delete G.setup;
  if (what === 'pond') G.pond = true; else delete G.pond;
  G.alt = gate.alt || null;
  if (!G.alt) delete G.alt;
  G.alt2 = gate.alt2 || null;
  if (!G.alt2) delete G.alt2;
}

// spec: { t, gates, feat } for a run on the clock; nothing for the open hill.
export function newRun(mode, course, seed, spec = null) {
  const S = {
    mode, course: mode === 'course' ? clamp(course | 0, 1, lastCourse()) : 0, seed, rs: seed | 0,
    x: WIDE / 2, y: 0, vx: 0, speed: 0, tx: WIDE / 2,
    time: 0, made: 0, missed: 0, falls: 0, streak: 0, bestStreak: 0, down: 0, next: 0,
    gates: [], obs: [], finish: null, started: false, ended: false,
    gen: { c: WIDE / 2, side: 1, x: WIDE / 2, y: 0, n: 0 },
  };
  if (rnd(S) < 0.5) S.gen.side = -1;
  if (mode !== 'open') {
    const sp = spec || specOf(S.course);
    Object.assign(S, { t: sp.t, feat: sp.feat, count: sp.gates, patches: [], ramps: [], crests: [], chutes: [], air: 0, jumps: 0, bonus: 0 });
    if (sp.light) S.light = sp.light;
    if (sp.mix) S.mix = true;
    // Dials for a course's difficulty: extra speed, a gate-width factor, and the share of
    // gates that bring a new thing. None of the first twelve courses sets them.
    for (const k of ['fast', 'wide', 'p', 'dyx', 'swingx', 'sig', 'gold']) if (sp[k] != null) S[k] = sp[k];
    S.cornices = []; S.ridges = []; S.creeks = []; S.walls = []; S.flats = []; S.slush = []; S.ponds = []; S.gusts = [];
    for (let i = 0; i < sp.gates; i++) addGate(S);
    S.finish = S.gen.y + RUNOUT;
    if (S.sig === 'pond') {
      // the finale: a long pond in the runout, straight down to the finish
      S.finish += FINALE_POND;
      S.ponds.push({ y0: r1(S.gen.y + 14), y1: r1(S.finish - 10), ph: 1.3, finale: true });
    }
  } else {
    Object.assign(S, { patches: [], ramps: [], crests: [], chutes: [], cornices: [], ridges: [], creeks: [], walls: [], flats: [], slush: [], ponds: [], gusts: [], air: 0, jumps: 0, bonus: 0 });
    // a deeper start (OPEN_START): the hill as it is that far down, its first gate where the top's is
    const from = spec && spec.from > 0 ? spec.from | 0 : 0;
    if (from) { S.from = from; S.gen.n = from; S.gen.y = START - grade(S, from).dy; }
    while (S.gen.y < 320) addGate(S);
  }
  return S;
}
// A set course is the same every time: its seed is its number.
export const newCourse = n => newRun('course', n, 7919 * n + 101);

// The course of the day (`day` is a date as a number, 20261208), like a newspaper puzzle:
// easiest on Monday and hardest on Sunday. Weekdays draw
// only on what Green and Blue have (and the far-across gates); Saturday skis like Black, Sunday
// like Double black.
const WEEK = [
  /* Sun */ { t: 1.25, n: 3, ...DOUBLE }, /* Mon */ { t: 0.2, n: 1 }, /* Tue */ { t: 0.4, n: 1 }, /* Wed */ { t: 0.55, n: 2 },
  /* Thu */ { t: 0.7, n: 2 }, /* Fri */ { t: 0.85, n: 2, any: true }, /* Sat */ { t: 1.08, n: 3, ...BLACK },
];
const EASY = ['single', 'deep', 'ice', 'tight', 'jump'];
// DAILY (Jack, 2026-12-15, "your read" on the daily review): Monday to Thursday deal their six
// things from one deck shuffled for the week, so no thing comes twice in those four days; Friday's
// two are any but Thursday's. Each weekday plays like a run, shown as its mark on Today's sign and
// card. v: the version of the daily courses (a day's best from an older version is not today's).
export const DAILY = { v: 2 };
const DECK = [...EASY, 'delay'];
const LIKE = [3, 0, 0, 1, 1, 1, 2];        // Sun..Sat: Double black, Green, Green, Blue, Blue, Blue, Black
export const weekdayOf = day => new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100).getDay();
// days since 1 January 1970 (a Thursday), for the week a date is in
const daysOf = day => Math.round(Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100) / 864e5);
export const likeOf = day => LIKE[weekdayOf(day)];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekdayName = day => WEEKDAYS[weekdayOf(day)];
// The week's deck: Monday's thing, Tuesday's, Wednesday's two, Thursday's two.
export function weekDeck(day) {
  const week = Math.floor((daysOf(day) - 4) / 7), h = { rs: (week * 7919 + 13) | 0 }, deck = DECK.slice();
  rnd(h);
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd(h) * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
const DEALT = { 1: [0, 1], 2: [1, 2], 3: [2, 4], 4: [4, 6] };   // Mon..Thu: the deck's slice
// (Friday to Sunday: draw `again` > 0 gives another pick, for a day whose first won't ski clean)
export function dailyThings(day, again = 0) {
  const wd = weekdayOf(day), w = WEEK[wd];
  if (DEALT[wd]) return weekDeck(day).slice(...DEALT[wd]);
  const h = { rs: (day * 13 + 5 + again * 104729) | 0 };
  rnd(h);
  const thu = wd === 5 ? weekDeck(day).slice(...DEALT[4]) : [];
  const pool = thingsNow().filter(f => !thu.includes(f)), feat = [];
  while (feat.length < w.n) { const f = pool[Math.floor(rnd(h) * pool.length)]; if (!feat.includes(f)) feat.push(f); }
  return feat;
}
export function newDaily(day) {
  const w = WEEK[weekdayOf(day)], h = { rs: day | 0 };
  rnd(h);
  const pool = w.any || w.fast ? thingsNow() : EASY.slice();
  const { n, any, ...dials } = w;
  // the same day always gives the same course; one the hint line can't ski clean is
  // drawn again (Jack's rule: every course clean on the hint line); with the deck, a weekday keeps
  // its things and only the layout is drawn again, a weekend day picks again every fourth draw
  const tries = 16;
  for (let k = 0; ; k++) {
    const dealt = dailyThings(day, k >> 2);
    const feat = dealt.slice();
    while (feat.length < n) { const f = pool[Math.floor(rnd(h) * pool.length)]; if (!feat.includes(f)) feat.push(f); }
    const S = newRun('daily', 0, (day * 31 + 7 + k * 977) | 0, { ...dials, gates: 20 + Math.floor(rnd(h) * 5), feat: Object.keys(FEATURES).filter(f => feat.includes(f)), mix: n > 2 });
    S.day = day;
    if (k >= tries) return S;
    const T = structuredClone(S);
    for (let i = 0; i < 60 * 300 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); }
    if (!T.falls && !T.missed) return S;
  }
}
export const dayOf = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export const passed = S => S.made + S.missed;
export const chancesLeft = S => Math.max(0, CHANCES - S.missed - S.falls);
// A course's time with its penalties, to a hundredth.
// A long jump landed in its zone takes BONUS off.
export const total = S => Math.round((S.time + S.missed * PENALTY - (S.bonus || 0)) * 100) / 100;

// Where the skier is heading: the thumb's place across the slope.
// Where across the slope, at the skier's distance down, the straight way from the last gate
// to the next one runs. Nothing is ever put on it, so it's where a fallen skier gets up.
export function clearX(S, y = S.y) {
  const b = S.gates[S.next];
  if (!b) return S.x;
  const a = S.next > 0 ? S.gates[S.next - 1] : { x: WIDE / 2, y: 0 };
  const u = clamp((y - a.y) / ((b.y - a.y) || 1), 0, 1);
  return clamp(a.x + (b.x - a.x) * u, EDGE, WIDE - EDGE);
}
// The safe way at distance y down: the middle of a ridge's lane if there is one there,
// otherwise the clear line between the gates.
export function laneX(S, y) {
  for (const r of S.ridges || []) if (y >= r.y0 && y <= r.y1) return ridgeAt(r, y).x;
  return clearX(S, y);
}
// The player steering (thumb, keys or Hint's autopilot) ends the moment's hold after getting up.
export function steer(S, tx) { S.hold = false; S.tx = clamp(tx, EDGE, WIDE - EDGE); }

// What the skier is on: 'deep', 'ice', 'moguls', 'berm' or null. A berm is only its outer half.
export function under(S) {
  if (S.air > 0 || !S.patches) return null;
  for (const p of S.patches) {
    if (p.kind === 'zone' || Math.abs(p.y - S.y) > p.ry || !inPatch(p, S.x, S.y)) continue;
    if (p.kind === 'berm' && (S.x - p.x) * p.side < -2) continue;
    return p.kind;
  }
  return null;
}
// On moguls, how much of the way into a dip the skier is: 1 in a dip, 0 on top of a bump.
export const dip = S => 1 - heightAt(S, S.x, S.y);

// A fall: the skier goes down, sliding on as far as FALL.slide lets them, away from what they
// hit, but never as far as the next gate. S.fall keeps how, for the drawing.
function goDown(S, what, from, rise) {
  S.slip = 0;
  S.falls++; S.streak = 0; S.flow = 0;
  const v = S.speed;
  let dist = 0, dx = 0;
  if (FALL.slide > 0 && what !== 'ridge' && what !== 'creek' && what !== 'pond') {
    dist = (v * v) / (2 * SLIDE_DECEL) * FALL.slide;
    const g = S.gates[S.next];
    if (g) dist = Math.min(dist, g.y - 2.5 - S.y);
    if (S.finish != null) dist = Math.min(dist, S.finish - 1 - S.y);
    dist = Math.max(0, dist);
    dx = clamp(S.vx / (v || 1) * 0.6 + (from && from.x != null && what !== 'log' ? Math.sign(S.x - from.x) * 0.35 : 0), -0.8, 0.8);
  }
  const t = dist > 0 && v > 0 ? (2 * dist) / v : 0;
  S.fall = { at: S.time, x: S.x, y: S.y, v, vx: S.vx, what, dist, dx, t, hard: v > 26 };
  if (dist > 0) (S.grooves = S.grooves || []).push({ x0: S.x, y0: S.y, x1: clamp(S.x + dx * dist, EDGE, WIDE - EDGE), y1: S.y + dist });
  S.down = TUNE.down + t; S.vx = 0; S.speed = 0;
  S.rise = rise;                     // null: worked out once the slide stops
}

// Moves the run on by dt seconds. Returns what happened:
// { gate, made }, { fall }, { jump }, { land }, { finish }, { out }.
export function step(S, dt) {
  const ev = [];
  if (S.ended) return ev;
  S.started = true;
  S.time += dt;
  if (S.down > 0) {
    // Getting up after a fall: the skier picks themselves up and steps back onto the clear
    // line between the gates, then sets off straight down it (Jack, 2026-12-11: in the
    // narrows a skier got up among the trees and fell again in the same spot).
    S.down = Math.max(0, S.down - dt);
    const f = S.fall, e = f ? S.time - f.at : Infinity;
    if (f && e < f.t) {
      // still sliding, slowing evenly to a stop
      const k = e / f.t, p = k * (2 - k);
      S.y = f.y + f.dist * p;
      S.x = clamp(f.x + f.dx * f.dist * p, EDGE, WIDE - EDGE);
      return ev;
    }
    if (S.rise == null && f) S.rise = clearX(S);
    if (S.rise != null) {
      if (f) {
        // stays down a moment, then up, then steps across to the line
        const p = clamp((e - f.t) / TUNE.down, 0, 1), q = clamp((p - 0.55) / 0.45, 0, 1);
        if (f.from == null) f.from = S.x;
        S.x = f.from + (S.rise - f.from) * q * q * (3 - 2 * q);
      } else S.x += (S.rise - S.x) * Math.min(1, dt * 6);
      if (f && f.climb != null) {
        // out of the creek bed and up the far bank (or wading out of a pond)
        const q = clamp((e - f.t) / (f.ct || TUNE.down), 0, 1);
        S.y = f.y + (f.climb - f.y) * q * q * (3 - 2 * q);
      }
      if (!S.down) { S.x = S.rise; S.tx = S.x; S.vx = 0; S.rise = null; S.hold = S.time + GRACE; S.pwant = null; S.lat = 0; S.calm = S.time + GRACE + SLUSH_CALM; ev.push({ up: true }); }
    }
    return ev;
  }
  const g = grade(S, passed(S));
  const flying = S.air > 0;
  const y0 = S.y;
  if (flying) {
    // In the air: no turning, no slowing, nothing to hit.
    S.tx = clamp(S.tx + S.vx * dt, EDGE, WIDE - EDGE);
    S.air = Math.max(0, S.air - dt);
    if (!S.air) {
      const z = S.flight && S.flight.zone;
      const inZone = !!z && inZoneAt(z, S.x, S.y + S.speed * dt);
      if (inZone) S.bonus = Math.round(((S.bonus || 0) + BONUS) * 100) / 100;
      let hard = 0;
      if (z && !inZone && JUMPS.knuckle) {
        // short of the zone is the flat before the landing slope: a hard landing; past it, less so
        hard = S.y < z.y ? JUMPS.knuckle : JUMPS.knuckle / 2;
        S.speed *= 1 - hard;
      }
      S.flight = null;
      S.landAt = S.time;
      if (z) {
        // where and how it came down, for the drawing (LANDED)
        z.got = inZone;
        (S.landings || (S.landings = [])).push({ x: r1(S.x), y: r1(S.y), at: S.time, how: landHow(z, S, inZone), z });
      }
      ev.push({ land: true, zone: inZone, hard, ...(z ? { how: landHow(z, S, inZone) } : {}) });
    }
  } else {
    // Just up after a fall: for a moment (GRACE), unless the player steers first, keep to the
    // clear way (along a ridge's lane, or toward the next gate). Only a moment, so not
    // steering never skis a course for you (Jack, 2026-12-11).
    if (S.hold && S.time < S.hold) S.tx = clamp(laneX(S, S.y + 3), EDGE, WIDE - EDGE);
    else S.hold = false;
    const on = under(S);
    const want = clamp((S.tx - S.x) * TUNE.follow, -TUNE.maxv, TUNE.maxv);
    const d = on === 'moguls' ? dip(S) : 1;
    S.bump = on === 'moguls' ? 1 - d : 0;
    // over a crest's top the skis go light: little grip, more the faster you go
    const onTop = CRESTS.light && (S.crests || []).find(c => S.y > c.y - 1.5 && S.y < c.y + 4);
    const light = onTop ? 1 - CRESTS.light * Math.min(1, S.speed / g.speed) : 1;
    const carve = light * TUNE.carve * (on === 'camber' ? CAMBER.grip : on === 'ice' ? TUNE.iceCarve * ICE.grip : on === 'deep' ? TUNE.deepCarve : on === 'moguls' ? MOGULS.turn + (1 - MOGULS.turn) * d : on === 'berm' ? 1.3 : 1) * dt;
    const vx0 = S.vx;
    S.vx += clamp(want - S.vx, -carve, carve);
    // on ice the body keeps sliding the old way when the skis turn (ICE.drift)
    if (on === 'ice' && ICE.drift) S.slip = (S.slip || 0) - (S.vx - vx0) * ICE.drift;
    // too sharp a turn on ice skids: the skis slide out wide and scrape off speed (ICE.skid)
    S.need = on === 'ice' ? Math.abs(want - S.vx) : 0;
    if (on === 'ice' && ICE.skid && S.need > ICE.skid && !(S.skidAt > S.time - 0.45) && Math.abs(S.vx) > 6) {
      S.skidAt = S.time;
      S.slip = (S.slip || 0) + Math.sign(S.vx) * ICE.slide;
      S.speed *= 1 - ICE.loss;
      S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
      S.flow = 0;
      ev.push({ skid: true, wobble: true });
    }
    if (S.slip) {
      S.slip *= Math.exp(-dt / (on === 'ice' ? ICE.hold : 0.08));
      if (on === 'ice' && ICE.scrape) S.speed *= 1 - Math.min(0.5, Math.abs(S.slip) * ICE.scrape * dt);
      const sc = S.scrapes || (S.scrapes = []), lq = sc[sc.length - 1];
      if (Math.abs(S.slip) > 1.5 && on === 'ice' && !(lq && Math.hypot(lq.x - S.x, lq.y - S.y) < 0.8)) sc.push({ x: r1(S.x), y: r1(S.y), s: Math.sign(S.slip), k: Math.min(1, Math.abs(S.slip) / 12) });
      if (Math.abs(S.slip) < 0.05) S.slip = 0;
    }
    // how hard the skis are edging: how fast the sideways speed changes, smoothed (for ponds)
    S.edgeA = (S.edgeA || 0) + (Math.abs(S.vx - vx0) / dt - (S.edgeA || 0)) * Math.min(1, dt / 0.1);
    // how hard the thumb is yanking: how fast the sideways speed it asks for changes (per tenth
    // of a second), smoothed over a tenth of a second. A steady traverse asks the same all along.
    const jerk = S.pwant == null ? 0 : Math.abs(want - S.pwant) / dt * 0.1;   // how much the ask changed, per tenth of a second
    S.pwant = want;
    S.lat = (S.lat || 0) + (jerk - (S.lat || 0)) * Math.min(1, dt / 0.1);
    // (not while getting going again after a fall: Jack, 2026-12-13, fell again at once, over and over)
    if (onSlush(S) && S.lat > SLUSH.grab && !(S.grabAt > S.time - 0.35) && !(S.calm > S.time)) {
      // a yank the slush won't take: it grabs the skis
      const again = S.grabAt > S.time - SLUSH.again;   // grabbed twice running throws you down
      S.grabAt = S.time;
      if (S.lat > SLUSH.grab * SLUSH.fall || again) { goDown(S, 'slush', null, S.x); ev.push({ fall: true, slush: true }); return ev; }
      S.speed *= 1 - SLUSH.loss;
      S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
      S.flow = 0;
      ev.push({ grab: true, wobble: true });
    }
    // smooth in slush: after a second of turning without yanking, the tracks glow and a chime
    // says so (the same glow as flowing through moguls); a grab ends it
    const inSl = onSlush(S);
    if (inSl) {
      S.smooth = S.lat < SLUSH.grab * 0.5 && !(S.grabAt > S.time - 0.35) ? (S.smooth || 0) + dt : 0;
      if (S.smooth >= SLUSH_FLOW && (S.flow || 0) < 5) { S.flow = 5; ev.push({ flow: true }); }
      else if (!S.smooth) S.flow = 0;
    } else if (S.inSl) { S.flow = 0; S.smooth = 0; }
    S.inSl = inSl;
    if (on === 'moguls' && (MOGULS.push || MOGULS.jolt || MOGULS.wobble)) {
      // the mound's own slope: its side pushes you off sideways, its face slows you
      const e = 0.3, b = buildAt(S, S.x, S.y);
      const hx = b * (bumpAt(S.x + e, S.y) - bumpAt(S.x - e, S.y)) / (2 * e), hy = b * (bumpAt(S.x, S.y + e) - bumpAt(S.x, S.y - e)) / (2 * e);
      S.vx -= MOGULS.push * hx * Math.min(1.5, S.speed / 50) * dt;
      if (hy > 0) S.speed -= MOGULS.jolt * hy * S.speed * dt;
      // square into a steep face at full speed: a wobble (it can't come again for a moment)
      const steep = 0.55 * Math.PI / (2 * 0.62 * MOGULS.size);
      if (MOGULS.wobble && hy > steep && Math.abs(hx) < 0.6 * hy && S.speed > 0.85 * g.speed && !(S.wobbleAt > S.time - 0.8)) {
        S.wobbleAt = S.time;
        S.speed *= 1 - MOGULS.wobble;
        S.stumble = { at: S.time, side: Math.sign(S.vx) || 1 };
        S.flow = 0;
        ev.push({ wobble: true });
      }
    }
    let banked = 0;
    if (on === 'berm' && (BERM.bank || BERM.sling)) {
      // up the wall: it turns you back toward the inside, and keeps (or adds) your speed
      const p = S.patches.find(q => q.kind === 'berm' && inPatch(q, S.x, S.y));
      if (p) banked = bankAt(p, S.x, S.y);
      // over the lip (BANKS.lip): too high, the skis run off the top of the wall
      if (p && BANKS.lip && banked >= BANKS.lip && !(S.lipAt > S.time - 0.8) && S.vx * p.side > 0) {
        S.lipAt = S.time; S.speed *= 0.7; S.sling = 0; S.vx *= 0.3;
        S.stumble = { at: S.time, side: p.side }; S.flow = 0;
        ev.push({ lip: true, wobble: true });
      }
      // below the band (BANKS.band) the wall does nothing for you
      if (banked < BANKS.band) banked = 0;
      if (p) S.vx -= p.side * BERM.bank * banked * dt;
    }
    // the speed a bank's wall gave you carries on out of the turn, fading over about a second
    if (BERM.sling) S.sling = Math.max(banked * BERM.sling, (S.sling || 0) * Math.exp(-dt / BERM_CARRY));
    if (on === 'moguls' && MOGULS.flow) {
      // a row passed: clean if the skier stayed off the mounds' tops (lower 60%) all through it
      const B = MOGULS.size, row = Math.floor((S.y - B / 2) / B);
      S.mpeak = Math.max(S.mpeak || 0, 1 - d);
      if (S.mrow != null && row !== S.mrow) {
        if (S.mpeak < 0.6) { S.flow = (S.flow || 0) + 1; if (S.flow === 5) ev.push({ flow: true }); }
        else S.flow = 0;
        S.mpeak = 0;
      }
      S.mrow = row;
    } else if (S.mrow != null) { S.mrow = null; S.flow = 0; }
    const flow = on === 'moguls' && MOGULS.flow ? 1 + MOGULS.flow * Math.min(1, (S.flow || 0) / 5) : 1;
    // on a wall: faster, and a sideways skid sheds more speed
    const steep = onWall(S) ? WALL.steep : 1, scrub = steep > 1 ? WALL.scrub : TUNE.scrub;
    const top = (onSlush(S) ? SLUSH.drag : 1) * steep * g.speed * (on === 'ice' ? TUNE.iceFast : on === 'berm' && !(BANKS.band && !banked) ? TUNE.bermFast : 1 - scrub * Math.abs(S.vx) / TUNE.maxv) * (on === 'deep' ? TUNE.deep : on === 'moguls' ? 0.92 * flow : 1) * (1 + (S.sling || 0));
    if (onFlat(S)) {
      // skating: a quick flick of the thumb, the other way from the last one, pushes you on
      const K = S.sk || (S.sk = { x: S.tx, t: S.time, px: S.tx, dir: 0, last: -9 });
      const mv = S.tx - K.px; K.px = S.tx;
      if (Math.abs(mv) < 1e-6 || (mv > 0) !== (S.tx > K.x) || S.time - K.t > 0.22) { K.x = S.tx - mv; K.t = S.time - dt; }
      const d = S.tx - K.x, dir = Math.sign(d);
      if (Math.abs(d) >= FLATS.flick && dir !== K.dir && S.time - K.last >= 0.3) {
        K.dir = dir; K.last = S.time; K.x = S.tx; K.t = S.time;
        if (S.speed < FLATS.cap * g.speed) { S.speed = Math.min(FLATS.cap * g.speed, S.speed + FLATS.kick); ev.push({ skate: dir }); }
        (S.skates || (S.skates = [])).push({ x: r1(S.x), y: r1(S.y), dir, t: S.time });   // the track the pushing ski leaves
      }
    } else if (S.sk) S.sk = null;
    if (onFlat(S)) {
      // on a flat: you keep less speed, turning costs more, and it bleeds away slowly
      const ftop = FLATS.slow * g.speed * (1 - FLATS.scrub * Math.abs(S.vx) / TUNE.maxv) * (on === 'deep' ? TUNE.deep : 1);
      // friction (bleed, steady) and the air (drag, more the faster), more again turning
      if (S.speed > ftop) S.speed = Math.max(ftop, S.speed - (FLATS.bleed + (FLATS.drag || 0) * S.speed) * (1 + 2 * Math.abs(S.vx) / TUNE.maxv) * dt);
      else S.speed = Math.min(ftop, S.speed + TUNE.push * 0.3 * dt);
    } else if (onPond(S)) {
      // skimming: nothing pushes you on, the water drags, and turning digs the skis in
      // (drag and sink are set for a hill speed of POND_REF, and scale with the hill's: the same
      // pond is as hard on a slower course or early on the Open hill)
      const k = g.speed / POND_REF;
      S.speed -= (POND.drag * k + POND.edge * S.edgeA) * dt;
    } else S.speed += clamp(top - S.speed, -TUNE.brake * dt, TUNE.push * steep * (onSlush(S) ? SLUSH.push : 1) * dt);
  }
  if (!flying && S.down === 0 && S.ponds && S.ponds.length) {
    const w = pondAt(S);
    if (w && !S.inPond) { S.inPond = w; ev.push({ skim: w, speed: S.speed }); }
    if (!w && S.inPond) { if (!S.inPond.sunk) { ev.push({ skimmed: S.inPond }); if (S.pondHelp) S.pondHelp--; } S.inPond = null; }
    if (w) S.sinkAt = POND.sink * g.speed / POND_REF;     // (for the drawing: how near sinking)
    if (w && S.speed < S.sinkAt) {
      // too slow to stay up: in you go, and wade out to the far bank
      w.sunk = true; S.inPond = null;
      goDown(S, 'pond', null, null);
      S.fall.climb = w.y1 + 1.5; S.fall.ct = TUNE.down + POND.wade; S.down = S.fall.ct;
      ev.push({ fall: w, sink: true, first: !S.sunk });
      S.sunk = (S.sunk || 0) + 1;
      if (POND.help) S.pondHelp = POND.help;
      return ev;
    }
  }
  if (!flying && S.patches) {
    // on an off-camber tilt the skis slide out, down the tilt, the faster the more
    const p = S.patches.find(q => q.kind === 'camber' && inPatch(q, S.x, S.y));
    if (p) S.x += p.side * CAMBER.slip * Math.min(1.2, S.speed / g.speed) * dt;
  }
  // in a squall the wind pushes you sideways, in the air too
  S.wind = S.down > 0 ? 0 : gustAt(S);
  if (S.wind) S.x += S.wind * dt;
  S.x += (S.vx + (S.slip || 0)) * dt;
  if (S.x < EDGE || S.x > WIDE - EDGE) { S.x = clamp(S.x, EDGE, WIDE - EDGE); S.vx = 0; S.slip = 0; }
  S.y += S.speed * dt;

  // a closed gate: which side of its flags the skier is on as they reach the top flag
  const cg = S.gates[S.next];
  if (cg && cg.kind === 'closed' && cg.top == null && S.y >= cg.y - cg.h / 2) { cg.top = Math.sign(S.x - cg.x) || 1; cg.topNear = !flying && Math.abs(S.x - cg.x) < TUNE.pole; }
  while (S.next < S.gates.length && (S.gates[S.next].kind === 'closed' ? S.gates[S.next].y + S.gates[S.next].h / 2 : S.gates[S.next].y) <= S.y) {
    const gate = S.gates[S.next++];
    const made = gate.kind === 'closed' ? gate.top != null && (Math.sign(S.x - gate.x) || 1) !== gate.top
      : gate.kind === 'single' ? (S.x - gate.pole) * gate.pass >= 1
      : Math.abs(S.x - gate.x) <= gate.w / 2 || (!!gate.alt && Math.abs(S.x - gate.alt.x) <= gate.alt.w / 2) || (!!gate.alt2 && Math.abs(S.x - gate.alt2.x) <= gate.alt2.w / 2);
    gate.state = made ? 1 : 2;
    gate.at = S.time;
    if (made) { S.made++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); } else { S.missed++; S.streak = 0; S.flow = 0; }
    ev.push({ gate, made, streak: S.streak, last: timed(S) && gate.n === S.gates.length });
    const mode = S.flagHit || FLAG_HIT.mode, hit = mode === 'none' || flying ? null : polesAt(gate, S.x)[0] || (gate.topNear ? { x: gate.x, i: 0 } : null);
    if (hit) {
      S.touched = (S.touched || 0) + 1;
      // A real gate pole is hinged at the snow on a spring. The skier's push knocks it the
      // way the skier is going (mostly down the hill), harder the faster and the more square
      // the hit; then it springs back. A square hit takes the most speed; a glancing one
      // takes less and nudges the skier away from the pole.
      const v = Math.hypot(S.vx, S.speed) || 1, k = clamp(1 - Math.abs(S.x - hit.x) / TUNE.pole, 0, 1);
      gate.hit = { i: hit.i, x: hit.x, at: S.time, ux: S.vx / v, uy: S.speed / v, a: clamp((0.45 + 0.9 * k) * Math.min(1, v / 24), 0.3, 1.35), dir: Math.sign(S.vx) || 1, mode };
      if (mode === 'fall') { goDown(S, 'pole', hit, S.x); ev.push({ fall: gate, pole: true }); }
      else {
        const most = S.hitCost != null ? S.hitCost : mode === 'flex' ? TUNE.hitCost : FLAG_HIT.cost[mode];
        S.speed *= 1 - most * (0.3 + 0.7 * k);
        S.vx += Math.sign(S.x - hit.x || 1) * (1 - k) * TUNE.nudge * v;
        ev.push({ pole: gate, mode, square: k });
      }
    } else if (!flying) {
      // under the cloth: which way each flag's cloth hangs, from its pole into the gate
      const near = polesAt(gate, S.x, TUNE.flap).find(p => (S.x - p.x) * (gate.kind === 'single' ? gate.pass : p.i % 2 ? -1 : 1) > 0);
      if (near) gate.flap = { i: near.i, at: S.time };
    }
  }
  if (!flying && CRESTS.hop && S.crests) {
    // off the top at speed: a short flight
    for (const c of S.crests) {
      if (c.hopped || c.y <= y0 || c.y > S.y) continue;
      c.hopped = true;
      const from = CRESTS.from, k = (S.speed / g.speed - from) / (1 - from);
      if (k <= 0) continue;
      S.air = CRESTS.hop * Math.min(1.3, k);
      S.flight = { air: S.air, zone: null };
      ev.push({ jump: c, crest: true });
    }
  }
  if (!flying && S.cornices) {
    for (const c of S.cornices) {
      if (c.used || c.y <= y0 || c.y > S.y) continue;
      c.used = true;
      S.air = c.air * clamp(S.speed / g.speed, 0.4, 1.3);
      S.flight = { air: S.air, zone: null };
      S.jumps = (S.jumps || 0) + 1;
      ev.push({ jump: c, cornice: true });
    }
  }
  if (!flying && S.ramps) {
    for (const r of S.ramps) {
      if (r.used || r.y <= y0 || r.y > S.y || Math.abs(S.x - r.x) > r.half) continue;
      r.used = true;
      S.air = (r.air || AIR) * clamp(S.speed / g.speed, 0.4, 1.3);
      S.flight = { air: S.air, zone: r.zone || null };
      S.jumps = (S.jumps || 0) + 1;
      ev.push({ jump: r });
    }
  }
  if (!(S.air > 0) && S.ridges && S.down === 0) {
    // off a ridge's lane is a fall; the skier is set back on it
    for (const r of S.ridges) {
      if (S.y < r.y0 + 2 || S.y > r.y1 - 2) continue;
      const { x: cx, half } = ridgeAt(r, S.y);
      if (r.edge && Math.abs(S.x - cx) > half - r.edge && Math.abs(S.x - cx) <= half) {
        // the crumbling edge: it drags at your skis, a warning before the drop
        S.speed *= 1 - 0.35 * dt;
        if (!(S.edgeAt > S.time - 0.5)) ev.push({ edge: r, side: Math.sign(S.x - cx) || 1 });
        S.edgeAt = S.time;
      }
      if (Math.abs(S.x - cx) > half) {
        S.x = clamp(S.x, cx - half - 1.5, cx + half + 1.5);
        goDown(S, 'ridge', null, cx);   // climbs back up onto the middle of the lane
        ev.push({ fall: r, ridge: true });
      }
      break;
    }
  }
  if (S.creeks && S.down === 0) {
    // crossing a creek: on a bridge, or down into the creek bed (or through the water)
    for (const c of S.creeks) {
      if (c.used) continue;
      const cy = creekY(c, S.x);
      if (!(y0 < cy && S.y >= cy)) continue;
      c.used = true;
      if (S.air > 0) break;                        // flown over it
      const b = bridgeAt(c, S.x);
      if (b) { if (!b.line) S.speed *= 1 - BRIDGE.soft; ev.push({ bridge: c, narrow: !!b.line }); break; }
      S.y = cy;
      goDown(S, 'creek', null, null);
      S.fall.climb = cy + c.h + 1.2;
      ev.push({ fall: c, creek: true });
      break;
    }
  }
  if (!(S.air > 0) && S.down === 0) {
    for (const o of S.obs) {
      if (o.hit || Math.abs(o.y - S.y) > 6) continue;
      const struck = o.kind === 'log'
        ? (o.tan ? logHit(o, S) : Math.abs(o.y - S.y) < 1 + SKIER && Math.abs(o.x - S.x) < o.half + SKIER / 2)
        : Math.hypot(o.x - S.x, o.y - S.y) < rOf(o) + SKIER;
      if (struck) {
        o.hit = true;
        // only grazed a tree or rock: a stumble that costs speed and pushes the skier off it.
        // How deep is how far inside the edge the skier's line runs, across the hill.
        const depth = o.kind === 'log' ? Infinity : rOf(o) + SKIER - Math.abs(o.x - S.x);
        if (depth < FALL.stumble) {
          S.speed *= 1 - STUMBLE_COST;
          S.vx += (Math.sign(S.x - o.x) || 1) * 14;
          S.stumble = { at: S.time, side: Math.sign(S.x - o.x) || 1 };
          ev.push({ stumble: o });
          break;
        }
        goDown(S, o.kind || 'tree', o, FALL.slide > 0 ? null : clearX(S));
        ev.push({ fall: o });
        break;
      }
    }
  }
  tally(S, ev, dt);
  for (const e of ev) {
    if ((e.fall || (e.gate && !e.made)) && S.firstSlip == null) S.firstSlip = S.made;
    if (e.pole && S.firstTouch == null) S.firstTouch = S.made;
  }
  if (timed(S)) {
    if (S.y >= S.finish) { S.ended = true; ev.push({ finish: true }); }
  } else {
    if (!S.free && chancesLeft(S) === 0) { S.ended = true; ev.push({ out: true }); }
    while (S.gen.y < S.y + 320) addGate(S);
    // What is well behind is forgotten.
    while (S.gates.length && S.gates[0].y < S.y - 90 && S.next > 0) { S.gates.shift(); S.next--; }
    while (S.obs.length && S.obs[0].y < S.y - 90) S.obs.shift();
    for (const k of ['patches', 'ramps', 'crests', 'cornices']) while (S[k] && S[k].length && S[k][0].y < S.y - 90) S[k].shift();
    while (S.chutes && S.chutes.length && S.chutes[0].y1 < S.y - 90) S.chutes.shift();
    while (S.ridges && S.ridges.length && S.ridges[0].y1 < S.y - 90) S.ridges.shift();
    while (S.walls && S.walls.length && S.walls[0].y1 < S.y - 90) S.walls.shift();
    while (S.flats && S.flats.length && S.flats[0].y1 < S.y - 90) S.flats.shift();
    while (S.slush && S.slush.length && S.slush[0].y1 < S.y - 90) S.slush.shift();
    while (S.ponds && S.ponds.length && S.ponds[0].y1 < S.y - 90) S.ponds.shift();
    while (S.gusts && S.gusts.length && S.gusts[0].y1 < S.y - 90) S.gusts.shift();
    while (S.skates && S.skates.length && S.skates[0].y < S.y - 90) S.skates.shift();
    while (S.creeks && S.creeks.length && S.creeks[0].y < S.y - 90) S.creeks.shift();
  }
  return ev;
}

// The line a good skier takes: through each gate a little to the side the next turn is
// on, so that turn can start sooner. Returns points from the skier through the next
// `count` gates.
// In a field of moguls, the way through the troughs. Mounds are staggered, so the troughs run
// diagonally: from a gap in one row, the next row has a gap half a mound to either side. Gates
// alternate sides, so the way from one gate to the next is already a diagonal: the way through
// keeps to the trough nearest it, turning only at the gates, as a skier would. (Weaving every
// row meant a turn about four times a second, more than a thumb can do: Jack, 2026-12-12.) Where
// the next gate is nearly straight below, there's no trough that way, and the way stays straight.
const TROUGHS = new WeakMap();   // each run's ways through, worked out once (kept out of saves)
function troughWay(S, i) {
  const B = MOGULS.size, key = B + ':' + i;
  let memo = TROUGHS.get(S); if (!memo) TROUGHS.set(S, memo = {});
  if (key in memo) return memo[key];
  const g = S.gates[i], prev = S.gates[i - 1] || { x: WIDE / 2, y: 0 };
  let way = null;
  if (g && S.patches && Math.abs(g.x - prev.x) / ((g.y - prev.y) || 1) >= 0.3) {
    const at = y => prev.x + (g.x - prev.x) * (y - prev.y) / ((g.y - prev.y) || 1);
    const gapNear = (k, x) => { const o = WIDE / 2 + (((k % 2) + 2) % 2 ? B / 2 : 0) + B / 2; return o + Math.round((x - o) / B) * B; };
    const inside = (x, y) => S.patches.some(q => q.kind === 'moguls' && inPatch({ ...q, rx: q.rx - 2, ry: q.ry - 2 }, x, y));
    const k0 = Math.ceil((prev.y + B * 0.75 - B / 2) / B), k1 = Math.floor((g.y - B * 0.75 - B / 2) / B);
    const rows = [], s0 = Math.sign(g.x - prev.x);
    let x = null;
    for (let k = k0; k <= k1; k++) {
      const y = k * B + B / 2;
      if (!inside(at(y), y)) { if (x != null) break; continue; }
      if (x == null) x = gapNear(k, at(y));
      else x += (x - at(y)) * s0 > B * 0.3 ? -s0 * B / 2 : s0 * B / 2;   // along the diagonal, unless it has run ahead
      rows.push({ y, x });
    }
    if (rows.length > 1) way = rows;
  }
  return (memo[key] = way);
}
function troughX(S, x, y) {
  const way = troughWay(S, S.next), B = MOGULS.size;
  if (!way) return x;
  const first = way[0], last = way[way.length - 1];
  if (y <= first.y - B || y >= last.y + B) return x;
  if (y <= first.y) return x + (first.x - x) * (y - (first.y - B)) / B;
  if (y >= last.y) return last.x + (x - last.x) * (y - last.y) / B;
  const j = way.findIndex(w => w.y > y), a = way[j - 1], b = way[j];
  return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
}
export function line(S, count = 4) {
  const pts = [{ x: S.x, y: S.y }];
  for (let i = S.next; i < Math.min(S.gates.length, S.next + count); i++) {
    const g = S.gates[i], before = pts[pts.length - 1], after = S.gates[i + 1] || g;
    const room = Math.max(0, g.w / 2 - 3.5);
    pts.push({ x: g.x + clamp((before.x + after.x) / 2 - g.x, -room, room), y: g.y });
  }
  if (S.finish != null && S.next + count >= S.gates.length) pts.push({ x: pts[pts.length - 1].x, y: S.finish });
  // through a mogul field, bend it through the troughs: a point at every row and between
  const out = [pts[0]], B = MOGULS.size;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    for (let y = Math.ceil(a.y / (B / 2)) * (B / 2); y < b.y - B * 0.75; y += B / 2) {
      if (y - a.y < B * 0.75) continue;
      const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y), tx = troughX({ ...S, next: S.next + i - 1 }, x, y);
      if (tx !== x) out.push({ x: tx, y });
    }
    out.push(b);
  }
  return out;
}

// The hint (Jack's picks, 2026-12-12): the way the line below really skis from where you are,
// worked out when you press Hint, so the line and the medal times are the same line; drawn as a
// bead every fifth of a second, so they bunch where the line is slow and spread where it's fast.
// reach: how many gates it shows.
export const HINT = { reach: 4 };
export const setHint = o => Object.assign(HINT, o);
// The way follow() skis from here through the next `count` gates: { x, y, t } every 0.05 s.
export function skied(S, count = HINT.reach) {
  const T = structuredClone(S), goal = T.next + count, pts = [{ x: T.x, y: T.y, t: T.time }];
  for (let i = 0; i < 60 * 15 && !T.ended && T.next < goal; i++) {
    steer(T, follow(T)); step(T, 1 / 60);
    if (i % 3 === 2) pts.push({ x: T.x, y: T.y, t: T.time });
  }
  if (T.next >= goal || T.ended) for (let i = 0; i < 12 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); if (i % 3 === 2) pts.push({ x: T.x, y: T.y, t: T.time }); }
  return pts;
}

// Where a skier following that line would point the thumb now: along the straight way
// from the last gate to the next, which is the way that is always clear and that any
// ramp sits on. Used to set each course's medal times and by the tests, to show that
// every course can be run clean; it never steers for a player.
// A good human skier, for the start card's picture (Jack, 2026-12-14: "the movements read
// unrealistic and jerky, like a robot; movements should appear like a good human player (gold
// medal)"). The hint line's own steering snaps its aim to the next gate the instant it passes one,
// so the skis swing hard, straighten, and swing hard again. A good skier's line is one round
// S-curve, each turn begun early. So: ski the hint line once to learn its path and the pushes on it
// (wind, a sliding tilt, ice), smooth that path in time, and steer to ride the smooth path: the
// thumb leads the skier by just as much as its speed needs, and leans into each push. The widest
// smoothing that still takes every gate cleanly wins; with none clean, it is the hint line itself.
// Skating flicks on a flat stay quick, as a real thumb's are. Returns the thumb, frame by frame
// (1/60 s) from S as it stands, for n frames (until y1); S itself is left as it was.
export const HUMAN = { sigmas: [0.3, 0.25, 0.2, 0.16, 0.12, 0.08, 0.05, 0.03, 0.02], tail: 1.2, max: 20 };
export function humanRun(S0, y1) {
  const DT = 1 / 60, A = structuredClone(S0), xs = [], push = [], flick = [], aims = [];
  let n = 0;
  const flickOf = X => (onFlat(X) && onFlat(X, X.y + X.speed * 0.16) && X.down === 0 ? (Math.floor(X.time / 0.32) % 2 ? 1 : -1) * (FLATS.flick * 0.55 + 0.2) : 0);
  for (let i = 0; i < HUMAN.max * 60 && !A.ended; i++) {
    const w = follow(A), f = flickOf(A), x0 = A.x;
    steer(A, w); step(A, DT);
    aims.push(A.tx); xs.push(A.x); push.push((A.x - x0) / DT - A.vx); flick.push(f);
    if (!n && A.y >= y1) n = i + 1;
    if (n && i >= n + HUMAN.tail * 60) break;
  }
  if (!n) n = xs.length;
  const smooth = sig => {
    const r = Math.ceil((sig * 3) / DT), k = [];
    let sum = 0;
    for (let j = -r; j <= r; j++) { const v = Math.exp(-0.5 * ((j * DT) / sig) ** 2); k.push(v); sum += v; }
    return xs.map((_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += xs[clamp(i + j, 0, xs.length - 1)] * k[j + r]; return v / sum; });
  };
  const bad = X => [X.missed - S0.missed, X.falls - S0.falls, (X.touched || 0) - (S0.touched || 0)];
  const ref = (() => { const X = structuredClone(S0); for (let i = 0; i < n && !X.ended; i++) { steer(X, aims[i]); step(X, DT); } return bad(X); })();
  for (const sig of HUMAN.sigmas) {
    const xd = smooth(sig), B = structuredClone(S0), thumb = [];
    for (let i = 0; i < n && !B.ended; i++) {
      const vd = ((xd[i + 1] ?? xd[i]) - (i ? xd[i - 1] : S0.x)) / (2 * DT);
      const tx = xd[i] + (vd - push[i]) / TUNE.follow + flick[i];
      steer(B, tx); thumb.push(B.tx); step(B, DT);
    }
    const b = bad(B);
    if (b[0] <= 0 && b[1] <= 0 && b[2] <= ref[2]) return { thumb, n: thumb.length, sigma: sig };
  }
  return { thumb: aims.slice(0, n), n, sigma: 0 };
}

export function follow(S) {
  const g = S.gates[S.next];
  if (!g) return S.x;
  const p0 = S.gates[S.next - 1] || { x: WIDE / 2, y: 0 };
  let prev = p0.kind === 'closed' ? p0.out : p0;               // where the line leaves the last gate
  const after = S.gates[S.next + 1] || g;
  const room = Math.max(0, g.w / 2 - (S.tight ? TIGHT.edge : 3.5));
  let to = { x: g.x + clamp((prev.x + after.x) / 2 - g.x, -room, room) * 0.6, y: g.y };
  if (S.tight) {
    // the fastest line (for Diamond): as straight as the gates allow, each gate taken
    // at the edge on the way to the next, the string pulled tight
    const a = S.gates[S.next + 1], u = a && a.y > prev.y ? (g.y - prev.y) / (a.y - prev.y) : 0.5;
    const ax = a ? (a.kind === 'closed' ? a.x : a.x) : g.x;
    to = { x: g.x + clamp(prev.x + (ax - prev.x) * u - g.x, -room, room), y: g.y };
  }
  if (g.setup) {
    // the gate before a pond: through its side nearest the pond's line, to be straight at the water
    to = { x: g.x + clamp(after.x - g.x, -room, room), y: g.y };
  } else if (p0.setup) {
    // across the pond: as straight as both gates allow
    const r0 = Math.max(0, p0.w / 2 - 3.5);
    prev = { x: p0.x + clamp(g.x - p0.x, -r0, r0), y: p0.y };
    to = { x: g.x + clamp(prev.x - g.x, -room, room), y: g.y };
  }
  if (g.kind === 'closed') {
    // a closed gate: in from one side, across between its flags, out on the other side
    const look = S.y + S.speed * SETTER.look;
    if (look < g.in.y) to = g.in; else { prev = g.in; to = g.out; }
  }
  // in slush, look further ahead and lean less: smooth, round turns
  const sl = !!(S.slush && S.slush.length) && onSlush(S, S.y + S.speed * 0.6);
  // on slippery ice, start each turn early (ICE_AIM.look)
  const icy = (ICE.drift > 0 || ICE.skid > 0) && under(S) === 'ice';
  const zig = g.kind === 'closed' || p0.kind === 'closed';      // through a flush: look further ahead, the turns come quick
  const ahead = S.y + S.speed * (zig ? SETTER.look : sl ? SLUSH_AIM.look : icy ? ICE_AIM.look : 0.16);
  const u = clamp((ahead - prev.y) / (to.y - prev.y || 1), 0, 1);
  let on = troughX(S, prev.x + (to.x - prev.x) * u, ahead);
  // a zone straight below its ramp: run straight at the ramp, and straight off it
  const rp = (S.ramps || []).find(r => r.zone && !r.used && r.y > S.y - 1 && r.y - S.y < JUMPS.runin + (r.tan ? 30 : 8));
  // (a turned ramp: along its own line, once through the gate above it, or nearly)
  const ng = S.gates[S.next], lining = rp && (!rp.tan || !ng || ng.y > rp.y || ng.y - S.y < 10);
  if (lining) on = rp.x + (rp.tan || 0) * Math.min(0, ahead - rp.y);
  // down a chute that bends, its middle
  const ch = (S.chutes || []).find(c => c.bow && S.y > c.y0 && ahead < c.y1);
  if (ch) on += bendOf(ch, ahead);
  // along a bending ridge, its middle
  const rr = (S.ridges || []).find(r => r.bow && ahead >= r.y0 && ahead <= r.y1);
  if (rr) on = ridgeAt(rr, ahead).x;
  // on an off-camber tilt, aim high (inside) by as much as the skis slide out
  for (const p of S.patches || []) {
    if (p.kind !== 'camber') continue;
    const d = Math.hypot((on - p.x) / (p.rx + 3), (ahead - p.y) / (p.ry + 4)), k = clamp((1 - d) / 0.35, 0, 1);
    if (k > 0) { on -= k * p.side * CAMBER.slip * Math.min(1.2, S.speed / grade(S, passed(S)).speed) / TUNE.follow; break; }
  }
  // in a squall, aim into the wind by as much as it pushes
  if (S.gusts && S.gusts.length) on -= gustAt(S, ahead) / TUNE.follow;
  // over a creek, through the middle of the bridge on the line
  const ck = (S.creeks || []).find(c => !c.used && creekY(c, on) > S.y - 1 && creekY(c, on) < ahead + 24);
  if (ck) {
    const b = ck.bridges[0], k = clamp((ahead + 24 - creekY(ck, on)) / 14, 0, 1);
    on += (b.x - on) * k;
  }
  // round a banked gate, swing a little wide, onto the low side of the bank
  const b = (S.patches || []).find(p => p.kind === 'berm' && Math.abs(ahead - p.y) < p.ry * 0.8 && inPatch({ ...p, rx: p.rx + 6 }, on, ahead));
  if (b) {
    const k = 1 - Math.abs(ahead - b.y) / (b.ry * 0.8);
    on += b.side * BANK.ride * k * k * (3 - 2 * k);
    // but never so wide that it brushes the gate's outer flag
    if (Math.abs(ahead - g.y) < 6) on = clamp(on, g.x - g.w / 2 + TUNE.pole + 1.5, g.x + g.w / 2 - TUNE.pole - 1.5);
  }
  let aim = on + (on - S.x) * (sl ? SLUSH_AIM.lean : zig ? SETTER.lean : 0.6);   // lean past it a little, to make up for the skier's lag
  // in slush, the line itself eases across: no sudden swings of the thumb
  if (sl && SLUSH_AIM.tau > 0) {
    const F = S.fs && S.time - S.fs.t < 0.1 ? S.fs : { x: S.fa != null && S.time - S.faT < 0.1 ? S.fa : aim, t: S.time };
    F.x += (aim - F.x) * Math.min(1, (S.time - F.t) / SLUSH_AIM.tau); F.t = S.time;
    S.fs = F; aim = F.x;
  } else if (S.fs) S.fs = null;
  // on a flat, skate: flick the thumb one way and then the other, about three times a second
  if (onFlat(S, ahead) && onFlat(S) && S.down === 0) aim += (Math.floor(S.time / 0.32) % 2 ? 1 : -1) * (FLATS.flick * 0.55 + 0.2);
  if (S.slush && S.slush.length) { S.fa = aim; S.faT = S.time; }
  // on a pond, hold the thumb still from the moment you reach the water (Jack, 2026-12-13: an
  // angled line needs the thumb to slide at just the right speed, and any hitch is a turn)
  // on ice, steer against the slide (ICE.drift): where the slide will carry you, aim the other way
  if (S.slip && ICE.drift) aim = clamp(aim - S.slip * ICE.hold * ICE_AIM.counter, EDGE, WIDE - EDGE);
  // into a turned ramp (ANGLED): on its line, already going its way when the lip comes
  if (lining && rp.tan && S.y < rp.y) {
    const lx = rp.x + rp.tan * (S.y - rp.y);
    aim = lx + S.speed * rp.tan / TUNE.follow + (lx - S.x) * 1.2;
  }
  const pw = POND_AIM.on && S.down === 0 ? pondAt(S) : null;
  if (pw) {
    if (S.pondAimFor !== pw.y0) { S.pondAimFor = pw.y0; S.pondAim = aim; }
    aim = S.pondAim;
  }
  return aim;
}

// ---------- scoring (element 20; Jack's picks) ----------
// (Jack's picks, 2026-12-12, all on.) There are four medals: Diamond past gold. The finish card
// names your nearest next goal. Retry starts a course over with one tap (no question asked; the
// Open hill still asks). Each course has a fourth goal of its own, a challenge. The Open hill has
// three goals at a time, a new set each time all three are done. The first two courses give
// medals more easily, and the hint line shows itself on your first run.
// What a run did, for challenges and goals: counted as it goes (tally below).
function tally(S, ev, dt) {
  const T = S.tally || (S.tally = { touch: 0, wobble: 0, hard: 0, land: 0, zone: 0, hop: 0, edge: 0, stumble: 0, deep: 0, berms: [], forks: 0, narrow: 0, jumps: 0 });
  for (const e of ev) {
    if (e.pole) T.touch++;
    if (e.wobble) T.wobble++;
    if (e.grab) T.grab = (T.grab || 0) + 1;
    if (e.sink) T.sink = (T.sink || 0) + 1;
    if (e.stumble) T.stumble++;
    if (e.edge) T.edge++;
    if (e.bridge) { T.bridges = (T.bridges || 0) + 1; if (e.narrow) T.narrowBr = (T.narrowBr || 0) + 1; }
    if (e.jump) { T.jumps++; if (e.crest) T.hop++; }
    if (e.land) { T.land++; if (e.zone) T.zone++; if (e.hard) T.hard++; }
    if (e.gate && e.made && e.gate.alt) {
      const ways = [e.gate, e.gate.alt, e.gate.alt2].filter(Boolean), nar = ways.reduce((a, b) => (b.w < a.w ? b : a));
      T.forks++; if (Math.abs(S.x - nar.x) <= nar.w / 2) T.narrow++;
    }
  }
  if (!(S.air > 0) && !S.down) {
    const on = under(S);
    if (on === 'deep') T.deep += dt;
    if (on === 'berm') { const p = S.patches.find(q => q.kind === 'berm' && inPatch(q, S.x, S.y)); if (p && !T.berms.includes(p.y)) T.berms.push(p.y); }
  }
}
// Each course's own challenge: what it asks, and whether a finished run did it.
const count = (S, k) => (S[k] || []).length;
const zones = S => (S.ramps || []).filter(r => r.zone).length;
const berms = S => (S.patches || []).filter(p => p.kind === 'berm').length;
const NO_TOUCH = { text: 'Touch no flag', ok: (S, T) => !T.touch };
export const CHALLENGES = {
  open: { text: 'No gate missed, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  birch: NO_TOUCH,
  rhythm: { text: 'Every gate, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  lift: NO_TOUCH,
  giant: { text: 'Touch no flag, no falls', ok: (S, T) => !T.touch && !S.falls },
  narrowing: NO_TOUCH,
  single: { text: 'Every flag passed on its side', ok: (S, T) => !S.missed },
  deep: { text: 'Stay out of deep snow (half a second at most)', ok: (S, T) => T.deep < 0.5 },
  lake: NO_TOUCH,
  tight: NO_TOUCH,
  jump: { text: 'Land every jump without crashing down', ok: (S, T) => !T.hard && !S.falls },
  dawn: { text: 'Stay out of deep snow (half a second at most)', ok: (S, T) => T.deep < 0.5 },
  field: { text: 'Never hit a bump head on', ok: (S, T) => !T.wobble },
  alley: NO_TOUCH,
  fork3: { text: 'Take every narrow way', ok: (S, T) => T.forks > 0 && T.narrow === T.forks },
  rollers: { text: 'Fly off every crest', ok: (S, T) => T.hop >= count(S, 'crests') },
  gully: { text: 'Ride every bank', ok: (S, T) => T.berms.length >= berms(S) },
  cornice: { text: 'Ride every bank', ok: (S, T) => T.berms.length >= berms(S) },
  narrows: { text: 'Brush no tree', ok: (S, T) => !T.stumble && !S.falls },
  kickers: { text: 'Land in every zone', ok: (S, T) => T.zone >= zones(S) },
  lamp: NO_TOUCH,
  ridge: { text: 'Touch the crumbling edge 3 times at most', ok: (S, T) => T.edge <= 3 && !S.falls },
  superg: { text: 'Land in every zone', ok: (S, T) => T.zone >= zones(S) },
  summit: { text: 'Every gate, no falls, no flag touched', ok: (S, T) => !S.missed && !S.falls && !T.touch },
  delay: { text: 'Every gate, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  camber: { text: 'Every gate, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  wall: { text: 'Every gate, no falls', ok: (S, T) => !S.missed && !S.falls },
  gust: { text: 'Every gate, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  flat: { text: 'Every gate, no flag touched', ok: (S, T) => !S.missed && !T.touch },
  slush: { text: 'Every gate, and the slush never grabs you', ok: (S, T) => !S.missed && !S.falls && !T.grab },
  pond: { text: 'Every gate, and skim every pond without sinking', ok: (S, T) => !S.missed && !T.sink },
  bridge: { text: 'Cross every creek on its narrow bridge', ok: (S, T) => (T.narrowBr || 0) >= (S.creekCount || 0) && !S.falls },
};
export const challengeOf = S => (S.mode === 'course' ? CHALLENGES[S.sig] || null : null);
export const challengeDone = S => { const c = challengeOf(S); return !!(c && S.ended && c.ok(S, S.tally || {})); };
// The nearest next goal after a run, in one line.
export function nextGoal(S, s, ladder = false) {
  if (!timed(S)) return '';
  if (ladder) {                    // the ladder shows the medals: say only what it doesn't
    const c = challengeOf(S);
    if (c && !s.challenge && !c.ok(S, S.tally || {})) return `Challenge: ${c.text.toLowerCase()}.`;
    return (s.medal || 0) >= topMedal() ? 'Everything here is done. Beat your best.' : '';
  }
  const t = total(S), have = s.medal || 0, top = topMedal();
  if (S.missed && have < 3 && missedOut(S, 3) && t <= medalTime(S, 3)) return `Next: gold. You were fast enough, so do it again with every gate.`;
  if (S.missed) return `Next: every gate. You missed ${S.missed} (+${S.missed * PENALTY} s).`;
  if (S.falls && !s.noFalls) return 'Next: a run with no falls.';
  if (have === 3 && top === 4 && slowed(S) && !dirty(S) && t <= medalTime(S, 4)) return 'Next: Diamond. You were fast enough: now at full game speed (Settings).';
  if (have === 3 && top === 4 && dirty(S) && t <= medalTime(S, 4)) return 'Next: Diamond. You were fast enough, so do it again with every gate and no falls.';
  if (have < top) {
    const m = have + 1, gap = Math.round((t - medalTime(S, m)) * 10) / 10;
    if (gap > 0 && gap <= 3) return `Next: ${MEDALS[m].toLowerCase()}, ${gap.toFixed(1)} s faster.`;
  }
  const c = challengeOf(S);
  if (c && !s.challenge && !c.ok(S, S.tally || {})) return `Next: ${c.text.toLowerCase()}.`;
  if (have < top) return `Next: ${MEDALS[have + 1].toLowerCase()} at ${fmtRun(medalTime(S, have + 1))}.`;
  return 'Everything here is done. Beat your best.';
}
// Open hill goals: three at a time, each a little harder at each level.
const OPEN_GOALS = [
  { id: 'gates', text: L => `Pass ${15 + 10 * L} gates in one run`, ok: (S, T, L) => S.made >= 15 + 10 * L },
  { id: 'row', text: L => `${8 + 4 * L} gates in a row`, ok: (S, T, L) => S.bestStreak >= 8 + 4 * L },
  { id: 'clean', text: L => `${10 + 5 * L} gates before your first miss or fall`, ok: (S, T, L) => (S.firstSlip == null ? S.made : S.firstSlip) >= 10 + 5 * L },
  { id: 'touch', text: L => `${10 + 5 * L} gates without touching a flag`, ok: (S, T, L) => (S.firstTouch == null ? S.made : S.firstTouch) >= 10 + 5 * L },
  { id: 'jumps', text: L => `Fly ${1 + L} times in one run`, ok: (S, T, L) => T.jumps >= 1 + L, from: 3 },
  { id: 'banks', text: L => `Ride ${1 + L} banks in one run`, ok: (S, T, L) => T.berms.length >= 1 + L, from: 2 },
];
export function openGoals(level) {
  const pool = OPEN_GOALS.filter(g => !(g.from > level));
  return [0, 1, 2].map(i => pool[(level + i) % pool.length]).map(g => ({ id: g.id, text: g.text(level) }));
}
export const openGoalMet = (S, id, level) => { const g = OPEN_GOALS.find(q => q.id === id); return !!g && g.ok(S, S.tally || { berms: [] }, level); };

// The time the line above takes on a course: the yardstick for its medals.
const pars = new Map();
export function par(S) {
  const key = S.mode + ':' + (S.mode === 'daily' ? S.day : S.course) + JSON.stringify([CTUNE[S.course] || 0, WALL, FLATS, SLUSH, POND, SETTER, ICE, BANKS, LANDED]);
  if (!pars.has(key)) {
    const T = S.mode === 'daily' ? newDaily(S.day) : newCourse(S.course);
    for (let i = 0; i < 60 * 300 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); }
    pars.set(key, total(T));
  }
  return pars.get(key);
}
// A thumb that holds still and moves only when the next gate's window no longer holds its line,
// then jumps to a spot inside as many gates ahead at once as it can: the laziest way down, and
// often the quickest, since a straight run scrubs no speed. Through flushes and on flats it skis
// the line. Steps of 1/60 s.
export const STILL = { marg: 1.2, lead: 0.55, tau: 0.18 };
// the thumbs fastest() tries: [marg, lead, tau]; a lazier one can be quicker, being smoother
export const STILLS = [[1.2, 0.55, 0.18], [1.8, 0.45, 0.25], [1.5, 0.5, 0.22], [1.2, 0.4, 0.3], [1.0, 0.6, 0.15], [0.8, 0.65, 0.12], [0.6, 0.7, 0.1]];
export function stillAim(S) {
  const g = S.gates[S.next], p0 = S.gates[S.next - 1], st = S.still || (S.still = { tx: S.x, at: S.x });
  if (!g || g.kind === 'closed' || (p0 && p0.kind === 'closed') || (S.flats && S.flats.length && onFlat(S, S.y + S.speed * 0.3))) { st.tx = st.at = follow(S); return st.at; }
  const P = S.stillHow || [STILL.marg, STILL.lead, STILL.tau], m = P[0], win = q => q.kind === 'closed' ? null : q.kind === 'single' ? (q.pass > 0 ? [q.pole + 1 + m, WIDE] : [0, q.pole - 1 - m]) : [q.x - q.w / 2 + m, q.x + q.w / 2 - m];
  const [a, b] = win(g), ahead = (g.y - S.y) / Math.max(10, S.speed);
  if ((st.tx < a || st.tx > b) && ahead < P[1] + 0.6) {
    let lo = -1e9, hi = 1e9;
    for (let i = S.next; i < S.gates.length; i++) {
      const w = win(S.gates[i]); if (!w) break;
      const L = Math.max(lo, w[0]), H = Math.min(hi, w[1]); if (L > H) break; lo = L; hi = H;
    }
    st.tx = clamp(st.tx, lo, hi);
  }
  st.at += (st.tx - st.at) * Math.min(1, (1 / 60) / P[2]);
  return st.at;
}
// The fastest line the game finds (for Diamond): the same skier, taking each gate at
// its edge, the string pulled tight. Only a clean run counts; else the line's own time.
const fasts = new Map();
export function fastest(S) {
  const key = S.mode + ':' + (S.mode === 'daily' ? S.day : S.course) + JSON.stringify([CTUNE[S.course] || 0, WALL, FLATS, SLUSH, POND, SETTER, TIGHT, STILLS, ICE, BANKS, LANDED]);
  if (!fasts.has(key)) {
    let best = par(S);
    for (const how of ['tight', ...STILLS]) {
      const T = S.mode === 'daily' ? newDaily(S.day) : newCourse(S.course);
      if (how === 'tight') T.tight = true; else T.stillHow = how;
      for (let i = 0; i < 60 * 300 && !T.ended; i++) { steer(T, how === 'tight' ? follow(T) : stillAim(T)); step(T, 1 / 60); }
      if (T.ended && !T.missed && !T.falls) best = Math.min(best, total(T));
    }
    fasts.set(key, best);
  }
  return fasts.get(key);
}
export const MEDALS = ['', 'Bronze', 'Silver', 'Gold', 'Diamond'];
const MARGIN = [0, 8, 3.5, 1];             // seconds over par that still earn bronze, silver, gold
// Gentle start: the first two courses give their medals more easily.
const GENTLE = [0, 14, 7, 2.5];
const marginOf = (S, m) => {
  if (S.mode === 'course' && S.course <= 2) return GENTLE[m];
  // (Today's course on a weekend wins gold as close to par as the Black and Double black courses do)
  if (m === 3 && S.mode === 'daily' && S.gold != null) return S.gold;
  return m === 3 && S.mode === 'course' && specOf(S.course).gold != null ? specOf(S.course).gold : MARGIN[m];
};
export const topMedal = () => 4;
const diamondAt = S => {
  const gold = par(S) + marginOf(S, 3), f = fastest(S), half = gold - SETTER.dpos * (gold - f);
  return Math.max(f + SETTER.dfloor, Math.min(half, f * (1 + SETTER.dshare), gold - SETTER.dunder));
};
export const medalTime = (S, m) => Math.round((m === 4 ? diamondAt(S) : par(S) + marginOf(S, m)) * 100) / 100;
// a missed gate or a fall rules Diamond out; the other medals go by time alone
const dirty = S => !!(S.missed || S.falls);
// What a missed gate costs (Jack, 2026-12-15, round 2 of the lessons page, my read): a miss still
// adds PENALTY seconds and can still win bronze or silver, but gold and up need every gate, so
// skipping a gate far off the fast line never buys gold. gates: the first medal that needs them all.
export const CLEAN = { gates: 3 };
export const missedOut = (S, m) => m >= CLEAN.gates && S.missed > 0;
export const medal = (S, time) => (time == null ? 0 : [4, 3, 2, 1].filter(m => m <= topMedal() && !(m === 4 && (dirty(S) || slowed(S))) && !missedOut(S, m)).find(m => time <= medalTime(S, m)) || 0);

// How far along the run is, for the music: down the course, or toward forty gates.
export const progress = S => clamp(timed(S) ? S.y / S.finish : openScore(S) / 40, 0, 1);
// How fast, for the music: 0 standing, about 0.75 at a Blue course's cruising speed, 1 on the wall.
export const flowOf = v => clamp((v - 8) / 74, 0, 1);

export function valid(S) {
  return !!S && (S.mode === 'open' || (S.mode === 'daily' && S.day > 0 && S.finish > 0) || (S.mode === 'course' && S.course >= 1 && S.course <= lastCourse() && S.finish > 0)) &&
    Array.isArray(S.gates) && Array.isArray(S.obs) && !!S.gen && Number.isFinite(S.x) && Number.isFinite(S.y) && Number.isFinite(S.time);
}

// 0:31.42
// ---------- the top bar (element 21; Jack's picks) ----------
// (Jack's picks, 2026-12-13.) Gate, Time, and the next medal you haven't won on this course with
// its time, as "For gold 0:24.5" (your best once you've won them all). A miss adds its seconds to
// the Time, and for a moment the Time reads "+3 s" in red, so the jump in the clock is explained.
// A thin strip across the top of the slope shows how far down you are, each gate made (brass) or
// missed (red), and a notch where the medal pace you're racing is now. On the Open hill the
// chances show as dots, filled for each left.
export const FLASH_FOR = 1.2;      // seconds a miss shows as "+3 s" in the Time
// How a missed gate shows (Jack, 2026-12-14: "a missed gate needs to be a bit more visually
// obvious"; before, its flags only went slack and grey as it slid away behind you): a red
// "Missed +3 s" pill pops up by the skier and rises away; the gate's line (where you should
// have gone) flashes red; and the top bar's "+3 s" shows red.
export const MISS_FOR = 1.5;       // seconds the chip shows
// The top bar's items for a run: [label, value] pairs. s: the course's stats; missAt: when the
// last gate was missed (on the run's clock); best: the Open hill's best score.
export function topItems(S, s = {}, missAt = null, best = 0) {
  if (!timed(S) && S.free) {
    const m = Math.floor(S.time / 60), sec = Math.floor(S.time % 60);
    return [['Free ride', ''], ['Time', `${m}:${String(sec).padStart(2, '0')}`], ['Gates', fmtNum(S.made)]];
  }
  if (!timed(S)) {
    const left = chancesLeft(S);
    return [['Gates', fmtNum(openScore(S))], ['Chances', '\u25cf'.repeat(left) + '\u25cb'.repeat(Math.max(0, CHANCES - left))], ['Best', fmtNum(Math.max(openScore(S), best || 0))]];
  }
  const gate = ['Gate', `${Math.min(passed(S) + (S.ended ? 0 : 1), S.gates.length)} of ${S.gates.length}`];
  const t = total(S);
  let time = fmtRun(Math.floor(t * 10) / 10).slice(0, -1);
  const flash = missAt != null && !S.ended && S.time - missAt < FLASH_FOR;
  if (flash) time = `+${PENALTY} s`;
  const clock = flash ? ['Time', time, 'sl-miss'] : ['Time', time];
  if (S.practice) return [gate, clock, ['Practice', 'no medal']];
  const have = (s && s.medal) || 0;
  const goal = have < topMedal() ? [`For ${have + 1 === 4 ? MEDALS[4] : MEDALS[have + 1].toLowerCase()}`, fmtRun(medalTime(S, have + 1)).slice(0, -1)] : ['Best', s && s.bestTime != null ? fmtRun(s.bestTime).slice(0, -1) : '\u2013'];
  return [gate, clock, goal];
}
// The strip across the top of the slope: progress down the course, each gate's
// state, and where the pace ghost is (a distance down the hill), or null.
export function stripOf(S, paceY = null) {
  if (!timed(S) || !(S.finish > 0)) return null;
  return {
    at: clamp(S.y / S.finish, 0, 1), gates: S.gates.map(g => [g.y / S.finish, g.state || 0]), pace: paceY != null ? clamp(paceY / S.finish, 0, 1) : null,
  };
}

// ---------- start and finish cards (element 22; Jack's picks) ----------
// (Jack's picks, 2026-12-13 and 12-14.) The start card shows the course's new thing in a little
// moving picture, the hint line skiing through it (the real drawing, from the course itself), and
// the four goals as a row of chips, ticked when done. The finish card: your time big, how it
// compares with your best, the medal, the medal ladder, the goals as quiet marks, and only the
// rows that matter. ("The gate by gate against the hint line is not helpful in the finish screen.
// Remove it.")
// A calm finish card (Jack, 2026-12-14 8:47 PM MT, "busy and unrefined"; my read, built on his
// card pick): each thing said once (misses and falls only on Your run; no Falls row; no "Next:"
// line the ladder already says), one line per medal, the goals as small quiet marks, Practice as
// one quiet line that opens its own sheet, red only for what's next.
// The finish card's medal ladder (Jack, 2026-12-14): every medal with its time, your
// run in its place, the next medal you don't hold here ringed with what it takes. s: the course's
// statistics after this run.
export function ladderOf(S, s) {
  const t = total(S), have = s.medal || 0, top = topMedal(), next = have < top ? have + 1 : 0;
  const gap = m => Math.max(0.01, Math.round((t - medalTime(S, m)) * 100) / 100);
  const need = m => {
    const slow = t > medalTime(S, m), clean = m === 4 && dirty(S), gates = m < 4 && missedOut(S, m);
    if (!slow && m === 4 && !clean && slowed(S)) return 'Fast enough: now at full game speed';
    if (!slow) return clean ? 'Fast enough: now every gate, no falls' : gates ? 'Fast enough: now every gate' : '';
    return `${gap(m).toFixed(2)} s faster` + (m === 4 ? ', with every gate and no falls' : m >= CLEAN.gates && S.missed ? ', with every gate' : '');
  };
  const rungs = [];
  for (let m = top; m >= 1; m--) rungs.push({ m, time: medalTime(S, m), held: have >= m, next: m === next, need: m === next ? need(m) : '', note: '' });
  const slips = [S.missed ? `${S.missed} missed (+${S.missed * PENALTY} s)` : '', S.falls ? `${S.falls} fall${S.falls === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ');
  // rungs run fastest first: your run stands just above the first medal time it beats
  let at = rungs.findIndex(q => q.time >= t);
  if (at < 0) at = rungs.length;
  return { rungs, you: { time: t, note: slips, at } };
}
// The medal moment on the finish card (Jack, 2026-12-13: "make the medal obtained more prominent
// and beautiful; really reward the player, visually and with sound, for medals and other
// accomplishments"; round 2: "each medal's reward more visually stunning and pleasing to hear than
// the one before, graduated from bronze to Diamond; Diamond incredibly sophisticated, sparkly,
// refined, polished, elite"; his picks, all my read). A medal won this run arrives as a real medal
// on its ribbon, big, at the top of the card: it falls in, swings and settles, light sweeps across
// it, and snow and gold sparkles and soft rays burst from behind it as it lands, each medal a step
// up (bigger, longer, more light, more music; bronze modest, silver bright, gold grand). Diamond
// comes in a jewel box: a midnight-velvet case opens, a platinum medal set with a brilliant-cut
// stone descends slowly into it and settles with no bounce, fire flashes in the facets. A fanfare
// in the Score grows with the medal (Diamond's ends in a crystal coda), timed with the card. Goals
// won this run light up one by one, each with a rising bell. A medal you already had shows smaller,
// with no ceremony.
// The courses menu (element 25; Jack, 2026-12-14, "a for all"; polish page 2026-12-14): a
// panorama trail map of the mountain, with the lists still a tap away. Courses opens to the map
// the first time (after that to whichever you used last), runs not open yet lie under cloud, each
// sign shows its medal, best time and goals, a sign opens a card with the course's picture, best,
// goals and Go, the ≡ menu has "Next course", and the map opens on the course you're on. text: the
// signs' name size in px. Tidy (Jack's screenshots, 2026-12-14): no dark "Bronze on every … to
// open" pills over the mountain (the clouds say shut; a tap on a shut sign says what opens it), a
// padlock on a shut run's name, Whole mountain as a small round button, the list says it once per
// run in quiet ink, and the status line and buttons under the map step away while it is open.
export const MAP = { text: 13 };
// when (seconds after the card opens) the medal lands and the first goal chip rings, and the
// time between chips: the drawing and the music both keep to these
export const CEREMONY_AT = { medal: 0.36, chips: 1.5, gap: 0.3 };
// the same for a medal m on the graded ladder: a better medal takes longer to arrive and holds the
// stage longer before the goals ring (Diamond, descending slowly, lands at almost a second)
export const atOf = m => {
  if (!m) return CEREMONY_AT;
  return { medal: m === 4 ? 0.95 : [0, 0.36, 0.4, 0.46, 0.5][m], chips: [0, 1.6, 2.2, 2.8, 3.9][m], gap: m >= 3 ? 0.34 : 0.3 };
};
// Element 24, vibration (2026-12-13). What a run feels like under the thumb. On an iPhone a web
// page has one tick, one strength; Slalom gets it while the thumb steers through a switch kept
// under the thumb (core/dragtick.js), so a tick plays on the thumb's next movement. On Android
// each feel has its own weight (navigator.vibrate); an App Store build would use the iPhone's
// full set (core/feel.js). Jack's picks (2026-12-13, all my read): tick while steering on an
// iPhone; every gate made, a pole hit, a fall (and sinking, a creek, the ridge), a landing (in
// the zone, or a hard one), hard bumps (a stumble, the ridge's edge), each skating stroke on the
// flats, the start tap and crossing the line. wait: how long a tick may wait for the thumb to
// move, in seconds (later, it is dropped).
export const VIBE = { wait: 0.15 };
export const setVibe = o => Object.assign(VIBE, o);
// What one step's events are felt as: a list of feels (core/feel.js names), strongest first.
// One a step at most is played (a tick cannot be told from two at once).
export function feelsOf(events) {
  const out = [];
  for (const e of events) {
    if (e.gate && e.made) out.push(e.last ? 'success' : e.streak && e.streak % 5 === 0 ? 'medium' : 'light');
    if (e.fall) out.push('heavy');
    else if (e.pole) out.push('rigid');
    if (e.land && (e.zone || e.hard)) out.push(e.hard ? 'heavy' : 'medium');
    if (e.stumble || e.edge) out.push('rigid');
    if (e.skate) out.push('select');
    if (e.finish) out.push('success');
  }
  const rank = ['heavy', 'success', 'rigid', 'medium', 'warning', 'light', 'soft', 'select'];
  return out.sort((a, b) => rank.indexOf(a) - rank.indexOf(b));
}
// The four goals of a course as chips: { text, done }.
export function goalChips(S, s = {}) {
  if (!timed(S)) return [];
  const met = goalsMet(s), gold = fmtRun(medalTime(S, 3)).slice(0, -1);
  const out = [{ text: 'Every gate', done: met[0] }, { text: 'No falls', done: met[1] }, { text: 'Gold ' + gold, done: met[2] }];
  const c = challengeOf(S);
  if (c) out.push({ text: 'Challenge', done: !!met[3], long: c.text });
  return out;
}
// Where down the course its new thing first comes (for the start card's picture), or null.
export function thingY(S) {
  const ys = [];
  const add = (arr, f) => { for (const q of arr || []) { const y = f(q); if (y != null && y > 20) { ys.push(y); break; } } };
  add(S.patches, p => p.y - p.ry); add(S.ramps, r => r.y - 8); add(S.crests, c => c.y); add(S.cornices, c => c.y);
  add(S.ridges, r => r.y0); add(S.creeks, c => c.y); add(S.walls, w => w.y0); add(S.flats, w => w.y0);
  add(S.slush, w => w.y0); add(S.ponds, w => w.y0); add(S.gusts, b => b.y0);
  add(S.gates, g => (g.delay || g.alt || g.kind === 'single' || g.mound ? g.y - 20 : null));
  add(S.obs, o => (o.kind === 'tower' || o.lane ? o.y - 10 : null));
  return ys.length ? Math.min(...ys) : null;
}
export function fmtRun(t) {
  if (t == null) return '–';
  const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60, h = c % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(h).padStart(2, '0')}`;
}

// ---------- screen ----------

export const courseKey = n => 'slalom-c' + n + layoutTag(n);
export const keyOf = (mode, course) => (mode === 'course' ? courseKey(course) : mode === 'daily' ? 'slalom-daily' : 'slalom-open');
export const courseName = course => SIGS[sigOf(course)].name;
const nameOf = (mode, course) => (mode === 'course' ? courseName(course) : mode === 'daily' ? 'Today’s course' : 'Open hill');
const cap = t => t[0].toUpperCase() + t.slice(1);
// "Every gate ✓  No falls ✓  Gold –"
const listOf = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const dateOf = day => new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
// Today's statistics for the course of the day: yesterday's best is not today's, and nor are
// yesterday's goals (before 0.7, "Every gate" and "No falls" stayed ticked from any day before).
// What carries over: the days skied, the days with a medal, and the last day's result (prev).
function dailyStats(day = dayOf()) {
  const s = stats.get('slalom-daily');
  if (s.day === day && (s.v || 1) === DAILY.v) return s;
  const same = s.day === day;        // today, from an older version of the daily courses
  const prev = !same && s.day && s.bestTime != null ? { day: s.day, time: s.bestTime, medal: s.medal || 0 } : s.prev || null;
  return { played: 0, won: 0, streak: 0, bestStreak: 0, bestTime: null, bestScore: null, day, v: DAILY.v, days: s.days || 0, medals: s.medals || 0,
    ...(prev ? { prev } : {}), ...(same && s.bestTime != null ? { counted: true } : {}), ...(same && s.medal ? { medaled: true } : {}) };
}
export const dailyStatsOf = dailyStats;   // for tests
// the day before a date, as a date number
const dayBefore = day => { const d = new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100); d.setDate(d.getDate() - 1); return dayOf(d); };
// "Yesterday: 0:27.9, silver. Days skied: 12.", or ''
export function dailyLine(s, day = dayOf()) {
  const y = s.prev && s.prev.day === dayBefore(day) ? `Yesterday: ${fmtRun(s.prev.time).slice(0, -1)}${s.prev.medal ? ', ' + MEDALS[s.prev.medal].toLowerCase() : ''}.` : '';
  const d = (s.days || 0) >= 2 ? `Days skied: ${fmtNum(s.days)}.` : '';
  return [y, d].filter(Boolean).join(' ');
}
const statsOf = (mode, course) => (mode === 'daily' ? dailyStats() : stats.get(keyOf(mode, course)));
// A course's three goals (Jack's picks, 2026-12-11): every gate, no falls, gold. A clean run
// from before there were goals counts for the first two.
export const GOALS = ['Every gate', 'No falls', 'Gold'];
export const goalsMet = s => [!!(s.allGates || s.clean), !!(s.noFalls || s.clean), (s.medal || 0) >= 3, !!s.challenge];
// A run is open when every course of the run before has a bronze or better (Jack, 2026-12-14:
// "require at least bronze on every course in a run before the next run will unlock"), or when
// one of its own courses already has been played (so no one loses a course they have skied).
// Next after The Summit goes on to Backcountry, then Spring (Jack: "no option in the finish screen
// to continue on to backcountry and so on"), and after the last course of the line the finish card
// offers the Open hill instead of Next (Jack's note on his picks).
const before = r => (r >= RUNS.length ? 1 : r - 1);          // a side area opens once Blue is won
const doneBy = (s, w) => (s.medal || 0) >= 1 || (w.won || 0) > 0;
const wasOf = n => (courseKey(n) === 'slalom-c' + n ? {} : stats.get('slalom-c' + n));
export function runOpen(r, get = n => stats.get(courseKey(n)), was = wasOf) {
  if (r <= 0) return true;
  // a run opened under an earlier layout of the courses stays open
  const done = n => doneBy(get(n), was(n));
  return coursesOf(before(r)).every(done) || coursesOf(r).some(n => (get(n).played || 0) > 0 || (was(n).played || 0) > 0);
}
// the last course of the line Next follows: nothing after it in its run or any run after
export const lastOfLine = n => { const r = runOf(n), list = coursesOf(r); if (list[list.length - 1] !== n) return false; for (let q = r + 1; q < allRuns().length; q++) if (coursesOf(q).length) return false; return r >= RUNS.length - 1; };
// What a shut run waits for, in a few words: "Bronze on 2 more Blue courses".
export function lockWhy(r, get = n => stats.get(courseKey(n)), was = wasOf) {
  const b = before(r), name = RUNS[b];
  const left = coursesOf(b).filter(n => !doneBy(get(n), was(n))).length;
  return left >= coursesOf(b).length ? `Bronze on every ${name} course to open` : `Bronze on ${left} more ${name} course${left === 1 ? '' : 's'} to open`;
}
const runWord = r => (r < RUNS.length ? 'the ' + RUNS[r] + ' run' : allRuns()[r]);
// The course after n, when there is one and its run is open: the next of the six, or of the
// side area. The last of Double black goes on to the first open side area, and Backcountry's
// last to Spring; after Spring the line ends.
export function nextCourse(n) {
  if (!(n >= 1)) return null;
  const r = runOf(n), list = coursesOf(r), i = list.indexOf(n);
  let after = n < 24 ? n + 1 : i >= 0 && i < list.length - 1 ? list[i + 1] : null;
  if (after == null && r >= RUNS.length - 1) {
    for (let q = r + 1; q < allRuns().length && after == null; q++) if (coursesOf(q).length && runOpen(q)) after = coursesOf(q)[0];
  }
  return after != null && after <= lastCourse() && runOpen(runOf(after)) ? after : null;
}
// The trail map's signs: every course on its run, Today's course at the lodge, the Open hill.
export function mapSigns(here = {}) {
  const out = [];
  allRuns().forEach((runName, r) => {
    const ns = coursesOf(r);
    if (!ns.length) return;
    const open = runOpen(r), why = open ? '' : lockWhy(r);
    ns.forEach((n, k) => {
      const s = stats.get(courseKey(n)), met = goalsMet(s);
      out.push({ id: n, run: r, k, n: ns.length, name: courseName(n), runName: r < RUNS.length ? runName + ' run' : runName, open, why,
        medal: s.medal || 0, goals: s.won > 0 ? [met.filter(Boolean).length, met.length] : null, best: s.bestTime != null ? fmtRun(s.bestTime) : '',
        here: here.mode === 'course' && here.course === n });
    });
  });
  const d = dailyStats(), o = stats.get('slalom-open');
  const today = dayOf(), like = likeOf(today);
  out.push({ id: 'daily', run: 'daily', name: 'Today’s course', runName: like != null ? `${weekdayName(today)}: like ${RUNS[like]}` : dateOf(today), open: true, medal: d.medal || 0, goals: null,
    best: d.bestTime == null ? (like != null ? `Like ${RUNS[like]}` : dateOf(today)) : fmtRun(d.bestTime), here: here.mode === 'daily', ...(like != null ? { like } : {}) });
  out.push({ id: 'open', run: 'open', name: 'Open hill', runName: 'Never ends', open: true, medal: 0, goals: null,
    best: o.bestScore == null ? 'Never ends' : `${fmtNum(o.bestScore)} gates`, here: here.mode === 'open' });
  return out;
}
// The run kept to ski beside: { time, x: [...], y: [...] }, one place every GHOST_STEP seconds.
// Jack found a second skier too distracting (2026-12-11), so the ghost is drawn as a soft
// light with a short tail, shown only when it is within GHOST_NEAR of the skier, and each
// gate shows how far ahead or behind the ghost you are.
export const GHOST_STEP = 0.1;
export const GHOST_NEAR = 20;      // down-the-hill distance within which the ghost shows
const GHOST_FADE = 8;              // and over which it fades in and out
const GHOST_TAIL = 0.7;            // seconds of tail behind it
// The finish card's buttons (Jack, 2026-12-14: "I don't like having to scroll down to see the
// buttons"): Retry and Next side by side, pinned to the card's foot, Close a ✕ at the top.
// How to pause while skiing (Jack, 2026-12-14: "How should user pause while playing?"): a ‖ at
// the top right of the slope while you ski (and P, Space or Escape on a keyboard).
// In Safari on an iPhone or iPad: once, after the first finish, a small line on the finish card
// (Safari's bars take about 190 px of the slope). Replaces the toast at every launch.
export const HOME_TIP = 'Tip: add Slalom to your Home Screen for a bigger slope. Tap Share, then Add to Home Screen.';
// Lessons from the most-loved games (Jack's picks, 2026-12-15: "quick wins first").
// QUICK (Super Meat Boy, Trials, Trackmania: back in play at once): once you've skied a course
// this session, Retry skips its start card and counts you in. count: seconds of 3, 2, 1.
export const QUICK = { count: 0.9 };
// TRIES (Lonely Mountains: Snow Riders leaves your earlier tracks in the snow): your last few
// tries at this course this session, as faint lines on the snow, with a scuff where you fell.
// count: how many (0 = none); alpha: how strong the newest is (older ones fainter).
export const TRIES = { count: 3, alpha: 0.3 };
// ASSIST (Celeste's Assist Mode): the game runs slower, picked in Settings. The clock counts the
// run's own time, so medals up to gold count as ever; Diamond needs full speed.
export const ASSIST = { speeds: [1, 0.9, 0.8, 0.7] };
export const assistSpeed = () => { const v = +store.get('opt:slalom:speed', 1); return ASSIST.speeds.includes(v) ? v : 1; };
export const slowed = S => (S.assist || 1) < 1;
// VIEW (racing games show more road the faster you go): near the course's top speed the skier
// rides higher on the screen, so more slope shows ahead. ahead: how much higher, as a share of
// the screen (.06 = about 8% more slope ahead); from: the share of top speed where it starts;
// ease: seconds to settle; streaks: faint lines rushing past at the very top (0 = none).
export const VIEW = { ahead: 0.06, from: 0.7, ease: 0.6, streaks: 0.6 };
export const setView = o => Object.assign(VIEW, o);
// How near the course's top speed the skier is now, 0 to 1 (for the view and the streaks).
export const speedShare = S => { const gr = S && S.gates && S.gates.length ? grade(S, Math.min(passed(S), S.gates.length - 1)) : null; return gr && gr.speed ? clamp(S.speed / gr.speed, 0, 1.2) : 0; };
// How often the gap to the pace ghost shows (Jack, 2026-12-14: "too frequent"): at about a
// quarter, half and three quarters of the way down, and when you go from ahead to behind (or
// back), no closer than flip gates after the last one. hold: seconds it shows.
export const GAPS = { flip: 3, hold: 2.2 };
// Which gates show the gap: i is the gate's place (0 first) of n; last = the gate it last showed
// at (-1 for none), was = the gap then (s, + behind).
export function gapShows(i, n, v, last, was, G = GAPS) {
  if (n < 4) return i === n - 1;
  const marks = [0.25, 0.5, 0.75].map(f => Math.round(f * n) - 1);
  if (marks.includes(i)) return true;
  return G.flip > 0 && last >= 0 && was != null && i - last >= G.flip && Math.abs(v) >= 0.1 && Math.sign(v) !== Math.sign(was) && Math.abs(was) >= 0.1;
}

// Which ghost to ski beside (Jack's pick, 2026-12-12): the pace of the next medal you haven't won
// there, bronze, then silver, then gold, then Diamond: the hint line slowed to that time; once
// you have them all, your best. What it races is the player's choice in the menu (Jack,
// 2026-12-15, round 2 of the lessons page, my read): Medal (the default), Best, or Off. With no
// best run kept yet, Best races the next medal until there is one.
export const PACE_MODES = [['next', 'Medal'], ['best', 'Best'], ['off', 'Off']];   // short: fits the menu on the smallest iPhone
export const paceMode = () => {
  const v = store.get('opt:slalom:ghost', true);
  if (v === false || v === 'off') return 'off';
  return v === 'best' ? 'best' : 'next';
};
// The gold pace as a ghost: the hint line's run, its clock stretched to the gold time.
const paces = new Map();
export function paceGhost(S, m = 3) {
  const key = S.mode + ':' + (S.mode === 'daily' ? S.day : S.course) + ':' + m + JSON.stringify([CTUNE[S.course] || 0]);
  if (!paces.has(key)) {
    const T = S.mode === 'daily' ? newDaily(S.day) : newCourse(S.course), xs = [], ys = [];
    for (let i = 0; i < 60 * 300 && !T.ended; i++) { if (i % 3 === 0) { xs.push(T.x); ys.push(T.y); } steer(T, follow(T)); step(T, 1 / 60); }
    xs.push(T.x); ys.push(T.y);
    // its own clock runs the hint line's raw time stretched so that, with the same bonuses, it finishes on the medal time
    const time = medalTime(S, m), k = T.time / (time + T.time - total(T)), x = [], y = [];
    // place i of the ghost is where the hint line was at i * GHOST_STEP * k seconds
    for (let i = 0; i * GHOST_STEP * k * 20 < xs.length - 1; i++) {
      const f = i * GHOST_STEP * k * 20, j = Math.floor(f), u = f - j;
      x.push(Math.round((xs[j] + (xs[j + 1] - xs[j]) * u) * 10) / 10); y.push(Math.round((ys[j] + (ys[j + 1] - ys[j]) * u) * 10) / 10);
    }
    paces.set(key, { time, pace: m, day: S.day || 0, x, y });
  }
  return paces.get(key);
}
// Practice from a gate (Jack, 2026-12-14 7:30 PM MT, "proceed with a"; lessons page C3, my read):
// the finish card offers a gate to start from; the hint line skis you there unseen, then you take
// over at its speed after a 3-2-1. Nothing counts: no medal, no times, no ghost, no stats. Retry
// repeats the practice until Full run (or another course).
export function practiceRun(S0, k) {
  const T = S0.mode === 'daily' ? newDaily(S0.day) : newCourse(S0.course);
  k = clamp(k | 0, 1, T.gates.length);
  for (let i = 0; i < 60 * 300 && T.next < k - 1 && !T.ended; i++) { steer(T, follow(T)); step(T, 1 / 60); }
  // the clock starts again at 0, so every moment stamped on the way down moves back with it
  const t0 = T.time, back = o => {
    if (Array.isArray(o)) { for (const q of o) if (q && typeof q === 'object') back(q); return; }
    for (const [key, v] of Object.entries(o)) {
      if (typeof v === 'number' && (key === 'at' || (o === T ? /At$|^faT$/.test(key) : o === T.sk && (key === 't' || key === 'last')))) o[key] = v - t0;
      else if (v && typeof v === 'object' && key !== 'gen') back(v);
    }
  };
  back(T);
  Object.assign(T, { time: 0, made: k - 1, missed: 0, falls: 0, streak: 0, bestStreak: 0, touched: 0, bonus: 0, flow: 0, started: false, ended: false, practice: k });
  delete T.tally;
  return T;
}
// Where players practice, named the way they think of it (Jack, 2026-12-14 7:54 PM MT, my read D):
// up to three spots that fit the run just skied, a gate before the trouble so you can line up
// (Q2 a); on a clean run, the course's new thing and the last stretch (Q1 a). k: the gate the
// practice starts before (1 = from the top).
export const SPOT_THING = { single: 'single flags', deep: 'deep snow', lake: 'ice', jump: 'jump', field: 'moguls', fork3: 'forks', rollers: 'crests', gully: 'banks', cornice: 'cornice', kickers: 'jumps', ridge: 'ridge', delay: 'long way round', bridge: 'bridge', camber: 'sidehill', wall: 'wall', flat: 'flat', slush: 'slush', pond: 'pond', gust: 'wind', lift: 'towers' };
export const SPOTS = { before: 1, last: 4, most: 3 };
const gateIndexAt = (S, y) => { const i = S.gates.findIndex(g => g.y >= y); return i < 0 ? S.gates.length : i + 1; };
export function spotsOf(S, falls = []) {
  const n = S.gates.length, out = [], from = g => clamp(g - SPOTS.before, 1, n);
  const add = (label, k, why) => { if (!out.some(q => q.k === k)) out.push({ label, k, why }); };
  const miss = S.gates.findIndex(g => g.state === 2);
  if (miss >= 0) add('Where you missed', from(miss + 1), 'miss');
  if (falls.length) add('Where you fell', from(gateIndexAt(S, falls[0].y)), 'fall');
  const sig = S.mode === 'course' ? sigOf(S.course) : null, ty = sig && SPOT_THING[sig] ? thingY(S) : null;
  if (ty != null) add('The ' + SPOT_THING[sig], from(gateIndexAt(S, ty)), 'thing');
  if (n > SPOTS.last + 2) add('The last stretch', from(n - SPOTS.last + 1), 'last');
  return out.slice(0, SPOTS.most);
}
// Where to start the strip's pointer: the first spot, else halfway.
export const troubleGate = (S, falls = []) => (spotsOf(S, falls)[0] || { k: clamp(Math.ceil(S.gates.length / 2), 1, S.gates.length) }).k;

// Where a kept run was at `time` on its own clock: { x, y, lean }, or null once it has finished.
export function ghostPlace(G, time) {
  if (!G || !G.x || !G.x.length || time < 0) return null;
  const f = time / GHOST_STEP, i = Math.floor(f), n = G.x.length - 1;
  if (i >= n) return null;
  const u = f - i;
  return { x: G.x[i] + (G.x[i + 1] - G.x[i]) * u, y: G.y[i] + (G.y[i + 1] - G.y[i]) * u, lean: (G.x[i + 1] - G.x[i]) / Math.max(0.5, G.y[i + 1] - G.y[i]) };
}
// How strongly to show the ghost, 0 to 1, when the skier is at y: full when near, none far off.
export const ghostShown = (p, y) => (p ? clamp(1 - (Math.abs(p.y - y) - GHOST_NEAR) / GHOST_FADE, 0, 1) : 0);
// When, on its own clock, a kept run came down to y; null if it never did.
export function ghostTimeAt(G, y) {
  if (!G || !G.y) return null;
  for (let i = 1; i < G.y.length; i++) {
    if (G.y[i] >= y) return (i - 1 + clamp((y - G.y[i - 1]) / ((G.y[i] - G.y[i - 1]) || 1), 0, 1)) * GHOST_STEP;
  }
  return null;
}
// One course (or one day's course): what QUICK and TRIES keep things by.
// a kept daily run is today's course only if it was skied on today's version of the daily courses
const sameDaily = (kept, S) => kept.day === S.day && (kept.v || 1) === DAILY.v;
export const runKey = S => S.mode + ':' + (S.mode === 'daily' ? S.day : S.course);
// where a finished run is kept as a ghost (exported for the sweep's test)
export const ghostKeyOf = S => 'slalom:ghost:' + (S.mode === 'daily' ? 'daily' : 'c' + S.course + (GHOST_V[S.course] ? 'v' + GHOST_V[S.course] : '') + layoutTag(S.course));
// A course relaid gets a new ghost key (GHOST_V, layoutTag), and its old ghost would stay in
// storage for good. Once a launch, every kept ghost no course can use any more is cleared.
// storage: localStorage, or a stand-in in the tests. Returns the keys cleared.
export function sweepGhosts(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  const NS = 'slalom:', live = new Set([ghostKeyOf({ mode: 'daily' })]);
  for (let n = 1; n <= lastCourse(); n++) live.add(ghostKeyOf({ mode: 'course', course: n }));
  const gone = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(NS + 'slalom:ghost:') && !live.has(k.slice(NS.length))) gone.push(k);
    }
    for (const k of gone) storage.removeItem(k);
  } catch { /* private browsing or a locked store: nothing to clear */ }
  return gone;
}

// The start card's Go: the shared banner says "Tap to go" in small type; Slalom turns that
// line into a big red GO button with a play arrow (css/theme.css .sl-go). The whole card
// still starts the run, as before; the button only shows where to tap.
export function goButton(node) {
  const i = node && node.querySelector('i');
  if (!i || i.classList.contains('sl-go')) return i;
  i.className = 'sl-go';
  i.setAttribute('aria-label', 'Go');
  i.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg><span>GO</span>';
  return i;
}

export default class Slalom {
  constructor(ctx) {
    this.ctx = ctx;
    this.shell = ctx.shell;
    this.stage = ctx.stage;
    this.S = null;
    this.dead = false;
    const mode = store.get('opt:slalom:mode', 'course');
    this.mode = mode === 'open' || mode === 'daily' ? mode : 'course';
    this.course = clamp(store.get('opt:slalom:course', 1) | 0, 1, lastCourse());
    this.ghostMode = paceMode();
    this.practiceAt = 0;            // PRACTICE: the gate the runs start from, 0 for whole runs
    this.trail = [];
    this.lineTo = 0;               // the hint line shows until this gate has been passed
    this.keys = 0;                 // arrow keys held: -1, 0 or 1
    this.drag = null;
    this.prev = { x: WIDE / 2, y: 0 };
    this.ghost = null;             // the kept run for this course, if there is one
    this.tape = null;              // this run, being kept as it goes
    this.seen = new Set();         // courses started this session (QUICK: their card shows once)
    this.tries = new Map();        // this session's last tries at each course, newest first (TRIES)
    this.falls = [];               // where this run fell (for TRIES)
    this.lift = 0;                 // how far up the screen the skier rides now (VIEW), 0 to 1

    this.wrap = el('div', { class: 'sl-wrap' });
    this.canvas = el('canvas', { class: 'sl-canvas' });
    this.wrap.append(this.canvas);
    this.stage.append(this.wrap);
    this.g = this.canvas.getContext('2d');

    this.loop = realtime({
      tick: dt => this.tick(dt),
      draw: alpha => this.draw(alpha),
      onHold: () => this.held(),
      onGo: () => { this.banner.hide(); this.hintState(); this.drag = null; haptics.dragging(true); this.wrap.classList.add('sl-going'); },
    });
    this.banner = tapToGo(this.wrap, () => this.go());
    goButton(this.banner.node);

    // PAUSE: a button at the top right of the slope while you ski (it keeps its touches: the
    // slope steers from any other)
    const b = el('button', { class: 'sl-pause', type: 'button', 'aria-label': 'Pause', html: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/></svg>' });
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
    b.addEventListener('click', () => { if (!this.loop.held) this.loop.hold(); });
    this.wrap.append(b);
    this.wrap.addEventListener('pointerdown', e => this.down(e));
    this.wrap.addEventListener('pointermove', e => this.move(e));
    const up = e => { if (this.drag && this.drag.id === e.pointerId) this.drag = null; };
    this.wrap.addEventListener('pointerup', up);
    this.wrap.addEventListener('pointercancel', up);
    // (haptics.hold: on an iPhone with ticks on, the browser keeps a touch so a tap can tick)
    this.wrap.addEventListener('touchstart', e => haptics.hold(e), { passive: false });
    this.vibe = haptics.drag(this.wrap, { wait: VIBE.wait });
    if (this.vibe) this.vibe.show(false);
    this.keyUp = e => { if (e.key === 'ArrowLeft' && this.keys < 0) this.keys = 0; else if (e.key === 'ArrowRight' && this.keys > 0) this.keys = 0; };
    window.addEventListener('keyup', this.keyUp);

    this.ro = new ResizeObserver(() => { this.fit(); this.draw(0); });
    this.ro.observe(this.stage);
  }

  get rules() {
    return 'Goal: Ski between the two flags of every gate, and stay clear of trees and rocks. Touching a flag bends it aside and costs a little speed.\nSteer: Slide your thumb left or right anywhere on the snow. The skier follows it. Turning hard costs a little speed.\n' +
      `Courses: 24 set courses in four runs: Green, Blue, Black and Double black. ` + 'Courses opens a trail map of the mountain: Green starts at the lodge and Double black sits under the summit. Each course is a sign with its medal, best time and goals met. Tap one for its card, then Go. The top bar names the course you’re on: tap the name for the map too. List shows the same courses run by run, and Courses opens the one you used last. ' + `A run opens when you’ve won at least bronze on every course of the run before. The clock runs to the finish, and each missed gate adds ${PENALTY} seconds. A fall costs the time it takes to get up. A fast time earns a bronze, silver or gold medal` + (CLEAN.gates <= 3 ? ', and gold also needs every gate' : '') + `. Diamond, the top medal, asks for more: a time well under gold, with every gate and no falls.\n` +
      'Goals: Each course has four: make every gate, don’t fall, win gold, and its own challenge (named before you start). The finish card names your next goal. Retry starts the course again at once' + ': once you’ve skied a course, it skips the card and counts you in, 3, 2, 1 (tap the snow to go sooner)' + '.' + (TRIES.count ? ' Faint grey lines on the snow are your last few tries there, with a mark where you fell.' : '') + ' To practice a hard part, tap a spot under Practice a part on the finish card (where you missed, where you fell, the course’s new thing, the last stretch), or Other spot to pick one on a strip of the course. The run starts just above it, already moving, and nothing counts. Retry practices again; Full run goes back to the whole course.' + ' Settings has Game speed: 90, 80 or 70% for a slower game. Medals up to gold count; Diamond needs 100%.\n' +
      'Start card: a moving picture shows the course’s new thing, and chips show its four goals. They turn gold when you win them.\n' +
      'Top bar: the gate you’re on, your time (a miss shows as +3 s), and the time the next medal needs. ' + 'The strip along the top of the slope shows how far down you are, the gates made and missed, and a white notch where you’d need to be now to win that medal.' + '\n' +
      'New things: From the Blue run on, each course brings one. A single flag: pass on the side it points to. Deep snow slows you. Ice is fast, but you can hardly turn on it. A ramp carries you over a log, with no steering in the air.\n' +
      'Every course has its own idea, named before you start: wide open gates, a birch glade, an even rhythm, lift towers, giant slalom, gates that narrow, a frozen lake, dawn. Black and Double black are faster and narrower, and each course is a step harder than the last: a mogul field, hairpin alley, three-way forks, rollers that hide the next two gates, a gully of banked turns, a cornice you fly off, chutes that close in, a line of big jumps, night by your lamp alone, a ridge with drops on both sides, Super-G, and the summit.\n' +
      'Backcountry: Opens with bronze on every Blue course, and has new things of its own. Some gates sit far across the hill: start the turn early and make one big round arc.' + ' Snow bridges cross a creek: the narrow one is on the line, the wide one is soft and off to the side. Miss and you drop into the creek.' + ' On a sidehill the slope tilts away from the turn and your skis slide out: come in high and turn early.' + ' The wall is a steep drop: you speed up fast and its gates sit far across, so start each turn early.' + ' Squalls blow across an open ridge: the blowing snow shows each gust, so aim into the wind.' + '\n' +
      'Spring: Opens with bronze on every Blue course too. Flats are nearly level and stop you. Skate across: flick your thumb a little one way, then the other, again and again.\n' +
      'Slush is heavy wet snow: yank your thumb and it grabs your skis, so steer smooth and round.\n' +
      'Ponds are meltwater across the hill. Finish your turn before the water, then hold your thumb still until you’re across. Turn on the water, or come in slow, and you sink.\n' +
      'Today’s course: One more course, new every day: easiest on Monday, hardest on Sunday.' + ' Its sign shows the run it plays like that day: Green early in the week, Blue midweek, Black on Saturday, Double black on Sunday. Its start card shows how you did yesterday.' + '\n' +
      `Open hill: It starts easy, never ends and keeps getting faster, and the deeper you go the more new things come in. You get ${CHANCES} chances: a missed gate or a fall uses one. The score is the gates you make. Three goals at a time; finish all three for a new, harder set.` + ' Once your best reaches far enough, Start at lets you begin at the pace of Blue, Black or Double black. The gates above count toward your score.' + ' Or pick Free ride on its start card (or in the menu): no chances and no score, it settles at an easy pace, and nothing ends it.' + `\n\n` +
      'Anything that interrupts a run holds it until you tap. Hint draws the line a good run takes through the next gates, in beads that bunch up where it slows. The pace ghost skis with you as a soft blue light when it’s near: the speed you need for the next medal you haven’t won on that course, then, once you’ve won them all, your best run. At each gate a chip says how far ahead (green) or behind (red) of it you are. In the menu, Pace ghost picks what it races: Medal (the next one you haven’t won there), Best (your best run there), or Off.';
  }

  start() {
    this.shell.tools([
      { id: 'new', label: 'Retry', onTap: () => (timed(this.S) ? this.newRun() : this.askNew()) },
      { id: 'hint', label: 'Hint', onTap: () => this.showHint() },
      { id: 'runs', label: 'Courses', onTap: () => this.pickRun() },
    ]);
    sweepGhosts();
    const saved = store.get('save:slalom');
    if (valid(saved) && !saved.ended && (saved.mode !== 'daily' || saved.day === dayOf())) {
      this.S = saved;
      this.mode = saved.mode;
      if (saved.mode === 'course') this.course = saved.course;
      this.tape = null;            // a run picked up part way is not kept as a ghost
      this.build();
    } else this.newRun();
  }

  destroy() {
    this.dead = true;
    if (this.vibe) this.vibe.remove();
    this.save();
    this.loop.stop();
    clearTimeout(this.endTimer);
    this.ro.disconnect();
    window.removeEventListener('keyup', this.keyUp);
    if (this.mapKey) window.removeEventListener('keydown', this.mapKey);
    this.wrap.remove();
  }

  save() {
    const S = this.S;
    if (!S) return;
    if (S.ended || !S.started) store.del('save:slalom');
    else store.set('save:slalom', S);
  }
  pause() { this.loop.hold('away'); this.save(); }
  // the Home Screen tip, once ever (HOME_TIP)
  homeTip() {
    if (!this.shell || !this.shell.iosTab || store.get('tip:slalom:home', false)) return false;
    store.set('tip:slalom:home', true);
    return true;
  }
  resume() { this.showBanner(); }

  // ----- starting and holding -----

  newRun() {
    const old = this.S;
    if (old && old.started && !old.ended) this.record(old);
    clearTimeout(this.endTimer);
    // TRIES: the run just left joins this session's tries at its course
    if (TRIES.count && old && old.started && timed(old) && !old.practice && this.tape && this.tape.x.length > 4) {
      const k = runKey(old), list = this.tries.get(k) || [];
      list.unshift({ x: this.tape.x, y: this.tape.y, falls: this.falls.slice() });
      this.tries.set(k, list.slice(0, TRIES.count));
    }
    this.loop.hold();
    this.S = this.mode === 'course' ? newCourse(this.course) : this.mode === 'daily' ? newDaily(dayOf()) : newRun('open', 0, randomSeed(), freeOn() ? null : { from: this.openFrom() });
    if (this.practiceAt && timed(this.S)) this.S = practiceRun(this.S, this.practiceAt);
    if (this.S.mode === 'open' && freeOn()) this.S.free = true;
    this.S.assist = assistSpeed();
    // QUICK: the same course again, already started this session: counted in, no card
    this.quickNext = !!(old && timed(this.S) && runKey(old) === runKey(this.S) && (this.seen.has(runKey(this.S)) || this.S.practice));
    this.tape = timed(this.S) ? { x: [], y: [] } : null;
    store.del('save:slalom');
    sound.play('deal');
    this.build();
  }

  build() {
    const S = this.S;
    this.trail = [];
    this.lineTo = 0;
    this.prev = { x: S.x, y: S.y };
    this.ghost = null;
    this.gap = null;               // the last gate's gap to the ghost, while it shows
    this.gapLast = -1; this.gapWas = null;   // where it last showed (GAPS)
    this.missAt = null;            // when the last gate was missed (the top bar flashes "+3 s")
    this.falls = [];
    this.lift = 0;
    // the Open hill's goals not yet done, for the word as each is done
    const os = S.mode === 'open' && !S.free ? stats.get('slalom-open') : null;
    this.goalsLeft = os ? openGoals(os.goalLevel || 0).filter(g => !(os.goalDone || []).includes(g.id)) : null;
    this.pickGhost();
    this.fit();
    this.refresh();
    // the top bar names the course you're on, with its run's mark (Jack, 2026-12-14)
    if (this.shell.title) this.shell.title(nameOf(S.mode, S.course), runMark(S.mode === 'course' ? runOf(S.course) : S.mode === 'daily' ? likeOf(S.day) : S.mode));
    this.draw(0);
    if (this.quickNext) { this.quickNext = false; this.countIn(); } else this.showBanner();
    sound.progress(progress(S));
    // a gentle start: on your first run of the first two courses the hint line shows itself
    if (S.mode === 'course' && S.course <= 2 && !(statsOf(S.mode, S.course).played > 0)) this.showHint(true);
  }

  askNew() {
    const S = this.S;
    if (S && S.started && !S.ended && passed(S) >= 3 && !S.free) {
      this.loop.hold();
      this.shell.dialog({
        title: 'Start over?',
        // (an Open hill run left part way still counts its gates toward your best: newRun records it)
        text: S.mode === 'open' ? 'Your gates so far still count toward your best.' : 'This run won’t count.',
        center: true,
        actions: [{ label: 'Keep going' }, { label: 'Start over', primary: true, onTap: () => this.newRun() }],
      });
    } else this.newRun();
  }

  // What the banner says before a run: the course, and what is new on it.
  intro() {
    const S = this.S, s = statsOf(S.mode, S.course);
    if (S.mode === 'open') {
      if (S.free) return 'No chances, no score. Nothing ends it: ski as long as you like.';
      return `${CHANCES} chances: a missed gate or a fall uses one.${S.from ? ` The ${fmtNum(S.from)} gates above count toward your score.` : ''}`;
    }
    const best = s.bestTime == null ? '' : ` Best ${fmtRun(s.bestTime)}.`;
    const feat = S.feat || [];
    if (S.mode === 'daily') {
      const more = dailyLine(s, S.day);
      return `${weekdayName(S.day)}, ${dateOf(S.day)}. Plays like ${RUNS[likeOf(S.day)]}: ${S.gates.length} gates, with ${listOf(feat.map(f => FEATURES[f].name))}.${best}${more ? ' ' + more : ''}`;
    }
    const sig = SIGS[sigOf(S.course)];
    const chal = '';
    return `${S.gates.length} gates. ${sig.how}${best}${chal}`;
  }

  showBanner() {
    const S = this.S;
    if (!S || S.ended || !this.loop.held || this.mapEl) { this.banner.hide(); this.hintState(); return; }
    if (S.started) this.banner.show('Paused', 'The skier is waiting.');
    else if (S.practice) this.banner.show('Practice', 'Nothing counts here: no medal, no best time.');
    else this.banner.show(nameOf(S.mode, S.course), this.intro(), this.introMore());
    this.hintState();
  }
  // The start card's own pieces: the new thing in a moving picture, and the goals.
  introMore() {
    const S = this.S;
    if (S.mode === 'open') return this.openCard();
    if (!timed(S)) return null;
    const box = el('div', { class: 'sl-start' });
    // the course's own shot; once it has been finished, just its moment (Jack's pick 5a, 2026-12-14)
    const fresh = structuredClone(S), done = S.mode === 'course' && statsOf(S.mode, S.course).won > 0;
    // as tall as the phone allows: 200 px, less on a short screen, so the whole card fits
    const h = Math.round(clamp((typeof innerHeight === 'number' ? innerHeight : 800) * 0.25, 140, 200));
    box.append(CARD.vignette(() => structuredClone(fresh), { h, sig: S.mode === 'course' ? sigOf(S.course) : null, short: done }));
    box.append(CARD.chips(goalChips(S, statsOf(S.mode, S.course))));
    return box;
  }
  // OPEN_START: where a Scored run on the Open hill starts (kept), if your best still reaches it
  openFrom() {
    const want = store.get('opt:slalom:openFrom', 0) | 0, best = stats.get('slalom-open').bestScore || 0;
    return openStarts(best).some(([n]) => n === want) ? want : 0;
  }
  setStart(n) {
    store.set('opt:slalom:openFrom', n | 0);
    if (this.mode !== 'open' || (this.S && this.S.started && !this.S.ended)) { this.draw(0); return; }
    this.newRun();
  }
  // a row of buttons on a start card (taps here don't start the run)
  segRow(cls, label, opts, pick) {
    const row = el('div', { class: cls + ' set-speed', role: 'radiogroup', 'aria-label': label });
    for (const [val, name, on] of opts) {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(!!on), text: name });
      b.addEventListener('click', e => { e.stopPropagation(); pick(val); });
      row.append(b);
    }
    for (const t of ['pointerdown', 'pointerup', 'touchstart']) row.addEventListener(t, e => e.stopPropagation());
    return row;
  }
  // The Open hill's start card: Scored | Free ride; for a Scored run, where to start (once your
  // best reaches deeper) and its three goals as chips.
  openCard() {
    const S = this.S, box = el('div', { class: 'sl-start' });
    box.append(this.freeSwitch().firstChild);
    if (S.free) return box;
    const st = stats.get('slalom-open'), starts = openStarts(st.bestScore);
    if (starts.length > 1) {
      box.append(el('div', { class: 'sl-from-label', text: 'Start at' }));
      box.append(this.segRow('sl-free sl-from', 'Start at', starts.map(([n, name]) => [n, name, (S.from || 0) === n]), n => this.setStart(n)));
    }
    const L = st.goalLevel || 0, done = st.goalDone || [];
    box.append(CARD.chips(openGoals(L).map(g => ({ text: g.text, done: done.includes(g.id) }))));
    return box;
  }
  // FREE: Scored | Free ride, on the Open hill's start card (taps here don't start the run).
  freeSwitch() {
    const row = el('div', { class: 'sl-free set-speed', role: 'radiogroup', 'aria-label': 'Open hill' });
    for (const [free, name] of [[false, 'Scored'], [true, 'Free ride']]) {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(!!this.S.free === free), text: name });
      b.addEventListener('click', e => { e.stopPropagation(); this.setFree(free); });
      row.append(b);
    }
    for (const t of ['pointerdown', 'pointerup', 'touchstart']) row.addEventListener(t, e => e.stopPropagation());
    return el('div', { class: 'sl-start' }, row);
  }
  setFree(free) {
    store.set('opt:slalom:free', !!free);
    if (this.mode !== 'open') return;
    if (this.S && this.S.started && !this.S.ended && !this.S.free && passed(this.S) >= 3) { this.draw(0); return; }   // a scored run under way keeps going; the next one follows the pick
    this.newRun();
  }

  held() { this.wrap.classList.remove('sl-going'); this.drag = null; this.keys = 0; haptics.dragging(false); this.showBanner(); this.save(); this.draw(0); }

  go() {
    const S = this.S;
    if (this.dead || !S || S.ended) return;
    haptics.tick();
    if (timed(S)) this.seen.add(runKey(S));
    if (this.counter) this.counter.hidden = true;
    clearTimeout(this.countT);
    this.loop.go();
  }

  // QUICK: 3, 2, 1 over the slope, then the run starts (a tap on the snow starts it at once).
  // Anything that takes the slope away meanwhile (the map, a menu, leaving the app) brings
  // back the start card instead.
  countIn() {
    const S = this.S;
    if (!this.counter) { this.counter = el('div', { class: 'sl-count', 'aria-hidden': 'true' }); this.counter.hidden = true; this.wrap.append(this.counter); }
    this.banner.hide();
    this.hintState();
    clearTimeout(this.countT);
    let k = 3;
    const each = Math.max(100, QUICK.count * 1000 / 3);
    const next = () => {
      if (this.dead || this.S !== S || S.started) { this.counter.hidden = true; return; }
      const away = this.mapEl || (typeof document !== 'undefined' && (document.hidden || document.querySelector('.scrim')));
      if (away) { this.counter.hidden = true; this.showBanner(); return; }
      if (k === 0) { this.counter.hidden = true; this.go(); return; }
      this.counter.textContent = String(k);
      this.counter.hidden = false;
      this.counter.classList.remove('sl-tick'); void this.counter.offsetWidth; this.counter.classList.add('sl-tick');
      k--;
      this.countT = setTimeout(next, each);
    };
    next();
  }

  // ----- steering -----

  // The thumb can be anywhere: the skier moves as far across the slope as it does.
  down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const S = this.S;
    if (this.dead || !S || S.ended) return;
    if (this.loop.held) { this.go(); return; }
    this.drag = { id: e.pointerId, x0: e.clientX, tx0: S.x, at: e.clientX, off: 0 };
    if (STEER.mode === 'point') this.move(e);
    if (this.wrap.setPointerCapture) try { this.wrap.setPointerCapture(e.pointerId); } catch { /* not held */ }
  }
  move(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId || this.loop.held) return;
    d.at = e.clientX;
    // in the air the move counts for nothing; steering picks up from here on landing
    if (this.S && this.S.air > 0 && STEER.mode !== 'point') { d.x0 = e.clientX; d.tx0 = this.S.tx; d.off = 0; return; }
    if (STEER.mode === 'point') steer(this.S, (e.clientX - this.canvas.getBoundingClientRect().left) / this.unit);
    else if (STEER.mode === 'hold') d.off = (e.clientX - d.x0) / this.unit;
    else steer(this.S, d.tx0 + (e.clientX - d.x0) / this.unit * STEER.ratio);
  }

  // ----- the run -----

  tick(dt) {
    const S = this.S;
    dt *= S.assist || 1;           // ASSIST: a slower game, on its own clock
    if (this.keys && !(S.air > 0)) steer(S, S.tx + this.keys * 95 * dt);
    else if (this.drag && STEER.mode === 'hold' && !S.hold) steer(S, S.x + this.drag.off * STEER.gain);
    this.prev = { x: S.x, y: S.y };
    const was = S.down > 0, aloft = S.air > 0;
    const events = step(S, dt);
    const flying = S.air > 0;
    // How fast, four times a second: the music follows the speed (and a run counts as playing).
    if (!(S.time - this.flowAt < 0.25 && S.time >= this.flowAt)) { this.flowAt = S.time; sound.flow(flowOf(S.speed)); }
    // in the air the thumb's spot drifts with the skier, so the next move counts from there
    if (aloft && this.drag) this.drag.tx0 += S.x - this.prev.x;
    if (!was && S.down === 0 && S.speed > 4 && !flying) {
      const last = this.trail[this.trail.length - 1];
      if (!last || last.gap || S.y - last.y > 1.4) this.trail.push(S.flow >= 5 ? { x: S.x, y: S.y, glow: 1 } : { x: S.x, y: S.y });
    }
    while (this.trail.length && this.trail[0].y < S.y - 60) this.trail.shift();
    if (this.tape) while (this.tape.x.length * GHOST_STEP <= S.time) { this.tape.x.push(Math.round(S.x * 10) / 10); this.tape.y.push(Math.round(S.y * 10) / 10); }
    const felt = events.length ? feelsOf(events) : [];
    if (felt.length) haptics.run(felt[0]);
    for (const e of events) {
      // back on their feet somewhere new: a thumb still down steers from here, not from before
      if (e.up && this.drag) { this.drag.x0 = this.drag.at; this.drag.tx0 = S.x; this.drag.off = 0; }
      if (e.gate) {
        // In a Score: a gate made is a sound of the run on its side (Slalom is not a conductor
        // game), and a course's last gate is a landmark. A miss is its own soft sound.
        if (!e.made) this.missAt = S.time;
        if (e.made) sound.play('gate', { streak: e.streak, last: e.last, side: e.gate.x < WIDE / 2 ? -1 : 1 });
        else sound.play('gatemiss');
        sound.progress(progress(S));
        // (a miss shows its own red chip, not a green "ahead" against the ghost)
        if (this.ghostMode !== 'off' && this.ghost && e.made) {
          const t = ghostTimeAt(this.ghost, e.gate.y);
          const v = t != null ? Math.round((S.time - t) * 10) / 10 : null, i = (e.gate.n || S.gates.indexOf(e.gate) + 1) - 1;
          if (v != null && gapShows(i, S.gates.length, v, this.gapLast ?? -1, this.gapWas)) {
            this.gap = { v, at: S.time, vs: this.ghostVs }; this.gapLast = i; this.gapWas = v;
          }
        }
      }
      if (e.jump) { sound.play('skijump'); this.trail.push({ gap: true, x: S.x, y: S.y }); }
      if (e.land && e.zone) sound.play('zone');
      if (e.pole) sound.play('brush', { side: e.pole.hit.x < WIDE / 2 ? -1 : 1 });
      if (e.fall) { sound.play('spill'); this.trail.push({ gap: true, x: S.x, y: S.y }); this.falls.push({ x: Math.round(S.x * 10) / 10, y: Math.round(S.y * 10) / 10 }); }
      if (e.stumble) sound.play('brush', { side: e.stumble.x < WIDE / 2 ? -1 : 1 });
      if (e.wobble) sound.play('brush', { side: S.x < WIDE / 2 ? -1 : 1 });
      if (e.edge) sound.play('brush', { side: e.side });
      if (e.flow) sound.play('glow');
      if (e.sink && e.first && POND.help) {
        // the first time you sink: what to do, and the line to do it on
        this.shell.toast('Too slow, so you sank. Finish your turn before the water, then hold your thumb still until you’re across.');
        this.showHint(true);
      }
      if (e.finish || e.out) this.end();
    }
    if (events.length && this.goalsLeft && this.goalsLeft.length) this.goalCheck();
    if (events.length || Math.round(S.time * 10) !== this.shownTenth) this.refresh();
  }

  // an Open hill goal done mid-run says so at once (it counts at the run's end)
  goalCheck() {
    const S = this.S, L = stats.get('slalom-open').goalLevel || 0;
    for (const g of this.goalsLeft.slice()) {
      if (!openGoalMet(S, g.id, L)) continue;
      this.goalsLeft = this.goalsLeft.filter(q => q !== g);
      this.shell.toast(`Goal done: ${g.text.replace(/^./, c => c.toLowerCase())}!`);
    }
  }

  status() {
    const S = this.S;
    return topItems(S, timed(S) ? statsOf(S.mode, S.course) : {}, this.missAt, timed(S) ? 0 : stats.get('slalom-open').bestScore || 0);
  }

  refresh() {
    const S = this.S;
    // dusk and night courses darken the frame too (css/theme.css), so the lamp stays the brightest thing
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('sl-night', !!S && /^(dusk|night|nightfall)$/.test(S.light || ''));
    this.shownTenth = Math.round(S.time * 10);
    this.shell.status(this.status());
    this.hintState();
  }

  // Hint points at the next gates, so it's off whenever a card or the map covers the slope
  // (Jack, 2026-12-14: it showed over the start card and the map).
  hintState() {
    const S = this.S;
    this.shell.tool('hint', { disabled: !S || !!S.ended || !!this.mapEl || this.banner.shown });
  }

  // PRACTICE: the named spots as buttons (one tap starts), and "Other spot…" opening a strip of the
  // course (Start to Finish, a tick per gate, your misses and falls in red, the new thing marked)
  // to drag to where you want to start.
  practicePick(S, falls = []) {
    const n = S.gates.length, spots = spotsOf(S, falls);
    const start = k => { for (const sc of document.querySelectorAll('.scrim')) sc.remove(); this.practiceAt = k; this.newRun(); };
    const row = el('div', { class: 'sl-prac-spots' });
    for (const q of spots) {
      const b = el('button', { type: 'button', class: 'sl-prac-spot sl-why-' + q.why, text: q.label });
      b.addEventListener('click', () => start(q.k));
      row.append(b);
    }
    const other = el('button', { type: 'button', class: 'sl-prac-spot sl-prac-other', 'aria-expanded': 'false', text: 'Other spot…' });
    row.append(other);
    // the strip
    const W = 300, H = 34, pad = 14, xAt = f => pad + (W - 2 * pad) * f;
    const fOf = i => (n > 1 ? (i - 1) / (n - 1) : 0);
    const fY = y => { const i = gateIndexAt(S, y); const g = S.gates[i - 1], h = S.gates[i - 2]; if (!g) return 1; if (!h) return 0; return fOf(i - 1) + (fOf(i) - fOf(i - 1)) * clamp((y - h.y) / Math.max(1, g.y - h.y), 0, 1); };
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'sl-strip'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none');
    const draw = (tag, at) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); svg.append(e); return e; };
    draw('line', { x1: xAt(0), y1: H / 2, x2: xAt(1), y2: H / 2, class: 'sl-strip-line' });
    S.gates.forEach((g, i) => draw('line', { x1: xAt(fOf(i + 1)), x2: xAt(fOf(i + 1)), y1: H / 2 - 6, y2: H / 2 + 6, class: g.state === 2 ? 'sl-strip-miss' : 'sl-strip-gate' }));
    for (const f of falls) draw('circle', { cx: xAt(fY(f.y)), cy: H / 2, r: 4, class: 'sl-strip-fall' });
    const sig = S.mode === 'course' ? sigOf(S.course) : null, ty = sig && SPOT_THING[sig] ? thingY(S) : null;
    if (ty != null) draw('path', { d: `M${xAt(fY(ty))} ${H / 2 - 13} l5 6 h-10 z`, class: 'sl-strip-thing' });
    const range = el('input', { type: 'range', class: 'sl-strip-pick', min: '1', max: String(n), step: '1', value: String(troubleGate(S, falls)), 'aria-label': 'Where to start' });
    const go = el('button', { type: 'button', class: 'sl-prac-go', text: 'Go' });
    go.addEventListener('click', () => start(+range.value));
    const key = el('div', { class: 'sl-strip-key' }, el('span', { text: 'Start' }), el('span', { class: 'sl-strip-say', text: 'Drag to where you want to start' }), el('span', { text: 'Finish' }));
    const strip = el('div', { class: 'sl-strip-box', hidden: true }, el('div', { class: 'sl-strip-wrap' }, svg, range), key, go);
    other.addEventListener('click', () => { strip.hidden = !strip.hidden; other.setAttribute('aria-expanded', String(!strip.hidden)); });
    const box = el('div', { class: 'sl-prac' }, el('div', { class: 'sl-prac-say' }, 'Practice a part', el('small', { text: 'No medal, nothing counts' })), row, strip);
    return box;
  }

  // Practice as one quiet line ("Practice where you missed ›") that opens a sheet with every
  // spot and the course strip, over the card. say: the line's words, else from the first spot.
  practiceLine(S, falls = [], say = null) {
    const first = spotsOf(S, falls)[0];
    const words = say || (first ? 'Practice ' + first.label.charAt(0).toLowerCase() + first.label.slice(1) : 'Practice a part');
    const b = el('button', { type: 'button', class: 'sl-prac-line' }, words, el('span', { class: 'sl-chev', 'aria-hidden': 'true', text: '›' }));
    b.addEventListener('click', () => {
      const pick = this.practicePick(S, falls);
      pick.classList.add('sl-prac-sheet');
      const strip = pick.querySelector('.sl-strip-box'), other = pick.querySelector('.sl-prac-other');
      if (strip) strip.hidden = false;
      if (other) other.remove();
      const head = pick.querySelector('.sl-prac-say');
      if (head) head.remove();
      const say = pick.querySelector('.sl-strip-say');
      if (say) say.textContent = 'Or drag to any spot';
      this.shell.dialog({ title: 'Practice', text: 'Pick a part. You start just above it, already moving. No medal, nothing counts.', node: pick, center: true, shut: true, actions: FINISH.bar ? [] : [{ label: 'Close' }] });
    });
    return b;
  }

  // The end of a practice: how it went, practice again, or back to whole runs.
  practiceCard(S) {
    const from = S.practice, n = S.gates.length, of = n - from + 1, made = S.made - (from - 1);
    const clean = !S.missed && !S.falls;
    this.shell.dialog({
      title: clean ? 'Every gate, no falls!' : 'Practice done',
      text: `${made} of ${of} gates made.`,
      node: this.practiceLine(S, this.falls, 'Practice another part'), nodeFirst: false,
      center: true,
      rows: [
        ['Time', fmtRun(total(S))],
        ...(S.missed ? [['Missed gates', S.missed]] : []),
        ...(S.falls ? [['Falls', S.falls]] : []),
      ],
      shut: true, stick: true,
      actions: [
                { label: 'Full run', onTap: () => { this.practiceAt = 0; this.newRun(); } },
        { label: 'Again', primary: true, onTap: () => this.newRun() },
      ],
    });
  }

  end() {
    const S = this.S;
    haptics.dragging(false);
    this.loop.hold('ended');
    this.banner.hide();
    store.del('save:slalom');
    const nextRun = S.mode === 'course' && S.course <= 24 ? runOf(S.course) + 1 : 0;
    const shut = nextRun > 0 && nextRun < RUNS.length && !runOpen(nextRun);
    const before = timed(S) ? statsOf(S.mode, S.course).bestTime : null;   // your best before this run
    const metBefore = timed(S) ? goalsMet(statsOf(S.mode, S.course)) : [];
    const rec = this.record(S);
    const opened = shut && runOpen(nextRun) ? (nextRun === 2 ? 'Black run, Backcountry and Spring' : RUNS[nextRun] + ' run') : null;
    // still shut: what the next run waits for, said once you've reached the end of this one
    const stillShut = shut && !opened && coursesOf(runOf(S.course)).every(n => statsOf('course', n).won > 0) ? `${lockWhy(nextRun).replace(/ to open$/, '')} opens the ${RUNS[nextRun]} run.` : '';
    this.refresh();
    this.draw(0);
    sound.progress(progress(S));
    // with the medal moment's music, the finish line gets a small sound and the fanfare waits for the card
    const fanfare = timed(S);
    sound.play(fanfare ? 'clear' : rec.best ? 'win' : timed(S) ? 'clear' : 'over', { delay: 0.25 });
    this.endTimer = setTimeout(() => {
      if (this.dead || this.S !== S) return;
      if (S.practice) { this.practiceCard(S); return; }
      if (timed(S)) {
        const clean = !S.missed && !S.falls;
        const after = S.mode === 'course' ? nextCourse(S.course) : null, more = after != null;
        // the end of the line (Jack, 2026-12-14: "perhaps the last one should go to open run")
        const toOpen = !more && S.mode === 'course' && lastOfLine(S.course);
        const have = rec.stats.medal || 0;
        // the card's own pieces: time and medal big, the ladder, the goals, Practice
        const bits = [];
        const goals = S.mode === 'course' ? goalChips(S, rec.stats) : [];
        const fresh = goals.map((q, i) => q.done && !metBefore[i]);            // goals won this run
        bits.push(CARD.bigTime(total(S), before, have, rec.medal > 0, fmtRun));
        { const L = ladderOf(S, rec.stats); bits.push(CARD.ladder(L.rungs, L.you, fmtRun)); }
        const at = atOf(rec.medal > 0 ? have : 0);
        if (S.mode === 'course') { const c = CARD.chips(goals.map(q => (/^Gold /.test(q.text) ? { ...q, text: 'Gold' } : q)), false, fresh, at); c.classList.add('sl-marks'); bits.push(c); }
        bits.push(this.practiceLine(S, this.falls));
        const node = el('div', { class: 'sl-finish' }, ...bits);
        const won = fresh.filter(Boolean).length;
        if (fanfare && (rec.medal > 0 || won || rec.best)) sound.play('win', { ending: 0, ceremony: true, medal: rec.medal > 0 ? have : 0, goals: won, best: rec.best, at, graded: true, crystal: false });
        this.shell.dialog({
          title: rec.best ? 'New best!' : clean ? 'Every gate, no falls!' : `${nameOf(S.mode, S.course)} finished`,
          node, nodeFirst: true,
          text: [rec.challenge ? 'Challenge done!' : '', opened ? `The ${opened} ${opened.includes(',') ? 'are' : 'is'} open!` : '', stillShut, nextGoal(S, rec.stats, true)].filter(Boolean).join(' '),
          center: true,
          rows: [
            ...(S.bonus ? [['Landing bonus', `−${S.bonus} s`]] : []),
          ],
          // (FINISH: Close is a ✕ in the corner, Retry and Next side by side, kept in sight)
          shut: true, stick: true,
          ...(this.homeTip() ? { fine: HOME_TIP } : {}),
          actions: [
                          { label: 'Retry', primary: !more && !toOpen, onTap: () => this.newRun() },
            ...(more ? [{ label: 'Next', primary: true, onTap: () => this.setRun('course', after) }] : []),
            ...(toOpen ? [{ label: 'Open hill', primary: true, onTap: () => this.setRun('open') }] : []),
          ],
        });
        return;
      } else {
        // the Open hill's end, calm like a course's: the score big, how it stands
        // to your best, the goals as quiet marks, Retry
        const score = openScore(S), was = rec.was;
        const big = el('div', { class: 'sl-big' }, el('div', { class: 'sl-time', text: `${fmtNum(score)} gates` }),
          el('div', { class: 'sl-vs' + (rec.best ? ' up' : ''), text: was == null ? 'Your first run here' : rec.best ? `${fmtNum(score - was)} more than your best` : `Your best: ${fmtNum(was)} gates` }));
        const bits = [big];
        if (rec.goals && rec.goals.length) { const c = CARD.chips(rec.goals.map(g => ({ text: g.text, done: g.done }))); c.classList.add('sl-marks'); bits.push(c); }
        this.shell.dialog({
          title: rec.best ? 'New best!' : 'Run over',
          node: el('div', { class: 'sl-finish' }, ...bits), nodeFirst: true,
          text: rec.level ? `All three goals done! New goals are on the start card.` : '',
          center: true,
          rows: [['Most in a row', fmtNum(S.bestStreak)]],
          shut: true, stick: true,
          actions: [{ label: 'Retry', primary: true, onTap: () => this.newRun() }],
        });
      }
    }, 900);
  }

  // Counts a finished or abandoned run, once. `medal` is set when this run earned a
  // better medal than the course had.
  record(S) {
    const key = keyOf(S.mode, S.course);
    const s = S.mode === 'daily' ? dailyStats(S.day) : stats.get(key);
    if (S.recorded || S.practice || S.free) { S.recorded = true; return { best: false, medal: 0, stats: s }; }
    S.recorded = true;
    s.played++;
    s.gates = (s.gates || 0) + S.made;
    let best = false, earned = 0, challenge = false, goals = null, level = 0, was = null;
    if (timed(S) && S.ended) {
      s.won++;
      if (challengeDone(S) && !s.challenge) { s.challenge = true; challenge = true; }
      if (!S.missed && !S.falls) s.clean = (s.clean || 0) + 1;
      if (!S.missed) s.allGates = true;
      if (!S.falls) s.noFalls = true;
      const t = total(S);
      if (S.mode === 'daily' && s.bestTime == null && !s.counted) s.days = (s.days || 0) + 1;
      if (s.bestTime == null || t < s.bestTime) { s.bestTime = t; best = true; }
      const m = medal(S, t);
      if (m > (s.medal || 0)) {
        if (S.mode === 'daily' && !s.medal && !s.medaled) s.medals = (s.medals || 0) + 1;      // days with a medal
        s.medal = m; earned = m;
      }
      // The kept ghost is the best run there is a recording of (whichever ghost this run raced).
      if (this.tape && this.tape.x.length) {
        const kept = store.get(ghostKeyOf(S));
        if (!kept || !Array.isArray(kept.x) || (S.mode === 'daily' && !sameDaily(kept, S)) || t <= kept.time) {
          const run = { time: t, day: S.day || 0, ...(S.mode === 'daily' ? { v: DAILY.v } : {}), x: this.tape.x, y: this.tape.y };
          try { store.set(ghostKeyOf(S), run); } catch { /* no room: the run still counts */ }
          if (!this.ghost || !this.ghost.pace) this.ghost = run;
        }
      }
    } else if (S.mode === 'open') {
      was = s.bestScore;
      s.bestStreak = Math.max(s.bestStreak || 0, S.bestStreak);
      if (openScore(S) > 0 && stats.better(openScore(S), s.bestScore, false)) { s.bestScore = openScore(S); best = S.ended; }
      // three goals at a time; done ones stay done; all three bring the next level
      const L = s.goalLevel || 0, done = new Set(s.goalDone || []);
      goals = openGoals(L).map(g => { if (openGoalMet(S, g.id, L)) done.add(g.id); return { ...g, done: done.has(g.id) }; });
      if (goals.every(g => g.done)) { s.goalLevel = L + 1; s.goalDone = []; level = L + 1; } else s.goalDone = [...done];
    }
    stats.put(key, s);
    return { best, medal: earned, stats: s, challenge, goals, level, was };
  }

  // ----- drawing -----

  fit() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    this.w = Math.min(W, 540);
    this.h = H;
    this.unit = this.w / WIDE;
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = H + 'px';
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.dpr = dpr;
  }

  // The run the pace ghost skis (PACE): a medal's pace until you've won it here, then your best;
  // or, with Your best picked, your best whenever there is one.
  pickGhost() {
    const S = this.S;
    this.ghost = null;
    if (!S || !timed(S) || S.practice) return;
    const kept = store.get(ghostKeyOf(S));
    if (kept && Array.isArray(kept.x) && Array.isArray(kept.y) && kept.x.length === kept.y.length && (S.mode !== 'daily' || sameDaily(kept, S))) this.ghost = kept;
    const won = statsOf(S.mode, S.course).medal || 0;
    this.ghostVs = 'your best';
    if (this.ghostMode === 'best' && this.ghost) return;
    if (won < topMedal()) { this.ghost = paceGhost(S, won + 1); this.ghostVs = MEDALS[won + 1] === 'Diamond' ? 'Diamond' : MEDALS[won + 1].toLowerCase(); }
  }

  // Where the kept run was at this moment of its own clock, with its tail and how strongly
  // to show it (by how near it is to the skier).
  ghostAt(time) {
    if (this.ghostMode === 'off') return null;
    const p = ghostPlace(this.ghost, time);
    if (!p) return null;
    p.show = ghostShown(p, this.S ? this.S.y : p.y);
    p.tail = [];
    for (let d = GHOST_TAIL; d > 0.001; d -= 0.05) { const q = ghostPlace(this.ghost, Math.max(0, time - d)); if (q) p.tail.push(q); }
    return p;
  }

  draw(alpha) {
    const S = this.S;
    if (this.dead || !S || !this.w) return;
    const moving = !this.loop.held && S.down === 0;
    const x = moving ? this.prev.x + (S.x - this.prev.x) * alpha : S.x;
    const y = moving ? this.prev.y + (S.y - this.prev.y) * alpha : S.y;
    // VIEW: near top speed the skier rides higher, eased so the slope never jumps
    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0, dtv = Math.min(0.1, Math.max(0, now - (this.viewT || now)));
    this.viewT = now;
    const share = S.started && !S.ended && S.down === 0 ? speedShare(S) : 0;
    const want = VIEW.ahead ? clamp((share - VIEW.from) / Math.max(0.05, 1 - VIEW.from), 0, 1) : 0;
    this.lift += (want - this.lift) * (VIEW.ease > 0 ? Math.min(1, dtv / VIEW.ease) : 1);
    drawScene(this.g, { w: this.w, h: this.h, dpr: this.dpr, unit: this.unit }, S, {
      x, y, trail: this.trail,
      at: VIEW.ahead ? this.lift * VIEW.ahead : 0,
      rush: VIEW.streaks && S.started && !S.ended ? VIEW.streaks * clamp((share - 0.88) / 0.12, 0, 1) : 0,
      tries: TRIES.count && timed(S) ? (this.tries.get(runKey(S)) || []).slice(0, TRIES.count) : null,
      triesAlpha: TRIES.alpha,
      ghost: S.started && !S.ended ? this.ghostAt(S.time) : null,
      gap: this.gap && !S.ended && S.time - this.gap.at < GAPS.hold ? { v: this.gap.v, vs: this.gap.vs, fade: clamp((GAPS.hold - (S.time - this.gap.at)) / 0.3, 0, 1) } : null,
      strip: stripOf(S, this.ghost && this.ghost.pace && S.started && !S.ended ? (ghostPlace(this.ghost, S.time) || {}).y : null),
      line: !S.ended && passed(S) < this.lineTo ? (this.hintPath ? [{ x: S.x, y: S.y, t: S.time }, ...this.hintPath.filter(p => p.y > S.y + 0.5)] : line(S, Math.max(1, this.lineTo - passed(S)))) : null,
    });
  }

  // ----- hint, menu, keys -----

  // Draws the line through the next four gates, and says what matters most about the
  // way to the next one.
  showHint(quiet = false) {
    const S = this.S;
    if (this.dead || !S || S.ended) return;
    // nothing to point at under the map, a card or a menu
    if (!quiet && (this.mapEl || this.banner.shown || (typeof document !== 'undefined' && document.querySelector('.scrim')))) return;
    this.lineTo = passed(S) + HINT.reach;
    this.hintPath = skied(S);
    if (quiet) return;                 // the line only (a first run's gentle start)
    sound.play('select');
    const g = S.gates[S.next], after = S.gates[S.next + 1];
    const between = o => o.y > S.y && g && o.y < g.y;
    const patch = (S.patches || []).find(p => between(p) && p.kind !== 'berm');
    let say;
    if (!g) say = 'Straight to the finish. Don’t turn and you won’t lose speed.';
    else if (g.kind === 'closed') say = `A sideways gate: its flags stand one above the other. Cross between them from ${g.in.x < g.x ? 'left to right' : 'right to left'}, then swing back for the next.`;
    else if ((S.gusts || []).some(b => b.y1 > S.y && b.y0 < g.y)) { const b = S.gusts.find(q => q.y1 > S.y && q.y0 < g.y); say = `A squall: the blowing snow ahead is a gust that pushes you ${b.dir > 0 ? 'right' : 'left'}. Aim into the wind, a little ${b.dir > 0 ? 'left' : 'right'} of the gate, and keep steering until it passes.`; }
    else if (g.delay) say = 'The next gate is far across the hill. Start your turn early and make one big round arc.';
    else if ((S.ponds || []).some(w => w.y0 > S.y - 2 && w.y0 < g.y)) say = 'A pond: finish your turn before the water, then hold your thumb still until you’re across. Turning on the water slows you, and too slow, you sink.';
    else if (onSlush(S, g.y - 1)) say = 'Slush: heavy wet snow. Steer smoothly: a sudden yank of your thumb makes it grab your skis. Start the turn early and keep it round.';
    else if (onFlat(S, g.y - 1)) say = 'A flat: it stops you. Skate: flick your thumb a little one way, then the other, about three times a second.';
    else if (onWall(S, g.y - 1)) say = 'The wall: a steep drop. You speed up fast and the gates sit far across, so start each turn early and make it round.';
    else if ((S.patches || []).some(p => p.kind === 'camber' && Math.abs(p.y - g.y) < 14)) say = 'An off-camber turn: the slope tilts away and your skis slide out. Come in high and turn early.';
    else if ((S.creeks || []).some(c => !c.used && c.y > S.y && c.y < g.y)) say = 'A creek: cross on a snow bridge. The narrow one is on the line; the wide one is safer but longer. Ski straight across it.';
    else if ((S.ramps || []).some(r => !r.used && !r.zone && between(r))) say = 'Line up with the ramp before you reach it. It carries you over the log, and you can’t steer in the air.';
    else if ((S.cornices || []).some(c => !c.used && between(c))) say = 'A cornice is coming. You fly wherever you cross it, so point at the next gate before the edge.';
    else if ((S.ridges || []).some(r => r.y1 > S.y && r.y0 < g.y)) say = 'A ridge: keep to the middle of the raised lane, and steer gently. Off the edge is a fall.';
    else if (g.alt2) say = 'A three-way fork. The narrow middle way is quickest; the wider ones are safer.';
    else if (S.obs.some(o => o.kind === 'tower' && between(o))) say = 'Swing wide round the lift tower, then cut back for the gate.';
    else if (patch && patch.kind === 'ice') say = 'On the ice your skis slide wide after each turn. Start each turn early and steer back against the slide.';
    else if (patch && patch.kind === 'deep') say = 'The straight way clips deep snow. Going around it is longer but quicker.';
    else if ((S.ramps || []).some(r => !r.used && r.zone && r.tan && r.y > S.y && r.y < g.y + 80)) say = 'This ramp is angled. Come out of the gate above already going the way it points, and hold that line off the lip. You land the way it points.';
    else if ((S.ramps || []).some(r => !r.used && r.zone && r.y > S.y && r.y < g.y + 80)) say = 'Go straight at the ramp without turning, so you keep your speed and land in the zone.';
    else if ((S.crests || []).some(c => c.y > S.y && c.y < g.y)) say = `There’s a crest before the next gate. It’s on the ${g.x < S.x ? 'left' : 'right'}, so drift that way before the top. Your skis go light over it.`;
    else if (S.obs.some(o => o.lane && between(o))) say = 'A narrow lane through the trees. Stay in the middle and steer gently.';
    else if (patch && patch.kind === 'moguls') say = 'Moguls ahead. Turn in the dips, not on the bumps, and start your turn early.';
    else if (g.alt) say = `The next gate is split by trees. The narrow side is quicker; the wide side on the ${g.alt.x < g.x ? 'left' : 'right'} is safer.`;
    else if ((S.patches || []).some(p => p.kind === 'berm' && Math.abs(p.y - g.y) < 8)) say = BANKS.band ? 'Swing wide onto the smooth band of the bank round the next gate. It turns you and speeds you out. Too low does nothing, and over the top slows you.' : 'Swing a little wide onto the banked snow round the next gate. The higher you ride it, the faster you come out.';
    else if (after && after.y - g.y < 22) say = 'Gates stacked straight down. Keep your turns small and quick, close to the middle.';
    else if (g.kind === 'single') say = `Pass the next flag on its ${g.pass < 0 ? 'left' : 'right'}, the side its flag points to. Stay close to it.`;
    else if (after && after.y - g.y < 40) say = 'Two gates close together. Go through the first already heading for the second.';
    else if (after && Math.abs(after.x - g.x) > 6) say = `Pass the next gate near its ${after.x < g.x ? 'left' : 'right'} flag. The gate after it is on that side, so your turn starts sooner.`;
    else say = 'The next two gates line up. Go through the middle and keep your speed.';
    this.shell.toast(say);
    if (this.loop.held) this.draw(0);
  }

  setRun(mode, course = this.course) {
    this.practiceAt = 0;
    this.mode = mode;
    this.course = course;
    store.set('opt:slalom:mode', mode);
    store.set('opt:slalom:course', course);
    this.newRun();
  }

  // The course list: the course of the day, the four runs, the open hill. A run opens its
  // own list of six courses.
  runItems() {
    const on = (mode, course) => this.mode === mode && (mode !== 'course' || this.course === course);
    const d = dailyStats(), o = stats.get('slalom-open');
    const runHint = r => {
      if (!runOpen(r)) return lockWhy(r);
      const ns = coursesOf(r), all = ns.map(n => stats.get(courseKey(n)));
      const done = all.filter(s => s.won > 0).length, goals = all.reduce((n, s) => n + goalsMet(s).filter(Boolean).length, 0), of = all.reduce((n, s) => n + goalsMet(s).length, 0);
      return done ? `${done} of ${ns.length} finished · ${goals} of ${of} goals` : ns.length > 1 ? `${ns.length} courses` : courseName(ns[0]);
    };
    return [
      { label: 'Today’s course', hint: d.bestTime == null ? `${weekdayName(dayOf())}: like ${RUNS[likeOf(dayOf())]}` : fmtRun(d.bestTime) + (d.medal ? ' · ' + MEDALS[d.medal] : ''), checked: on('daily'), onTap: () => this.setRun('daily') },
      ...allRuns().map((name, r) => ({ label: r < RUNS.length ? name + ' run' : name, hint: runHint(r), checked: this.mode === 'course' && runOf(this.course) === r, onTap: () => this.pickCourse(r) })).filter((it, r) => coursesOf(r).length),
      { label: 'Open hill', hint: o.bestScore == null ? 'Never ends' : `${fmtNum(o.bestScore)} gates`, checked: on('open'), onTap: () => this.setRun('open') },
    ];
  }

  courseItems(r) {
    const hintFor = n => {
      const s = stats.get(courseKey(n));
      const met = goalsMet(s).filter(Boolean).length;
      if (s.bestTime != null) return fmtRun(s.bestTime) + (s.medal ? ' · ' + MEDALS[s.medal] : '') + ` · ${met} of ${goalsMet(s).length} goals`;
      return '';
    };
    return coursesOf(r).map(n => ({ label: courseName(n), hint: hintFor(n), checked: this.mode === 'course' && this.course === n, onTap: () => this.setRun('course', n) }));
  }

  pickRun() {
    const back = this.shell.back ? this.shell.back() : null;     // opened from the menu: ‹ Menu goes back to it
    this.loop.hold();
    this.showMap(back); return;
    this.shell.sheet({ title: 'Courses', items: this.runItems() });
  }

  // The trail map, or the same signs as a list (whichever was used last): a layer over the
  // slope, closed by ✕, Escape, or picking a course. Hint has nothing to show under it.
  // The course's name in the top bar opens the map too.
  onTitle() { if (!this.mapEl && !this.dead) this.pickRun(); }

  showMap(back = null) {
    this.closeMap();
    const map = trailMap(mapSigns({ mode: this.mode, course: this.course }), {
      look: { text: MAP.text },
      view: store.get('opt:slalom:courses', 'map'),
      runs: allRuns().map((name, r) => (r < RUNS.length ? name + ' run' : name)),
      onPick: s => this.mapPick(s),
      onView: v => store.set('opt:slalom:courses', v),
      onClose: () => this.closeMap(),
      onBack: back ? () => { this.closeMap(); back(); } : null,
    });
    // the slope steers from any touch: the map keeps its own
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) map.addEventListener(t, e => e.stopPropagation(), { passive: true });
    this.mapKey = e => { if (e.key === 'Escape') this.closeMap(); };
    window.addEventListener('keydown', this.mapKey);
    this.wrap.append(map);
    this.mapEl = map;
    if (typeof document !== 'undefined') document.body.classList.add('sl-mapped');
    this.banner.hide();
    this.shell.tool('hint', { disabled: true });
  }

  closeMap() {
    if (!this.mapEl) return;
    this.mapEl.remove();
    this.mapEl = null;
    if (typeof document !== 'undefined') document.body.classList.remove('sl-mapped');
    window.removeEventListener('keydown', this.mapKey);
    if (!this.dead) { this.refresh(); this.showBanner(); }
  }

  mapPick(s) {
    const mode = s.run === 'daily' ? 'daily' : s.run === 'open' ? 'open' : 'course', n = mode === 'course' ? s.id : this.course;
    if (!s.open) { this.shell.toast(`${lockWhy(s.run).replace(/ to open$/, '')} opens ${runWord(s.run)}.`); return; }
    const go = () => { this.closeMap(); this.setRun(mode, n); };
    // the course's card: its picture, best and goals, and Go (which skips the start card: you've just seen it)
    const S = mode === 'course' ? newCourse(n) : mode === 'daily' ? newDaily(dayOf()) : null;
    const st = mode === 'open' ? stats.get('slalom-open') : statsOf(mode, n);
    const box = el('div', { class: 'sl-start sl-mapcard' });
    if (S) {
      const fresh = structuredClone(S), h = Math.round(clamp((typeof innerHeight === 'number' ? innerHeight : 800) * 0.25, 140, 200));
      box.append(CARD.vignette(() => structuredClone(fresh), { h, sig: mode === 'course' ? sigOf(n) : null, short: (st.won || 0) > 0 }));
    }
    if (S) box.append(CARD.chips(goalChips(S, st)));
    const best = mode === 'open' ? (st.bestScore == null ? '' : `${fmtNum(st.bestScore)} gates`) : st.bestTime == null ? '' : fmtRun(st.bestTime) + (st.medal ? ' · ' + MEDALS[st.medal] : '');
    this.shell.dialog({
      title: s.name,
      node: box, nodeFirst: true,
      text: mode === 'course' ? SIGS[sigOf(n)].how : mode === 'daily' ? `A new course every day, easiest on Monday and hardest on Sunday. ${weekdayName(dayOf())}’s plays like ${RUNS[likeOf(dayOf())]}.` : `It starts easy, keeps getting faster and never ends. ${CHANCES} chances.`,
      center: true,
      rows: [['Best', best || 'Not yet skied']],
      actions: [
        { label: 'Close' },
        { label: 'Go', primary: true, onTap: () => { go(); if (this.S && !this.S.started) this.go(); } },
      ],
    });
  }

  pickCourse(r) {
    if (!runOpen(r)) {
      this.shell.toast(`${lockWhy(r).replace(/ to open$/, '')} opens ${runWord(r)}.`);
      return;
    }
    this.shell.sheet({ title: r < RUNS.length ? RUNS[r] + ' run' : allRuns()[r], items: this.courseItems(r) });
  }

  // Pace ghost from the menu: Off at once; a new pick of what to race shows from the next run (or
  // now, before GO). Kept as true / false / 'best' so older saves still read.
  setPace(k) {
    this.ghostMode = k;
    store.set('opt:slalom:ghost', k === 'off' ? false : k === 'best' ? 'best' : true);
    if (this.S && !this.S.started && k !== 'off') this.pickGhost();
    this.draw(0);
  }

  menu() {
    this.loop.hold();
    return [
      { label: 'Courses', hint: nameOf(this.mode, this.course), onTap: () => this.pickRun() },
      ...(this.mode === 'course' && nextCourse(this.course) != null ? [{ label: 'Next course', hint: courseName(nextCourse(this.course)), onTap: () => this.setRun('course', nextCourse(this.course)) }] : []),
      { label: 'Start over', onTap: () => this.askNew() },
      ...(this.mode === 'open' ? [{ label: 'Open hill', seg: [[false, 'Scored'], [true, 'Free ride']].map(([free, name]) => ({ label: name, checked: () => freeOn() === free, onTap: () => this.setFree(free) })) }] : []),
      { label: 'Pace ghost', seg: PACE_MODES.map(([k, name]) => ({ label: name, checked: () => this.ghostMode === k, onTap: () => this.setPace(k) })) },
      { label: 'Statistics', onTap: () => this.showStats() },
      { label: 'How to play', onTap: () => this.shell.howto('slalom', 'Slalom', this.rules, { penalty: PENALTY, chances: CHANCES }) },
      { label: 'Strategy', hint: 'Guide', onTap: () => this.shell.guide('slalom') },
    ];
  }

  showStats() {
    const open = stats.get('slalom-open'), daily = stats.get('slalom-daily');
    const courses = Array.from({ length: lastCourse() }, (_, i) => stats.get(courseKey(i + 1))).filter((s, i) => i < 24 || runOf(i + 1) >= RUNS.length);
    const count = m => courses.filter(s => (s.medal || 0) >= m).length;
    this.shell.dialog({
      title: 'Statistics',
      groups: [
        { name: 'Best times', rows: courses.map((s, i) => [courseName(i + 1), fmtRun(s.bestTime) + (s.medal ? ' · ' + MEDALS[s.medal] : '')]) },
        { name: 'Courses', rows: [
          ['Gold medals', `${count(3)} of ${courses.length}`],
          ['Goals met', `${courses.reduce((n, s) => n + goalsMet(s).filter(Boolean).length, 0)} of ${courses.reduce((n, s) => n + goalsMet(s).length, 0)}`],
          ['Any medal', `${count(1)} of ${courses.length}`],
          ['Finishes', fmtNum(courses.reduce((n, s) => n + s.won, 0))],
          ['Every gate, no falls', fmtNum(courses.reduce((n, s) => n + (s.clean || 0), 0))],
        ] },
        { name: 'Today’s course', rows: [
          ['Days skied', fmtNum(daily.days || 0)],
          ['Days with a medal', fmtNum(daily.medals || 0)],
        ] },
        { name: 'Open hill', rows: [
          ['Times played', fmtNum(open.played)],
          ['Most gates', open.bestScore == null ? '–' : fmtNum(open.bestScore)],
          ['Most in a row', fmtNum(open.bestStreak || 0)],
        ] },
      ],
      actions: [{ label: 'Close', primary: true }],
    });
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (this.loop.held) this.go();
      this.keys = e.key === 'ArrowLeft' ? -1 : 1;
    } else if (k === 'n') this.askNew();
    else if (k === 'h') this.showHint();
    else if (k === ' ' && this.loop.held) { e.preventDefault(); this.go(); }
    else if ((k === 'p' || k === ' ' || e.key === 'Escape') && !this.loop.held) { e.preventDefault(); this.loop.hold(); }
  }
}
