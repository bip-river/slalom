// Sounds. Every sound in every game is a note, or a few notes, played on one
// instrument, or with a Score chosen a part in that Score's music (core/score.js).
// The single instruments are worked out in code (instruments.js): no audio files. Some
// Scores also use recordings of real instruments (recordings.js), fetched when first
// chosen; until they arrive, the single instrument plays.
//
// What keeps it calm:
//   1. One five-note scale. Whatever overlaps is in tune.
//   2. Soft instruments, heard in a small hall.
//   3. No noises. A refused move is two low notes, not a buzz. (One exception, chosen by
//      Jack: the dice in Liar's Dice rattle. A game brings such a sound to noise() below.)
//
// Nothing here runs at import time, so game-rule modules stay testable in Node.

import { store } from './store.js';
import { haptics } from './haptics.js';
import { SCALE, INSTRUMENTS, DEFAULT_INSTRUMENT, HALL_SEND, BOWL_ATTACK, BOWL_RELEASE, BOWL_STEP, hallImpulse } from './instruments.js';

export { INSTRUMENTS };
import { scoreRig, warmScore } from './scoresound.js';
import { LOUD, LEAD_LOUD } from './voices.js';
import { rec, wind, VIOLIN, FIDDLE } from '../scores/shared.js';
import { SCORES } from '../scores/index.js';
import { scoreFor, keyFor, SUGGESTED } from '../scores/suggested.js';
import { hiddenIn } from '../scores/fits.js';
import * as W from './water.js';
import { banksOf, load, ready, keep, stockUp, index as recordingsList } from './recordings.js';
export { SCORES };

// With a Score chosen, what a game reports becomes a part in the music (core/score.js).
// Menu taps make no sound then: only play does.
const ROLE = { card: 'place', slide: 'place', dig: 'place', chain: 'place', pair: 'place', single: 'place', match: 'place', lay: 'place', land: 'place', home: 'home', clear: 'home',
  merge: 'home', rows: 'home', level: 'home', draw: 'stock', gather: 'stock', hand: 'stock', pass: 'flip', flip: 'flip', turn: 'flip', flow: 'flip', jump: 'place', flag: 'flip', unflag: 'flip', select: 'flip', invalid: 'invalid',
  undo: 'undo', deal: 'deal', win: 'win', over: 'over', boom: 'over', roll: 'place', knock: 'flip', drop: 'invalid', mark: 'place', reply: 'stock', shoot: 'place', lower: 'stock',
  stick: 'flip', gate: 'flip', gatemiss: 'invalid', skijump: 'flip', zone: 'home', glow: 'home', spill: 'invalid', brush: 'flip', carve: 'place', close: 'home', milepost: 'home', stud: 'place', ring: 'home', bump: 'flip', domino: 'place', step: 'place', chess: 'place',
  stone: 'place', reversi: 'place', move: 'place', bear: 'home', dice: 'flip', digit: 'place', pencil: 'flip', stitch: 'place', tack: 'flip', trick: 'place', take: 'stock',
  bumper: 'place', sling: 'flip', target: 'place', bank: 'home', climb: 'home', loop: 'home', lane: 'place', lanes: 'home', chime: 'place', chimes: 'home', hole: 'home', holeout: 'flip', moonshot: 'place', fullmoon: 'home', twinkle: 'flip', constellation: 'home', chart: 'home',
  plunge: 'stock', saved: 'flip', tilt: 'invalid', drain: 'invalid', paddle: 'flip', miss: 'invalid',
  stride: 'flip', key: 'home', door: 'home', locked: 'invalid', lever: 'flip', stairs: 'home',
  grow: 'place', set: 'flip', fence: 'home', crack: 'invalid', cleared: 'home', board: 'stock', bounce: 'flip' };
// Heard only in a Score: with a single instrument these make no sound (Walls' balls, Jack 2026-12-13),
// though they still count as play, so the music doesn't rest while they happen.
export const SCORE_ONLY = new Set(['bounce']);


// Each game has its own way into the music, beyond the plain roles above:
//   Golf      a run climbs: from its second card on, each card adds a bell a step higher
//   2048      every slide carries the tune; tiles joining add a bell, higher for a larger
//             tile; a new largest tile (16 and up) is a landmark, the Score's own bell figure
//   Mines     a wide area opening is a peal, a bell for about every five squares
//   FreeCell  a card set aside in a free cell moves the harmony, as turning the stock does
//   Pyramid   the move that clears a row of the pyramid rings the bells (seven in a game)
//   Mahjong   every pair is the tune; a pair of flowers or seasons adds a bell; the pair that
//             clears a whole layer away is a landmark (two or three in a game)
//   Tic-tac-toe  X and O answer each other: your marks are the tune (X's, between friends),
//             and each of the other side's moves the harmony on, as turning the stock does
//   Dominoes  every tile played is the tune; a double adds a bell; a play that scores (in the
//             fives game) rings higher for a larger score; the last tile of a hand is a landmark
//   Pipes     every piece laid is the tune; water entering a pipe is a soft ornament; water
//             through a crossing the second way rings a bell; the pipe that makes the
//             board's length is a landmark; a board cleared is a peal
//   Blocks    every shape set down is the tune; one that completes a row adds a bell, higher
//             for two rows; three or four rows at once are a peal; a new level is a landmark.
//             Turning a shape is a soft ornament
//   Labyrinth each new square of the way is the tune, so the music moves only as the marble
//             gets farther; a wall is a soft ornament; the cup is a peal
//   Escape    not a conductor game (Jack, 2026-12-13): a footstep is an ornament, not the tune
//             (its own Score, Lantern, walks it up and down the chord); a key and a door opening
//             are bells (Lantern's own figures); a switch is an ornament that says whether the
//             gates are now switched; the stairs are a peal, a note to a stair
//   Cat & Mouse  every step of the mouse is the tune; pushing three or more blocks adds a bell;
//             each cat caught is a landmark, climbing with each one
//   Sudoku    every digit placed is the tune; one that completes a row, column or box adds
//             a bell (higher for two or three at once); the ninth of a digit is a landmark.
//             Its own Score (Blue Glaze) does more: each digit its own note, a finished group
//             its nine digits in the group's shape, a clash damped. A pencil note is the quiet
//             touch only, unless a Score plays pencil notes (`pencil`), as Blue Glaze does
//   Sliding blocks  every slide is the tune; the red block moving adds a bell; the red block
//             getting nearer the gap than ever before on the level is a landmark
//   Nonograms  every stroke that fills squares is the tune (a drag is one note, not one a
//             square); a stroke that finishes rows or columns adds a bell, higher for more;
//             crossing squares off is a soft ornament; the picture's bloom is the win
//   Bubbles   every shot is the tune; a pop is a bell, higher for a bigger group; bubbles
//             dropping with it are a peal; the ceiling coming down moves the harmony
//   Slalom    not a conductor game (Jack, 2026-12-13): a gate made is a sound of the run on
//             its side, not the tune; a course's last gate is a landmark. How fast the skier is
//             going is reported too (sound.flow), and a Score's band can follow it
//   Powder    every new turn is the tune; a close pass by a tree or rock rings a bell;
//             every 250 meters down the hill is a landmark
//   Checkers  every move is the tune, whoever makes it; a jump adds a bell, higher for each
//             piece taken in a run; a new king is a landmark
//   Chess     every move is the tune; a capture adds a bell, higher for a bigger piece;
//             castling moves the harmony; check and a pawn made into a piece are landmarks
//   Go        every stone is the tune; a capture adds a bell, higher the more stones it takes
//   Reversi   every disc is the tune; turning five or more adds a bell, higher the more it
//             turns; taking a corner is a landmark
//   Orrery    every planet struck is the tune (no closer than a tenth of a second); a lit star
//             is a soft ornament; a moon target adds a bell, and all three down a landmark;
//             the ramp rings higher each time up; the orbit and a skill shot are a landmark;
//             a constellation drawn in is a peal, and a finished chart a long one; the
//             launch moves the harmony
//   Walls     not a conductor game (Jack, 2026-12-13): a wall is the tune, held while it grows
//             (`secs`, how long each end will take); an end that sets is an ornament; a part
//             fenced off is a bell, or a peal with a bell for about every four parts in a
//             hundred; a broken end is a refused move; a board cleared is a long peal, and the
//             next board moves the harmony. A ball off a wall is an ornament, not a touch
//             (Rose Window gives each ball its own note), heard only in a Score
//   Chimes    every bar broken is the tune, and its row rings a bell above it: the higher the
//             row, the higher the bell. The ball off the paddle is a soft ornament; a wall
//             cleared is a peal
const WAYS = {
  chime: o => ['place', { ...o, ring: o.row || 0, keep: true }],
  // Walls
  bounce: o => ['flip', { ...o, bounce: true, tapped: false }],
  crack: o => ['invalid', { ...o, tapped: false }],
  fence: o => ['home', o.n >= 4 ? { ...o, peal: Math.max(2, Math.min(7, Math.round(o.n / 4) + 1)) } : { ...o, rank: 1 + (o.n || 1) }],
  cleared: o => ['home', { ...o, cleared: true, peal: 8 }],
  // Escape (footsteps come from walking, not a touch: no touch sound before them)
  stride: o => ['flip', { ...o, stride: true, tapped: false }],
  key: o => ['home', { ...o, rank: 1 }],
  door: o => ['home', { ...o, door: true, rank: 4 }],
  lever: o => ['flip', { ...o, lever: o.open ? 1 : 0 }],
  stairs: o => ['home', { ...o, peal: 8 }],
  encore: o => ['home', { ...o, replay: true, peal: 8 }],
  extra: o => ['home', { ...o, rank: 5 }],
  stitch: o => ['place', o.lines ? { ...o, ring: Math.min(4, o.lines) } : o],
  rows: o => (o.n >= 3 ? ['home', { ...o, peal: o.n + 2 }] : ['place', { ...o, ring: o.n * 2 - 1 }]),
  level: o => ['home', { ...o, rank: o.level || 2 }],
//   Marble run  every stud rolled over is the tune; a wall or peg struck is a soft ornament;
//             a ring reached rings a bell, higher down the course; the last ring is a landmark
  ring: o => ['home', { ...o, rank: o.last ? 6 : Math.min(5, 1 + (o.i || 1)) }],
//   Backgammon  every checker moved is the tune; a hit adds a bell; each checker taken off
//             rings one bell, climbing; the dice are a soft ornament
  move: o => ['place', o.hit ? { ...o, ring: 2 } : o],
  bear: o => ['home', { ...o, rank: o.n }],
  chain: o => ['place', o.n >= 2 ? { ...o, ring: o.n - 2 } : o],
  merge: o => { const s = Math.log2(Math.max(4, ...(o.values || []))) - 2; return o.best ? ['home', { ...o, rank: s + 1 }] : ['place', { ...o, ring: s }]; },
  clear: o => ['home', o.n ? { ...o, peal: Math.max(2, Math.min(8, Math.round(o.n / 5))) } : o],
  card: o => [o.cell ? 'stock' : 'place', o],
  pair: o => (o.row ? ['home', { ...o, rank: o.row }] : ['place', o]),
  single: o => (o.row ? ['home', { ...o, rank: o.row }] : ['place', o]),
  // Slalom is not a conductor game (Jack, 2026-12-13): nothing the run reports is the tune. A gate
  // made is a sound of the run on its side (the last gate a landmark); a gate missed, a flag
  // brushed, a fall, a jump, a landing in the zone, slush skied smooth: each its own sound.
  gate: o => (o.last ? ['home', { ...o, last: true, rank: 6, tapped: false }] : ['flip', { ...o, gate: true, pan: (o.side || 0) * 0.7, tapped: false }]),
  gatemiss: o => ['invalid', { ...o, miss: true, tapped: false }],
  brush: o => ['flip', { ...o, brush: true, pan: (o.side || 0) * 0.8, tapped: false }],
  spill: o => ['invalid', { ...o, fall: true, tapped: false }],
  skijump: o => ['flip', { ...o, jump: true, tapped: false }],
  zone: o => ['home', { ...o, land: true, rank: 2, tapped: false }],
  glow: o => ['home', { ...o, glow: true, rank: 2, tapped: false }],
  flow: o => (o.long ? ['home', { ...o, rank: 6 }] : o.cross ? ['home', { ...o, rank: 3 }] : ['flip', o]),
  shift: o => (o.reach ? ['home', { ...o, rank: o.reach * 3 }] : ['place', o.red ? { ...o, ring: 1 } : o]),
  digit: o => (o.nine ? ['home', { ...o, rank: 6 }] : ['place', o.units ? { ...o, ring: o.units } : o]),
  pencil: o => ['flip', { ...o, pencil: true }],
  pop: o => ['home', o.drop ? { ...o, peal: Math.min(8, 1 + o.drop) } : { ...o, rank: Math.max(1, (o.n || 3) - 2) }],
  close: o => ['home', { ...o, rank: 2 }],
  milepost: o => ['home', { ...o, rank: 6 }],
  domino: o => (o.out ? ['home', { ...o, rank: 6 }] : o.scored ? ['home', { ...o, rank: Math.min(8, o.scored / 5) }] : ['place', o.double ? { ...o, ring: 2 } : o]),
  jump: o => ['place', { ...o, ring: Math.min(5, o.n || 1) }],
  crown: o => ['home', { ...o, rank: 6 }],
  chess: o => (o.promo ? ['home', { ...o, rank: 6 }] : o.check ? ['home', { ...o, rank: 3 }] : o.castle ? ['stock', o] : ['place', o.taken ? { ...o, ring: o.taken } : o]),
  stone: o => ['place', o.captured ? { ...o, ring: Math.min(5, o.captured) } : o],
  reversi: o => (o.corner ? ['home', { ...o, rank: 6 }] : ['place', o.n >= 5 ? { ...o, ring: Math.min(5, o.n - 4) } : o]),
  match: o => (o.layer ? ['home', { ...o, rank: o.layer * 2 }] : ['place', o.bell ? { ...o, ring: 2 } : o]),
  scurry: o => ['place', o],
  push: o => ['place', o.n >= 3 ? { ...o, ring: Math.min(4, o.n - 2) } : o],
  pen: o => ['home', { ...o, rank: 2 + (o.n || 1) * 2 }],
  target: o => ['place', { ...o, ring: 1 + (o.i || 0) }],
  bank: o => ['home', { ...o, rank: 5 }],
  lane: o => ['place', { ...o, ring: Math.min(3, o.n || 1) }],
  lanes: o => ['home', { ...o, peal: 5 }],
  chime: o => ['place', { ...o, ring: 1 + (o.i || 0) }],
  chimes: o => ['home', { ...o, peal: 4 }],
  hole: o => ['home', { ...o, rank: 3 }],
  holeout: o => ['flip', o],
  moonshot: o => ['place', { ...o, ring: 2 + Math.min(4, o.ph || 1) }],
  fullmoon: o => ['home', { ...o, peal: 6 }],
  climb: o => ['home', { ...o, rank: Math.min(8, 2 + (o.n || 1)) }],
  loop: o => ['home', { ...o, rank: 4 }],
  constellation: o => ['home', { ...o, peal: Math.min(8, 2 + (o.n || 1)) }],
  chart: o => ['home', { ...o, peal: 8 }],
//   Hearts    every card played is the tune, whoever plays it; the first heart of a hand adds a
//             bell; a trick taken moves the harmony on, and one with the queen of spades in it
//             rings low
  trick: o => ['place', o.heart ? { ...o, ring: 1 } : o],
  take: o => (o.queen ? ['home', { ...o, rank: 1 }] : ['stock', o]),
};
// What a game's report becomes in a Score: [the part it plays, its options].
export const way = (name, o = {}) => (WAYS[name] ? WAYS[name](o) : [ROLE[name], o]);
// A game's own Score may take what its game reports its own way (`way(name, o)` on the Score,
// returning [kind, o], or nothing for the usual way): Ivory hears every domino as a move.
export const wayFor = (S, name, o = {}) => (S && S.way && S.way(name, o)) || way(name, o);

