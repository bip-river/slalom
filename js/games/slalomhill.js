// Slalom's hill: the dials for every kind of thing on it, the courses, the runs and how each
// course, Today's course and the Open hill are laid out. Rules only, nothing that touches the
// screen, so Node can test it. (Split from slalom.js, 2026-12-15.)
import { clamp } from '../core/util.js';
import { store } from '../core/store.js';
import { drawnSize } from './slalompaper.js';
import { extrasOf } from './slalomlift.js';
import { DODGE, follow, forget, steer, step } from './slalomski.js';
import { NATURE, SHAPE_SEEDS, blobIn, blobReach, bumpNat, corniceY, creekBend, inBand, inRun, mogulFade, ridgeSides } from './slalomnature.js';
export * from './slalomnature.js';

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
export const EDGE = 3;                    // how near the sides the skier can go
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
// Up from a fall and met a ramp before she's back to `back` of the hill's pace: the ramp throws her
// at the hill's pace, as if she'd come at it at speed (Jack, 2026-12-15 9:52 PM MT: from a standstill
// she landed short of the zone or on what the jump clears). on: false is as through 0.12.0.
export const RISE_JUMP = { on: true, back: 0.9 };
export const RISE_JUMP_V1 = { ...RISE_JUMP, on: false };
export const setRiseJump = o => Object.assign(RISE_JUMP, o);
// How big a tree or rock is to hit: as big as it is drawn, so a big pine is bigger to hit than
// a small one (Jack's pick, 2026-12-12). tower: how near a lift tower's middle counts as hitting it.
export const HIT = { tower: 2 };
export const rOf = o => o.kind === 'tower' ? HIT.tower : ((o.kind === 'tree' || o.kind === 'rock' || o.kind === 'birch') && !o.big ? o.r * drawnSize(o.kind, o.x * 3 + o.y) / (o.kind === 'rock' ? 1.075 : 1.05) : o.r);
export { rOf as hitRadius };
export const SLIDE_DECEL = 60;            // how hard sliding on snow slows a fallen skier
export const STUMBLE_COST = 0.3;          // share of speed a stumble costs
const START = 70;                  // distance to the first gate
const RUNOUT = 45;                 // from the last gate to the finish
const FINALE_POND = 16;            // the Spring finale's runout is this much longer, for its pond
export const AIR = 0.6;                   // seconds in the air off a ramp
const LONG_AIR = 0.85;             // and off a long jump's ramp
const TAKEOFF = 0.95;               // with flights by speed: a good skier's takeoff speed against the top, where zones are set for
export const BONUS = 0.3;          // seconds off for landing a long jump in its zone
export const BANK = { ride: 6 };               // how far wide of its line the hint rides a bank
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
export const BERM = { bank: 60, sling: 0.5 };   // sling 0.3 through 0.9.0; 0.5 Jack's pick, 2026-12-15
// Banks that matter (Jack, 2026-12-15: "I find myself never trying to ski the banks cuz I don't
// notice a consequence if I don't"). Measured then: skipping all 22 banks of The Gully cost 0.22 s
// (0.01 s a bank), and a late thumb that rode them hit the rocks and trees just outside (5 falls)
// while one that cut inside skied nearly the hint line. So riding was all risk, skipping free.
//   chop: the low inside of a banked turn, where everyone who skips the bank skids round, is
//     chopped-up scraped snow: your top speed there is this share of the usual, and the skis grip
//     less (chopGrip). 1 = plain snow, as through 0.9.0.
//   carry: how long (s) the speed a bank gives you takes to fade (to about a third; 0.9 through 0.9.0).
//   fade: below this share of extra speed it is gone at once (0 through 0.9.0; a long carry
//     otherwise reached a kicker two gates on and sent the hint line long on Super-G).
//   clear: how far out past the bank's lip trees and rocks stand back (hill units beyond the lip;
//     0 = as through 0.9.0, when one could stand just past it).
//   spray: snow thrown off the wall while you ride it high, and streaks while its speed lasts.
export const BANKS_MORE = { chop: 0.82, chopGrip: 0.75, carry: 1.2, fade: 0.05, clear: 6, spray: true };   // Jack's picks, 2026-12-15
export const BANKS_MORE_V1 = { chop: 1, chopGrip: 1, carry: 0.9, fade: 0, clear: 0, spray: false };
export const BERM_V1 = { bank: 60, sling: 0.3 };
export const BANKS_MORE_READ = { chop: 0.82, chopGrip: 0.75, carry: 1.2, fade: 0.05, clear: 6, spray: true };
export const BERM_READ = { bank: 60, sling: 0.5 };
export const setBanksMore = o => Object.assign(BANKS_MORE, o);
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
export const logHit = (o, S) => { const dx = S.x - o.x, dy = S.y - o.y, c = 1 / Math.hypot(1, o.tan); return Math.abs((dy + dx * o.tan) * c) < 1 + SKIER && Math.abs((dx - dy * o.tan) * c) < o.half + SKIER / 2; };
export const inZoneAt = (z, x, y) => { const q = zoneUV(z, x, y); return q.u * q.u + q.v * q.v <= 1; };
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
export const landHow = (z, S, inZone) => { const q = zoneUV(z, S.x, S.y); return inZone ? 'in'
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
// lake: the drift on the frozen lake itself (Jack, 2026-12-15 picked drift 0.35 so the patches
// at the gates bite; a whole course of it at 0.35 leaves no clean line through the lake's wide
// swings, measured: the hint line slides into the trees at 0.25 and up, so the lake keeps 0.15).
export const ICE = { grip: 1, drift: 0.35, lake: 0.15, hold: 0.4, scrape: 0, skid: 0, slide: 9, loss: 0.12, turns: 1.4 };   // Jack's picks, 2026-12-13 + 2026-12-15
export const driftOf = S => (S.sig === 'lake' || (S.lakes && S.lakes.some(l => S.y >= l.y0 && S.y <= l.y1)) ? ICE.lake ?? ICE.drift : expertIce(S));
// (past the Open hill's climb the patches get slicker, EXPERT.drift at its top)
const expertIce = S => { const x = S.mode === 'open' && S.gates && S.gates[S.next] ? expertOf(S, S.gates[S.next].n) : 0; return x ? ICE.drift + (EXPERT.drift - ICE.drift) * x : ICE.drift; };
export const setIce = o => Object.assign(ICE, o);
// Patches of ice and moguls (Jack, 2026-12-14: "small mogul and ice patches don't really seem to
// offer a challenge"; the hint line crossed most in under a second). size: times as big as
// through 0.4.0; at: where between the two gates they sit (null: 0.42 ice, 0.5 moguls, as then);
// swing: the gate after one sits this far across (times the hill's swing, from the middle of the
// way: 1 is the widest an ordinary gate swings; null as then), so the turn into it is made on
// the patch. from: only on courses this hard and up (1: Black on; Green and Blue keep theirs).
// The Mogul Field and Frozen Lake keep their own.
export const PATCH = { size: 1.5, at: 0.5, swing: 1, from: 1 };
// Ice you have to steer on (Jack, 2026-12-15: "many of the ice patches are too small to make a
// difference for steering on approach to a gate"). Measured then: on Blue's First Light the hint
// line spent 0.6 s on ice and taking the ice away changed its time by 0.08 s; on The Forks the
// little strips (5.5 by 10) made it FASTER. Ice was a free speed boost on a straight.
//   place: 'between' (as through 0.9.0: midway between gates, where you run straight) or 'gate':
//     the patch reaches up the way in and covers the gate, so the turn round it is made on ice.
//   size: times as big, on every course with ice (PATCH.size still adds on Black and up).
//   fork: the narrow way's icy approach at a fork: times as long and as wide (1 = 5.5 by 10).
//   from: big patches with the gate after them swung far across (PATCH) from courses this hard
//     (null: PATCH.from, Black and up; 0.5 takes in Blue's First Light and Today's course from Wednesday).
export const ICY = { place: 'gate', size: 1.8, fork: 2.2, from: 0.5 };   // Jack's picks, 2026-12-15
export const ICY_V1 = { place: 'between', size: 1, fork: 1, from: null };
export const ICY_READ = { place: 'gate', size: 1.35, fork: 1.6, from: 0.5 };
export const setIcy = o => Object.assign(ICY, o);
export const setPatch = o => Object.assign(PATCH, o);
// how the hint line skis slippery ice: looking further ahead, and steering against the slide
export const ICE_AIM = { look: 0.16, counter: 1 };
const iceAt = (S, y) => (S.patches || []).some(p => p.kind === 'ice' && Math.abs(p.y - y) < blobReach(p).y && inPatch(p, S.x, y));
export const setJumps = o => Object.assign(JUMPS, o);
// Forks (Jack's picks, 2026-12-12): every way from each opening of the last gate to each opening
// of this one is kept clear of trees; a narrow island of trees and a rock above the gate parts
// the ways, so the split reads from further up, with a trail sign at its top (black diamond the
// narrow way, blue square the middle, green circle the wide; slalomart.js); narrow, middle, wide
// from the middle of the hill outward, so the narrow way is the short one. He found the narrow
// way "too easy": narrow is its width against an ordinary fork's, and its approach is packed
// to ice.
export const FORKS = { narrow: 0.85, top: 1.5 };   // top: the island's top rock keeps this much more room from every way (was 1, 2026-12-15)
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
  const half = r.half * (1 - (r.taper || 0) * u), sd = ridgeSides(r, y, half);
  // (NATURE: each edge wanders on its own; left and right are how far each is from the middle)
  return { x: r.x0 + (r.x1 - r.x0) * u + (r.bow || 0) * Math.sin(Math.PI * u) ** 2, half, left: sd.l, right: sd.r, u };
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
  if (NATURE.on) return bumpNat(x, y, B, WIDE);   // (NATURE: rows that bend, mounds each their own)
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
  return (1 - MOGULS.build * (1 - clamp((y - (p.y - p.ry)) / (2 * p.ry), 0, 1))) * mogulFade(p, x, y);
}
// The snow's height on moguls for this run: the mound shape times how big they are there.
export const heightAt = (S, x, y) => bumpAt(x, y) * buildAt(S, x, y);

