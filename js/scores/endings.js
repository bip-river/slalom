// Four more ways to end a won game, and four more for a lost one, for every Score. With
// the ending each Score writes for itself (its win and its over) that makes five of each.
// They are written once, here, as harmony and a line, and played by each Score's own
// instruments: a Score's `cast` says which of its parts take each role.
//   keys    the home note of each section's key, as a note number from 48 to 59 (for a
//           section in a minor key, its relative major)
//   chord   the parts that hold a chord: [part, strength]. `rolled` is the seconds between
//           a chord's notes where it is plucked or strummed
//   bass    [part, semitones up or down]
//   sing    the instrument with the tune: [part, semitones]
//   ring    bells: [part, semitones]
//   hold    instruments that hold one note through a won game's last chord:
//           [part, semitones above the home note, strength]
//   top     the highest note the tune and bells may reach (96 unless given)
//   level   how strongly this band plays these endings, [a won game's, a lost game's], so
//           that they are as loud as the ending the Score wrote for itself (measured:
//           node tools/audition/scores.mjs level)
// Notes below are in semitones above the home note: 0 do, 2 re, 4 mi, 5 fa, 7 so, 9 la, 11 ti.
const fit = (m, top) => { while (m > top) m -= 12; return m; };
const chord = (x, c, when, k, semis, vel, len) => { for (const [part, scale = 1] of c.chord) semis.forEach((s, j) => x.add(part, when + j * (c.rolled || 0), k + s, vel * scale, len)); };
const bass = (x, c, when, k, s, vel, len) => { for (const [part, shift = 0] of c.bass) x.add(part, when, k + s + shift, vel, len); };
const sing = (x, c, when, k, s, vel, len) => { for (const [part, shift = 0] of c.sing) x.add(part, when, fit(k + 12 + s + shift, c.top ?? 96), vel, len); };
const ring = (x, c, when, k, s, vel, len) => { for (const [part, shift = 0] of c.ring) x.add(part, when, fit(k + 24 + s + shift, c.top ?? 96), vel, len); };
const hold = (x, c, when, k, len) => { for (const [part, s, scale = 1] of c.hold || []) x.add(part, when, k + s, 0.28 * scale, len); };

export const win = [
  // Amen: the chord a fourth up, then home. Broad and warm, where a Score's own ending arrives with a flourish.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t, home = t + 1.5;
    chord(x, c, t, k, [-7, 0, 5, 9], 0.26, 1.9); bass(x, c, t, k, -7, 0.32, 1.6);
    sing(x, c, t, k, 9, 0.34, 0.9); sing(x, c, t + 0.75, k, 5, 0.34, 0.9);
    chord(x, c, home, k, [0, 4, 7, 12, 16], 0.28, 7); bass(x, c, home, k, 0, 0.38, 4); hold(x, c, home, k, 5.5);
    sing(x, c, home, k, 4, 0.38, 5);
    [7, 12, 16].forEach((s, j) => ring(x, c, home + 0.2 + j * 0.16, k, s, 0.26 - j * 0.02, 4));
  },
  // The walk up: two chords step toward home while the tune runs up the scale to meet them.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t, home = t + 1.5;
    chord(x, c, t, k, [2, 5, 9], 0.24, 0.9); bass(x, c, t, k, 2, 0.3, 0.8);
    chord(x, c, t + 0.75, k, [-5, -1, 2, 5], 0.26, 0.9); bass(x, c, t + 0.75, k, -5, 0.32, 0.8);
    [-5, -3, -1, 0, 2, 4, 5, 7, 9, 11].forEach((s, j) => sing(x, c, t + 0.1 + j * 0.13, k, s, 0.26 + j * 0.012, 0.5));
    chord(x, c, home, k, [0, 7, 12, 16, 19], 0.28, 7); bass(x, c, home, k, 0, 0.4, 4); hold(x, c, home, k, 5.5);
    sing(x, c, home, k, 12, 0.4, 5);
    [24, 19, 16, 12].forEach((s, j) => ring(x, c, home + 0.25 + j * 0.22, k, s, 0.26 - j * 0.02, 4));
  },
  // The fanfare: the home chord from the first note, the tune climbing straight up through it.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t, home = t + 0.85;
    bass(x, c, t, k, 0, 0.34, 2.5);
    [0, 4, 7, 12, 16, 19, 24].forEach((s, j) => sing(x, c, t + j * 0.1, k, s, 0.3 + j * 0.015, 0.6));
    chord(x, c, home, k, [0, 7, 12, 16, 19, 24], 0.28, 7); bass(x, c, home, k, 0, 0.4, 4); hold(x, c, home, k, 5.5);
    sing(x, c, home, k, 16, 0.38, 5);
    [12, 16, 19, 24, 28].forEach((s, j) => ring(x, c, home + 0.1 + j * 0.09, k, s, 0.2 + j * 0.015, 4));
  },
  // The long way home: one chord short of home the music turns aside, twice, and then arrives.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t, home = t + 2.6;
    chord(x, c, t, k, [-5, 2, 7, 11], 0.24, 1.0); bass(x, c, t, k, -5, 0.3, 0.9); sing(x, c, t, k, 14, 0.34, 0.9);
    chord(x, c, t + 0.85, k, [-3, 0, 4, 9], 0.22, 1.0); bass(x, c, t + 0.85, k, -3, 0.28, 0.9); sing(x, c, t + 0.85, k, 12, 0.32, 0.9);
    chord(x, c, t + 1.7, k, [-7, 0, 5, 9], 0.24, 1.1); bass(x, c, t + 1.7, k, -7, 0.3, 0.9); sing(x, c, t + 1.7, k, 17, 0.34, 0.9);
    chord(x, c, home, k, [0, 4, 7, 12, 16], 0.3, 7); bass(x, c, home, k, 0, 0.4, 4); hold(x, c, home, k, 5.5);
    sing(x, c, home, k, 16, 0.4, 5);
    ring(x, c, home + 0.2, k, 7, 0.26, 4); ring(x, c, home + 0.4, k, 12, 0.24, 4); ring(x, c, home + 1.0, k, 16, 0.2, 4);
  },
];