const step = i => Math.max(0, Math.min(SCALE.length - 1, Math.round(i)));
export const pitch = i => SCALE[step(i)];
// Mahjong: the step of the scale a tile sounds on (its number up the scale; an honor tile low)
const tileStep = k => (k < 27 ? 2 + (k % 9) : k < 31 ? 0 : k < 34 ? 3 : 11);

// ---------- what each sound plays ----------

// Remembers where each wandering melody has got to.
function makeMemory(rnd = Math.random) {
  const at = {};
  return {
    // moves a step or two up or down the scale, staying between two steps
    walk(name, lo, hi) {
      let v = at[name];
      if (v == null) v = lo + Math.floor((hi - lo) / 2);
      else {
        const moves = [-2, -1, 1, 2].filter(m => v + m >= lo && v + m <= hi);
        v += moves[Math.floor(rnd() * moves.length)];
      }
      return (at[name] = v);
    },
    // takes the next of a short list, in turn
    turn(name, list) {
      const i = at[name] = ((at[name] == null ? -1 : at[name]) + 1) % list.length;
      return list[i];
    },
    // a little to the left or right
    side: width => (rnd() * 2 - 1) * width,
  };
}

// name -> the notes it plays. Each note is
//   [seconds after the start, step of the scale (0 to 12), strength, length in seconds, left (-1) to right (1)]
// Strength and length are as written for the piano; other instruments scale them.
export const SOUNDS = {
  // Cards
  card: (o, m) => [[0, m.walk('card', 3, 7), 0.42, 2.4, m.side(0.15)]],
  // A card going home: one step up the scale for each rank, ace to king.
  home: o => { const r = step((o.rank || 1) - 1); return [[0, r, 0.48, 2.8, -0.3 + r * 0.05]]; },
  // (Dominoes says who drew: the other side lower and to the left)
  draw: (o, m) => (o.who == null ? [[0, m.turn('draw', [0, 1]), 0.26, 2.0, -0.3]] : [[0, o.who ? 0 : 4, 0.2, 1.8, o.who ? -0.4 : 0.2]]),
  flip: () => [[0, 5, 0.24, 1.6, 0.25], [0.07, 7, 0.26, 1.8, 0.25]],
  deal: () => [2, 5, 7, 9].map((i, k) => [k * 0.085, i, 0.34, 2.6, -0.3 + k * 0.2]),
  gather: () => [[0, 5, 0.26, 2.0, 0.2], [0.09, 2, 0.28, 2.2, -0.2]],
  // "Not that": a soft falling pair.
  invalid: () => [[0, 1, 0.3, 1.3, 0], [0.15, 0, 0.3, 1.5, 0]],
  // A step back down.
  // Sudoku tells which digit an undo takes out: its own note, then the step below, softly.
  undo: o => (o && o.d ? [[0, o.d + 1, 0.2, 1.2, (o.pan || 0) * 0.4], [0.08, o.d, 0.2, 1.6, (o.pan || 0) * 0.4]] : [[0, 4, 0.24, 1.6, 0.2], [0.08, 3, 0.24, 1.8, 0.2]]),
  select: o => (o.kind == null ? [[0, 5, 0.24, 1.4, 0]] : [[0, tileStep(o.kind), 0.2, 1.6, (o.pan || 0) * 0.4]]),
  pair: () => [[0, 5, 0.36, 2.2, -0.15], [0.09, 8, 0.38, 2.4, 0.15]],
  single: () => [[0, 7, 0.42, 2.4, 0]],
  // A run of plays without turning the stock: each one a step higher.
  chain: o => [[0, step((o.n || 1) + 1), 0.42, 2.4, 0]],
  // Slalom's medal moment (o.ceremony): a climb as the medal falls, the chord as it lands, more
  // notes for a better medal, then a rising note for each goal won, in time with the card.
  win: o => (o && o.ceremony ? (() => {
    const A = o.at || { medal: 0.36, chips: 1.5, gap: 0.3 }, m = o.medal || 0, out = [];
    if (m || o.best) {
      [2, 4, 5].forEach((i, k) => out.push([k * A.medal / 3, i, 0.26, 1.2, -0.2 + 0.2 * k]));
      [5, 7, 9].slice(0, 1 + Math.min(2, m)).concat(m >= 3 ? [12] : []).forEach(i => out.push([A.medal, i, 0.36, 4.5, 0]));
      if (m >= 2) [9, 10, 12].forEach((i, k) => out.push([A.medal + 0.7 + k * 0.17, i, (o.graded ? 0.3 + 0.03 * m : 0.38), 3, -0.2 + 0.2 * k]));
      if (m >= 4) [14, 12, 10, 9, 12].forEach((i, k) => out.push([A.medal + 1.3 + k * 0.1, i, 0.22, 2.5, 0.3 - 0.15 * k]));
      // the graded ladder (round 2): gold answers itself an octave up; Diamond adds a slow climb
      // through two octaves, a held top and glints over it
      if (o.graded && m >= 3) [12, 14, 16].forEach((i, k) => out.push([A.medal + 1.4 + k * 0.17, i, 0.3, 3, 0.2 * k - 0.2]));
      if (o.graded && m >= 4) {
        [0, 2, 4, 7, 9, 11, 14].forEach((i, k) => out.push([A.medal + 2.3 + k * 0.09, i, 0.16 + 0.015 * k, 3.5, -0.4 + 0.13 * k]));
        [[3.2, 16], [3.7, 18], [4.3, 16], [5.0, 14]].forEach(([d, i]) => out.push([A.medal + d, i, 0.2, 3, 0.3]));
      }
    }
    for (let i = 0; i < (o.goals || 0); i++) out.push([A.chips + A.gap * i, 7 + i, 0.34, 2.2, -0.3 + 0.2 * i]);
    return out;
  })() : [
    ...[2, 5, 7, 9, 10, 12].map((i, k) => [k * 0.19, i, 0.42, 4.2, -0.3 + k * 0.12]),
    ...[2, 5, 7, 9].map(i => [1.6, i, 0.3, 6, 0]),
  ]),
  // No moves left: down a fifth, to rest on the home note.
  over: () => [[0, 5, 0.3, 2.6, 0.1], [0.28, 2, 0.3, 3.4, -0.1]],

  // Mines (2026-12-13, as in its Score, Walnut): a dig's note is the number it uncovers, a blank
  // or 1 low and settled, higher and tenser for more; heard from where it is on the board (o.pan).
  // Ground opening rolls up, more notes for a wider area, from where it began. A flag is one short
  // low note; taking it back, a softer one.
  dig: (o, m) => (o.num == null ? [[0, m.walk('dig', 1, 4), 0.3, 1.8, m.side(0.15)]] : [[0, Math.min(9, 2 + Math.max(0, o.num - 1) + (o.num >= 4 ? 1 : 0)), 0.3 + 0.015 * o.num, 1.8, (o.pan || 0) * 0.4]]),
  clear: o => { const k = Math.max(4, Math.min(9, 3 + Math.round((o.n || 6) / 8))), p = (o.pan || 0) * 0.4; return Array.from({ length: k }, (_, i) => [i * 0.06, 2 + i, 0.22 + 0.01 * i, 2.2, Math.max(-1, Math.min(1, p - 0.2 + i * 0.05))]); },
  flag: o => [[0, 1, 0.26, 1, (o.pan || 0) * 0.4]],
  unflag: o => [[0, 0, 0.18, 1, (o.pan || 0) * 0.4]],
  // A mine: three low notes falling. No bang.
  boom: () => [[0, 3, 0.36, 3, 0], [0.16, 1, 0.34, 3, 0], [0.32, 0, 0.34, 3.4, 0]],

  // 2048
  slide: (o, m) => [[0, m.turn('slide', [0, 2, 1, 2]), 0.24, 1.6, 0]],
  // values: the tiles made by this move, e.g. [8, 64]. Bigger tiles are higher notes.
  merge: o => (o.values || []).slice(0, 4).map((n, k) => [k * 0.05, step(Math.log2(n)), 0.36, 2.4, -0.15 + k * 0.1]),

  // Mahjong: a pair taken, two notes a little apart; the pair that clears a layer reaches higher.
  // Mahjong (2026-12-13, as in its Score, Pavilion): the first tile picked asks with its own note,
  // softly (select); its mate answers on the same note, fuller, with the note an octave under it.
  // The 1 to 9 of a suit climb the scale, winds and dragons are low open fifths, flowers and
  // seasons ring high. The pair that clears a layer adds a note reaching up. Heard from where it is.
  match: (o, m) => {
    if (o.kind == null) { const a = m.walk('match', 2, 6), up = o.layer ? 5 : 3; return [[0, a, 0.36, 2.2, -0.15], [0.09, step(a + up), 0.38, 2.4, 0.15]]; }
    const s = tileStep(o.kind), p = (o.pan || 0) * 0.4, out = [[0, s, 0.34, 2.4, p], [0.1, s >= 5 ? s - 5 : s + 3, 0.2, 2.2, p]];
    if (o.kind >= 34) out.push([0.2, 12, 0.24, 2.4, p + 0.1]);
    if (o.layer) out.push([0.25, step(s + 3), 0.3, 2.6, p]);
    return out;
  },

  // Dominoes (2026-12-13, as in its Score, Ivory): the spots are notes, blank low to six high. A
  // tile plays the number it joins on, softly, then the number it leaves open; the other side
  // (o.who 1) a register lower and to the left, so a hand is a conversation. A double is its note
  // and its octave; the last tile of a hand runs up after it. A pass: two soft notes falling. The
  // hand's end: a short cadence, rising and warm if you won it, falling if not, hanging if blocked.
  domino: o => {
    const base = o.who ? 0 : 4, pan = (o.who ? -0.4 : 0.2) + (o.pan || 0) * 0.15, a = base + (o.a ?? 3), b = base + (o.b ?? 3), gap = 0.2;
    if (o.double) return [[0, a, 0.34, 2.2, pan], [0.02, a + 5 <= 12 ? a + 5 : a - 5, 0.26, 2.2, pan]];
    const notes = [[0, a, o.first ? 0.3 : 0.2, o.first ? 2 : 1.4, pan], [gap, b, o.first ? 0.3 : 0.36, 2.2, pan]];
    if (o.out) notes.push(...[0, 2, 4, 5].map((i, k) => [0.7 + k * 0.08, step(b + i), 0.22 + 0.01 * k, 2.4, pan - 0.1 + 0.1 * k]));
    return notes;
  },
  pass: o => { const base = o.who ? 0 : 4, pan = o.who ? -0.4 : 0.2; return [[0, base + 3, 0.2, 1.4, pan], [0.35, base + 2, 0.16, 1.8, pan]]; },
  hand: o => (o.blocked ? [[0.5, 3, 0.22, 3, -0.2], [0.62, 6, 0.22, 3, 0], [0.74, 7, 0.22, 3.4, 0.2]]
    : o.won ? [0, 2, 4, 5, 7, 10].map((i, k) => [0.5 + k * 0.08, i, 0.26 + 0.01 * k, 3.2, -0.3 + k * 0.1])
      : [[0.5, 7, 0.2, 2.4, 0.1], [0.6, 5, 0.2, 2.4, 0], [0.7, 4, 0.2, 2.6, -0.1], [0.8, 1, 0.2, 3, -0.2]]),

  // Pipes: a piece laid; water entering a pipe, quietly; through a crossing the second
  // way, or the pipe that makes the board's length, a brighter note.
  lay: (o, m) => [[0, m.walk('lay', 2, 7), 0.34, 2.0, m.side(0.15)]],
  flow: (o, m) => (o.long ? [[0, 7, 0.4, 2.6, -0.1], [0.08, 9, 0.4, 2.8, 0.1]] : o.cross ? [[0, 6, 0.36, 2.4, 0]] : [[0, m.turn('flow', [0, 1]), 0.14, 1.2, 0]]),
  // Sliding blocks: a block slid, a low woody note; the red block answers a little higher.
  // Sudoku (2026-12-13, as in its Score, Blue Glaze): each digit its own note, 1 lowest, 9
  // highest, heard from its column; a clash is the same note, short and soft; a finished row runs
  // up its nine notes, a column runs down, a box is three strums; the ninth of a digit rings with
  // a note above it. A pencil note is the digit's note, faint and high.
  digit: (o, m) => {
    if (!o.d) { const a = m.walk('digit', 2, 6); return o.nine || o.units ? [[0, a, 0.34, 2, -0.1], [0.08, step(a + (o.nine ? 5 : 2 + o.units)), 0.36, 2.4, 0.1]] : [[0, a, 0.32, 1.8, m.side(0.15)]]; }
    const a = o.d + 1, p = (o.pan || 0) * 0.4;
    if (o.clash) return [[0, a, 0.2, 0.3, p]];
    const out = [[0, a, 0.32, 1.8, p]];
    if (o.nine) out.push([0.08, step(a + 3), 0.3, 2.6, -p]);
    const k = (o.kinds || [])[0], g = 0.06;
    if (k === 'row') for (let j = 0; j < 9; j++) out.push([0.14 + j * g, j + 2, 0.18 + 0.008 * j, 1.6, -0.4 + j * 0.1]);
    else if (k === 'col') for (let j = 0; j < 9; j++) out.push([0.14 + j * g, 10 - j, 0.18 + 0.008 * j, 1.6, p]);
    else if (k === 'box') for (let s = 0; s < 3; s++) for (let j = 0; j < 3; j++) out.push([0.14 + s * 0.2 + j * 0.022, 2 + 3 * s + j, 0.17 + 0.02 * s, 1.8, p]);
    return out;
  },
  pencil: o => (o.on === false ? [] : [[0, step((o.d || 5) + 3), 0.12, 1, (o.pan || 0) * 0.4]]),
  // Nonograms: a stroke of stitches, a soft plucked note; one that finishes lines adds a
  // note above for each; crossing squares off, barely there.
  stitch: (o, m) => { const a = m.walk('stitch', 2, 7); return [[0, a, 0.3, 1.8, m.side(0.15)], ...Array.from({ length: Math.min(3, o.lines || 0) }, (_, k) => [0.07 * (k + 1), step(a + 2 + 2 * k), 0.3, 2.2, -0.1 + 0.1 * k])]; },
  tack: () => [[0, 8, 0.12, 1, 0]],
  shift: (o, m) => { const a = m.walk('shift', 1, 5); return o.reach || o.red ? [[0, a, 0.34, 1.8, -0.1], [0.08, step(a + (o.reach ? 4 : 2)), 0.34, 2.2, 0.1]] : [[0, a, 0.32, 1.7, m.side(0.15)]]; },

  // Blocks: a shape set down; rows cleared, a rising figure with a note more for each row;
  // a new level; a shape turned, barely there.
  land: (o, m) => [[0, m.walk('land', 1, 5), 0.3, 1.8, m.side(0.15)]],
  rows: o => [4, 6, 7, 9, 11].slice(0, Math.min(5, (o.n || 1) + 1)).map((i, k) => [k * 0.06, i, 0.36, 2.4, -0.2 + k * 0.1]),
  level: () => [5, 7, 9, 12].map((i, k) => [k * 0.09, i, 0.38, 3, -0.15 + k * 0.1]),
  turn: () => [[0, 8, 0.12, 1, 0]],
  // Escape (2026-12-13, as in its Score, Lantern): a footstep walks up and down the scale, softly,
  // heard from where the walker is; a key is two notes rising, higher for each key in hand; a door
  // opening rolls up; a door without its key is two soft low notes; a switch sweeps up when the
  // gates are switched and down when they go back; the stairs climb, a note to a stair.
  stride: (o, m) => [[0, m.turn('stride', [2, 3, 4, 5, 6, 5, 4, 3]), 0.13, 1.2, (o.pan || 0) * 0.4]],
  key: o => { const k = Math.max(0, Math.min(3, (o.n || 1) - 1)), p = (o.pan || 0) * 0.4; return [[0, 5 + k, 0.3, 2, p], [0.13, 8 + k, 0.32, 2.4, p]]; },
  door: o => [2, 4, 5, 7, 9].map((i, k) => [k * 0.06, i, 0.24 + 0.01 * k, 2.2, (o.pan || 0) * 0.4 - 0.1 + k * 0.05]),
  locked: () => [[0, 1, 0.26, 1.2, 0], [0.16, 0, 0.26, 1.4, 0]],
  lever: o => (o.open ? [3, 4, 5, 6] : [6, 5, 4, 3]).map((i, k) => [k * 0.05, i, 0.22, 1.4, (o.pan || 0) * 0.4]),
  stairs: () => [0, 1, 2, 3, 4, 5, 6, 7].map((i, k) => [k * 0.1, i, 0.24 + 0.012 * k, k === 7 ? 3 : 1.6, -0.2 + k * 0.05]),
  // Walls (2026-12-13, as in its Score, Rose Window): a wall is a held note, as long as the wall
  // takes to grow, and a second a fifth up joins as it nears the far side; an end that sets is a
  // high soft note; a part fenced off climbs, a note for about every four parts in a hundred; a
  // broken end lets the wall's note go (LETS_GO) with one soft low note; a board cleared climbs
  // the chord; the next board is two notes. The balls are silent with a single instrument.
  grow: (o, m) => {
    const s = o.secs || [0.8, 0.8], far = Math.max(...s), near = Math.min(...s), a = m.walk('grow', 3, 7), p = (o.pan || 0) * 0.4;
    const len = v => Math.max(1, Math.min(6, v));
    return [[0, a, 0.3, len(far + 0.6), p], ...(far > 0.45 ? [[Math.min(2, Math.max(0.25, Math.min(near, far * 0.55))), step(a + 4), 0.22, len(far * 0.6 + 0.5), p]] : [])];
  },
  set: o => [[0, 9, 0.18, 1.4, (o.pan || 0) * 0.4]],
  fence: o => { const k = (o.n || 1) >= 4 ? Math.max(2, Math.min(7, Math.round(o.n / 4) + 1)) : 1, p = (o.pan || 0) * 0.4; return Array.from({ length: k }, (_, j) => [j * 0.1, step(4 + j), 0.24 + 0.01 * j, j === k - 1 ? 2.6 : 2, p]); },
  crack: o => [[0, 0, 0.22, 2, (o.pan || 0) * 0.4]],
  cleared: () => [4, 6, 7, 9, 11, 12].map((i, k) => [k * 0.12, i, 0.26 + 0.01 * k, k === 5 ? 3 : 2.2, -0.2 + k * 0.08]),
  board: () => [[0, 2, 0.22, 2.4, -0.1], [0.12, 6, 0.2, 2.4, 0.1]],
  // Labyrinth: each new square of the way is a step of the tune; a wall is a low soft
  // note, louder for a harder knock; a hole is two notes falling.
  roll: (o, m) => [[0, m.walk('roll', 2, 8), 0.3, 1.8, m.side(0.15)]],
  knock: o => [[0, 1, 0.12 + 0.2 * Math.min(1, o.hard || 0.5), 1, 0]],
  drop: () => [[0, 3, 0.32, 2.4, 0], [0.14, 1, 0.3, 2.6, 0]],
  // Tic-tac-toe: your mark, then the other side's a little lower, like a question and its answer.
  mark: (o, m) => [[0, m.walk('mark', 5, 9), 0.4, 2.2, -0.15]],
  reply: (o, m) => [[0, m.walk('reply', 0, 4), 0.36, 2.4, 0.15]],
  // Cat & Mouse: a step, a push (a longer row sounds lower and fuller), a cat caught (higher
  // for each one).
  scurry: (o, m) => [[0, m.walk('scurry', 3, 7), 0.3, 1.8, m.side(0.15)]],
  push: (o, m) => { const a = m.walk('scurry', 3, 7); return [[0, a, 0.34, 2.0, -0.1], [0.06, step(a - Math.min(3, o.n || 1)), 0.3, 2.2, 0.1]]; },
  pen: o => { const r = step(5 + (o.n || 1) * 2); return [[0, r - 2 < 0 ? 0 : step(r - 2), 0.36, 2.6, -0.15], [0.1, r, 0.42, 3.0, 0.15]]; },

  // Bubbles: a shot; a bubble that stays where it lands; a group popping, a note for each
  // bubble up to five, and one higher if others drop with it; the ceiling coming down.
  shoot: (o, m) => [[0, m.walk('shoot', 2, 6), 0.3, 1.8, m.side(0.15)]],
  stick: () => [[0, 1, 0.18, 1.2, 0]],
  pop: o => [
    ...Array.from({ length: Math.max(3, Math.min(5, o.n || 3)) }, (x, k) => [k * 0.05, step(4 + k), 0.32, 2.0, -0.2 + k * 0.1]),
    ...(o.drop ? [[0.32, step(9 + Math.min(3, o.drop)), 0.34, 2.6, 0]] : []),
  ],
  lower: () => [[0, 2, 0.3, 2.2, 0], [0.14, 0, 0.3, 2.6, 0]],

  // Chimes: a glass bar broken, higher for a higher row; the ball off the paddle, barely
  // there; a ball lost, two low notes.
  chime: o => [[0, step(3 + (o.row || 0)), 0.34, 2.2, -0.3 + (o.row || 0) * 0.1]],
  paddle: () => [[0, 1, 0.12, 1, 0]],
  miss: () => [[0, 2, 0.28, 1.4, 0], [0.13, 0, 0.28, 1.8, 0]],
  // A wall cleared: the rows you broke, played back in order (the last ten), quickly.
  encore: o => { const r = (o.rows && o.rows.length ? o.rows : [0, 2, 4, 6]).slice(-10); return r.map((h, k) => [k * 0.11, step(3 + h), 0.3, 2.2, -0.3 + (h || 0) * 0.1]); },
  // An extra caught: two notes rising.
  extra: () => [[0, 5, 0.32, 1.8, -0.1], [0.09, 9, 0.34, 2.2, 0.1]],

  // Slalom (Jack's answers, 2026-12-13, the same ideas as its own Score, Crisp): a gate made is a
  // note on its side of the slope that swings, a left gate a step below the middle, a right gate a
  // step above, wider as a clean row grows; every fifth in a row, and a course's last gate, reach
  // higher. A gate missed: one soft low note. A fall: two notes falling.
  gate: o => {
    const span = 1 + Math.min(2, Math.floor((o.streak || 0) / 5)), k = ((o.streak || 1) - 1) % span, p = (o.side || 0) * 0.4;
    const a = (o.side || 1) < 0 ? 4 - k : 6 + k;
    return o.last || (o.streak && o.streak % 5 === 0) ? [[0, a, 0.34, 2.0, p], [0.08, step(a + 4), 0.36, 2.4, p]] : [[0, a, 0.34, 2.0, p]];
  },
  spill: () => [[0, 2, 0.3, 1.4, 0], [0.11, 0, 0.3, 1.8, 0]],
  gatemiss: () => [[0, 0, 0.24, 1.3, 0]],
  // Off a jump: two quick notes going up. (Was 'jump' through 0.44.1, which Checkers' jump
  // overwrote, then 'ramp' until 2026-12-13.)
  skijump: () => [[0, 5, 0.26, 1.4, 0], [0.07, 9, 0.28, 1.8, 0]],
  zone: () => [[0, 7, 0.38, 2.6, -0.1], [0.09, 10, 0.38, 2.8, 0.1]],
  glow: () => [[0, 7, 0.3, 2.6, -0.1], [0.09, 10, 0.3, 2.8, 0.1]],
  // A flag's pole brushed aside: a knock, one soft, low note from its side of the slope.
  brush: o => [[0, 1, 0.14, 1, (o.side || 0) * 0.4]],

  // Powder: a new turn, heard on the side it goes to; a close pass, one bright note;
  // a landmark down the hill, two.
  carve: (o, m) => [[0, m.walk('carve', 2, 7), 0.3, 1.9, (o.dir || 0) * 0.3]],
  close: o => [[0, 9, 0.3, 2.2, (o.dir || 0) * 0.4]],
  milepost: () => [[0, 7, 0.38, 2.6, -0.1], [0.09, 10, 0.38, 2.8, 0.1]],

  // Marble run: a stud rolled over; a ring reached, two notes rising; a knock on a rail
  // or a peg, low and short.
  stud: (o, m) => [[0, m.walk('stud', 2, 7), 0.3, 1.8, m.side(0.15)]],
  ring: o => [[0, step(4 + (o.i || 1)), 0.36, 2.4, -0.1], [0.09, step(6 + (o.i || 1)), 0.38, 2.6, 0.1]],
  bump: o => [[0, o.hard ? 1 : 0, o.hard ? 0.2 : 0.13, 1.0, 0]],

  // Orrery: a planet struck walks the tune, left to right as the planets stand; a slingshot
  // is low and soft; a moon target a bright note; three moons down, a planet's ramp, the
  // orbit, climb in two or three notes; a star lit, the faintest high note; a constellation
  // drawn in, a rising run; the launch, two low notes; a drain, two falling.
  bumper: (o, m) => [[0, m.walk('bumper', 3, 9), 0.3, 1.8, ((o.i || 0) - 1) * 0.3]],
  sling: () => [[0, 1, 0.14, 1.0, 0]],
  target: o => [[0, step(7 + (o.i || 0)), 0.3, 1.6, 0.3]],
  bank: () => [[0, 7, 0.34, 2.2, 0.2], [0.08, 9, 0.34, 2.4, 0.2], [0.16, 12, 0.36, 2.8, 0.2]],
  // a window lit: one voice of a chord, the next voice up for each window lit so far; all
  // three, the chord rung together and its octave after
  lane: o => [[0, [5, 7, 9][Math.min(2, (o.n || 1) - 1)], 0.3, 2.6, ((o.i || 0) - 1) * 0.35]],
  lanes: () => [[0, 5, 0.3, 3.2, -0.35], [0.03, 7, 0.3, 3.2, 0], [0.06, 9, 0.3, 3.2, 0.35], [0.2, 12, 0.34, 3.6, 0]],
  chime: o => [[0, [4, 6, 8][Math.min(2, o.i || 0)], 0.32, 3.4, ((o.i || 0) - 1) * 0.4]],
  chimes: () => [[0, 4, 0.3, 3.6, -0.4], [0.05, 6, 0.3, 3.6, 0], [0.1, 8, 0.3, 3.6, 0.4], [0.3, 11, 0.34, 4, 0]],
  hole: () => [[0, 7, 0.3, 1.2, 0.2], [0.12, 4, 0.3, 1.4, 0.1], [0.26, 0, 0.32, 2.6, 0]],
  holeout: o => [[0, 4, 0.26, 1, o.way === 'left' ? -0.4 : 0.4], [0.08, 9, 0.28, 1.6, o.way === 'left' ? -0.5 : 0.5]],
  // a moonshot: a bright high bell, a step higher for each phase it has waxed; full, a run up
  moonshot: o => [[0, 7 + Math.min(4, o.ph || 1), 0.3, 2.4, 0.2]],
  fullmoon: () => [[0, 7, 0.28, 2.4, -0.3], [0.07, 9, 0.28, 2.6, 0], [0.14, 10, 0.3, 2.8, 0.3], [0.3, 12, 0.34, 4, 0]],
  climb: o => [[0, step(3 + Math.min(4, o.n || 1)), 0.32, 2.0, -0.2], [0.09, step(6 + Math.min(4, o.n || 1)), 0.34, 2.4, 0.2]],
  loop: () => [[0, 5, 0.3, 1.8, -0.3], [0.1, 9, 0.32, 2.2, 0.3]],
  twinkle: (o, m) => [[0, m.walk('twinkle', 9, 12), 0.12, 1.4, m.side(0.3)]],
  constellation: o => [5, 7, 9, 12].map((i, k) => [k * 0.07, i, 0.32, 2.6, -0.2 + k * 0.13]),
  chart: () => [2, 5, 7, 9, 12].map((i, k) => [k * 0.12, i, 0.36, 3.4, -0.3 + k * 0.15]),
  plunge: o => [[0, 1, 0.2 + 0.12 * (o.p || 0.5), 1.4, 0.4], [0.07, 4, 0.22, 1.6, 0.4]],
  saved: () => [[0, 5, 0.26, 1.6, 0], [0.08, 7, 0.26, 1.8, 0]],
  tilt: () => [[0, 1, 0.3, 1.6, 0], [0.12, 0, 0.3, 2.0, 0]],
  drain: () => [[0, 4, 0.28, 2.0, 0], [0.16, 1, 0.28, 2.6, 0]],

  // Checkers: a piece moved; a jump, a step higher for each piece taken in a run; a king made.
  step: (o, m) => [[0, m.walk('step', 2, 6), 0.34, 2.0, m.side(0.15)]],
  jump: o => [[0, step(3 + (o.n || 1)), 0.36, 2.2, -0.1], [0.08, step(5 + (o.n || 1)), 0.36, 2.4, 0.1]],
  crown: () => [[0, 5, 0.36, 2.6, -0.15], [0.1, 7, 0.36, 2.8, 0], [0.2, 9, 0.38, 3.2, 0.15]],

  // Chess: a move; a capture adds a second note, higher for a bigger piece; check is a
  // brighter pair.
  chess: (o, m) => {
    const a = m.walk('chess', 2, 6);
    if (o.check || o.promo) return [[0, a, 0.36, 2.2, -0.1], [0.1, step(a + 4), 0.4, 2.6, 0.1]];
    return o.taken ? [[0, a, 0.36, 2.2, -0.15], [0.08, step(a + 1 + Math.min(4, o.taken)), 0.32, 2.2, 0.15]] : [[0, a, 0.34, 2.0, m.side(0.15)]];
  },

  // Go: a stone played; a capture adds a higher note.
  stone: (o, m) => { const a = m.walk('stone', 1, 6); return o.captured ? [[0, a, 0.34, 2.0, -0.12], [0.1, step(a + 4), 0.38, 2.4, 0.12]] : [[0, a, 0.34, 2.0, m.side(0.15)]]; },
  // Reversi: a disc placed walks the tune; one that turns many adds a note above it, and a
  // corner is a brighter pair.
  reversi: (o, m) => {
    const a = m.walk('reversi', 2, 6);
    if (o.corner) return [[0, a, 0.36, 2.2, -0.1], [0.1, step(a + 4), 0.4, 2.6, 0.1]];
    return o.n >= 5 ? [[0, a, 0.34, 2.0, -0.12], [0.09, step(a + 2 + Math.min(3, o.n - 5)), 0.3, 2.2, 0.12]] : [[0, a, 0.34, 2.0, m.side(0.15)]];
  },
  // Backgammon: a checker moved walks the tune (a hit adds a note above it); each checker
  // taken off is a step higher; the dice are two quick, quiet notes.
  move: (o, m) => { const a = m.walk('move', 2, 7); return o.hit ? [[0, a, 0.36, 2.0, m.side(0.15)], [0.08, step(a + 4), 0.4, 2.4, 0]] : [[0, a, 0.34, 2.0, m.side(0.15)]]; },
  bear: o => { const r = step(((o.n || 1) - 1) % 8 + 2); return [[0, r, 0.42, 2.6, -0.2 + r * 0.04]]; },
  dice: () => [[0, 4, 0.14, 1.0, -0.2], [0.06, 6, 0.14, 1.0, 0.2]],

  // Hearts: a card laid on the trick; the trick swept up (lower, with the queen in it).
  trick: (o, m) => [[0, m.walk('trick', 3, 7), 0.34, 2.0, m.side(0.15)]],
  take: o => (o.queen ? [[0, 2, 0.3, 2.6, 0], [0.12, 0, 0.32, 3.2, 0]] : [[0, 5, 0.22, 1.6, 0.2], [0.07, 4, 0.2, 1.6, -0.2]]),

  // Menus and buttons
  tap: () => [[0, 5, 0.16, 1.0, 0]],
};