// The new things, in the order the courses teach them: what each is called and the one
// line that says how to take it.
export const FEATURES = {
  single: { name: 'single flags', how: 'A gate with only one flag. Pass it on the side the flag points to.' },
  deep: { name: 'deep snow', how: 'It slows you down. Go around it when you can.' },
  ice: { name: 'ice', how: 'Patches of ice sit right at the gates. They’re fast, and your skis slide wide after every turn, so start each turn early.' },
  tight: { name: 'tight pairs', how: 'Two narrow gates close together. Set up for both at once.' },
  jump: { name: 'jumps', how: 'Hit the ramp to clear the log. You can’t steer in the air.' },
  moguls: { name: 'moguls', how: 'Bumps lift you, so you can only steer in the dips between them. Turn early.' },
  flush: { name: 'hairpins', how: 'Sideways gates: both flags stand one above the other. Cross between them from one side to the other, weaving down the line.' },
  fork: { name: 'forks', how: 'Trees split a gate in two. The narrow side is the short way; the wide side is easier but longer.' },
  crest: { name: 'blind crests', how: 'You can’t see over a crest until you’re on it. The sign on top points to the next gate. Fast over the top, you fly: go the arrow’s way before the top, because a rock waits where a straight line lands.' },
  berm: { name: 'banked turns', how: 'Ride high on the banked snow round the turn and you come out faster. Cut inside it and you skid through chopped snow.' },
  chute: { name: 'tree chutes', how: 'A lane through the trees that closes in as it goes, and from Black on bends. Stay in the middle.' },
  landing: { name: 'landing zones', how: 'Long jumps. Keep your speed up to the ramp and land in the marked zone to take 0.3 seconds off your time. From Black on, some ramps are angled: ski off the lip the way it points, because that’s the way you fly.' },
  cornice: { name: 'cornices', how: 'A lip of snow over a drop, with no ramp. Wherever you cross it, you fly, so line up before the edge.' },
  ridge: { name: 'ridges', how: 'A raised lane with drops on both sides, narrowing as it goes. Crumbling snow warns you near the edge. Leave the lane and you fall.' },
  delay: { name: 'gates far across', how: 'Some gates sit far across the hill. Start the turn early and make one big round arc.' },
  wall: { name: 'the wall', how: 'A steep drop: you speed up fast and its gates sit far across. Start each turn early and make it round.' },
  pond: { name: 'meltwater ponds', how: 'Spring meltwater pools across the hill. Your skis can’t turn on the water, so be on your line to the gate before you reach it. Some ponds you cross straight, some at an angle. Come in slow and you sink and wade out.' },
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
  gully: { name: 'The Gully', how: 'Banked snow round every turn. Ride it high and keep your speed. Cut inside and the chopped snow slows you.' },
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
export const GHOST_V = { 1: 2, 2: 2, 3: 2, 4: 3, 5: 2, 6: 2, 8: 2, 9: 3, 11: 2, 12: 4, 13: 3, 15: 3, 16: 3, 17: 4, 18: 8, 19: 5, 20: 3, 21: 4, 22: 4, 23: 5, 24: 10, 26: 2, 27: 2, 28: 2, 29: 2, 30: 2, 31: 3 };   // 17-24: banks moved onto the line; 15, 18, 19, 24: forks and chutes relaid; 11, 12, 20, 23, 24: jumps fly by speed, long ramps moved; 18, 24: cornices; 16, 18, 21, 23, 24: a rock over each crest; 22, 24: ridges narrow; 2026-12-14 (challenge): 15, 18, 19, 20, 21, 22, 24 relaid by real crest air, turned kickers, closing chutes, bigger patches; 2026-12-15 (banks, ice, ponds that matter): 12, 13, 17, 18, 19, 22, 24, 31 relaid by ice at the gates, clear ground past banks, angled ponds; 2026-12-17 (nature's shapes): 8, 9, 12, 16-19, 23, 24, 26-31 relaid by lobed drifts and ice, bending mogul rows, wandering shores and edges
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
// (NATURE: each band's edges wander in bays and points; x is across the hill, the skier's by default)
export const onWall = (S, y = S.y, x = S.x) => !!inRun(S.walls || [], 'wall', x, y);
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
export const onFlat = (S, y = S.y, x = S.x) => !!inRun(S.flats || [], 'flat', x, y);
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
export const SLUSH_CALM = 0.8;
export const SLUSH_FLOW = 1;    // seconds of smooth skiing in slush before the tracks glow   // seconds after getting up (past the grace) before slush can grab
export const SLUSH_AIM = { look: 0.35, lean: 0.3, tau: 0.15 };
export const onSlush = (S, y = S.y, x = S.x) => !!inRun(S.slush || [], 'slush', x, y);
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
// Angled skims (Jack, 2026-12-15: "the pond skims simply need me to line up straight before
// crossing which is easy... a mix of straight ons along with angled approaches required").
//   mix: share of ponds whose gate sits well across (angle of the usual swing), so the way over
//     the water is a long diagonal; the rest stay straight (line). Only from: courses this hard
//     and up (the Open hill gets there as it steepens).
//   grip: how well the skis turn on the water, against snow (1: as through 0.9.0, when you could
//     steer on it and turning dug the skis in; 0: not at all, as in the air). Low grip holds the
//     line you came onto the water on, so you set your angle before the water; turning on the
//     water still digs in (POND.edge), but the end of the turn onto it no longer counts.
export const SKIM = { mix: 0.5, angle: 0.6, from: 0.6, grip: 0 };   // Jack's picks, 2026-12-15
export const SKIM_V1 = { mix: 0, angle: 0.6, from: 0.6, grip: 1 };
export const SKIM_READ = { mix: 0.5, angle: 0.6, from: 0.6, grip: 0 };
export const setSkim = o => Object.assign(SKIM, o);
// The thumb's aim rides with the skis on the water (Jack, 2026-12-17: "after crossing a pond the
// skier makes a quick turn without my doing so"). With grip 0 the skis hold their line while the
// thumb's aim stays where it was at the bank, so with the thumb held still, as the game asks, she
// slid away from her aim and snapped back toward it the moment the skis bit snow again (up to
// 90 a second of sideways speed in a third of a second on Pond Skim). As in the air, the aim now
// drifts with her; a thumb moved on the water still sets where she heads once off it.
// on: false is as through 0.15.0.
export const POND_CARRY = { on: true };
export const POND_CARRY_V1 = { on: false };
export const setPondCarry = o => Object.assign(POND_CARRY, o);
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
    return b.dir * GUST.push * (b.k || 1) * Math.sin(Math.PI * Math.pow(u, Math.log(0.5) / Math.log(b.pk || 0.5)));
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
export const SETTER = { gap: 1.5, stack: 32, h: 20, o: 7, look: 0.16, lean: 0.6, pondswing: 1.2, sink: null, after: 1.3, pondgap: 0.85, dpos: 0.5, dshare: 0.015, dunder: 0.3, dfloor: 0.15, setedge: 4.5 };   // Jack's picks, 2026-12-13 (all my read), Diamond 2026-12-14
// h was 18: the hint line then brushed a sideways gate's top flag on Hairpin Alley and The Summit,
// and a late thumb its bottom flag; 20 clears both (bug hunt, 2026-12-15)
// setedge: how far inside the pond's setting-up gate the hint line takes it. With 3.5 (like any
// gate) and pondgap 0.75, a thumb a quarter second late missed the setting-up gates on the
// Spring finale (bug hunt, 2026-12-15); now 4.5, and pondgap 0.85 gives the turn a little longer.
export const setSetter = o => Object.assign(SETTER, o);
export const setPond = o => Object.assign(POND, o);
export const TIGHT = { edge: 2.2, lean: 0.6 };   // the fastest line: how near a gate's flags it passes
export const POND_AIM = { on: true };   // the hint line holds the thumb still on the water
export const POND_REF = 65;   // the hint line holds a straight line across a pond
export const pondAt = (S, y = S.y, x = S.x) => (S.ponds || []).find(w => y >= w.y0 && y < w.y1 && inBand(w, 'pond', x, y)) || null;
export const onPond = (S, y = S.y, x = S.x) => !!pondAt(S, y, x);
// Where a creek runs at x: its middle, down the hill. It wanders, but crosses the line at c.y.
export const creekY = (c, x) => c.y + c.amp * (Math.sin(x * 0.07 + c.ph) - Math.sin(c.x * 0.07 + c.ph)) + creekBend(c, x);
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
export const LENGTH = { 1: 16, 2: 17, 3: 19, 4: 20, 5: 15, 6: 25, 7: 20, 8: 20, 9: 22, 10: 26, 11: 19, 12: 26, 13: 26, 14: 40, 15: 24, 16: 24, 17: 27, 18: 30, 19: 18, 20: 32, 21: 20, 22: 31, 23: 26, 24: 33, 25: 21, 26: 22, 27: 23, 28: 24, 29: 19, 30: 22, 31: 24, 32: 22 };
export const sourceOf = course => CLIMB[course] || course;
export function specOf(course) {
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
export const layoutTag = course => (course > 12 ? 'o' : '') + 'l' + ((SPECS[course].feat || []).length ? 's' : '') + 'q';
export const gatesIn = course => specOf(course).gates;
export const featuresOf = course => specOf(course).feat;
export const lightOf = course => specOf(course).light || null;
export const sigOf = course => specOf(course).sig;
// The open hill brings the new things in the deeper you go (Jack's pick, 2026-12-11): one
// more every 15 gates from gate 25.
const OPEN_ORDER = ['single', 'tight', 'flush', 'moguls', 'deep', 'berm', 'fork', 'crest', 'ice', 'chute', 'jump', 'landing', 'cornice', 'ridge'];
// with the stretches on, a new thing every 10 gates (not 15), so all of them are in by about gate 230, where the climb
// tops out at Double black; squalls join just after Double black starts (gate 170)
export const openFeatures = n => {
  const all = OPEN_ORDER.slice(0, 3).concat(['delay'], OPEN_ORDER.slice(3, 6), ['bridge'], OPEN_ORDER.slice(6, 9), ['camber'], OPEN_ORDER.slice(9, 11), ['wall'], OPEN_ORDER.slice(11), ['flat', 'slush', 'pond']);
  if (STRETCH.on) all.splice(15, 0, 'gust');
  return all.slice(0, Math.max(0, Math.floor((n - 10) / (STRETCH.on ? STRETCH.pace : 15))));
};
// The courses' own ideas on the Open hill (Jack, 2026-12-15: "I want everything in there"): from
// gate `from`, every `every` gates, a stretch of a few gates (len) skis like one course's idea,
// taken in turn from a deck shuffled for the run, once the hill is hard enough for it (t). The
// stretch's own things (feat) come at its share (p) and nothing else does; dials as its course's.
// Squalls join the things last (after ponds). on: false is as through 0.10.0.
export const STRETCH = { on: true, from: 40, every: 28, pace: 10, lake: 58 };
export const STRETCH_V1 = { ...STRETCH, on: false };
export const setStretch = o => Object.assign(STRETCH, o);
export const STRETCHES = {
  open: { t: 0, len: 6, name: 'Wide open' },
  birch: { t: 0, len: 7, name: 'A birch glade' },
  rhythm: { t: 0, len: 8, name: 'An even rhythm' },
  lift: { t: 0, len: 8, name: 'Under the lift' },
  giant: { t: 0.3, len: 5, name: 'Giant slalom', dials: { dyx: 1.6, wide: 1.15 } },
  lake: { t: 0.45, len: 11, name: 'A frozen lake', dials: { wide: 1.25, swingx: 0.8 } },
  narrowing: { t: 0.5, len: 8, name: 'Gates that narrow' },
  field: { t: 0.8, len: 11, name: 'A mogul field' },
  alley: { t: 1, len: 9, feat: ['flush'], p: 0.9, name: 'Hairpin alley' },
  fork3: { t: 1, len: 7, feat: ['fork'], p: 0.8, name: 'Three-way forks' },
  rollers: { t: 1, len: 7, feat: ['crest'], p: 0.8, name: 'Rollers' },
  gully: { t: 1.05, len: 7, feat: ['berm'], p: 1, name: 'A gully of banks' },
  kickers: { t: 1.1, len: 7, feat: ['landing'], p: 0.8, name: 'Kickers' },
  narrows: { t: 1.15, len: 6, feat: ['chute'], p: 0.8, name: 'The narrows' },
  superg: { t: 1.2, len: 7, feat: ['ice', 'crest', 'landing', 'berm'], p: 0.85, name: 'Super-G', dials: { dyx: 1.7, wide: 0.75 } },
};
// the sig the gates being laid out now go by (a course's, or an Open hill stretch's)
export const sigHere = S => (S.mode === 'open' && S.gen && S.gen.st ? S.gen.st.sig : S.sig);
function stretchOn(S, G) {
  if (G.st && G.st.n >= G.st.len) { G.st = null; G.stAt = G.n + STRETCH.every; }
  if (!STRETCH.on || G.st || G.flush > 0 || G.tight || G.den > 0) return;   // (a grizzly's lane comes first)
  if (G.stAt == null) G.stAt = Math.max(STRETCH.from, (S.from || 0) + 12);
  if (G.n < G.stAt) return;
  const t = grade(S, G.n).t;
  const ok = Object.keys(STRETCHES).filter(k => STRETCHES[k].t <= t + 1e-9);
  // the run's deck: every idea that fits comes once before any comes again
  G.stDone = (G.stDone || []).filter(k => ok.includes(k));
  let left = ok.filter(k => !G.stDone.includes(k));
  if (!left.length) { G.stDone = []; left = ok; }
  let sig = left[Math.floor(rnd(S) * left.length)];
  if (STRETCH.force && STRETCHES[STRETCH.force]) sig = STRETCH.force;   // (the options page: every stretch this one)
  G.stDone.push(sig);
  G.stId = (G.stId || 0) + 1;
  G.st = { sig, n: 0, id: G.stId, ...STRETCHES[sig] };
}

export const timed = S => S.mode !== 'open';
// Free ride on the Open hill (Jack, 2026-12-14 9:00 PM MT; lessons C4, my read): no chances, no
// score, nothing ends the run, the music plays. The hill settles at the pace of gate `cap` (between
// Green and Blue) and stops getting faster; the new things still come in for variety. Picked on
// the Open hill's start card or in the menu, and remembered.
// Its pace (Jack, 2026-12-15 8:21 PM MT, picked "Cruise, but pick your pace": his 1,000 gates were
// all Free ride, so all at gate 55's pace, and he never met an angled jump, which start at Black):
// you pick the gate whose pace it holds at (paces); past Blue the run starts right there.
export const FREE = { cap: 55, paces: [[55, 'Blue'], [90, 'Black'], [160, 'Double black'], [700, 'Expert'], [1500, 'Extreme']] };
export const freeOn = () => store.get('opt:slalom:free', false) === true;
// (its own key with the climb: a pick made before meant where to START, not where to climb to)
export const freeKey = () => FREE_CLIMB.on ? 'opt:slalom:freeTo' : 'opt:slalom:freePace';
export const freePace = () => { const d = FREE_CLIMB.on ? FREE_CLIMB.pick : FREE.cap, v = store.get(freeKey(), d) | 0; return FREE.paces.some(([n]) => n === v) ? v : d; };
export const capOf = S => S.cap || FREE.cap;
// The climb in a Free ride (Jack, 2026-12-17: "free ride on open hill should also rise in
// difficulty to double black and stay there (like scored mode)"). Through 0.15.0 a Free ride
// started right at the pace picked (past Blue) and never climbed. Now (on) it starts at the top
// like a Scored run and climbs as one does, up to the pace you pick, then holds there; pick
// (the pace it climbs to unless you've picked another) is Double black. rate: how many times
// faster than a Scored run it climbs (1: the same, Double black by gate 160).
export const FREE_CLIMB = { on: true, pick: 160, rate: 1 };
export const FREE_CLIMB_V1 = { on: false, pick: 55, rate: 1 };
export const setFreeClimb = o => Object.assign(FREE_CLIMB, o);
// Zen's pieces in a Free ride (Jack, 2026-12-17: no separate Zen mode; these come into Free ride
// instead, his picks 2026-12-17 10:01 PM MT): little things on the snow, off her line (decor:
// none, few, some, lush; kinds; clear, how far from the way between gates); the arctic fox, now and
// then (fox: none, visits, stays; the game's own fox steps aside in a Free ride); the Zen animals
// now and then (company: none, some, often; animals); after dark the animals keep a faint moonlit
// look over the night's shade (moon); the day starts at the phone's time (clock); a light tick
// when an animal comes or the fox comes back (ticks). on: false is Free ride as through 0.24.0.
export const FREE_RIDE = { on: true, decor: 'sparse', kinds: ['berries', 'grass', 'frost', 'rosehips', 'ripples', 'tracks'], clear: 9,
  fox: 'visits', company: 'some', animals: ['hare', 'caribou', 'owl'], moon: 0.42, clock: true, ticks: ['animals', 'fox'] };
export const FREE_RIDE_V1 = { ...FREE_RIDE, on: false };
export const setFreeRide = o => Object.assign(FREE_RIDE, o);
// The Open hill's day at the phone's clock (a Free ride starts at this point of the 250-gate day):
// first light 7 to 8:30, day to 4 pm, dusk to 6, night to 5:30 am, the last dark before dawn.
export function clockGate(date = new Date()) {
  const D = OPEN_DAY, at = [[7, 0], [8.5, D.glow], [16, D.glow + D.day], [18, D.glow + D.day + D.dusk], [29.5, D.glow + D.day + D.dusk + D.night], [31, D.glow + D.day + D.dusk + D.night + D.predawn]];
  let h = date.getHours() + date.getMinutes() / 60; if (h < 7) h += 24;
  for (let i = 1; i < at.length; i++) if (h <= at[i][0]) { const [h0, n0] = at[i - 1], [h1, n1] = at[i]; return Math.round(n0 + (n1 - n0) * (h - h0) / (h1 - h0)); }
  return 0;
}
// the gate whose pace the hill is at, gate n of a Free ride
const freeN = (S, n) => Math.min(FREE_CLIMB.on ? n * FREE_CLIMB.rate : n, capOf(S));
// OPEN_START (Jack, 2026-12-15, "your read" on the daily review): a Scored run on the Open hill
// can start deeper, once your best has reached that far: at the pace of Blue (gate 30), Black
// (gate 90) or Double black (gate 160). The gates above count toward the score, so a best stays a
// best however you started. goals: a goal done mid-run says so at once. card: the run's end is a
// calm card like a course's, with Retry.
export const OPEN_START = { at: [[0, 'Top'], [30, 'Blue'], [90, 'Black'], [160, 'Double black']] };
// the starts open to you, by your best score
export const openStarts = best => OPEN_START.at.filter(([n]) => n === 0 || (best || 0) >= n);
// the Open hill's score: the gates made, and the gates above a deeper start
// (and the bonus gates in a powder stash, slalomvisits.js)
export const openScore = S => (S.from || 0) + S.made + (S.stash || 0);
const hardness = S => (S.t != null ? S.t : (S.course - 1) / 5);

// The Open hill's climb (Jack, 2026-12-15: "climb to Double black, then hold"). Through 0.10.0
// it reached t 1 (course 6, end of Green/Blue) at gate 90 and after that only got faster, up to
// gate 230, so its Black and Double black starts were Blue gates at Black speed. Now, past gate
// 90 (Black's start), it keeps climbing like the runs do: t to `top` by gate `to`, gates narrowing
// to Double black's width (wide) and its extra speed (fast), more gates with a thing on them
// (share), then it holds there. Gate 160 (the Double black start) is at t 1.18. on: false is as
// through 0.10.0.
// Then (Jack, 2026-12-15 1:10 PM MT: "does not feel like double black by/after gate 230, it's
// too easy"): measured, gate 240 on was The Summit's width, gap, swing and speed, but its long
// stretches of a course's idea without the hill's own things (open glade, birches, rhythm, giant
// slalom) were rests, and it stopped climbing. Now it climbs on past Double black (to `top` by
// gate `to`), the idea stretches carry the hill's own things too from Double black on (rest:
// false), and the woods thicken (trees: how many more trees at the top). OPEN_CLIMB_011 is 0.11.0.
export const OPEN_CLIMB = { on: true, top: 1.5, to: 350, wide: 0.74, fast: 9, share: 0.85, rest: false, trees: 1.3 };
export const OPEN_CLIMB_011 = { on: true, top: 1.35, to: 230, wide: 0.8, fast: 7, share: 0.75, rest: true, trees: 1 };
export const OPEN_CLIMB_V1 = { ...OPEN_CLIMB, on: false };
// Past the climb (Jack, 2026-12-15 8:08 PM MT: "I skied over 1000 gates on the open hill and I
// still don't think it progresses to be challenging enough... it needs to get more challenging and
// reach a point where only an expert player could continue... still possible... I don't want the
// challenging aspect to be interpreted by the player as lazy and cheap"; then "what do you
// suggest?": my read). Through 0.12.0 the climb held from gate 350 on, so the next thousand gates
// were all the same hill. Now from `from` to `to` it goes on tightening, then holds there, where
// only a few can follow. Its spine is time, as Tetris's is: faster (fast) while the gates come no
// further apart, so there's less time from seeing a gate to turning for it. The gates narrow
// (wide). The hill's own things get meaner on the same curve, always where you see them coming:
// squalls come oftener (gusts: extra draws for one at the top) and blow harder (push: times as
// hard); ice patches slicker (drift); chutes close tighter (exit); long jumps come oftener (kick)
// and are turned further (least..most degrees, straight: one in so many straight), and set against
// the way you come in (off..turn, as tangents from it), so you set up for one a gate early.
// expertOf(S, n): 0 up to `from`, 1 from `to` on. on: false is as 0.12.0.
// Measured (the hint line, 450 gates at the top for each try): the setter keeps only what the hint
// line can ski clean, so a dial pushed too far simply vanishes from the hill. With the gates at
// 0.78 wide and 20 faster, squalls, ice and banks were nearly all laid out again without them and
// every jump came straight; narrowing hurt most. These keep them: squalls 2 in 450 gates at the top
// (and oftener on the way), ice 13, turned jumps 18 of 72.
export const EXPERT = { on: true, from: 350, to: 1500, fast: 12, wide: 0.9, gusts: 2, push: 1.15, drift: 0.42, exit: 7, kick: 1, least: 15, most: 30, straight: 3, off: 0.2, turn: 0.55 };
export const EXPERT_V1 = { ...EXPERT, on: false };
export const setExpert = o => Object.assign(EXPERT, o);
export const expertOf = (S, n) => (S.mode === 'open' && EXPERT.on ? clamp(((S.free ? freeN(S, n) : n) - EXPERT.from) / Math.max(1, EXPERT.to - EXPERT.from), 0, 1) : 0);
const mixX = (a, b, x) => a + (b - a) * x;
// The Open hill's day (Jack, 2026-12-15: "I want everything in there"; then "it should rotate
// through all light in logical order and duration"): it starts at first light and goes round,
// so many gates for each part: the dawn glow fading, full day, dusk coming on, night by your lamp
// and the gate lanterns, then first light again, and round once more (250 gates a day). Day is
// the longest part and dusk and the night before dawn come on gently. on: false is daylight
// throughout, as through 0.10.0. lightOpen gives { dawn, dark }, each 0 to 1, at gate n.
export const OPEN_DAY = { on: true, glow: 25, day: 85, dusk: 45, night: 60, predawn: 35 };
export const OPEN_DAY_V1 = { ...OPEN_DAY, on: false };
export const setOpenDay = o => Object.assign(OPEN_DAY, o);
// the light where you are on the Open hill (kept on the run: S.dawn, S.dark)
export const dayN = S => (S.from || 0) + (S.dayAt || 0) + S.made + S.missed;
export const lightOf2 = S => { const l = lightOpen(dayN(S)); return { dawn: l.dawn, dark: l.dark }; };
export const lightOpen = n => {
  if (!OPEN_DAY.on) return { dawn: 0, dark: 0 };
  const D = OPEN_DAY, len = D.glow + D.day + D.dusk + D.night + D.predawn;
  let p = ((n % len) + len) % len;
  if (p < D.glow) return { dawn: 1 - p / D.glow, dark: 0 };
  p -= D.glow; if (p < D.day) return { dawn: 0, dark: 0 };
  p -= D.day; if (p < D.dusk) return { dawn: 0, dark: p / D.dusk };
  p -= D.dusk; if (p < D.night) return { dawn: 0, dark: 1 };
  // (the night thins, and over its last half the first light comes up through it)
  p -= D.night; return { dawn: Math.max(0, 2 * p / D.predawn - 1), dark: 1 - p / D.predawn };
};
export const setOpenClimb = o => Object.assign(OPEN_CLIMB, o);
// Tree wells (Jack's pick, the wild Open hill page): from Double black on, the snow round a fir's
// trunk is a soft hollow; ski within `ring` of its trunk and you sink in: slow (`slow` of your
// speed at most) and slow to turn (`grip`). Only on the Open hill, from gate `from`.
// share: how many firs have one (Jack, round 3: "rarer still"; it was every fir).
// Off (Jack, 2026-12-17: "tree wells don't seem to add anything to gameplay. Remove them.");
// the rules and drawing stay behind on: true for a test only.
export const WELLS = { on: false, from: 160, ring: 2.4, slow: 0.72, grip: 0.75, share: 0.3 };
export const setWells = o => Object.assign(WELLS, o);
export const wellOf = t => t.kind === 'tree' && (WELLS.share >= 1 || hash01(t.x * 0.37 + t.y * 0.013 + 5.1) < WELLS.share);
export const wellsOn = (S, n) => WELLS.on && S.mode === 'open' && n >= WELLS.from;
// how far up the climb past Black (0 at gate 90, 1 at OPEN_CLIMB.to and on)
export const climbOf = (S, n) => (S.mode === 'open' && OPEN_CLIMB.on ? clamp(((S.free ? freeN(S, n) : n) - 90) / (OPEN_CLIMB.to - 90), 0, 1) : 0);

// How hard the hill is, from 0 (course 1) to 1 (course 6) and on up to 1.35 (the Summit); the
// open hill gets to 1 by gate 90, and then climbs on to Double black (OPEN_CLIMB).
export function grade(S, n) {
  const raw = n;
  if (S.free) n = freeN(S, n);   // free ride: the hill climbs to the pace you picked and settles there
  const u = climbOf(S, raw);
  const t = timed(S) ? hardness(S) : Math.min(1, n / 90) + u * (OPEN_CLIMB.top - 1);
  const extra = S.mode !== 'open' ? 0 : OPEN_CLIMB.on ? u * OPEN_CLIMB.fast : Math.min(14, Math.max(0, n - 90) * 0.1);
  const x = expertOf(S, raw), more = x * EXPERT.fast;   // (past the climb: faster, but the gates no further apart)
  const wide = (S.mode === 'open' && OPEN_CLIMB.on ? 1 - u * (1 - OPEN_CLIMB.wide) : 1) * (1 - x * (1 - EXPERT.wide));
  // the narrowing courses: gates go from a little wider than usual to much narrower
  const narrow = (S.sig === 'narrowing' || S.sig === 'narrows') && S.count ? 1.15 - 0.4 * Math.min(1, n / (S.count - 1)) : 1;
  // a frozen lake on the Open hill is flat: across it you go no faster than Blue (STRETCH.lake)
  const flat = S.lakes && S.lakes.some(l => raw >= l.n0 && raw <= l.n1) ? STRETCH.lake : Infinity;
  return { t, x, speed: Math.min(flat, 40 + 28 * t + extra + more + (S.fast || 0)), width: (22 - 6 * Math.min(1, t) - 3 * Math.max(0, t - 1)) * (S.wide || 1) * wide * narrow,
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
export const r1 = v => Math.round(v * 10) / 10;
// (NATURE: a patch's outline is nature's, lobed and turned, the same one the drawing paints)
export const inPatch = (p, x, y) => blobIn(p, x, y) && !(p.cut && x > p.cut[0] && x < p.cut[1]);

// A tree chute's lane (CHUTE): from the gate above to this one, its middle bending out by bow and
// back, its half width (to the trunks' middles) closing from d0 to d1 down its lower part.
function chuteOf(S, G, g, gate) {
  const d0 = gate.w / 2 + 6, hard = g.t >= 1;
  const exit = mixX(CHUTE.exit, EXPERT.exit, CHUTE.exit ? expertOf(S, G.n) : 0);
  const d1 = exit ? d0 + (exit / 2 + 3.2 - d0) * (hard ? 1 : CHUTE.soft) : d0;
  let bow = hard && CHUTE.bow ? CHUTE.bow * (hash01(G.y * 0.71 + 3.3) < 0.5 ? -1 : 1) : 0;
  // never bent into the edge of the hill
  const mid = (G.x + gate.x) / 2;
  if (mid + bow < d0 + 4 || mid + bow > WIDE - d0 - 4) bow = -bow;
  if (mid + bow < d0 + 4 || mid + bow > WIDE - d0 - 4) bow = 0;
  return { y0: r1(G.y), y1: r1(gate.y), x0: r1(G.x), x1: r1(gate.x), bow, d0: r1(d0), d1: r1(d1) };
}
// (the bend eases out of the gate above and is over by 75% of the way down, so the lane runs
// straight into its gate)
export const bendOf = (c, y) => { const v = clamp((y - c.y0) / ((c.y1 - c.y0) * 0.75), 0, 1); return c.bow * (1 - Math.cos(2 * Math.PI * v)) / 2; };
export const chuteX = (c, y) => { const u = clamp((y - c.y0) / (c.y1 - c.y0), 0, 1); return c.x0 + (c.x1 - c.x0) * u + bendOf(c, y); };
export const chuteHalf = (c, y) => { const u = clamp((y - c.y0) / (c.y1 - c.y0), 0, 1), k = clamp((u - CHUTE.from) / (0.85 - CHUTE.from), 0, 1); return c.d0 + (c.d1 - c.d0) * k * k * (3 - 2 * k); };

// How far a long jump's ramp is turned (ANGLED), as the tangent of its angle from straight down
// (+ to the right): none before Black; Big Air goes straight, one way, the other way, in turn;
// elsewhere most are turned. Never so far that its zone or the gate below runs off the hill.
// (From a hash of where it stands, so courses keep every other random draw as they were.)
function rampTan(S, G, g, a, c, rx, gate) {
  if (!ANGLED.most || g.t < ANGLED.from) return 0;
  const h = hash01(a.y * 1.7 + a.x * 0.31), h2 = hash01(a.y * 0.53 + 9.1);
  const sig = sigHere(S), xe = expertOf(S, G.n);
  // (past the climb: turned further, and further from the way you come in: EXPERT)
  const A = xe ? { least: mixX(ANGLED.least, EXPERT.least, xe), most: mixX(ANGLED.most, EXPERT.most, xe), straight: mixX(ANGLED.straight, EXPERT.straight, xe), off: mixX(ANGLED.off, EXPERT.off, xe), turn: mixX(ANGLED.turn, EXPERT.turn, xe) } : ANGLED;
  if (sig === 'kickers' ? G.kick % 3 === 1 : h < 1 / A.straight) return 0;
  // the way the line comes into the gate above: a ramp turned within `turn` of it, but never
  // just that way (then there'd be nothing to line up), so the gate is where you set its angle
  const come = G.py != null && G.y > G.py ? (G.x - G.px) / (G.y - G.py) : 0;
  // the zone ends up G.x + tan * (c.y - G.y) across, and the gate below moves as far as it does
  const dG = c.y - G.y, shift = G.x - c.x;
  const room = sd => Math.min((sd > 0 ? WIDE - 8 - rx - G.x : G.x - 8 - rx) / dG, Math.max(0, (sd > 0 ? WIDE - gate.w / 2 - 6 - gate.x - shift : gate.x + shift - gate.w / 2 - 6)) / dG);
  const lo = Math.tan(A.least * Math.PI / 180), hi = Math.tan(A.most * Math.PI / 180);
  const ok = [];
  for (let k = 0; k <= 8; k++) for (const sd of [-1, 1]) {
    const t = sd * (lo + (hi - lo) * k / 8), d = Math.abs(t - come);
    if (Math.abs(t) <= room(sd) && d >= A.off && d <= A.turn) ok.push(t);
  }
  if (!ok.length) return 0;
  // Big Air: one way, then the other, in turn
  const want = sig === 'kickers' ? ok.filter(t => Math.sign(t) === (G.kick % 3 === 2 ? 1 : -1) * (h2 < 0.5 ? 1 : -1)) : ok;
  const pick = want.length ? want : ok;
  return pick[Math.floor(h2 * 997) % pick.length];
}

// Lift stations (Jack, 2026-12-15 1:10 PM MT: a lift can't just start and stop; give it what's at
// the bottom and top of a real lift). On the Open hill a lift stretch now has a top station above
// its first tower (the bullwheel the chairs come round, the unload ramp, the operator's hut) and a
// bottom station below its last gate (the drive bullwheel, the loading line, the maze, the hut).
// What you'd hit stands in for them as hidden blocks; slalomlift.js paints them. up: how far above
// the first tower the top station stands; room: how much further down the first gate comes for it;
// down: how far below the last gate the bottom station stands; gap: how much further down the gate
// after it comes. by: how far out from the lift's middle the gates on either side of a station
// stand (so you ski past it, never through it); lane: how far out the line must be as it passes
// the top station (where it stands between the gate above and the first gate is worked out from
// this). on: false is as 0.11.0 (the chairs start and stop in the air).
export const STATIONS = { on: true, up: 48, room: 40, down: 42, gap: 44, by: 26, lane: 22 };
export const setStations = o => Object.assign(STATIONS, o);
export const LIFT_KINDS = ['double', 'triple', 'quad', 'six'];
// each lift its own: what kind of chair, its colours, its hut (from its place on the hill, so a
// saved run and the setter see the same)
export const liftLook = (S, id) => {
  const h = k => hash01(S.seed * 0.013 + id * 7.31 + k * 3.7);
  // up: which cable the chairs ride up (-1 the left); the bottom station's maze and hut stand on
  // that side, and you ski past it on the other
  return { kind: STATIONS.kind || LIFT_KINDS[Math.floor(h(1) * LIFT_KINDS.length)], paint: Math.floor(h(2) * 4), hut: Math.floor(h(3) * 3), up: h(4) < 0.5 ? -1 : 1 };
};
// a station's ground, where nothing else stands (trees, rocks, logs)
const STATION_ZONE = { x: 34, up: 22, down: 20 };
const inStation = (S, x, y) => (S.lifts || []).some(l => Math.abs(x - WIDE / 2) < STATION_ZONE.x && [l.top, l.bottom].some(sy => sy != null && y > sy - STATION_ZONE.up && y < sy + STATION_ZONE.down));
const outBy = (x, side, m) => (side * (x - WIDE / 2) >= m ? x : WIDE / 2 + side * m);
// what you'd hit at a station: its steel and housing across the middle, the ramp or the maze on
// the loading/unloading side, the hut on the other
// (work: the side its hut and maze stand on; up: the side the chairs ride up, the ramp's)
function stationBlocks(S, end, y, up, work, look) {
  const c = WIDE / 2;
  S.obs = S.obs.filter(o => !(['tree', 'rock', 'birch', 'log'].includes(o.kind) && Math.abs(o.x - c) < STATION_ZONE.x && o.y > y - STATION_ZONE.up && o.y < y + STATION_ZONE.down));
  for (const dx of [-12, -6, 0, 6, 12]) S.obs.push({ kind: 'block', x: c + dx, y: r1(y), r: 4.2 });
  if (end === 'top' && up === work) for (const dy of [6, 11]) S.obs.push({ kind: 'block', x: c + up * 13, y: r1(y + dy), r: 4 });
  if (end === 'bottom') for (const [dx, dy] of [[13, 9], [19, 11]]) S.obs.push({ kind: 'block', x: c + up * dx, y: r1(y + dy), r: 4 });
  S.obs.push({ kind: 'block', x: c + work * 21, y: r1(y - 1), r: 3.6 });
  // and what else stands there: the patrol hut, the ski racks, the trail map (slalomlift.js)
  if (look) for (const e of extrasOf(end, look, work)) if (['patrol', 'rack', 'map'].includes(e.what)) S.obs.push({ kind: 'block', x: r1(c + e.x * 1.3), y: r1(y + (e.y - (e.what === 'patrol' ? 2 : 0.5)) * 1.3), r: e.what === 'patrol' ? 5 : 3.2 });
  S.obs.sort((p, q) => p.y - q.y);
}

// Sets the next gate below the last, on the other side, and scatters trees and rocks
// beside the way to it. Nothing is ever put in the straight path between two gates, so
// every gate can be made. On a course with new things, the way to a gate may also have
// one of them on it. (A course with none asks for no extra random numbers, so courses
// 1 to 6 are exactly as they were before there were any.)
export function addGate(S) {
  const G = S.gen;
  // the Open hill's stretches: a few gates of one course's own idea (STRETCH)
  if (S.mode === 'open') stretchOn(S, G);
  // a grizzly's lane (slalomwild.js asks for one when a den is due): a few plain gates on open
  // snow, the trees thinned, so whoever wakes her has room to get away
  // (once any stretch under way is done, and not in the middle of a flush or a tight pair)
  const den = S.mode === 'open' && G.den > 0 && !G.st && !(G.flush > 0) && !G.tight;
  if (den) G.den--;
  const st = S.mode === 'open' && !den ? G.st : null, sig = st ? st.sig : S.sig, sn = st ? st.n : G.n;
  let g = grade(S, G.n), feat = den ? [] : S.mode === 'open' ? openFeatures(G.n) : S.feat || [];
  if (st) {
    const d = st.dials || {};
    const narrow = sig === 'narrowing' ? 1.15 - 0.4 * Math.min(1, sn / Math.max(1, st.len - 1)) : 1;
    g = { ...g, width: g.width * (d.wide || 1) * narrow, dy: g.dy * (d.dyx || 1), swing: g.swing * (d.swingx || 1) };
    feat = st.feat || [];
    // (from Double black on, a stretch with no things of its own carries the hill's: no rests)
    if (!feat.length && !OPEN_CLIMB.rest && climbOf(S, G.n) > 0.25) { feat = openFeatures(G.n); st.p = st.p || OPEN_CLIMB.share * 0.7; }
  }
  // (past the climb, squalls and long jumps come oftener: more draws for each, where it's one of the things)
  if (g.x && feat.length) feat = feat.concat(feat.includes('gust') ? Array(Math.round(g.x * EXPERT.gusts)).fill('gust') : [], feat.includes('landing') ? Array(Math.round(g.x * EXPERT.kick)).fill('landing') : []);
  // the setter's last resort where nothing else skis clean (LOOK.plain): plain, wide gates, few trees
  const plain = G.plain > 0;
  if (plain) { G.plain--; feat = []; g = { ...g, width: g.width * 1.2, swing: g.swing * 0.7 }; }
  const second = !!G.tight;                 // the second gate of a tight pair
  const stacked = G.flush > 0;              // a gate of a hairpin or flush, after its first
  G.tight = false;
  G.side = -G.side;
  if (G.keepSide) { G.side = G.keepSide; delete G.keepSide; }   // (round a lift station on the side you came down)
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
  } else if (sig === 'rhythm') {
    // every gate the same: the same gap, the same swing about the middle
    x = WIDE / 2 + G.side * g.swing * 0.9;
    y = G.y + (G.n ? g.dy : START);
  } else if (sig === 'lift') {
    // Lift towers stand evenly, as on a real lift: one level with every other gate, which
    // swings out wide round it. The gate between falls anywhere in the middle of the span.
    const span = 2 * g.dy;
    // (on the Open hill, the lift's top station stands above its first tower: the first gate comes
    // on the side you're on, and room is left for the station)
    const ends = st && STATIONS.on;
    if (ends && sn === 0) { st.look = liftLook(S, st.id); G.side = st.pass = Math.sign(G.x - WIDE / 2) || -st.look.up; }
    if (ends && sn === st.len - 1) G.side = -st.look.up;   // (past the bottom station on the side away from its maze)
    if (sn % 2 === 0) { x = WIDE / 2 + G.side * g.swing * (0.8 + 0.2 * rnd(S)); y = st ? (st.base == null ? (st.base = G.y + g.dy + (STATIONS.on ? STATIONS.room : 0)) : st.base) + (sn / 2) * span : START + (G.n / 2) * span; }
    else { x = WIDE / 2 + G.side * g.swing * (0.6 + 0.4 * rnd(S)); y = G.y + span * (0.4 + 0.2 * rnd(S)); }
  } else {
    const swing = g.swing * (sig === 'lake' && sn >= 4 && sn <= 9 ? ICE.turns : 1);
    const reach = swing + g.width / 2 + 6;
    G.c = clamp(G.c + (rnd(S) - 0.5) * 12, Math.min(reach, WIDE / 2), Math.max(WIDE - reach, WIDE / 2));
    const straight = g.t > 0.3 && rnd(S) < 0.12 && sig !== 'lift';
    x = G.c + (straight ? 0 : G.side * swing * (0.7 + 0.3 * rnd(S)));
    y = G.y + (G.n ? g.dy * (0.9 + 0.25 * rnd(S)) : START);
  }
  if (G.gapNext && !second && !stacked) { y += G.gapNext; delete G.gapNext; G.calm = 1; }   // (below a lift's bottom station)
  // a gate just above or below a lift station: out past it on one side, nothing else at it
  const calm = (st && sig === 'lift' && STATIONS.on && (sn === 0 || sn === st.len - 1)) || G.calm;
  delete G.calm;
  if (MOGULS.offline && !second && !stacked && G.n >= 2 && S.patches
    && S.patches.some(q => q.kind === 'moguls' && inPatch({ ...q, rx: q.rx - 8, ry: q.ry - 8 }, x, y))
    && (G.mog = (G.mog || 0) + 1) % MOGULS.offline === 0) {
    // this gate sits right on a mound: ride over it, or swing to the gate's edge
    const B = MOGULS.size, k = Math.round((y - B / 2) / B), off = ((k % 2) + 2) % 2 ? B / 2 : 0;
    const cx = WIDE / 2 + off + Math.round((x - WIDE / 2 - off) / B) * B;
    if (cx - w / 2 > 6 && cx + w / 2 < WIDE - 6 && k * B + B / 2 > G.y + 20) { x = cx; y = k * B + B / 2; G.onMound = true; }
  }
  let what = null;
  const climb = climbOf(S, G.n), share = st ? st.p || 0 : (climb ? 0.45 + climb * (OPEN_CLIMB.share - 0.45) : S.p || (S.mix ? 0.6 : 0.45)) * (S.count ? 0.5 + Math.min(1, G.n / (S.count - 1)) : 1);
  if (feat.length && !second && !stacked && !calm && G.n >= 2 && rnd(S) < Math.min(0.95, share)) {
    // A mixed course takes its things in turn, so each one comes up; the others draw one.
    what = S.mix ? feat[(G.k = (G.k || 0) + 1) % feat.length] : feat[Math.floor(rnd(S) * feat.length)];
    // The summit is a journey: a few gates of each pair of things, in turn, as night falls.
    if (S.sig === 'summit') { const c = SUMMIT[Math.min(SUMMIT.length - 1, Math.floor((G.n - 2) / 5))]; what = c[(G.k || 0) % c.length]; }
    // Today's course in legs (DLEN.legs): each of its things in turn, then (three or more) all together
    if (S.legs && S.count > 2) { const L = S.legs.length, parts = L + (L >= 3 ? 1 : 0), leg = Math.min(parts - 1, Math.floor((G.n - 2) * parts / (S.count - 2))); if (leg < L) what = S.legs[leg]; }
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
  if ((what === 'ice' || what === 'moguls') && PATCH.swing != null && g.t >= (what === 'ice' ? ICY.from ?? PATCH.from : PATCH.from) && !G.alt) x = clamp(G.c + G.side * g.swing * PATCH.swing, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'landing' && !G.alt) x = clamp(G.x + (x - G.x) * 0.4, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'slush' && !G.alt) x = clamp(G.c + G.side * g.swing * SLUSH.swing * (0.85 + 0.15 * rnd(S)), w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'flat' && !G.alt) x = clamp(G.c + G.side * g.swing * FLATS.line, w / 2 + 6, WIDE - w / 2 - 6);
  if (what === 'pond' && G.pond) what = null;       // never two ponds running: room to get your speed back
  if (what === 'pond' && !G.alt) {
    // straight across, or (SKIM.mix of them, from SKIM.from) a long diagonal
    const angled = SKIM.mix > 0 && g.t >= SKIM.from && hash01(G.y * 0.37 + 5) < SKIM.mix;
    x = clamp(G.x + (clamp(G.c + G.side * g.swing, w / 2 + 6, WIDE - w / 2 - 6) - G.x) * (angled ? SKIM.angle : POND.line), w / 2 + 6, WIDE - w / 2 - 6);
    if (angled) G.skewed = true;
  }
  else if (what === 'pond') what = null;
  // no two gates in a row overlap across the hill (SETTER.gap): a straight run can't thread both
  const closedHere = stacked || what === 'flush';
  if (SETTER.gap != null && G.n > 0 && !closedHere && !calm && !G.closed && !G.single && what !== 'single' && what !== 'pond'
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
  // ice round the last gate (ICY.place 'gate') would slide you into what comes next: a ridge's
  // drop, a chute's trees, a ramp's line, a cornice. There it stays on the way in, above the gate.
  if (what && !['single', 'tight', 'ice', 'moguls', 'deep', 'berm', 'delay', 'camber', 'wall', 'slush'].includes(what)) {
    for (const q of S.patches) if (q.kind === 'ice' && q.at === 'gate' && Math.abs(q.y + q.ry - 4 - G.y) < 1) { q.y = r1(G.y - q.ry - 3); q.at = 'above'; }
  }
  if (what === 'chute') x = G.x + (x - G.x) * 0.5;     // a chute runs nearly straight down
  if (what === 'crest') y += sig === 'rollers' ? 4 : 12;
  if (what === 'cornice') y += 34;
  if (what === 'ridge') y += 10;
  if (what === 'bridge') y += 8;      // room for the creek between the gates
  let alt = null, alt2 = null;
  if (what === 'fork') {
    // The narrow side is on the straight way; the wide side is past a stand of trees. On
    // three-way forks the narrow side is narrower, with a middle one past trees on the other side.
    const three = sig === 'fork3', nw = w * (three ? 0.5 : 0.6) * FORKS.narrow, aw = w * 1.15, mw = w * 0.8;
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
  if (calm) {
    x = clamp(outBy(x, G.side, STATIONS.by), w / 2 + 6, WIDE - w / 2 - 6);
    if (st && sig === 'lift' && sn === 0) {
      // the top station stands where the line from the gate above to this one is out past it
      const a = G.side * (G.x - WIDE / 2), b = G.side * (x - WIDE / 2);
      const f = a >= STATIONS.lane ? 0.3 : clamp((STATIONS.lane - a) / Math.max(1, b - a) + 0.08, 0.3, 0.85);
      st.topY = r1(G.y + f * (y - G.y));
    }
  }
  const gate = { n: G.n + 1, x: r1(x), y: r1(y), w: r1(w), state: 0, ...(den ? { den: 1 } : {}) };
  if (closedHere) {
    // a closed gate: its two flags one above the other; the line comes in from one side and leaves
    // on the other, crossing between them, halfway to the next gate of the flush each way
    const D = SETTER.stack, o = SETTER.o, sd = stacked && G.cs ? -G.cs : (Math.sign(G.x - gate.x) || -G.side);
    gate.kind = 'closed'; gate.h = SETTER.h; gate.w = 0;
    gate.in = stacked && G.out ? G.out : { x: r1(gate.x + sd * o * 1.6), y: r1(gate.y - D * 0.7) };   // the first: in wider, so a skier coming across from the last gate turns before crossing
    gate.out = { x: r1(gate.x - sd * o), y: r1(gate.y + D / 2) };
    G.cs = sd;
  }
  // Giant Slalom and Super-G gates are panels, two poles a side with cloth between (REAL.panels draws them)
  if (!gate.kind && !alt && (sig === 'giant' || sig === 'superg')) gate.panel = 1;
  if (G.pondNext) gate.setup = true;       // the gate that sets a pond up
  if (G.onMound) { gate.mound = true; G.onMound = false; }
  if (what === 'delay') gate.delay = true;
  if (alt) gate.alt = { x: alt.x, w: alt.w };
  if (alt2) gate.alt2 = { x: alt2.x, w: alt2.w };
  const at = u => ({ x: G.x + (gate.x - G.x) * u, y: G.y + (gate.y - G.y) * u });
  const keep = [];                          // places nothing else may stand: [x, y, how near]
  let slide = null;                         // and, below this gate, where a skier slides out (a sidehill)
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
    const big = g.t >= (ICY.from ?? PATCH.from), k = (big ? PATCH.size : 1) * ICY.size, rx = (11 + 4 * rnd(S)) * k, ry = (9 + 3 * rnd(S)) * k;
    // 'gate': the patch's bottom just past the gate, so the way in and the turn are on ice
    const p = ICY.place === 'gate' ? { x: gate.x, y: gate.y + 4 - ry } : at((big && PATCH.at) || 0.42);
    S.patches.push({ kind: 'ice', x: r1(p.x), y: r1(p.y), rx: r1(rx), ry: r1(ry), ...(ICY.place === 'gate' ? { at: 'gate' } : {}) });
  } else if (what === 'jump') {
    // A ramp on the line, and a log lying across the line a little below it.
    const a = at(14 / (gate.y - G.y)), b = at(31 / (gate.y - G.y));
    S.ramps.push({ x: r1(a.x), y: r1(a.y), half: 5 });
    S.obs.push({ kind: 'log', x: r1(b.x), y: r1(b.y), half: 10, r: 10 });
    keep.push([a.x, a.y, 9], [b.x, b.y, 15]);
  } else if (what === 'landing') {
    // A long jump: the ramp, a log below it, and a zone where a skier at full speed lands.
    const run = JUMPS.runin, dy = gate.y - G.y, a = at(run / dy), b = at((run + 20) / dy), land = run + g.speed * LONG_AIR * TAKEOFF ** 2, c = at(land / dy);
    const k = sig === 'kickers' ? (G.kick = (G.kick || 0) + 1) % 3 : 0;      // a kicker line's zones get smaller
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
    G.flush = sig === 'alley' ? 3 : 1 + Math.floor(rnd(S) * 3);   // a hairpin is two gates, a flush three or four
  } else if (what === 'berm') {
    // banked snow round the outside of the turn this gate is on
    const p = { x: gate.x, y: gate.y + 5 };
    S.patches.push({ kind: 'berm', x: r1(p.x), y: r1(p.y), rx: 12, ry: 17, side: G.side });
    G.berm = true;
    keep.push([p.x + G.side * 6, p.y, 15]);
    // (and nothing just past its lip, BANKS_MORE.clear)
    // (kept for the next gate's trees too: the bank reaches down past its gate)
    if (S.bankClear) S.bankClear = S.bankClear.filter(k => k[1] > p.y - 200);       // (the Open hill never ends)
    if (BANKS_MORE.clear) for (const dy of [-12, -4, 4, 12, 20]) (S.bankClear || (S.bankClear = [])).push([p.x + G.side * (8 + BANKS_MORE.clear / 2), p.y + dy, 8 + BANKS_MORE.clear / 2]);
  } else if (what === 'crest') {
    const c = at(CRESTS.place), side = gate.x < c.x ? -1 : 1;
    S.crests.push({ x: r1(c.x), y: r1(c.y), side, ...(sig === 'rollers' ? { far: 1 } : {}) });
    // just over the top, on the far side from the arrow: clear of the straight way by a skier and more
    // (clear of the straight way from every opening of the last gate, and from a closed gate's way out)
    const y = Math.min(c.y + g.speed * CRESTS.hop * (0.85 + 0.1 * hash01(c.y)), gate.y - 8);
    // (7.5 square to the way, so more across the hill on a way that runs across it)
    const lxs = [[G.x, G.y], G.alt && [G.alt.x, G.y], G.alt2 && [G.alt2.x, G.y], G.closed && G.out && [G.out.x, G.out.y]].filter(Boolean).map(([fx, fy]) => {
      const dy = (gate.y - fy) || 1, sl = (gate.x - fx) / dy;
      return fx + sl * (y - fy) - side * 10.5 * Math.hypot(1, sl);
    });
    const x = clamp(side > 0 ? Math.min(c.x + 2.5, ...lxs) : Math.max(c.x - 2.5, ...lxs), 4, WIDE - 4);
    S.obs.push({ x: r1(x), y: r1(y), r: 2.4, kind: 'rock', crest: true });
  } else if (what === 'fork') {
    // An island of trees between each two neighboring ways, bending with the ways into them
    // (from the last gate), each tree only where every way from every opening of the last gate
    // to every opening of this one stays clear.
    const ways = [{ x: gate.x, w: gate.w }, alt, alt2].filter(Boolean).sort((p, q) => p.x - q.x);
    // (after a closed gate the line leaves from its way out, not from its flags)
    const from = [[G.x, G.y], G.alt && [G.alt.x, G.y], G.alt2 && [G.alt2.x, G.y], G.closed && G.out && [G.out.x, G.out.y]].filter(Boolean), to = ways.map(o => o.x);
    const pathX = (edge, y) => G.x + (edge - G.x) * (y - G.y) / ((gate.y - G.y) || 1);
    // (from 6.5 up the hill: a tree level with the gate stood among its flags, Jack, 2026-12-15)
    const ups = [6.5, 12.5, 18];
    for (let i = 0; i + 1 < ways.length; i++) {
      const A = ways[i], B = ways[i + 1], n = gate.n * 7 + i;
      ups.forEach((up, k) => {
        const y = gate.y - up, x = (pathX(A.x + A.w / 2, y) + pathX(B.x - B.w / 2, y)) / 2 + (hash01(n + k + 1) - 0.5) * 1.2, top = k === ups.length - 1;
        const o = top ? { x, y, r: 2.4, kind: 'rock' } : { x, y, r: 3.2, kind: 'tree' };
        // (the rock at the island's top stands where the ways part: it keeps a skier's turn more room)
        if (from.some(f => to.some(t => distToSegment(o.x, o.y, f[0], f[1], t, gate.y) < o.r * 1.4 + SKIER + (top ? FORKS.top : 1)))) return;
        S.obs.push({ ...o, x: r1(o.x), y: r1(o.y) });
        keep.push([x, y, 7]);
      });
    }
  } else if (what === 'cornice') {
    // An edge across the whole slope: whoever crosses it flies. Nothing stands where they land.
    const c = at(26 / (gate.y - G.y)), air = 0.55 * CORNICE.size, far = 1.3;
    const corn = { y: r1(c.y), air: r1(air * 100) / 100, size: CORNICE.size, clear: r1(c.y + g.speed * air * far + 10) };
    // the drift under the lip, where flyers come down
    // (NATURE: below its edge's lowest point, however it leans, so it's never up on the slope)
    const y0 = c.y + 8 + (NATURE.on ? NATURE.lip * 0.6 + ((NATURE.lean && NATURE.lean.cornice) || 0) : 0), y1 = Math.max(y0 + 8, corn.clear - 4), cy = r1((y0 + y1) / 2), ry = r1((y1 - y0) / 2);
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
    const pond = { y0: r1(a), y1: r1(b), ph: r1(6.28 * hash01(a)), ...(G.skewed ? { skew: 1 } : {}) };
    // (NATURE.pondEnd: some stop short, their end well clear of the way from gate to gate, on
    // the side with more room)
    if (NATURE.on && hash01(a * 0.71 + 5.3) < (NATURE.pondEnd || 0)) {
      const gw = (G.w || gate.w) / 2, lo = Math.min(G.x, gate.x) - gw, hi = Math.max(G.x, gate.x) + gw, m = 14 + 10 * hash01(a + 8.1);
      if (lo > WIDE - hi && lo - m > 14) pond.xa = r1(lo - m);
      else if (hi + m < WIDE - 14) pond.xb = r1(hi + m);
    }
    S.ponds.push(pond);
    G.skewed = false;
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
    const k = g.x ? r1(1 + g.x * (EXPERT.push - 1)) : 0;   // (past the climb: harder)
    S.gusts.push({ y0: r1(y0), y1: r1(y1), pk: r1((mid - y0) / (y1 - y0)), dir, ...(k ? { k } : {}) });
  } else if (what === 'wall') {
    // a steep pitch from the last gate down to this one
    S.walls.push({ y0: r1(G.y), y1: r1(gate.y) });
    if (WALL.width !== 1) gate.w = r1(gate.w * WALL.width);
  } else if (what === 'camber') {
    // The slope round this gate tilts away toward the outside of the turn (this gate's side).
    const k = CAMBER.size;
    gate.w = r1(gate.w * CAMBER.width);
    S.patches.push({ kind: 'camber', x: r1(gate.x + G.side * 2), y: r1(gate.y - 4 * k), rx: r1(15 * k), ry: r1(12 * k), side: G.side });
    // nothing just below it on the low side, where the skis slide out leaving the gate
    slide = [[gate.x + G.side * 4, gate.y + 8, 10], [gate.x + G.side * 7, gate.y + 15, 10]];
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
    const f = ICY.fork, p = at(1 - 0.28 * Math.sqrt(f));
    S.patches.push({ kind: 'ice', x: r1(p.x), y: r1(p.y), rx: r1(5.5 * Math.sqrt(f)), ry: r1(10 * f), at: 'fork' });
  }
  if (sig === 'field' && sn === 3) {
    // one long field of moguls, wall to wall, over the middle of the course
    const len = g.dy * ((st ? st.len : S.count) - 7);
    S.patches.push({ kind: 'moguls', x: WIDE / 2, y: r1(G.y + len / 2 + g.dy * 0.4), rx: 56, ry: r1(len / 2) });
  }
  if (sig === 'lake' && sn === 4) {
    // one long frozen lake under gates 5 to 9
    const lake = { kind: 'ice', x: r1(G.c), y: r1(G.y + g.dy * 3), rx: 34, ry: r1(g.dy * 2.7) };
    S.patches.push(lake);
    if (st) S.lakes.push({ y0: r1(lake.y - lake.ry), y: r1(lake.y - lake.ry), y1: r1(lake.y + lake.ry), n0: G.n, n1: G.n + 7 });
  }
  if (sig === 'lift' && sn % 2 === 0) {
    // a chairlift tower in the middle, level with the gate the line swings out to
    S.obs.push({ kind: 'tower', x: WIDE / 2, y: r1(gate.y), r: 2 });
    if (st) {
      const l = S.lifts[S.lifts.length - 1];
      if (l && l.n === st.id) l.y1 = r1(gate.y + 40);
      else if (STATIONS.on) {
        // the top station: where the chairs come round and riders unload
        const ty = st.topY != null ? st.topY : r1(gate.y - STATIONS.up), look = st.look || liftLook(S, st.id), work = -(st.pass || -look.up);
        S.lifts.push({ n: st.id, y0: ty, y: ty, y1: r1(gate.y + 40), top: ty, look, work });
        stationBlocks(S, 'top', ty, look.up, work, look);
      } else S.lifts.push({ n: st.id, y0: r1(gate.y - 60), y: r1(gate.y - 60), y1: r1(gate.y + 40) });
    }
  }
  if (sig === 'lift' && st && STATIONS.on && sn === st.len - 1) {
    // the bottom station, below the last gate: where riders load; the next gate comes on this side
    const l = S.lifts[S.lifts.length - 1];
    if (l && l.n === st.id) { const by = r1(gate.y + STATIONS.down); l.y1 = by; l.bottom = by; stationBlocks(S, 'bottom', by, l.look.up, l.look.up, l.look); }
    G.gapNext = STATIONS.gap; G.keepSide = Math.sign(gate.x - WIDE / 2) || 1;
  }
  if (sig === 'open' && sn === 0) {
    // one lone pine, off the line, on the way to the first gate
    S.obs.push({ kind: 'tree', big: 1, x: r1(gate.x < WIDE / 2 ? 74 : 26), y: st ? r1(gate.y - 22) : 38, r: 4 });
  }
  const clear = gate.w / 2 + 5.5 + Math.max(0, 1 - g.t) * 7 + (sig === 'birch' ? -1.5 : 0);
  const tries = Math.round((3 + 5 * Math.min(1, g.t)) * (sig === 'open' || plain ? 0.3 : den ? 0.6 : sig === 'birch' ? 2.4 : 1) * (1 + climbOf(S, G.n) * ((OPEN_CLIMB.trees || 1) - 1)));
  for (let k = 0; k < tries; k++) {
    const ox = 3 + 94 * rnd(S), oy = G.y + rnd(S) * (gate.y - G.y), rock = rnd(S) < 0.25;
    if (oy < 28) continue;
    if (distToSegment(ox, oy, G.x, G.y, gate.x, gate.y) < clear) continue;
    if (STATIONS.on && S.lifts && S.lifts.length && inStation(S, ox, oy)) continue;
    if (gate.alt && distToSegment(ox, oy, G.x, G.y, gate.alt.x, gate.y) < clear) continue;          // the long way round a fork
    if (G.alt && distToSegment(ox, oy, G.alt.x, G.y, gate.x, gate.y) < clear) continue;            // and on from it
    if (G.alt || gate.alt) {
      // every way: from each opening of the last gate to each opening of this one
      const from = [[G.x, G.y], G.alt && [G.alt.x, G.y], G.alt2 && [G.alt2.x, G.y], G.closed && G.out && [G.out.x, G.out.y]].filter(Boolean), to = [gate.x, gate.alt && gate.alt.x, gate.alt2 && gate.alt2.x].filter(v => v != null);
      if (from.some(a => to.some(b => distToSegment(ox, oy, a[0], a[1], b, gate.y) < clear))) continue;
    }
    if (S.obs.some(o => o.kind !== 'log' && Math.hypot(o.x - ox, o.y - oy) < 8)) continue;
    // nor hard by a flag of the last gate or this one (The Summit had a tree half a unit off a pole)
    if ([[G.x, G.y, G.w], [gate.x, gate.y, gate.w]].some(([gx, gy, gw]) => gw > 0 && Math.abs(oy - gy) < 6 && Math.abs(ox - gx) < gw / 2 + 7)) continue;
    if (keep.some(([kx, ky, near]) => Math.hypot(kx - ox, ky - oy) < near)) continue;
    if (G.slide && G.slide.some(([kx, ky, near]) => Math.hypot(kx - ox, ky - oy) < near)) continue;
    if (S.bankClear && S.bankClear.some(([kx, ky, near]) => Math.hypot(kx - ox, ky - oy) < near)) continue;
    if ((S.cornices || []).some(c => oy > c.y - 3 && oy < c.clear + (NATURE.on ? NATURE.lip : 0))) continue;          // where a cornice's flyers land (its edge wanders down: NATURE)
    if ((S.ridges || []).some(r => oy > r.y0 - 4 && oy < r.y1 + 4)) continue;           // beside a ridge is the drop
    if ((S.creeks || []).some(c => Math.abs(oy - creekY(c, ox)) < c.h + 4)) continue;     // nor in or on the edge of a creek
    if ((S.ponds || []).some(w => oy > w.y0 - 5 && oy < w.y1 + 5)) continue;              // nor in a pond or on its shore
    if (what && S.patches.length && inPatch({ ...S.patches[S.patches.length - 1], rx: S.patches[S.patches.length - 1].rx + 3, ry: S.patches[S.patches.length - 1].ry + 3 }, ox, oy)) continue;
    if (sig === 'birch' && !rock) S.obs.push({ x: r1(ox), y: r1(oy), r: 1.6, kind: 'birch' });
    else S.obs.push({ x: r1(ox), y: r1(oy), r: rock ? 2.4 : 3.2, kind: rock ? 'rock' : 'tree' });
  }
  if (what || sig === 'lift' || sig === 'open') S.obs.sort((p, q) => p.y - q.y);
  S.gates.push(gate);
  G.px = G.x; G.py = G.y; G.x = gate.x; G.y = gate.y; G.n++;
  G.slide = slide;
  G.w = gate.w; G.single = gate.kind === 'single'; G.closed = gate.kind === 'closed'; G.out = gate.out || null;
  if (!G.pondNext) delete G.setup;
  if (what === 'pond') G.pond = true; else delete G.pond;
  G.alt = gate.alt || null;
  if (!G.alt) delete G.alt;
  G.alt2 = gate.alt2 || null;
  if (!G.alt2) delete G.alt2;
  if (st) st.n++;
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
    for (const k of ['fast', 'wide', 'p', 'dyx', 'swingx', 'sig', 'gold', 'legs']) if (sp[k] != null) S[k] = sp[k];
    S.cornices = []; S.ridges = []; S.creeks = []; S.walls = []; S.flats = []; S.slush = []; S.ponds = []; S.gusts = [];
    for (let i = 0; i < sp.gates; i++) addGate(S);
    S.finish = S.gen.y + RUNOUT;
    if (S.sig === 'pond') {
      // the finale: a long pond in the runout, straight down to the finish
      S.finish += FINALE_POND;
      S.ponds.push({ y0: r1(S.gen.y + 14), y1: r1(S.finish - 10), ph: 1.3, finale: true });
    }
  } else {
    Object.assign(S, { patches: [], ramps: [], crests: [], chutes: [], cornices: [], ridges: [], creeks: [], walls: [], flats: [], slush: [], ponds: [], gusts: [], lakes: [], lifts: [], air: 0, jumps: 0, bonus: 0 });
    if (OPEN_DAY.on) { S.light = 'cycle'; Object.assign(S, lightOf2(S)); }
    // a deeper start (OPEN_START): the hill as it is that far down, its first gate where the top's is
    // a Free ride (FREE): its pace held, and past Blue it starts right there
    // (FREE_CLIMB: from the top, climbing to it; as through 0.15.0, starting right at it)
    if (spec && spec.free) { S.free = true; S.cap = spec.cap || FREE.cap; spec = { ...spec, from: spec.from || (!FREE_CLIMB.on && S.cap > FREE.cap ? S.cap : 0) }; }
    const from = spec && spec.from > 0 ? spec.from | 0 : 0;
    if (from) { S.from = from; S.gen.n = from; S.gen.y = START - grade(S, from).dy; }
    // a Free ride's day starts at the phone's time (FREE_RIDE.clock), whatever its pace
    if (S.free && FREE_RIDE.on && FREE_RIDE.clock && OPEN_DAY.on) { S.dayAt = clockGate(spec.now ? new Date(spec.now) : undefined) - (S.from || 0); Object.assign(S, lightOf2(S)); }
    if (LOOK.on) lookFeed(S); else while (S.gen.y < 320) addGate(S);
  }
  return S;
}
// The Open hill's look-ahead setter (2026-12-15). Set courses are checked by tests and Today's
// course is drawn again until the hint line skis it clean (Jack's rule: every course clean on the
// hint line), but the Open hill is made as you ski, so nothing checked it: measured, the hint line
// fell or missed 22 times in 20 five-minute runs, and with the climb to Double black 57 times.
// Now a hidden setter lays the hill out a few gates (chunk) at a time well ahead of you (ahead),
// skis each stretch on the hint line, and if the line falls, misses or brushes a flag there,
// lays that stretch out again (up to tries times). on: false is as through 0.10.0.
// (tries 12 from round 4 of the wild Open hill: with wells round only some firs, one hard stretch
// at gate 253 took eleven tries to ski clean)
export const LOOK = { on: true, chunk: 4, lead: 2, tries: 12, back: 3, ahead: 900, steps: 30, catchUp: 0.15, plain: 3, see: 60, rush: 200, room: 220 };
export const LOOK_V1 = { ...LOOK, on: false };
export const setLook = o => Object.assign(LOOK, o);
const WORLD = ['gates', 'obs', 'patches', 'ramps', 'crests', 'chutes', 'cornices', 'ridges', 'creeks', 'walls', 'flats', 'slush', 'ponds', 'gusts', 'lakes', 'lifts'];
const startOf = q => (q.y0 != null ? q.y0 : q.y);
const endOf = q => (q.y1 != null ? q.y1 : q.y + (q.ry || 0));
// the gate a skier is on, found again in a new list of gates by its number (a closed gate counts
// as passed only at its way out, below the gate itself)
function nextOf(T, H) {
  const at = H.gates[H.next], i = at ? T.gates.findIndex(g => g.n === at.n) : -1;
  return i >= 0 ? i : T.gates.findIndex(g => g.y > T.y - 0.01) >= 0 ? T.gates.findIndex(g => g.y > T.y - 0.01) : T.gates.length;
}
// A list as the setter has it now (fresh: as laid out, with the changes later gates made, such as
// a flush's last gate learning it's last) with the marks skiing left on the old one (old: a gate
// made, a ramp used, a tree hit) carried over; what the setter has already forgotten (behind cut)
// stays as it was.
// (bend, a sapling bent under her: until 0.30.0 it wasn't kept, so laying a stretch out again took
// it off the tree she'd just bent while the snow it sheds still pointed at it, and the next frame's
// drawing stopped the game (Jack, Open hill Free ride, 2026-12-18). hopped, sunk, shook and spilt
// are kept for the same reason: each says something already happened there.)
const MARKS = ['state', 'at', 'hit', 'flap', 'used', 'top', 'topNear', 'bend', 'hopped', 'sunk', 'shook', 'spilt'];
const keyOf2 = (kk, q) => (kk === 'gates' ? 'n' + q.n : (q.kind || '') + '|' + q.x + '|' + startOf(q));
function lookMerge(kk, old, fresh, cut = -Infinity) {
  const by = new Map((old || []).map(q => [keyOf2(kk, q), q]));
  const seen = new Set();
  const out = fresh.map(q => {
    const k = keyOf2(kk, q), o = by.get(k);
    if (!o) return structuredClone(q);
    // (the same object, so whatever the skier is in the middle of still points at it)
    seen.add(k);
    // (laid out again: what it no longer has goes)
    for (const f of Object.keys(o)) if (!(f in q) && !MARKS.includes(f) && f !== 'top' && f !== 'topNear') delete o[f];
    for (const [f, v] of Object.entries(q)) {
      if (kk === 'gates' && MARKS.includes(f)) continue;
      if (MARKS.includes(f) && f in o && f !== 'at') continue;
      if (f === 'zone' && o.zone) { const got = o.zone.got; Object.assign(o.zone, structuredClone(v)); if (got !== undefined) o.zone.got = got; continue; }
      o[f] = structuredClone(v);
    }
    return o;
  });
  const behind = (old || []).filter(q => !seen.has(keyOf2(kk, q)) && endOf(q) < cut);
  // (in one order however it was come by, as laid out: down the hill)
  const all = behind.concat(out);
  return kk === 'gates' ? all.sort((p, q) => p.n - q.n) : all.sort((p, q) => startOf(p) - startOf(q));
}
// what's well behind the setter's skier is forgotten, as for you
function lookTrim(T, y) {
  for (const k of WORLD) if (T[k]) T[k] = T[k].filter(q => endOf(q) >= y - 90);
}
// one stretch: lay it out, ski it on the hint line from where the setter's skier is
// (a little at a time: `work` keeps the try under way and the best so far, and each call skis at
// most `steps` frames of it, so no frame of yours does much; returns true once the stretch is laid
// out, `all` to finish it at once)
function lookTry(S, k) {
  const L = S.look, P0 = L.P, H0 = L.H;
  const P = structuredClone(P0);
  if (S.free) P.free = true; else delete P.free;
  if (k) P.rs = (P.rs + 0x9E3779B1 * k) | 0;
  if (k >= LOOK.tries - LOOK.plain) P.gen.plain = LOOK.chunk;
  for (let i = 0; i < LOOK.chunk; i++) addGate(P);
  // (and lead gates past it that aren't kept: the hint line looks a gate or two ahead, and the
  // next gates can still set trees and ice round this stretch's last; they're laid out again,
  // for real, with the next stretch)
  const keep = structuredClone(P), last = P.gates[P.gates.length - 1];
  // (the stretch's second-last gate: the setter's skier picks up again before passing it)
  const hold = P.gates[P.gates.length - 2];
  for (let i = 0; i < LOOK.lead; i++) addGate(P);
  const T = structuredClone(H0);
  // (what it has skied keeps its marks: gates made, ramps used; the rest is the new layout)
  for (const kk of WORLD) T[kk] = lookMerge(kk, T[kk], P[kk], P.cut);
  T.gen = { ...P.gen, y: 1e9 };   // (the setter's skier never lays out gates of its own)
  if (S.free) T.free = true; else delete T.free;
  T.next = nextOf(T, H0);
  // (and what its skier had already left behind stays forgotten, as it does for you)
  forget(T);
  // (where the setter's skier picks up next time: `see` above this stretch's last gate, before
  // the hint line can see anything past it; never above where it started)
  const cap = Math.max(T.y + 0.01, Math.min(passY(hold), last.y - LOOK.see));
  return { k, keep, T, last, cap, H1: null, pre: null, i: 0, bad0: badOf(T) };
}
// what the setter's skier got wrong: gates missed, falls, flags touched, trees brushed (a miss or
// a fall counts for more: given only bad tries, the setter keeps one with a brush over one with a fall)
const badOf = T => 3 * (T.missed + T.falls) + (T.touched || 0) + (T.tally ? T.tally.stumble : 0);
const passY = g => (g.kind === 'closed' ? g.out.y : g.y);
function lookChunk(S, all = false) {
  const L = S.look;
  const W = L.work || (L.work = { k: 0, best: null, cur: null });
  // (more when it has fallen behind: a hard stretch takes many tries)
  let steps = all ? Infinity : Math.round(LOOK.steps + Math.max(0, LOOK.ahead - (S.gen.y - S.y)) * LOOK.catchUp);
  while (steps > 0) {
    const c = W.cur || (W.cur = lookTry(S, W.k));
    const { T, last } = c;
    for (; steps > 0 && c.i < 60 * 30 && !T.ended && T.y < passY(last) + 1; c.i++, steps--) {
      const on = T.gates[T.next];
      if (!c.H1 && T.y <= c.cap && T.y >= c.cap - 3) c.pre = structuredClone(T);
      steer(T, follow(T));
      const evs = step(T, 1 / 60);
      if (LOOK.debug) for (const e of evs) if (e.fall || (e.gate && !e.made) || e.pole || e.stumble) (T.fails || (T.fails = [])).push((e.fall ? 'F' + (e.fall.kind || '') : e.pole ? 'touch' : e.stumble ? 'S' + (e.stumble.kind || '') : 'M' + e.gate.n) + '@' + Math.round(T.y));
      if (!c.H1 && T.y > c.cap) c.H1 = c.pre || structuredClone(T);
    }
    if (steps <= 0 && !(c.i >= 60 * 30 || T.ended || T.y >= passY(last) + 1)) return false;
    // this try is done
    const bad = badOf(T) - c.bad0;
    if (bad && LOOK.debug) (L.why || (L.why = [])).push({ k: c.k, h0: Math.round(L.H.y), at: Math.round(T.y), fails: (T.fails || []).join(',') });
    if (!W.best || bad < W.best.bad) W.best = { P: c.keep, T: c.H1 || structuredClone(T), bad };
    W.cur = null; W.k++;
    if (!bad || W.k >= LOOK.tries) break;
    // (out of steps just as a try ended: the next try starts next time. Through 0.11.0 the loop
    // ended here and kept the best of the tries so far, now and then a bad one: the rare slip on
    // the hint line, about one in 3,000 gates up top)
    if (steps <= 0) return false;
  }
  const P0 = L.P, H0 = L.H, best = W.best;
  L.work = null;
  // no clean way on from here: lay the stretch before out again too, if you're not on it yet
  // (only while you're still well above where the setter's skier took it up: past there, your
  // line has already seen the gates as they are, and room keeps it from needing a rush)
  if (best.bad && L.back && (L.backs || 0) < LOOK.back && S.y + LOOK.room < L.back.H.y) {
    L.backs = (L.backs || 0) + 1;
    L.P = structuredClone(L.back.P); L.P.rs = (L.P.rs + 0x7F4A7C15 * L.backs) | 0;
    L.H = L.back.H; L.back = null;
    S.gen = { ...L.P.gen };
    return true;
  }
  if (!best.bad) L.backs = 0;
  L.back = { P: P0, H: H0, from: P0.gen.y };
  // forget what's behind, and the setter's skier carries on (its own slips don't end anything)
  const { P, T } = best;
  const on = { gates: T.gates.slice(), next: T.next };
  P.cut = Math.min(S.y, T.y) - 90; lookTrim(P, Math.min(S.y, T.y)); lookTrim(T, T.y);
  T.next = nextOf(T, on);
  T.missed = T.falls = T.touched = 0; T.ended = false;
  if (best.bad) (L.bads || (L.bads = [])).push([Math.round(H0.y), Math.round(best.P.gates[best.P.gates.length - 1].y), best.bad]);
  L.P = P; L.H = T; L.bad = (L.bad || 0) + best.bad;
  // what you'll ski: everything from just ahead of you on is the setter's, as first laid out
  const youOn = S.gates[S.next] && S.gates[S.next].n;
  for (const kk of WORLD) S[kk] = lookMerge(kk, S[kk], P[kk], P.cut);
  if (youOn != null) { const i = S.gates.findIndex(g => g.n === youOn); if (i >= 0) S.next = i; }
  S.gen = { ...P.gen };
  return true;
}
// keep the hill laid out `ahead` past you
export function lookFeed(S) {
  if (!S.look) {
    const P = structuredClone(S);
    const H = structuredClone(S);
    H.planner = true; H.gen = { ...H.gen, y: 1e9 };
    S.look = { P, H };
  }
  // one stretch a frame while there's plenty laid out (no stutter), all at once only when short
  let n = 0;
  if (S.gen.y < S.y + LOOK.ahead) lookChunk(S);
  while (S.gen.y < S.y + LOOK.rush && n++ < 400) lookChunk(S, true);
  if (!S.started) while (S.gen.y < S.y + LOOK.ahead && n++ < 400) lookChunk(S, true);
}
// Things taken off a set course by hand, by course: { kind, x, y } as laid (matched within half a
// unit). Hairpin Alley (14): the rock just right of gate 35's top flag (Jack, 2026-12-18, circled
// in his screenshot). Everything else on the course stays exactly where it was.
export const CLEARED = { 14: [{ kind: 'rock', x: 63.8, y: 1490.2 }] };
// Course remixes (Jack, 2026-12-18: "filling the gaps ... course remixes"; first built as PR 12,
// closed Dec 15, rebuilt on 0.32.0): each course has one remix, the same course in a new costume,
// with its own medals, best and ghost.
//   on      remixes exist (REMIX_V1: none)
//   unlock  what opens a course's remix: 'bronze', 'gold' or 'diamond' on the course itself, or
//           'open' (always, for trying them)
//   mirror  the hill seen in a mirror: drawn flipped, steering flipped with it (the rules never
//           know: the run underneath is the course's own)
//   light   the remix's light by the course's own ('day' for none; 'same' keeps it)
//   byRun   a day course's light by its run instead (null: light.day for all), so the remixes
//           don't all go dark
//   wide    gate-width factor; fast: extra speed (by run: tighter and faster on Green than on
//           Double black, which is already tight: WIDE_BY / FAST_BY scale them, 1 = as set)
//   layout  'same' (the course you know) or 'new' (a fresh layout of the same idea)
//   chal    the course's own challenge on its remix too (false: three goals)
export const REMIX_V1 = {
  on: false, unlock: 'gold', mirror: true, layout: 'same', chal: false,
  light: { day: 'night', dawn: 'dusk', dusk: 'dawn', night: 'dawn', nightfall: 'dawn' },
  byRun: { Green: 'dusk', Blue: 'night', Black: 'dawn', 'Double black': 'night', Backcountry: 'dusk', Spring: 'dawn' },
  wide: 0.9, fast: 3, by: { Green: 1, Blue: 1, Black: 1, 'Double black': 1, Backcountry: 1, Spring: 1 },
  // the most extra speed a course's remix takes, where more would spoil it: on Frozen Lake's ice
  // the hint line slid into a gate, and on Big Air and The Summit it flew past the landing zones
  // (measured: tools/remix/caps.mjs; a test holds every remix clean on the hint line)
  cap: { 9: 1.5, 21: 1.5, 24: 2 },
};
export const REMIX = { ...REMIX_V1, on: true };
export const setRemix = o => Object.assign(REMIX, o);
export const REMIX_AT = { bronze: 1, silver: 2, gold: 3, diamond: 4 };
const runNameOf = n => allRuns()[runOf(n)];
// a remix's light (null for day)
export function remixLight(n) {
  const own = specOf(n).light || null, run = runNameOf(n);
  const v = !own && REMIX.byRun && REMIX.byRun[run] ? REMIX.byRun[run] : (REMIX.light || {})[own || 'day'];
  return v === 'same' || v == null ? own : v === 'day' ? null : v;
}
// how much the remix tightens and speeds its course: the dials, scaled by run
export function remixHarder(n) {
  const k = REMIX.by && REMIX.by[runNameOf(n)] != null ? REMIX.by[runNameOf(n)] : 1, cap = REMIX.cap && REMIX.cap[n] != null ? REMIX.cap[n] : Infinity;
  return { wide: 1 - (1 - REMIX.wide) * k, fast: Math.min(cap, REMIX.fast * k) };
}
export function remixSpec(n) {
  const sp = specOf(n), h = remixHarder(n), light = remixLight(n);
  return { ...sp, wide: (sp.wide || 1) * h.wide, fast: (sp.fast || 0) + h.fast, light: light || undefined };
}
// A set course is the same every time: its seed is its number. remix: its remix (REMIX).
export const newCourse = (n, remix = false) => {
  const rx = !!remix && REMIX.on, fresh = rx && REMIX.layout === 'new';
  // a fresh layout is set from the remix's own dials; the same layout is the course as set, its
  // gates narrowed where they stand and its speed raised after (so nothing on it moves)
  const S = fresh ? newRun('course', n, 7919 * n + 101 + 4099, remixSpec(n)) : newRun('course', n, 7919 * n + 101);
  if (rx) {
    S.remix = true;
    if (REMIX.mirror) S.mirror = true;
    if (!fresh) {
      const h = remixHarder(n), light = remixLight(n);
      if (light) S.light = light; else delete S.light;
      S.fast = (S.fast || 0) + h.fast;
      for (const g of S.gates) for (const a of [g, g.alt, g.alt2]) if (a && a.w > 0 && g.kind !== 'single' && g.kind !== 'closed') a.w = Math.round(a.w * h.wide * 100) / 100;
    }
  }
  const off = CLEARED[n];
  if (off) S.obs = S.obs.filter(o => !off.some(c => c.kind === o.kind && Math.abs(c.x - o.x) < 0.5 && Math.abs(c.y - o.y) < 0.5));
  // (a course whose natural shapes are another seed's, to ski clean on the hint line: SHAPE_SEEDS)
  if (SHAPE_SEEDS[n]) for (const k of ['patches', 'ponds', 'slush', 'flats', 'walls', 'cornices', 'ridges', 'creeks']) for (const p of S[k] || []) p.ns = SHAPE_SEEDS[n];
  return S;
};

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
export const DAILY = { v: 3 };
const DECK = [...EASY, 'delay'];
// DLEN (Jack, 2026-12-18, "1abc 2b 3a"): Today's course was over too fast, had too little in it and
// wasn't worth coming back for; the weekend was even shorter than a set course. Now each day is
// fitted to seconds on the hint line, rising through the week to a long Sunday (secs, Sun..Sat,
// within fit of it), deals more things (things, Sun..Sat) that come in turn as legs, then all of
// them together in a last leg when there are three or more (legs), and its medals give as much
// more room as the course is longer than a set one (grow: 1 in step with ref seconds, 0 fixed).
// DLEN_V1: as through 0.32.0 (20 to 24 gates, a thing or two, fixed medal room).
export const DLEN_V1 = { on: false, secs: [0, 0, 0, 0, 0, 0, 0], things: [3, 1, 1, 2, 2, 2, 3], legs: false, fit: 0, grow: 0, ref: 27 };
export const DLEN_READ = { on: true, secs: [60, 35, 38, 41, 44, 48, 53], things: [4, 2, 2, 3, 3, 3, 4], legs: true, fit: 0.06, grow: 1, ref: 27 };
export const DLEN = structuredClone(DLEN_READ);
export const setDlen = o => { Object.assign(DLEN, structuredClone(o)); DAILY.v = DLEN.on ? 3 : 2; };
// seconds a gate takes on the hint line, by weekday (measured on 0.32.0): the first guess at a length
const PICKED = new Map();
const PER_GATE = [1.0, 1.3, 1.3, 1.3, 1.15, 1.2, 0.95];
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
// (DLEN: Monday to Thursday deal on round the week's deck, so no thing comes two days running)
const dealtOf = wd => { let a = 0; for (let d = 1; d < wd; d++) a += DLEN.things[d]; return [a, a + DLEN.things[wd]]; };
const thingsOf = wd => (DLEN.on ? DLEN.things[wd] : WEEK[wd].n);
export function dailyThings(day, again = 0) {
  const wd = weekdayOf(day), w = WEEK[wd];
  if (DEALT[wd] && DLEN.on) { const deck = weekDeck(day), [a, b] = dealtOf(wd), out = []; for (let i = a; i < b; i++) if (!out.includes(deck[i % deck.length])) out.push(deck[i % deck.length]); return out; }
  if (DEALT[wd]) return weekDeck(day).slice(...DEALT[wd]);
  const h = { rs: (day * 13 + 5 + again * 104729) | 0 };
  rnd(h);
  const thu = wd === 5 ? (DLEN.on ? dailyThings(day - 1) : weekDeck(day).slice(...DEALT[4])) : [];
  const pool = thingsNow().filter(f => !thu.includes(f)), feat = [], n = Math.min(thingsOf(wd), pool.length);
  while (feat.length < n) { const f = pool[Math.floor(rnd(h) * pool.length)]; if (!feat.includes(f)) feat.push(f); }
  return feat;
}
export function newDaily(day) {
  const wd = weekdayOf(day), w = WEEK[wd], h = { rs: day | 0 };
  rnd(h);
  const pool = w.any || w.fast ? thingsNow() : EASY.slice();
  const { n: n0, any, ...dials } = w, n = thingsOf(wd);
  // DLEN: the length is fitted to seconds; a first guess, then a redraw with as many more or fewer
  // gates as it was long or short (up to three times), each redraw a try of its own
  const want = DLEN.on ? DLEN.secs[wd] : 0;
  let gates = want ? Math.round(want / PER_GATE[wd]) - 2 + Math.floor(rnd(h) * 5) : 0, fits = 0;
  // the same day always gives the same course; one the hint line can't ski clean is
  // drawn again (Jack's rule: every course clean on the hint line); with the deck, a weekday keeps
  // its things and only the layout is drawn again, a weekend day picks again every fourth draw
  const tries = DLEN.on ? 40 : 16;
  const make = (k, g, order) => {
    const S = newRun('daily', 0, (day * 31 + 7 + k * 977) | 0, { ...dials, gates: g, feat: order, mix: n > 2, ...(DLEN.on && DLEN.legs && order.length > 1 ? { legs: order } : {}) });
    S.day = day;
    return S;
  };
  // (a day's draw is found once: the next ask lays the same draw again, without skiing them all)
  const key = day + JSON.stringify([DLEN, DODGE.on, SETTER]), found = PICKED.get(key);
  if (found) return make(found.k, found.gates, found.order);
  const keep = (k, S, order) => { PICKED.set(key, { k, gates: S.count, order }); if (PICKED.size > 30) PICKED.delete(PICKED.keys().next().value); return S; };
  for (let k = 0; ; k++) {
    const dealt = dailyThings(day, k >> 2);
    const feat = dealt.slice();
    while (feat.length < n) { const f = pool[Math.floor(rnd(h) * pool.length)]; if (!feat.includes(f)) feat.push(f); }
    const order = Object.keys(FEATURES).filter(f => feat.includes(f));
    const S = make(k, want ? gates : 20 + Math.floor(rnd(h) * 5), order);
    if (k >= tries) return keep(k, S, order);
    // clean on the straight line (as before DODGE, so the same days) and on the line round deep snow
    // (stops at the first slip: that draw is drawn again anyway)
    const ok = T => !T.falls && !T.missed && !T.touched;
    const ski = bent => { const T = structuredClone(S); if (!bent) T.noDodge = true; for (let i = 0; i < 60 * 300 && !T.ended && ok(T); i++) { steer(T, follow(T)); step(T, 1 / 60); } return T; };
    const T = ski(false), clean = ok(T);
    if (want) {
      // how long it is (or, stopped past halfway, would be) on the hint line; too long or short:
      // more or fewer gates next draw (a clean one of the wrong length is drawn again, six times at most)
      const far = T.ended || T.y > S.finish / 2, secs = T.ended ? T.time : T.time * S.finish / T.y;
      const off = far && Math.abs(secs - want) > want * DLEN.fit;
      if (off) gates = Math.max(8, Math.round(gates * want / secs));
      if (off && clean && fits++ < 6) continue;
    }
    if (clean && (!DODGE.on || !S.patches.some(p => p.kind === 'deep') || ok(ski(true)))) return keep(k, S, order);   // no flag brushed either (2026-12-15)
  }
}
export const dayOf = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export const passed = S => S.made + S.missed;
// (a warming hut gives back one you've lost: S.warm, slalomvisits.js)
export const chancesLeft = S => Math.max(0, CHANCES + (S.warm || 0) - S.missed - S.falls);