export const over = [
  // The half close: the tune steps down to rest a fifth above home, on an open chord. A question left open.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t;
    sing(x, c, t + 0.25, k, 4, 0.3, 1.2); sing(x, c, t + 1.0, k, 2, 0.28, 4);
    chord(x, c, t + 0.9, k, [-5, 2, 7], 0.15, 6); bass(x, c, t + 1.0, k, -5, 0.22, 4);
    ring(x, c, t + 2.8, k, 2, 0.11, 3);
  },
  // The quiet amen: the same two chords that can end a win, low and soft. Comfort where the others are wistful.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t;
    chord(x, c, t + 0.2, k, [-7, 0, 5], 0.16, 2.6); bass(x, c, t + 0.2, k, -7, 0.2, 2); sing(x, c, t + 0.3, k, 5, 0.28, 2);
    chord(x, c, t + 2.1, k, [0, 4, 7], 0.15, 5.5); bass(x, c, t + 2.1, k, 0, 0.22, 4); sing(x, c, t + 2.1, k, 4, 0.24, 4);
    ring(x, c, t + 3.4, k, 0, 0.1, 3);
  },
  // The echo: the last notes of the tune as the player left it, an octave down, slower, alone; then the home note.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t, said = x.said && x.said.length ? x.said.slice(-3) : [k + 28, k + 26, k + 24];
    said.forEach((m, j) => { for (const [part] of c.sing) x.add(part, t + 0.3 + j * 0.75 + j * j * 0.1, m - 12, 0.28 - j * 0.03, j === said.length - 1 ? 3.5 : 1.2); });
    const end = t + 0.3 + said.length * 0.85 + 0.6;
    bass(x, c, end, k, 0, 0.22, 4); chord(x, c, end, k, [0, 7], 0.11, 4.5);
  },
  // Suspended: the home chord with its third held back, and the tune stopping on the note that would resolve it.
  (x, c, sec) => {
    const k = c.keys[sec], t = x.t;
    chord(x, c, t + 0.2, k, [0, 5, 7], 0.16, 6.5); bass(x, c, t + 0.2, k, 0, 0.22, 5);
    sing(x, c, t + 0.4, k, 7, 0.28, 1.1); sing(x, c, t + 1.3, k, 5, 0.26, 4);
    ring(x, c, t + 3.1, k, 0, 0.1, 3);
  },
];

export const ENDINGS = { win, over };