// The sounds by plain name, for the "listen to each sound" list.
export const CATALOG = [
  ['Card placed', 'card'],
  ['Card to a foundation, ace to king', 'home', 'ranks'],
  ['Stock turned', 'draw'],
  ['Card turned over', 'flip'],
  ['New deal', 'deal'],
  ['Stock turned back over', 'gather'],
  ['Move not allowed', 'invalid'],
  ['Undo', 'undo'],
  ['Card picked, or hint shown', 'select'],
  ['Pyramid: pair removed', 'pair'],
  ['Pyramid: king removed', 'single'],
  ['Golf: a run of cards', 'chain', 'run'],
  ['Game won', 'win'],
  ['No moves left', 'over'],
  ['Mines: dig', 'dig'],
  ['Mines: an area opens', 'clear'],
  ['Mines: flag', 'flag'],
  ['Mines: flag removed', 'unflag'],
  ['Mines: hit a mine', 'boom'],
  ['2048: tiles slide', 'slide'],
  ['2048: tiles join', 'merge', 'joins'],
  ['Mahjong: pair removed', 'match'],
  ['Pipes: piece laid', 'lay'],
  ['Dominoes: tile played', 'domino'],
  ['Dominoes: a player passes', 'pass'],
  ['Dominoes: a hand ends', 'hand'],
  ['Pipes: water fills a pipe', 'flow'],
  ['Blocks: shape set down', 'land'],
  ['Blocks: rows cleared', 'rows'],
  ['Blocks: new level', 'level'],
  ['Blocks: shape turned', 'turn'],
  ['Escape: footstep', 'stride'],
  ['Escape: key picked up', 'key'],
  ['Escape: door opens', 'door'],
  ['Escape: door without its key', 'locked'],
  ['Escape: switch', 'lever'],
  ['Escape: the stairs', 'stairs'],
  ['Walls: a wall grows', 'grow'],
  ['Walls: an end reaches the side', 'set'],
  ['Walls: a part fenced off, more for a larger part', 'fence'],
  ['Walls: a ball breaks the wall', 'crack'],
  ['Walls: board cleared', 'cleared'],
  ['Walls: the next board', 'board'],
  ['Labyrinth: farther along the way', 'roll'],
  ['Labyrinth: marble meets a wall', 'knock'],
  ['Labyrinth: marble drops into a hole', 'drop'],
  ['Tic-tac-toe: your mark', 'mark'],
  ['Tic-tac-toe: the other side’s mark', 'reply'],
  ['Cat & Mouse: a step', 'scurry'],
  ['Cat & Mouse: blocks pushed', 'push'],
  ['Cat & Mouse: a cat caught', 'pen'],
  ['Sliding blocks: block slid', 'shift'],
  ['Sudoku: digit placed', 'digit'],
  ['Sudoku: pencil note', 'pencil'],
  ['Nonograms: squares stitched', 'stitch'],
  ['Nonograms: squares crossed off', 'tack'],
  ['Bubbles: shot', 'shoot'],
  ['Bubbles: bubble stays', 'stick'],
  ['Bubbles: group pops', 'pop'],
  ['Bubbles: ceiling comes down', 'lower'],
  ['Chimes: a bar broken, higher for a higher row', 'chime'],
  ['Chimes: ball off the paddle', 'paddle'],
  ['Chimes: ball lost', 'miss'],
  ['Chimes: a wall cleared, your notes played back', 'encore'],
  ['Chimes: an extra caught', 'extra'],
  ['Slalom: gate made', 'gate'],
  ['Slalom: a fall', 'spill'],
  ['Slalom: a flag brushed', 'brush'],
  ['Slalom: gate missed', 'gatemiss'],
  ['Slalom: off a jump', 'skijump'],
  ['Slalom: landed in the zone', 'zone'],
  ['Slalom: slush skied smooth', 'glow'],
  ['Powder: a new turn', 'carve'],
  ['Powder: close pass', 'close'],
  ['Powder: landmark', 'milepost'],
  ['Marble run: stud', 'stud'],
  ['Marble run: ring reached', 'ring'],
  ['Marble run: bump on a rail', 'bump'],
  ['Checkers: piece moved', 'step'],
  ['Checkers: jump', 'jump'],
  ['Checkers: king made', 'crown'],
  ['Chess: a move', 'chess'],
  ['Go: stone played', 'stone'],
  ['Reversi: disc placed', 'reversi'],
  ['Backgammon: checker moved', 'move'],
  ['Backgammon: checker taken off', 'bear'],
  ['Backgammon: dice', 'dice'],
  ['Hearts: card played', 'trick'],
  ['Hearts: trick taken', 'take'],
  ['Orrery: planet struck', 'bumper'],
  ['Orrery: slingshot', 'sling'],
  ['Orrery: moon target', 'target'],
  ['Orrery: all three moons down', 'bank'],
  ['Orrery: a window lit', 'lane'],
  ['Orrery: all three windows', 'lanes'],
  ['Orrery: a chime post', 'chime'],
  ['Orrery: all three chime posts', 'chimes'],
  ['Orrery: the black hole', 'hole'],
  ['Orrery: out of the black hole', 'holeout'],
  ['Orrery: a moonshot', 'moonshot'],
  ['Orrery: full moon', 'fullmoon'],
  ['Orrery: up the ramp', 'climb'],
  ['Orrery: round the orbit', 'loop'],
  ['Orrery: star lit', 'twinkle'],
  ['Orrery: constellation drawn in', 'constellation'],
  ['Orrery: chart finished', 'chart'],
  ['Orrery: launch', 'plunge'],
  ['Orrery: ball lost', 'drain'],
  ['Orrery: ball saved', 'saved'],
  ['Orrery: tilt', 'tilt'],
  ['Menu button', 'tap'],
];

