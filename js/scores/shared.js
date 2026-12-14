// What the Scores share: the plan every one of them follows, and the instruments that
// more than one of them uses.
//
// The plan (Jack approved it in "Overture", 2026-12-06): three sections that move on as the
// game gets further along; the harmony moving by itself at the end of each four-note
// phrase; a line that is held and sings where the instruments allow it; and warmth placed
// where a phone's speaker can play it (bass notes sounded between about 130 and 260 Hz,
// with the true bass an octave under for headphones).
//
// A part names its instrument: `voice` (built in code, core/voices.js), or a recording
// (core/recordings.js) through rec() and hit() below.
//   attack, release  how a recorded note is eased in and out, in seconds
//   level            its loudness beside the other parts
//   soften           takes the edge off: sound above this many Hz is turned down
export { roll, below, pad, still, THIRDS } from '../core/score.js';

// A moment between this move and the next (on an eighth note of the Score's tempo, when
// the player keeps time: core/score.js).
export const at = (x, f, fn) => fn(x.grid ? x.grid(x.t + f * x.G) : x.t + f * x.G);
// How many notes of a chord the long soft chords hold: two at the start of a game, four by
// the last third, and near the end a fifth an octave up. (x.stage runs 0 to 5.)
export const voices = (x, bed) => { const v = bed.slice(0, [2, 3, 3, 4, 4, 4][x.stage]); if (x.stage === 5 && bed.length >= 3) v.push(bed[1] + 12); return v; };
// How many notes the band fits between two of the player's: one, then two, then three.
export const fills = x => [1, 1, 2, 3, 3, 3][x.stage];
export const rec = (bank, opt = {}) => ({ voice: 'rec', opt: { bank, ...opt } });
export const hit = (bank, opt = {}) => ({ voice: 'hit', opt: { bank, ...opt } });

export const wind = (bank, level) => rec(bank, { attack: 0.04, release: 0.3, level });
export const HARP = rec('harp', { release: 0.4, level: 1.5 });
export const UPRIGHT = rec('bass', { release: 0.12, level: 1.6 });                               // a plucked double bass
export const CPIZZ = rec('cellopizz', { release: 0.15, level: 1.2 });                            // plucked cellos: the bass a phone can sound
export const SECTION = rec('strings', { attack: 0.7, release: 1.6, level: 0.5, soften: 3000 });  // a slow soft chord
export const SINGING = rec('strings', { attack: 0.12, release: 0.5, level: 0.9, soften: 2400 }); // a held line
export const HORN = rec('horn', { attack: 0.15, release: 0.7, level: 1 });
export const FIDDLE = rec('fiddle', { attack: 0.05, release: 0.25, level: 1.1, soften: 2600 });  // a solo violin, played as a fiddle
export const VIOLIN = rec('fiddle', { attack: 0.07, release: 0.4, level: 1.1, soften: 2400 });   // the same violin, singing
export const organ = (opt = {}) => rec('organ', { attack: 0.06, release: 0.5, level: 0.5, ...opt });   // a pipe organ's quiet stop
export const K = (root, bed, high, a, b) => ({ root, bed, high, phrases: [a, b] });

// A lost game: the tune falls a few notes, slowing, and comes to rest. Returns the moment
// the last note sounds, for whatever is to land with it.
export function fall(x, part, notes, { from = 0.25, gap = 0.5, slow = 1.3, vel = 0.3, len } = {}) {
  let when = x.t + from, g = gap, last = when;
  notes.forEach((m, j) => { last = when; x.add(part, when, m, vel * (1 - 0.08 * j), len); when += g; g *= slow; });
  return last;
}