// ---------- the player ----------

const LEVELS = { off: 0, quiet: 0.4, on: 1 };
export const LEVEL_NAMES = { on: 'On', quiet: 'Quiet', off: 'Off' };

const MAX_VOICES = 28;   // notes allowed to ring at once
const LONGEST = 4.4;     // seconds: stored notes are cut off here, by which point they have died away
const BUDGET = 4e6;      // samples of stored notes kept in memory (about 16 MB; a Score keeps its own)
// The safety limiter raises everything by a fixed amount; this takes it back off.
// Measured for the settings in rig(): browsers apply it whenever those settings are used.
export const LIMITER_LIFT = 1.1356;

// Notes worked out so far, and the halls. Kept between audio contexts.
const samples = new Map();
const halls = new Map();
let held = 0;

function hall(ac, id) {
  const key = id + '/' + ac.sampleRate;
  let buf = halls.get(key);
  if (!buf) {
    const [l, r] = hallImpulse(INSTRUMENTS[id].hall, ac.sampleRate);
    buf = ac.createBuffer(2, l.length, ac.sampleRate);
    buf.getChannelData(0).set(l);
    buf.getChannelData(1).set(r);
    halls.set(key, buf);
  }
  return buf;
}

// The music sets (core/music.js) play in many keys; the single instrument's five-note scale
// moves with them, so the game's notes stay in tune with the track (sound.setKey()).
let shift = 1;
// One note of a stored instrument, worked out the first time it is needed.
function sample(ac, id, i, vel, dur) {
  const I = INSTRUMENTS[id], rate = ac.sampleRate, hz = SCALE[i] * shift;
  let layer = 1, need, key;
  if (I.shaped) {
    need = Math.round(dur * 100) / 100;
    key = `${id}/${rate}/${hz.toFixed(2)}/${need}`;
  } else {
    // Length only cuts these notes short, so one long copy serves every length.
    layer = I.layers.reduce((a, b) => (Math.abs(b - vel) < Math.abs(a - vel) ? b : a));
    need = Math.min(LONGEST, Math.ceil(dur / 0.4 - 1e-6) * 0.4);
    key = `${id}/${rate}/${hz.toFixed(2)}/${layer}`;
  }
  let e = samples.get(key);
  if (e && e.dur >= need - 1e-6) { samples.delete(key); samples.set(key, e); return e; }
  if (e) { held -= e.buf.length; samples.delete(key); }
  const data = I.make(hz, layer, need, rate);
  const buf = ac.createBuffer(1, data.length, rate);
  buf.getChannelData(0).set(data);
  e = { buf, vel: layer, dur: need };
  samples.set(key, e);
  held += data.length;
  for (const [k, old] of samples) {            // oldest first
    if (held <= BUDGET) break;
    if (k === key) continue;
    samples.delete(k); held -= old.buf.length;
  }
  return e;
}

// A stored note: played back at the asked strength and cut to the asked length.
function stored(ac, id, t, i, vel, dur) {
  const I = INSTRUMENTS[id], e = sample(ac, id, i, vel, dur);
  const len = Math.min(dur, e.dur), k = vel / e.vel;
  const src = ac.createBufferSource();
  src.buffer = e.buf;
  const g = ac.createGain();
  g.gain.value = k;
  if (I.fade) {
    const fade = dur > e.dur ? 0.3 : I.fade;
    g.gain.setValueAtTime(k, t + len - fade);
    g.gain.linearRampToValueAtTime(0, t + len);
  }
  src.connect(g);
  const tail = I.tail || 0;                 // some notes ring on after their written length
  src.start(t); src.stop(t + len + tail + 0.05);
  return { node: g, end: t + len + tail };
}

// A note made of a few pure tones, each dying away at its own speed.
function ring(ac, id, t, i, vel, dur) {
  const env = ac.createGain();
  env.gain.value = 0;
  env.gain.setValueAtTime(0, t);
  for (let k = 1; k <= 6; k++) env.gain.linearRampToValueAtTime(0.5 - 0.5 * Math.cos(Math.PI * k / 6), t + BOWL_ATTACK * k / 6);
  env.gain.setValueAtTime(1, t + dur - BOWL_RELEASE);
  env.gain.linearRampToValueAtTime(0, t + dur);
  let lead = 0;
  INSTRUMENTS[id].parts(SCALE[i] * shift, dur).forEach((p, k) => {
    // The tones come in pairs that beat slowly against each other. Each pair starts
    // nearly in step, at its own point in the cycle, so every note begins at full
    // strength and no two notes beat alike.
    lead = k % 2 ? lead + (Math.random() * 2 - 1) * BOWL_STEP : 1 + Math.random();
    const o = ac.createOscillator();
    o.frequency.value = p.hz;
    const g = ac.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(p.amp * vel, t);
    g.gain.setTargetAtTime(0, t, p.tau);
    o.connect(g); g.connect(env);
    o.start(t + lead / p.hz); o.stop(t + dur + 0.05);
  });
  return { node: env, end: t + dur };
}

// Everything between a note and the speakers, for one instrument:
// notes -> (as played + hall) -> volume -> safety limiter -> speakers
function rig(ac, id, volume) {
  const I = INSTRUMENTS[id];
  const input = ac.createGain();
  const out = ac.createGain();
  out.gain.value = I.gain * volume;
  // The hall hears left and right mixed together.
  const send = ac.createGain();
  send.channelCount = 1; send.channelCountMode = 'explicit'; send.channelInterpretation = 'speakers';
  send.gain.value = HALL_SEND * 2;
  const room = ac.createConvolver();
  room.normalize = false;
  room.buffer = hall(ac, id);
  // Only acts when many notes pile up; a single note passes untouched.
  const limit = ac.createDynamicsCompressor();
  limit.threshold.value = -3; limit.knee.value = 3; limit.ratio.value = 12;
  limit.attack.value = 0.003; limit.release.value = 0.25;
  const trim = ac.createGain();
  trim.gain.value = 1 / LIMITER_LIFT;
  input.connect(out);
  input.connect(send); send.connect(room); room.connect(out);
  out.connect(limit); limit.connect(trim); trim.connect(ac.master || ac.fader || ac.destination);
  return { ac, id, input, out, voices: [], recent: new Map() };
}

function strike(r, t, i, vel, dur, pan) {
  const { ac, id } = r, now = ac.currentTime;
  i = step(i);
  // The same note twice in the same instant only makes it louder.
  const last = r.recent.get(i);
  if (last != null && Math.abs(t - last) < 0.04) return;
  r.recent.set(i, t);
  // If too many notes would be ringing, let the oldest go, quickly but without a click.
  r.voices = r.voices.filter(v => v.end > now);
  let ringing = r.voices.filter(v => v.t <= t && v.end > t);
  while (ringing.length >= MAX_VOICES) {
    const v = ringing.reduce((a, b) => (b.t < a.t ? b : a));
    v.gate.gain.setTargetAtTime(0, t, 0.12);       // over about a third of a second: heard as letting go, not as a cut
    v.end = t;
    ringing = ringing.filter(x => x !== v);
  }
  const tone = INSTRUMENTS[id].parts ? ring(ac, id, t, i, vel, dur) : stored(ac, id, t, i, vel, dur);
  // Placed left to right at equal loudness. Without a panner the note sits in the middle.
  const gate = ac.createGain();
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    tone.node.connect(p); p.connect(gate);
  } else {
    gate.gain.value = Math.SQRT1_2;
    tone.node.connect(gate);
  }
  gate.connect(r.input);
  const v = { t, end: tone.end, gate };
  r.voices.push(v);
  return v;
}

function playNotes(r, notes, t0) {
  const I = INSTRUMENTS[r.id];
  return notes.map(([at, i, vel, dur, pan]) => strike(r, t0 + at, i, vel * I.vel, dur * I.len, pan)).filter(Boolean);
}
// With a single instrument, notes one sound holds that another lets go of: Walls' wall note,
// held while the wall grows, lets go when an end breaks (quickly) or when the wall is
// finished (gently).
const LETS_GO = { crack: () => 0.05, set: o => (o.both ? 0.25 : 0), fence: o => (o.both ? 0.25 : 0) };
const HOLDERS = { grow: 1 };
let holding = null;
function letGo(t, tau) { if (!holding) return; for (const v of holding) if (v.end > t) { v.gate.gain.setTargetAtTime(0, Math.max(t, v.t), tau); v.end = Math.max(t, v.t) + tau * 5; } holding = null; }

let ctx = null;        // the live AudioContext, made on the first touch
let live = null;       // the rig notes are played through
let stale = false;     // set when the app goes to the background
let volume = null;
let instrument = null;
let warming = 0;
let band = null;       // the Score being played, if one is chosen: its rig and its player
let trouble = '';      // the last thing that went wrong, shown under About
const note = e => { trouble = String((e && e.message) || e); };
const memory = makeMemory();

// ---- volume (Jack, 2026-12-10, "9c"): one slider, 0 to 100, 0 is Off. It replaced Off /
// Quiet / On; a player's old choice carries over (Quiet was 0.4 of full, so 63 on the slider).
// The slider sets the one mixer's level (mixer() below), heard as a smooth even step.
export const VOL_DEFAULT = 100;
function readVolume() {
  if (volume == null) {
    let v = Number(store.get('opt:volume', NaN));
    if (!Number.isFinite(v)) { const old = store.get('opt:sound', 'on'); v = old === 'off' ? 0 : old === 'quiet' ? 63 : VOL_DEFAULT; }
    volume = Math.max(0, Math.min(100, Math.round(v)));
  }
  return volume;
}
const volGain = () => Math.pow(readVolume() / 100, 2);
// Off is the slider at 0. Every rig is built at full level; the mixer turns it down.
function readLevel() { return readVolume() === 0 ? 'off' : 'on'; }
// The row of single instruments is the eight Jack kept (2026-12-07). The other five are
// still in the app, since Scores play them; a player who had chosen one of those is moved
// to the nearest of the eight, once, the first time the choice is read.
export const STRIP = ['piano', 'epiano', 'harp', 'guitar', 'flute', 'kalimba', 'handpan', 'bowls'];
export const MOVED = { glass: 'flute', naflute: 'flute', shakuhachi: 'flute', koto: 'harp', dulcimer: 'guitar' };
const offered = v => (STRIP.includes(v) ? v : MOVED[v] || DEFAULT_INSTRUMENT);
function readInstrument() {
  if (instrument == null) {
    const v = store.get('opt:instrument', DEFAULT_INSTRUMENT);
    instrument = offered(v);
    if (instrument !== v) store.set('opt:instrument', instrument);
  }
  return instrument;
}

// The single instrument's rig, made when it is first needed: with a Score playing it is
// only heard while the Score's recordings are on their way, or with "Hear every game sound".
// (Before the sound review, 2026-12-10, it was built and its notes worked out at every start.)
function liveRig() {
  if (!live && ctx) { try { live = rig(ctx, readInstrument(), 1); warm(); } catch (e) { note(e); live = null; } }
  return live;
}

// Works out the commonest notes ahead of time, one at a time between frames,
// so the first deal does not have to wait for them.
function warm() {
  const r = live;
  if (!r || !INSTRUMENTS[r.id].make) return;
  const I = INSTRUMENTS[r.id], jobs = [];
  for (const name of ['tap', 'deal', 'flip', 'undo', 'invalid']) jobs.push(...SOUNDS[name]({}));
  for (let i = 0; i <= 7; i++) jobs.push(...SOUNDS[i < 2 ? 'draw' : 'card']({}, { walk: () => i, turn: () => i, side: () => 0 }));
  for (let rank = 1; rank <= 13; rank++) jobs.push(...SOUNDS.home({ rank }));
  const job = ++warming;
  const next = () => {
    if (job !== warming || live !== r || !jobs.length) return;
    const [, i, vel, dur] = jobs.shift();
    try { sample(r.ac, r.id, step(i), vel * I.vel, dur * I.len); } catch (e) { note(e); return; }
    setTimeout(next, 12);
  };
  setTimeout(next, 40);
}

// Scores are on for everyone since 0.10.0 (Jack, after trying them on his iPhone). A
// player who has never chosen one hears the single instrument, as before.
// Since per-game Scores, the choice depends on which game is open (scores/suggested.js).
let game = '';         // the game open now, '' on the launcher
// A game's own Score (one with `game`, Jack 2026-12-08 "3b") plays only in that game.
// A Score hidden for a game (scores/fits.js, Jack 2026-12-09) is not played there either: a
// player's earlier choice of it gives way to the game's suggested Score.
export const playsIn = (id, where) => !!SCORES[id] && (!SCORES[id].game || SCORES[id].game === where) && !hiddenIn(id, where);
function readScore() { return scoreFor(game, (k, f) => store.get(k, f), id => playsIn(id, game)); }
// A Score's lead can be swapped for one or two other instruments, the ones each Score
// names in `leads` (Jack, 2026-12-07: the top two or three for each Score, drawn from the
// Score's own band where it has one). The rest of the Score stays as written.
//   part   the instrument, as a Score's part would name it
//   len    how long a note it plays when the Score does not hold the note itself
//   shift  semitones up or down, for an instrument whose range lies elsewhere
//   loud   how loud it is at a written strength of 1 (tools/audition/loud.mjs), so a
//          swapped lead plays as loud as the one it replaces
const single = (id, len) => ({ name: INSTRUMENTS[id].name, icon: id, len, loud: LOUD[id], part: { voice: id } });
export const LEADS = {
  piano: single('piano', 2.6), epiano: single('epiano', 3), flute: single('flute', 0.9), harp: single('harp', 3),
  kalimba: single('kalimba', 1.6), guitar: single('guitar', 2.6), glass: single('glass', 1),
  mandolin: { name: 'Mandolin', icon: 'mandolin', len: 1.4, loud: LEAD_LOUD.mandolin, part: { voice: 'mandolin' } },
  hollow: { name: 'Hollow wave', icon: 'hollow', len: 0.7, loud: LEAD_LOUD.hollow, part: { voice: 'chip', opt: { duty: 0.5, vib: 1, tau: 0.8 } } },
  synth: { name: 'Synth', icon: 'synth', loud: LEAD_LOUD.synth, part: { voice: 'synthLead' } },
  // recordings: each is offered only by Scores whose band already plays it
  concertflute: { name: 'Flute', icon: 'flute', loud: LEAD_LOUD.concertflute, part: wind('flute', 1.6) },
  clarinet: { name: 'Clarinet', icon: 'clarinet', loud: LEAD_LOUD.clarinet, part: wind('clarinet', 1.8) },
  violins: { name: 'Violins', icon: 'violin', loud: LEAD_LOUD.violins, part: rec('violins', { attack: 0.12, release: 0.5, level: 0.9, soften: 2400 }) },
  violin: { name: 'Violin', icon: 'violin', loud: LEAD_LOUD.violin, part: VIOLIN },
  fiddle: { name: 'Fiddle', icon: 'violin', loud: LEAD_LOUD.fiddle, part: FIDDLE },
  whistle: { name: 'Whistle', icon: 'whistle', loud: LEAD_LOUD.whistle, part: rec('recorder', { attack: 0.04, release: 0.25, level: 1.2, soften: 3000 }) },
  trumpet: { name: 'Muted trumpet', icon: 'trumpet', shift: -12, loud: LEAD_LOUD.trumpet, part: rec('harmontrumpet', { attack: 0.04, release: 0.25, level: 1.6, soften: 3200 }) },
  sax: { name: 'Saxophone', icon: 'sax', shift: -12, loud: LEAD_LOUD.sax, part: rec('sax', { attack: 0.05, release: 0.3, level: 2, soften: 2600 }) },
};
const leadsOf = id => (SCORES[id].leads || []).filter(v => LEADS[v]);
// A lead chosen before the rows were narrowed, and no longer offered, goes back to the Score's own.
function readLead(id) { const v = store.get('opt:lead:' + id, ''); return SCORES[id] && leadsOf(id).includes(v) ? v : ''; }
function dressed(id) { return dress(SCORES[id], readLead(id)); }
// A Score with one of its other leads in place of its own (tools/audition records these).
export function dress(base, v) {
  if (!v) return base;
  const own = base.parts.lead, L = LEADS[v], S = Object.create(base);
  // `trim`: a held instrument in place of a plucked one fills more of the time, so matching
  // their loudest moments leaves the Score louder; a Score may turn that lead down (tools/audition/leads.mjs fit).
  const part = { pan: own.pan, linger: own.linger, ...L.part, vel: base.loud / L.loud * ((base.leadTrim || {})[v] ?? 1) };
  if (L.len) part.len = L.len;
  if (L.shift) part.shift = L.shift;        // a tenor saxophone plays the tune an octave down
  S.parts = { ...base.parts, lead: part };
  return S;
}

// ---- recordings: fetched for the chosen Score, kept only for that one ----
let waiting = null;            // { id, done, total } while a Score's recordings are on their way
let retrying = false;          // listening for the connection to come back
let failed = '';               // the Score whose recordings could not be fetched
const watchers = new Set();
const tell = () => { for (const fn of [...watchers]) { try { fn(); } catch (e) { note(e); } } };
// Decoding needs an audio context, but not one that makes sound: before the first touch
// (when the real one may not be made yet) a silent one does the work.
function decoder() {
  if (ctx) return ctx;
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return new Off(1, 1, 44100);
}
function fetchFor(id) {
  const need = banksOf(SCORES[id]);
  if (!need.length || ready(need) || (waiting && waiting.id === id)) return;
  let ac;
  try { ac = decoder(); } catch (e) { note(e); return; }           // no way to decode yet: the first touch makes one, and tries again
  const w = waiting = { id, done: 0, total: 0 };
  failed = '';
  load(need, ac, (done, total) => { w.done = done; w.total = total; if (waiting === w) tell(); }).then(
    () => { if (waiting !== w) return; waiting = null; if (readScore() === id) strike_up(); tell(); },
    e => { note(e); if (waiting !== w) return; waiting = null; failed = id; tell(); });
  tell();
}

// A music toy is open (the Music toys family, 2026-12-11): the toy makes all of the music
// itself, so no Score plays, nor its ambience, and the game sounds of sound.play() stay
// quiet. The toy plays through the same mixer, fader and Volume as everything else (toyOut).
let toy = false;
function strike_up() {
  if (band) band.hush();              // whatever was playing lets go, so nothing piles up
  band = null;
  const id = toy ? '' : readScore();
  if (!id) { waiting = null; return; }
  const need = banksOf(SCORES[id]);
  if (need.length && !ready(need)) { fetchFor(id); return; }      // until they arrive, the single instrument plays
  waiting = null;
  if (need.length) keep(need);                                     // the last Score's recordings give their memory back
  if (!ctx) return;
  try { const S = dressed(id); warmScore(ctx, S); band = scoreRig(ctx, S, youGain(), bandGain() / youGain()); } catch (e) { note(e); band = null; }
}

// ---- ambience (0.15.0): the Score's soft bed, all the time (core/score.js ambient()) ----
// In a game it fades once the player has done nothing for a while and comes back with the
// next move (a move is a touch or anything a game plays a sound for); on the launcher it plays
// on for MENU_IDLE seconds after the last touch. How long in a game depends on the kind of
// game (Jack, 2026-12-10, "4a"): a thinking game gives a minute to think, cards and tiles
// half a minute, fast and tilt games ten seconds. A Score that sets a longer time of its
// own (`rest`, Golden Koi's beat that plays on) keeps it. Escape, though a tilt game, waits half a
// minute (Jack, 2026-12-13): a room is a puzzle to stand and think in. Nothing plays while the app is in
// the background or the sound is off, and once it has faded the audio is paused altogether
// until the next touch, to spare the battery.
const REST = { think: 60, cards: 30, fast: 10 };
const KIND = {
  chess: 'think', go: 'think', checkers: 'think', reversi: 'think', backgammon: 'think', freecell: 'think', mines: 'think', mahjong: 'think', dominoes: 'think', blueribbon: 'think', slide: 'think', sudoku: 'think', nonogram: 'think',
  blocks: 'fast', bubbles: 'fast', chimes: 'fast', slalom: 'fast', powder: 'fast', labyrinth: 'fast', marblerun: 'fast', pinball: 'fast',
};
// Walls (Jack, 2026-12-13): never while the balls are moving (each bounce counts as play), and
// 40 s once they stop (paused, or between boards), whichever Score is on.
const OWN_REST = { walls: 40 };
export const restFor = id => OWN_REST[id] ?? REST[KIND[id] || 'cards'];
const MENU_IDLE = 180, AHEAD = 0.9, RING_OUT = 8;
let touched = 0, played = 0, ticker = null;

// "You and the band" (Jack, 2026-12-10, "9c"; it replaced the Ambience slider): 0 to 100,
// 50 as written. Toward You the band (the Score's ambience, which plays between moves) gets
// quieter, to nothing at the end, and your notes stay full; toward the band it grows to 1.4
// times as written and your notes give a little, to 0.6, so the band never buries them.
// An Ambience setting from before carries over (70 was as written).
export const BAL_DEFAULT = 50;
let balance = null;
function readBalance() {
  if (balance == null) {
    let v = Number(store.get('opt:balance', NaN));
    if (!Number.isFinite(v)) {
      const a = Number(store.get('opt:ambience', 70)), g = (Number.isFinite(a) ? Math.max(0, Math.min(100, a)) : 70) / 70;
      v = g <= 1 ? g * 50 : 50 + Math.min(1, (g - 1) / 0.4) * 50;
    }
    balance = Math.max(0, Math.min(100, Math.round(v)));
  }
  return balance;
}
const bandGain = () => { const b = readBalance(); return b <= 50 ? b / 50 : 1 + 0.4 * (b - 50) / 50; };
const youGain = () => { const b = readBalance(); return b <= 50 ? 1 : 1 - 0.4 * (b - 50) / 50; };
const nowS = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
// ---- keeping the audio alive (0.44.1; Jack, 2026-12-10: after the 0.44.0 update every
// game was silent until the app was closed and opened again) ----
// iOS can leave an audio context that will not play again: one that says "running" while its
// clock has stopped, one whose resume() never finishes, or one "interrupted" (a call, Siri,
// another app's audio). Nothing could replace such a context but a relaunch, because a touch
// replaced it only when it had been to the background and said it was not running. Now:
//   - while the app is in view, every quarter second, a running context's clock must move;
//     if it has stood still for most of a second, the context is dead;
//   - a touch that asks a stopped context to resume, and finds it still stopped on a touch
//     more than half a second later, gives up on it;
//   - an "interrupted" context (Safari's own state) is replaced at the next touch.
// A dead context is closed and a new one made on the next touch (audio may only start from
// one); the music starts again from its beginning, which is better than silence.
let dead = false, seenWall = 0, seenClock = 0, askedAt = 0;
// On an iPhone or iPad a context can also come back from the background saying "running", its
// clock moving, and play nothing (WebKit bugs 263627, 276687): that cannot be seen from the page.
// 0.44.1 therefore made the first touch back on an iPhone start a new context afresh. Jack,
// 2026-12-10: "I don't like having to tap ... I'd rather have it start going on its own", and
// he chose (card) to have the music fade back in by itself on return again, as from 0.29.1.
// FRESH keeps the 0.44.1 way one switch away. A context that comes back silent is still
// caught by the stall check and the stuck-resume check above, and Settings > Help > Restart
// sound covers the case nothing can see.
const FRESH = false;
const IOS = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
function watch() {
  if (!ctx || gone()) { seenWall = 0; return; }
  const w = nowS(), t = ctx.currentTime;
  if (ctx.state === 'running') {
    if (seenWall && w - seenWall > 0.9 && t - seenClock < 0.05) dead = true;
    if (t - seenClock >= 0.05 || !seenWall) { seenWall = w; seenClock = t; }
  } else seenWall = 0;
}
function hear(ac) {
  const was = ac.onstatechange;
  ac.onstatechange = () => {
    if (ac !== ctx) return;
    if (ac.state === 'running') askedAt = 0;
    else if (ac.state === 'interrupted') stale = true;
    seenWall = 0;
  };
  return was;
}

function tick() {
  watch();
  if (!ctx || ctx.state !== 'running' || gone()) return;
  // With the sound Off, or a single instrument and no Score (so no ambience), there is
  // nothing to play on between moves: the audio rests once the last notes have rung out,
  // as it does after a Score's fade. Through 0.44.0 it ran, silent, for as long as the app
  // was open. The next touch, or a sound a game plays, wakes it.
  if (readLevel() === 'off' || !band) {
    if (nowS() - Math.max(touched, played) > (readLevel() === 'off' ? 1 : RING_OUT)) { try { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch { /* leave it running */ } }
    return;
  }
  // A move counts as much as a touch: a game steered by one long slide of a thumb, or by
  // tilting, goes a whole run without a new touch.
  // (a Score with a beat that plays on between moves says how long, `rest`, in seconds)
  const quiet = nowS() - Math.max(touched, played), idle = game ? Math.max(restFor(game), band.player.S.rest ?? 0) : MENU_IDLE;
  if (quiet > idle + 8) { try { ctx.suspend(); } catch { /* leave it running */ } return; }       // faded: rest until the next touch
  if (bandGain() <= 0) return;
  try { band.player.ambient(ctx.currentTime + AHEAD, { rest: quiet > idle }); } catch (e) { note(e); }
}

// How the sound sits with the iPhone's silent switch. "ambient" (the default) mixes
// with whatever the person is already listening to and obeys the switch. "playback",
// chosen with "Play when silenced", plays through the switch, but like a music app it
// pauses other audio (a podcast, Spotify) while it plays. Only Safari has this setting
// (16.4 and later); elsewhere the choice is not offered.
const canSilence = () => typeof navigator !== 'undefined' && !!navigator.audioSession && navigator.maxTouchPoints > 0;
function readThrough() { return canSilence() && store.get('opt:silenced', false) === true; }
function session() {
  try { if (navigator.audioSession) navigator.audioSession.type = readThrough() ? 'playback' : 'ambient'; } catch { /* not supported */ }
}

// ---- leaving the app (0.29.1): Jack, 2026-12-08: sound fades out when the app is no
// longer in focus and fades back in when it is. Every sound goes through ctx.fader.
const FADE_OUT = 0.6, FADE_IN = 1.5;      // seconds: out quickly enough to finish before iOS stops the page, back in gently
let away = false, resumeOnReturn = false, fading = 0, aim = 1;
const gone = () => away || (typeof document !== 'undefined' && document.hidden);
// A smooth S-shaped glide of the fader from where it is now to `to` (no click, no step),
// worked out by the audio itself, so it finishes even if the page is frozen half way.
function fadeTo(to, secs, done) {
  if (!ctx || !ctx.fader) { if (done) done(); return; }
  const g = ctx.fader.gain, t = ctx.currentTime, from = g.value;
  clearTimeout(fading);
  aim = to;
  try {
    g.cancelScheduledValues(t);
    g.setValueAtTime(from, t);
    for (let i = 1; i <= 16; i++) { const k = i / 16; g.linearRampToValueAtTime(from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * k)), t + k * secs); }
  } catch { g.value = to; }
  fading = setTimeout(() => { fading = 0; if (done) done(); }, (secs + 0.05) * 1000);
}

// The one mixer (sound review, Jack's "3a", 2026-12-10): everything (the Score, the single
// instrument, the pond, the dice and footsteps) meets here before the fader, at the Volume
// slider's level, through one safety limiter. Each part's own limiter still keeps it tidy;
// this one catches them all sounding at once, which before went to the speaker unchecked.
function mixer(ac) {
  const g = ac.createGain();
  g.gain.value = volGain();
  const limit = ac.createDynamicsCompressor();
  limit.threshold.value = -2; limit.knee.value = 2; limit.ratio.value = 20;
  limit.attack.value = 0.002; limit.release.value = 0.2;
  const trim = ac.createGain();
  trim.gain.value = 1 / LIMITER_LIFT;
  g.connect(limit); limit.connect(trim); trim.connect(ac.fader || ac.destination);
  return g;
}

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  session();
  try {
    ctx = new AC({ latencyHint: 'interactive' });
    ctx.fader = ctx.createGain();
    ctx.fader.connect(ctx.destination);
    ctx.master = mixer(ctx);
    hear(ctx);
    dead = false; askedAt = 0; seenWall = 0;
    aim = 1;
    live = null;
    strike_up();
    if (!band) liveRig();
    if (!ticker) ticker = setInterval(tick, 250);
  } catch (e) { note(e); ctx = null; live = null; band = null; }
}

// ---- the pond (Klondike): notes for touching the water (Jack's picks, 2026-12-09) ----
// After the first version sounded "way too gamey and aggressive", Jack chose by ear on the
// "Gentler pond sounds" page: no water noises at all; a note on every tap and a run of
// notes along a swipe, and on through a whirlpool (which adds no water sound of its own);
// a real frog; the music never steps back.
//   - The notes come from whatever is playing. With a Score: its chord now, landing on its
//     next eighth note, at most two to an eighth. With a single instrument (no chords, no
//     beat): the five-note scale, at once. With the sound Off: nothing.
//   - Left and right of the pond (his pick on the card): the left plays a soft bell (pure
//     tones that swell in and ring away), the right plays the music's own tap instrument
//     (Golden Koi's piano, Cathedral's bells, or the single instrument chosen; the flute,
//     which would smear a run, gives way to the kalimba). Across the middle the two blend.
//   - Top to bottom spans three octaves, highest at the top, centred on the middle of the
//     music (D5). A single instrument has its scale's own range (A3 to D6).
//   - How hard: a phone's web page can't feel finger pressure, so a quick tap plays louder
//     and a slow, lingering one softer, and a fast swipe louder than a slow one. Where real
//     pressure is known (a pen, an App Store build) it is used instead.
//   - At most six notes a second; past that they turn into a faint shimmer an octave up.
// Its own Pond slider (Settings; stored as opt:water). Positions are 0 to 1 across (x) and down (y) the pond.
export const WATER_DEFAULT = 70;
const WATER_CAP = 6, POND_VOICE = 'kalimba';
const MID = 74, OCTAVES = 3;              // D5, and the span top to bottom
const SPAN = [Math.round(MID - 6 * OCTAVES), Math.round(MID + 6 * OCTAVES)];
let water = null, wbus = null, pondRig = null, wNotes = [], wSlots = new Map(), wSwipe = { i: -1, at: 0 }, wSwell = 1;
// The whirlpool's swell (Jack, 2026-12-12: "a swell as I add loops"): the finger's notes grow
// louder with every loop stirred after the whirlpool
// forms, from as loud as a swipe to about 1.8 times that after four more loops; back to a
// swipe's when the finger lifts.
const SWELL_LOOPS = 4, SWELL_TOP = 1.8;
function readWater() { if (water == null) { const v = Number(store.get('opt:water', WATER_DEFAULT)); water = Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : WATER_DEFAULT; } return water; }
const waterGain = () => readWater() / WATER_DEFAULT;
const wet = () => !!ctx && readLevel() !== 'off' && !gone() && readWater() > 0;
function wBus() {
  if (!wbus || wbus.ac !== ctx) wbus = W.waterBus(ctx, ctx.master || ctx.fader || ctx.destination);
  wbus.gain.gain.value = waterGain() * 0.9;
  return wbus;
}
// When a note of the pond sounds: the Score's next eighth note (two at most to each, the
// second a sixteenth later), or at once with no Score.
function wWhen() {
  const now = ctx.currentTime + 0.004;
  if (!band) return now;
  const p = band.player;
  let t = p.snap(now);
  for (let i = 0; i < 4; i++) {
    const k = Math.round((t - p.zero) / p.E), n = wSlots.get(k) || 0;
    if (n < 2) { wSlots.set(k, n + 1); if (wSlots.size > 64) wSlots.delete(wSlots.keys().next().value); return n ? t + p.E / 2 : t; }
    t = p.snap(t + p.E * 0.6);
  }
  return null;
}
// The notes the pond may play now, low to high: with a Score, its chord's across the span
// (MIDI numbers); with a single instrument, the whole scale (indices into SCALE).
// The pitch classes of the Score's chord now.
function wPcs() {
  if (!band) return [];
  const C = band.player.chord, pcs = new Set();
  for (const v of Object.values(C)) if (Array.isArray(v)) for (const m of v) if (typeof m === 'number') pcs.add(((m % 12) + 12) % 12);
  if (typeof C.root === 'number') pcs.add(((C.root % 12) + 12) % 12);
  return [...pcs];
}
function wTones() {
  if (!band) return SCALE.map((_, i) => i);
  const C = band.player.chord, pcs = new Set();
  for (const v of Object.values(C)) if (Array.isArray(v)) for (const m of v) if (typeof m === 'number') pcs.add(((m % 12) + 12) % 12);
  if (typeof C.root === 'number') pcs.add(((C.root % 12) + 12) % 12);
  const out = [];
  for (let m = SPAN[0]; m <= SPAN[1]; m++) if (pcs.has(m % 12)) out.push(m);
  return out.length ? out : [62, 66, 69, 74, 78, 81, 86];
}
// How much of each voice at `x`: the bell fades out and the music's instrument in, across
// the middle of the pond (a smooth step from 30% to 70% of the way across).
function sides(x) {
  const u = Math.max(0, Math.min(1, (x - 0.3) / 0.4)), s = u * u * (3 - 2 * u);
  return [1 - s, s];
}
// One note of the pond. `at` 0 (low) to 1 (high) picks it from wTones(); `lower` moves it
// down an octave (a koi's note). Returns the seconds until it sounds, or null.
function wNote(at, vel, x = 0.5, lower = 0) {
  const t = wWhen();
  if (t == null) return null;
  wNotes = wNotes.filter(a => a > t - 1);
  const over = wNotes.length >= WATER_CAP;
  wNotes.push(t);
  const T = wTones(), i = Math.max(0, Math.min(T.length - 1, Math.round(at * (T.length - 1))));
  const v = vel * waterGain() * (over ? 0.22 : 1), [bv, mv] = sides(x);
  if (v <= 0) return null;
  pondWater.last = { note: band ? T[i] - 12 * lower : SCALE[T[i]], bell: v * bv, music: v * mv };     // for checks
  try {
    if (band) {
      const m = T[i] + (over ? 12 : 0) - 12 * lower;
      if (bv > 0.04) W.bell(ctx, wBus(), t, 440 * Math.pow(2, (m - 69) / 12), v * bv);
      if (mv > 0.04) {
        const p = band.player, S = p.S, TT = S.touch || {}, part = TT.part || ['orn', 'bells'].find(q => S.parts[q]) || 'touch';
        p.touching = true; p.panNext = 0;
        try { p.add(ctx.currentTime + 0.004, t, part, t, m, (TT.vel ?? (part === 'touch' ? 0.5 : 0.16)) * 1.3 * v * mv, lower ? 2.4 : TT.len ?? (part === 'touch' ? undefined : 0.6)); }
        finally { p.touching = false; p.panNext = undefined; }
      }
    } else {
      const idx = Math.max(0, Math.min(SCALE.length - 1, (over ? SCALE.length - 1 : T[i]) - 5 * lower));
      if (bv > 0.04) W.bell(ctx, wBus(), t, SCALE[idx], v * bv);
      if (mv > 0.04) {
        let r = liveRig();
        if (readInstrument() === 'flute') { if (!pondRig || pondRig.ac !== ctx) pondRig = rig(ctx, POND_VOICE, 1); r = pondRig; }
        playNotes(r, [[0, idx, 0.5 * v * mv, lower ? 2.4 : 1.2, 0]], t);
      }
    }
  } catch (e) { note(e); return null; }
  return Math.max(0, t - ctx.currentTime);
}
// How hard a tap was, 0.35 to 1.1: real pressure where the device knows it; otherwise
// quick taps are firm and slow, lingering ones gentle.
function wHow(ms, force) {
  if (typeof force === 'number') return 0.3 + 0.8 * force;
  if (typeof ms !== 'number') return 0.8;
  return Math.max(0.35, Math.min(1.1, 1.25 - ms / 400));
}
const wTouch = () => { played = nowS(); if (band) try { band.player.stir(ctx.currentTime); } catch (e) { note(e); } };
const pondWater = {
  // A tap on open water: a note, higher the higher up the pond it lands. Felt as a tick
  // where taps tick. `ms` is how long the finger was down; `force` real pressure, if known.
  tap(x, y, ms, force) {
    haptics.heard('water');
    if (!wet()) return null;
    wTouch();
    return wNote(1 - y, wHow(ms, force), x);
  },
  // A finger drawn through the water: a run of notes along the chord that follows its
  // height (a new note when it reaches another, or every quarter second while it keeps
  // moving), louder the faster it goes. No sound of the water itself.
  swipe(x, y, speed) {
    if (!wet()) return;
    wTouch();
    const T = wTones(), i = Math.round((1 - y) * (T.length - 1)), now = nowS();
    // (never closer than the cap allows: a fast swipe or a whirlpool otherwise reached the
    // six-a-second cap within a second, and every note after it was only the faint shimmer)
    if (speed > 120 && now - wSwipe.at >= 1.2 / WATER_CAP && (i !== wSwipe.i || now - wSwipe.at > 0.25)) { wSwipe = { i, at: now }; wNote(1 - y, Math.min(0.9 * wSwell, (0.2 + speed / 1600) * wSwell), x); }
  },
  swipeEnd() { wSwipe = { i: -1, at: 0 }; wSwell = 1; },
  // The whirlpool adds no sound of its own (Jack's pick); the finger's run of notes goes on
  // through it (swipe) and swells with every loop (`loops`: how many turns in all, 1.5 when
  // it forms). Returns the swell, for checks.
  whirl(loops = 1.5) {
    const u = Math.max(0, Math.min(1, (loops - 1.5) / SWELL_LOOPS));
    wSwell = 1 + (SWELL_TOP - 1) * u * u * (3 - 2 * u);
    if (wet()) wTouch();
    return wSwell;
  },
  whirlEnd() { wSwell = 1; },
  // A koi touched: a note an octave down, by its nature. Bold: the lowest; curious: a
  // middle one; greedy: two quick ones; shy: a high, soft one.
  koi(nature, x = 0.5) {
    haptics.heard('water');
    if (!wet()) return null;
    wTouch();
    if (nature === 'shy') return wNote(0.8, 0.35, x);
    if (nature === 'greedy') { const a = wNote(0.1, 0.6, x, 1); setTimeout(() => { if (wet()) wNote(0.25, 0.45, x, 1); }, 160); return a; }
    return wNote(nature === 'curious' ? 0.5 : 0.1, 0.7, x, 1);
  },
  // A lily pad: a note in the middle.
  pad(x = 0.5) {
    haptics.heard('water');
    if (!wet()) return null;
    wTouch();
    return wNote(0.5, 0.7, x);
  },
  // The dragonfly settling: one high, soft note. The frog: a real frog.
  fly(x = 0.5) {
    if (!wet()) return;
    setTimeout(() => { if (wet()) wNote(1, 0.4, x); }, 600);
  },
  // The frog's call, the only creature with a voice of its own (Jack 2026-12-09): the real
  // frog, tuned to a note of the chord now and landing on the beat, softened and given
  // the bell's space; then a second, higher call an eighth later, and the bell answers.
  // Each frog's voice sits a little higher or lower (`pitch`).
  frog(x = 0.5, pitch = 1) {
    haptics.heard('water');
    if (!wet()) return null;
    wTouch();
    const t = wWhen() ?? ctx.currentTime + 0.01, E = band ? band.player.E : 0.2, f0 = 1080 * pitch;
    const hzs = band ? wPcs().length ? (() => { const P = wPcs(), out = []; for (let m = 72; m <= 100; m++) if (P.includes(m % 12)) out.push(440 * Math.pow(2, (m - 69) / 12)); return out; })() : [880, 1175] : SCALE.flatMap(f => [f, f * 2, f * 4]);
    const near = hzs.reduce((b, f) => Math.abs(Math.log(f / f0)) < Math.abs(Math.log(b / f0)) ? f : b, hzs[0]);
    const up = hzs.filter(f => f > near * 1.05).sort((a, b) => a - b)[0] || near * 1.5;
    const pan = (x - 0.5) * 0.6;
    try {
      const bus = wBus();
      W.frog(ctx, bus, t, 0.7, pan, near / 1080);
      W.frog(ctx, bus, t + E, 0.5, pan, up / 1080);
      W.bell(ctx, bus, t + 2 * E, up / 2, 0.45);
    } catch (e) { note(e); }
    return Math.max(0, t - ctx.currentTime);
  },
};

export const sound = {
  get level() { return readLevel(); },
  get instrument() { return readInstrument(); },

  // Off / Quiet / On, from before the Volume slider: kept for anything that still asks.
  setLevel(v) { this.setVolume(v === 'off' ? 0 : v === 'quiet' ? 63 : readVolume() || VOL_DEFAULT); },
  // The Volume slider, 0 (Off) to 100.
  get volume() { return readVolume(); },
  setVolume(v) {
    volume = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    store.set('opt:volume', volume);
    if (ctx && ctx.master) { try { ctx.master.gain.setTargetAtTime(volGain(), ctx.currentTime, 0.03); } catch { ctx.master.gain.value = volGain(); } }
  },
  // "You and the band", 0 (you) to 100 (the band), 50 as written.
  get balance() { return readBalance(); },
  setBalance(v) {
    balance = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    store.set('opt:balance', balance);
    if (!band) return;
    const t = band.ac.currentTime;
    try { band.out.gain.setTargetAtTime(band.S.gain * youGain(), t, 0.05); band.amb.gain.setTargetAtTime(bandGain() / youGain(), t, 0.05); }
    catch { band.out.gain.value = band.S.gain * youGain(); band.amb.gain.value = bandGain() / youGain(); }
  },

  // "Restart sound" (Settings > Help; Jack, 2026-12-10, "1a"): lets the audio go and starts
  // it afresh, from the tap itself. For the rare iPhone case nothing else can notice: an
  // engine whose clock moves but that plays nothing.
  restart() {
    if (ctx) { try { ctx.close(); } catch { /* already closed */ } }
    ctx = null; live = null; band = null; dead = false; askedAt = 0; stale = false; away = false;
    touched = nowS();
    if (readLevel() === 'off') return;
    build();
    if (ctx && ctx.state !== 'running') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* the next touch will */ } }
  },

  // Notes already ringing finish on the old instrument; new ones use the new.
  setInstrument(v) {
    instrument = offered(v);
    store.set('opt:instrument', instrument);
    if (ctx && live && live.id !== instrument) {
      try { live = rig(ctx, instrument, 1); warm(); } catch (e) { note(e); /* keep the old one */ }
    }
  },

  // Browsers only start audio from inside a touch, click or key press, so this is
  // called from those. iOS can also leave a context silent after the app has been
  // in the background, so a fresh one is made the first time it is touched again.
  unlock() {
    touched = nowS();
    if (readLevel() === 'off') return;
    away = false;
    // Back from the background: a context that came back to life by itself (see focus())
    // keeps playing where it was; one iOS left stopped is replaced.
    // A context that cannot play again is let go (see watch() above), and a new one made.
    const stuck = ctx && ctx.state !== 'running' && askedAt && nowS() - askedAt > 0.5;
    if (ctx && (dead || ctx.state === 'closed' || ctx.state === 'interrupted' || stuck || (stale && ((IOS && FRESH) || ctx.state !== 'running')))) {
      try { ctx.close(); } catch { /* already closed */ }
      ctx = null; live = null; band = null; dead = false; askedAt = 0;
    }
    stale = false;
    if (ctx && ctx.fader && aim !== 1) fadeTo(1, FADE_IN);
    if (!ctx) build();
    if (ctx && ctx.state !== 'running') {
      if (!askedAt) askedAt = nowS();
      try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* try again on the next touch */ }
    }
  },

  // The app has been left (another app, the Home Screen, the screen locked, or on a
  // computer another window): everything fades out, then the audio is paused. `hidden` is
  // true when the page itself was put away, not just another window brought forward.
  leave(hidden = true) {
    if (hidden && ctx) stale = true;
    if (away) return;
    away = true;
    if (!ctx || ctx.state !== 'running') { resumeOnReturn = false; return; }
    resumeOnReturn = true;
    fadeTo(0, FADE_OUT, () => { if (away && ctx) { try { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch { /* it is silent anyway */ } } });
  },
  // Back in the app: the sound picks up where it stopped and fades back in. Where the
  // browser will not start audio without a touch, the first touch does it (unlock()).
  focus() {
    if (!away) return;
    away = false;
    if (IOS && FRESH && stale) return;     // (FRESH: the first touch makes a fresh context, see IOS above)
    if (!ctx || !resumeOnReturn || readLevel() === 'off') return;
    const p = (() => { try { return ctx.resume(); } catch { return null; } })();
    const after = () => { if (away || !ctx) return; if (ctx.state === 'running') stale = false; fadeTo(1, FADE_IN); };
    if (p && p.then) p.then(after, () => {}); else after();
  },
  background() { this.leave(true); },

  // The pond's sounds (Klondike) and their own volume, 0 to 100 (70 as written).
  water: pondWater,
  get waterLevel() { return readWater(); },
  setWater(v) {
    water = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    store.set('opt:water', water);
    if (wbus && ctx) wBus();
  },

  // "Play when silenced": offered only where the browser can do it (iPhone and iPad Safari).
  get canPlaySilenced() { return canSilence(); },
  get playSilenced() { return readThrough(); },
  setPlaySilenced(on) {
    store.set('opt:silenced', !!on);
    session();
    // The session is set before sound starts, so the next touch starts afresh under it.
    // (`dead`, not `stale`: a running context used to be kept, so the change waited for a relaunch)
    if (ctx) dead = true;
  },

  // ---- Scores ----
  get score() { return readScore(); },
  // '' goes back to a single instrument.
  // With a game open the choice is kept for that game; on the launcher, for every game
  // the player has not set themselves.
  setScore(id) { store.set(keyFor(game), SCORES[id] ? id : ''); if (SCORES[id]) store.set('opt:scored', true); failed = ''; strike_up(); tell(); },
  // Which game is open ('' for the launcher). The Score changes only if that game's differs.
  get game() { return game; },
  setGame(id) {
    const was = readScore();
    game = id || '';
    haptics.setGame(game);
    if (readScore() !== was) { failed = ''; strike_up(); tell(); }
  },
  // A music toy is open, or not (see `toy` above). Only the launcher sets this, as a toy opens.
  get toy() { return toy; },
  setToy(on) { if (toy === !!on) return; toy = !!on; strike_up(); tell(); },
  // Where a music toy plays its notes: { ac, out }, the live AudioContext and the mixer's
  // input, or null while there is no sound (before the first touch, with the volume at
  // nothing, or with the app in the background). Asking counts as playing, so the audio
  // doesn't rest while the toy is making music; a toy asks each time it plays.
  toyOut() {
    if (!ctx || readLevel() === 'off' || gone()) return null;
    played = nowS();
    if (ctx.state === 'suspended' && !stale) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* the next touch will */ } }
    return { ac: ctx, out: ctx.master || ctx.fader || ctx.destination };
  },
  // The music sets (core/music.js): where a recorded track plays, { ac, out }, the live
  // AudioContext and its fader (past the mixer: a finished recording needs no limiter, and the
  // fade on leaving the app still reaches it), or null while there is no sound.
  musicOut() {
    if (!ctx || readLevel() === 'off' || gone()) return null;
    return { ac: ctx, out: ctx.fader || ctx.destination };
  },
  // A track is playing: the audio must not rest. Called a few times a second while it does.
  awake() {
    if (!ctx || readLevel() === 'off' || gone()) return;
    played = nowS();
    if (ctx.state === 'suspended' && !stale) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* the next touch will */ } }
  },
  // The single instrument's key, in semitones from its own (D major's five notes).
  setKey(semitones) { shift = Math.pow(2, (Number(semitones) || 0) / 12); },
  get key() { return Math.round(12 * Math.log2(shift)); },
  // The open game's suggested Score, or ''.
  get suggested() { const id = SUGGESTED[game]; return id && SCORES[id] ? id : ''; },
  // The chosen Score's lead: '' is its own, or one of LEADS.
  get lead() { const id = readScore(); return id ? readLead(id) : ''; },
  get leads() { const id = readScore(); return id ? leadsOf(id) : []; },
  setLead(v) { const id = readScore(); if (!id) return; store.set('opt:lead:' + id, leadsOf(id).includes(v) ? v : ''); strike_up(); },
  // A Score that uses recordings cannot play until they have been fetched (once; they are
  // kept for offline use after that).
  //   waiting   { id, done, total } while the chosen Score's are on their way, else null
  //   failed    the Score whose recordings could not be fetched (no connection), or ''
  //   playing   true once the chosen Score is the one making the sound
  get waiting() { return waiting ? { id: waiting.id, done: waiting.done, total: waiting.total } : null; },
  get failed() { return failed; },
  get playing() { return !!band; },
  needsRecordings(id) { return !!SCORES[id] && banksOf(SCORES[id]).length > 0; },
  // Calls fn whenever any of that changes. Returns a function that stops it.
  watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
  // At launch: starts fetching the chosen Score's recordings, so they are ready by the
  // first touch.
  // It also watches for the connection coming back: a Score whose recordings could not be
  // fetched tries again then by itself (Jack, 2026-12-10, "5a"), and plays once they arrive.
  prepare() {
    const id = readScore(); if (id) { try { fetchFor(id); } catch (e) { note(e); } }
    if (!retrying && typeof window !== 'undefined') {
      retrying = true;
      window.addEventListener('online', () => { const f = failed; if (f && readScore() === f) { failed = ''; try { fetchFor(f); } catch (e) { note(e); } tell(); } });
    }
  },
  // Some time after launch, once: fetches every recording so all the Scores work offline.
  // Only for a player who has chosen a Score at some time (the rest never need them), only
  // where a service worker is there to keep them, and never on a data-saving connection.
  async stockUp() {
    try {
      if (!(store.get('opt:scored', false) || readScore()) || !navigator.onLine || !navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
      if (navigator.connection && navigator.connection.saveData) return false;
      const { pack } = await recordingsList();
      if (store.get('audio:pack', 0) === pack) return true;
      await stockUp();
      store.set('audio:pack', pack);
      return true;
    } catch (e) { note(e); return false; }
  },
  // How far along the game is, from 0 to 1: the music moves through its sections by this.
  progress(p) { if (band) band.player.progress(p); },
  // How fast the player is going, from 0 to 1, a few times a second while a run goes on
  // (Powder). It counts as playing, so the music doesn't rest during a long straight run, and
  // a Score's band can pick up with the speed (core/score.js flow()).
  flow(f) {
    if (!ctx || readLevel() === 'off' || gone() || toy) return;
    played = nowS();
    if (ctx.state === 'suspended' && !stale) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* the next touch will */ } }
    if (band) { try { band.player.flow(f, ctx.currentTime); } catch (e) { note(e); } }
  },
  // The music's beat, for a game that moves in time with it: the length of an eighth note
  // in seconds, and how long ago the last one fell. Null with no Score playing.
  get beat() {
    if (!band) return null;
    const p = band.player, E = p.E, since = p.out.now() - p.zero;
    return { eighth: E, since: ((since % E) + E) % E, count: Math.floor(since / E) };
  },
  get band() { return band ? { id: band.S.id, started: band.started, section: band.player.sec, pace: band.player.G } : null; },

  // A sound that is not a note, made by the game as samples at ctx's rate: `make(rate)`
  // returns a Float32Array. Played dry and quietly beside the music, at the chosen volume.
  noise(make, gain = 0.5) {
    if (!ctx || readLevel() === 'off' || gone()) return;
    try {
      const data = make(ctx.sampleRate), buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buf.getChannelData(0).set(data);
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; g.gain.value = gain;
      src.connect(g); g.connect(ctx.master || ctx.fader || ctx.destination);
      src.start();
    } catch (e) { note(e); }
  },

  play(name, opts) {
    haptics.heard(name);
    if (!ctx || readLevel() === 'off' || gone() || toy) return;
    if (name !== 'tap' && (ROLE[name] || SOUNDS[name])) {
      played = nowS();
      // Rested after a long quiet spell, and play has started again without a touch.
      if (ctx.state === 'suspended' && !stale) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* the next touch will */ } }
    }
    if (band) {
      try { if (ROLE[name]) { const [kind, o] = wayFor(band.S, name, opts || {}); band.player.event(kind, { ...o, tapped: o.tapped !== false && nowS() - touched < 0.25 && !(o.delay > 0.05) }); } } catch (e) { note(e); }
      return;
    }
    const make = SOUNDS[name];
    if (!make) return;
    try {
      const o = opts || {};
      const r = liveRig();
      if (!r) return;
      const t0 = ctx.currentTime + 0.004 + (o.delay || 0), tau = LETS_GO[name] ? LETS_GO[name](o) : 0;
      if (tau) letGo(t0, tau);
      const struck = playNotes(r, make(o, memory), t0);
      if (HOLDERS[name]) holding = struck;
    } catch (e) { note(e); /* a missed sound is not worth stopping the game for */ }
  },

  // Plays one catalog entry, with a short demonstration where a sound varies.
  // With a Score on, an example is played by the same instruments but apart from the
  // game's own music, so listening never disturbs a game in progress.
  demo(name, kind) {
    const say = (what, o) => {
      if (!band) return this.play(what, o);
      if (!ctx || readLevel() === 'off' || !ROLE[what]) return;
      try { band.preview.event(...wayFor(band.S, what, o || {})); } catch (e) { note(e); }
    };
    if (kind === 'ranks') [1, 4, 7, 10, 13].forEach((rank, i) => say('home', { rank, delay: i * (band ? 0.6 : 0.3) }));        // (with a Score on, far enough apart not to count as a run)
    else if (kind === 'run') [1, 2, 3, 4, 5].forEach((n, i) => say('chain', { n, delay: i * (band ? 0.6 : 0.3) }));
    else if (kind === 'joins') [[4], [16], [64, 256], [1024]].forEach((values, i) => say('merge', { values, delay: i * (band ? 0.6 : 0.45) }));
    else say(name);
  },

  get state() { return ctx ? ctx.state : 'not started'; },
  get trouble() { return trouble; },
};

// Renders notes to samples without playing them: [left, right]. Used by the sound checks.
export async function renderNotes(notes, seconds = 6, rate = 44100, id = DEFAULT_INSTRUMENT) {
  const ac = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  playNotes(rig(ac, id, 1), notes, 0.01);
  const buf = await ac.startRendering();
  return [buf.getChannelData(0), buf.getChannelData(1)];
}

export function render(name, opts = {}, seconds = 6, rate = 44100, id = DEFAULT_INSTRUMENT) {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return renderNotes(SOUNDS[name](opts, makeMemory(rnd)), seconds, rate, id);
}
