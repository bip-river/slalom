// Crisp: Slalom's own Score (2026-12-13; element 23, round 1 draft A, Jack's pick, with all his
// answers: the Score's own theme carries the music, more of it the faster you go; a gate is one
// short note on its side that swings; every fifth gate in a row a bell; the last gate a landmark;
// a gate missed one soft low note; a flag brushed a knock; a fall two falling notes while the
// pulse sits out). Slalom is not a conductor game: the skier is racing, not playing notes. The
// music keeps its own time (a chord every bar or two, `onBar`) and listens to the run.
//
// A cold, bright race morning: exhilaration with play in it, snow squeaking, flags snapping, the
// clock running. A xylophone is the gates (dry, quick, wooden: a gate is a tap you hear exactly
// where it is), plucked violins carry the theme and the pulse that builds with speed over a
// plucked bass, sleigh bells come in when you're really moving, and a glockenspiel rings every
// fifth clean gate. G major with a Lydian lift in the middle third, 138 beats a minute.
//   - how fast the skier is going (the speed report, `flow`, 0 to 1, four times a second) sets how
//     much plays. Slow: the theme's long notes over held chords. Cruising: the whole theme and a
//     pulse. Fast (the wall, a Super-G): grace notes, the pulse doubled, sleigh bells on every beat.
//     The tempo never changes, so the theme is always the same tune and can be learned.
//   - a gate made: one xylophone note on its side of the slope (`gateNote`). The course's last
//     gate: the xylophone runs up the whole chord and the sleigh bells shake.
//   - a jump: the pulse holds its breath in the air; a landing in the zone, a timpani and a bell.
//   - the run is the journey: three sections by how far down the course (thirds), the chords
//     changing twice as often on the last third.
// What the game reports (js/games/slalom.js; core/sound.js WAYS turns each into what the Score
// hears): deal, gate { streak, last, side } (flip { gate }, the last gate home { last }), gatemiss
// (invalid { miss }), brush { side, pole?, edge? } (flip { brush }), spill (invalid { fall }),
// skijump (flip { jump }), zone (home { land }), glow (home { glow }), win / over, select (Hint),
// flow { f } (sound.flow), and progress.
// Recordings: VCSL xylophone (medium mallets), sleigh bells, woodblock, timpani; VSCO 2 violin
// and cello pizzicato, violas, glockenspiel (CC0).
import { roll } from '../core/score.js';
import { rec, hit } from './shared.js';

const pc = m => ((m % 12) + 12) % 12;
const within = (pcs, lo, hi) => { const out = []; for (let m = lo; m <= hi; m++) if (pcs.includes(pc(m))) out.push(m); return out; };
// A chord, built the same way in every draft from its root, its notes (semitones over the root),
// its colors (notes the gates may also use: a ninth, a sixth) and the theme over it, a bar at a
// time: [eighth note, note, length in eighths, level], level 0 the long notes (always), 1 the
// rest of the tune (once moving), 2 grace notes (fast). R: the draft's registers.
const chordOf = R => (root, ivs, colors = [], tune = [[]]) => {
  let b = root; while (b < 45) b += 12; while (b > 56) b -= 12;
  const pcs = ivs.map(i => pc(root + i)), lead = [...pcs, ...colors.map(i => pc(root + i))];
  const third = within([pcs[1]], 57, 68)[0], fifth = within([pcs[2]], b + 1, b + 12)[0];
  const ladder = within(lead, R.gate[0], R.gate[1]);
  return { root: b, bed: [b, fifth, b - 12, third], ladder, high: within(pcs, R.high, R.high + 16).slice(0, 3), pulse: within(pcs, R.pulse[0], R.pulse[1]),
    low: within(pcs, R.low[0], R.low[1]), tune, phrases: [ladder.slice(1, 5), ladder.slice(2, 6)] };
};

// The note of a gate (Jack's pick, "swing"): a left gate a note below the middle of the chord, a
// right gate a note above it, wider as the row of clean gates grows. Gates alternate sides, so a
// clean run is a pendulum inside the harmony.
function gateNote(x, side, streak) {
  const L = x.C.ladder, mid = Math.floor(L.length / 2);
  const span = 1 + Math.min(2, Math.floor((streak || 0) / 5)), k = ((streak || 1) - 1) % span;
  return side < 0 ? L[Math.max(0, mid - 1 - k)] : L[Math.min(L.length - 1, mid + 1 + k)];
}
// A gate: its note on its side; every fifth in a row, a bell over it, higher the longer the row.
function gate(me, x, part, vel, len, bell) {
  const o = x.o || {}, m = gateNote(x, o.side || 1, o.streak);
  x.add(part, x.t, m, vel * (0.8 + 0.4 * (me.flow || 0)), len);
  if (o.streak && o.streak % 5 === 0 && bell) {
    const H = x.C.high, i = o.streak / 5 - 1;
    let b = H[i % H.length] + 12 * Math.floor(i / H.length); while (b > 100) b -= 12;
    x.add(bell, x.t + 0.04, b, Math.min(0.22, 0.12 + 0.02 * i), 3);
  }
}
const letGo = (me, x, after = 0.3) => { if (me.held && !me.held.gone) me.held.dur = Math.min(me.held.dur, x.t - me.held.t + after); me.held = null; };

// The theme, one bar of it (from the Score's groove): what of it plays depends on the speed. A
// note is held until the next note that plays, so at a slow pace the long notes fill the bar.
function theme({ add, t0, E, fresh, flow, swing }, me, C, part, vel, down) {
  me.bi = fresh || me.tuneC !== C ? 0 : (me.bi || 0) + 1; me.tuneC = C;
  const bar = C.tune[me.bi % C.tune.length] || [], tier = down ? 0 : flow < 0.3 ? 0 : flow < 0.75 ? 1 : 2;
  const at = k => t0 + (k - k % 2) * E + (k % 2 ? 2 * E * (swing || 0.5) : 0);
  const on = bar.filter(([, , , lv]) => lv <= tier);
  on.forEach(([k, m, len], j) => { const end = j + 1 < on.length ? on[j + 1][0] : 8; add(part, at(k), m, vel * (0.9 + 0.2 * flow), Math.max(len, end - k) * E + 0.12); });
}

const common = {
  game: 'slalom', collection: 'Slalom', onBar: 0, drop: 999, spread: 0.6,
  sectionAt: (homes, p) => (p >= 2 / 3 ? 2 : p >= 1 / 3 ? 1 : 0),
  amb: { level: 1, hold: 'bed', notes: 'bed', bars: 2, low: null, arp: null, holdVel: 0.2 },
};
// how much of the pulse: by speed (f, 0 to 1) and how far down (s: 0 to 2), and none in the air
const pulseOf = (f, s) => (f < 0.3 ? 0 : f < 0.55 ? 1 : f < 0.8 ? 2 : 3) + (s >= 2 && f >= 0.3 ? 1 : 0);


const R = { gate: [67, 88], high: 86, pulse: [62, 79], low: [43, 55] };
const A = chordOf(R);
const XYLO = rec('xylo', { release: 0.25, level: 0.9 });
const VPIZZ = rec('violinpizz', { release: 0.25, level: 1.0 });
const CPIZZ = rec('cellopizz', { release: 0.3, level: 1.1 });
const AVIOLA = rec('violas', { attack: 1.0, release: 2.0, level: 0.16, soften: 2200 });
const GLOCK = rec('glock', { release: 1.2, level: 0.5 });

// The graded medal moment (round 2): each medal a step up from the one below, in length, in how
// many instruments, in how rich the chord.
//   Bronze: modest. The xylophone climbs, a soft timpani, the plucked strings call G-B-D, a bell.
//   Silver: brighter. The same over a harp sweeping up the chord, the call answered higher, sleigh
//     bells, a second bell above the first.
//   Gold: grand. A timpani roll into the landing, the horns take the call under the plucked
//     strings, bowed cellos and the whole band hold the chord, a second landing with the timpani,
//     a rolled run of bells and gold leaf in the glockenspiel coming down.
//   Diamond: refined. (crown) gold's arrival made broader, horns holding a wide chord; then, or
//     (crystal) alone, a chime tree as the case opens, the harp sweeping up four octaves of G
//     Lydian, bowed strings blooming into G major ninth, and wine glasses singing a slow line with
//     the Lydian C sharp leaning on the D (a stone catching the light), glints of glockenspiel
//     with the drawn star glints, a last rolled harp chord and the chime tree falling away.
function ladder(x, m, t, hit, crystal) {
  const at = (d, ...a) => x.add(a[0], hit + d, ...a.slice(1));
  if (m === 1) {
    roll(x, 'run', t, [67, 71, 74], (hit - t - 0.04) / 3, j => 0.05 + 0.01 * j, 0.4);
    at(0, 'timp', { which: 0 }, 0.12, 2);
    [43, 50].forEach(n => at(0, 'bed', n, 0.13, 4));
    at(0, 'bass', 31, 0.17, 2.2);
    [[0.1, 79], [0.26, 83], [0.42, 86, 1.2]].forEach(([d, n, len]) => at(d, 'lead', n, 0.16, len || 0.45));
    at(0.42, 'bells', 91, 0.08, 3);
    return;
  }
  if (m === 2) {
    roll(x, 'run', t, [67, 71, 74, 79], (hit - t - 0.04) / 4, j => 0.06 + 0.012 * j, 0.4);
    at(0, 'timp', { which: 0 }, 0.16, 2);
    roll(x, 'harp', hit, [55, 59, 62, 67, 71, 74, 79, 83], 0.05, j => 0.09 + 0.008 * j, 2.4);
    [43, 50, 55].forEach(n => at(0, 'bed', n, 0.16, 5));
    at(0, 'bass', 31, 0.2, 2.5);
    [[0.12, 79], [0.3, 83], [0.48, 86, 1]].forEach(([d, n, len]) => at(d, 'lead', n, 0.18, len || 0.45));
    at(0.12, 'bells', 91, 0.1, 3);
    [[1.0, 86], [1.18, 88], [1.36, 91, 1.6]].forEach(([d, n, len]) => at(d, 'lead', n, 0.19, len || 0.45));
    [1.0, 1.18, 1.36].forEach((d, j) => at(d, 'sleigh', { which: j ? 1 : 0 }, 0.12, 0.8));
    at(1.36, 'bells', 95, 0.12, 3.2);
    return;
  }
  const gold = (k, loud) => {           // gold's arrival (k: how much wider, for Diamond's crown)
    [-0.36, -0.27, -0.18, -0.09].forEach((d, j) => at(d, 'timp', { which: 0 }, 0.05 + 0.025 * j, 1));
    roll(x, 'run', hit - 0.02, [67, 71, 74, 79, 83, 86, 91], 0.04, j => 0.08 + 0.01 * j, 0.6);
    at(0, 'timp', { which: 0 }, 0.2 * loud, 2.4);
    at(0, 'bass', 31, 0.22 * loud, 2.6);
    at(0, 'cellos', 43, 0.2 * loud, 4.5 + k);
    [43, 50, 55, 59].forEach(n => at(0, 'bed', n, 0.17 * loud, 5 + k));
    [[0.1, 55], [0.28, 59], [0.46, 62, 1.3 + k]].forEach(([d, n, len]) => at(d, 'horn', n, 0.2 * loud, len || 0.5));
    [[0.1, 79], [0.28, 83], [0.46, 86, 1.1]].forEach(([d, n, len]) => at(d, 'lead', n, 0.17 * loud, len || 0.45));
    at(0.1, 'bells', 91, 0.11 * loud, 3);
  };
  if (m === 3) {
    gold(0, 1);
    [[1.05, 62], [1.23, 64], [1.41, 67, 1.8]].forEach(([d, n, len]) => at(d, 'horn', n, 0.2, len || 0.5));
    [[1.05, 86], [1.23, 88], [1.41, 91, 1.6]].forEach(([d, n, len]) => at(d, 'lead', n, 0.19, len || 0.45));
    [1.05, 1.23, 1.41, 1.59, 1.77].forEach((d, j) => at(d, 'sleigh', { which: j % 2 }, 0.13, 0.8));
    at(1.41, 'timp', { which: 0 }, 0.2, 2.4);
    at(1.41, 'bass', 43, 0.22, 2.2);
    [55, 59, 62, 67].forEach(n => at(1.41, 'bed', n, 0.16, 4.5));
    roll(x, 'bells', hit + 1.6, [91, 95, 98, 103], 0.11, 0.12, 4);
    [98, 95, 91, 95, 91, 86].forEach((n, j) => at(2.3 + j * 0.16, 'bells', n, 0.07 - 0.006 * j, 2.5));   // gold leaf coming down
    return;
  }
  // Diamond
  if (!crystal) gold(1.5, 1.05);
  x.add('shimmer', t + 0.05, { which: 0 }, 0.5, 4);                                  // the case opens
  const c = crystal ? 0 : 1.15;                                                        // when the crystal starts
  const lyd = [55, 57, 59, 61, 62, 64, 66];
  const gl = []; for (let o8 = 0; o8 < 4; o8++) lyd.forEach(n => gl.push(n + 12 * o8)); gl.push(103);
  roll(x, 'harp', hit + c, gl.filter(n => n <= 91), 0.028, j => 0.07 + 0.002 * j, 2.8);
  if (crystal) { at(0, 'timp', { which: 0 }, 0.1, 3); at(0, 'bass', 31, 0.14, 3); }
  at(c, 'cellos', 43, 0.14, 6); at(c + 0.1, 'cellos', 50, 0.1, 6);
  [55, 59, 62, 66].forEach((n, j) => at(c + 0.15 + 0.08 * j, 'bed', n, 0.15, 6.5));
  [[81, 0.5], [86, 0.7]].forEach(([n, d]) => at(c + d, 'vlns', n, 0.16, 5.5));
  // the wine glasses' line: G, B, D, the Lydian C sharp leaning on the D, then D and B under it
  [[0.9, 79, 1.2], [1.35, 83, 1.2], [1.8, 86, 1.4], [2.45, 85, 0.8], [2.85, 86, 2.4], [3.45, 83, 2.6]].forEach(([d, n, len]) => at(c + d, 'glass', n, 0.13, len));
  [[1.0, 98], [1.62, 103], [2.2, 95], [2.9, 98], [3.6, 103]].forEach(([d, n]) => at(c + d, 'bells', n, 0.05, 2.5));   // glints
  roll(x, 'harp', hit + c + 4.1, [43, 50, 55, 59, 62, 66, 69, 74], 0.07, j => 0.08 + 0.004 * j, 4);
  at(c + 4.1, 'glass', 79, 0.09, 3);
  x.add('shimmer', hit + c + 4.3, { which: 1 }, 0.4, 4);
}

export const Crisp = {
  ...common, id: 'crisp', bpm: 138, barsPer: [2, 1, 1],
  name: 'Crisp', players: 'xylophone, plucked strings, sleigh bells', leadName: 'Xylophone', leadIcon: 'marimba', leads: ['kalimba', 'harp'],
  touch: { part: 'tap', vel: 0.05, len: 0.3 },
  crown: { part: 'bells', vel: 0.08, top: 98 },
  cast: { keys: [55, 55, 55], chord: [['bed']], bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['bed', 7, 0.6]], top: 93, rolled: 0.03 },
  loud: 0.1, gain: 2.2, hall: { room: 0.8, damp: 0.5, wet: 0.2 }, most: 12,
  parts: {
    lead: { ...VPIZZ, vel: 1.1, len: 1.2, most: 6 }, tap: { ...XYLO, len: 0.8, most: 8 }, run: { ...XYLO, vel: 0.9, len: 0.6, most: 10 },
    pulse: { ...VPIZZ, len: 0.6, most: 8, pan: 0.15 }, bass: { ...CPIZZ, len: 1.4, most: 3, pan: -0.15 },
    bed: { ...AVIOLA, len: 9, most: 4 },
    bells: { ...GLOCK, len: 3, most: 6, pan: 0.1 },
    sleigh: { ...hit('sleigh', { level: 0.45, release: 0.3 }), len: 0.8, pan: 0.25 },
    knock: { ...hit('woodblock', { level: 0.35, release: 0.08 }), len: 0.2 },
    timp: { ...hit('timpani', { level: 0.45, release: 0.6 }), len: 2 },
    // only for the medal moment's higher rungs (gold, Diamond): a harp, horns, bowed strings,
    // wine glasses and a chime tree
    harp: { ...rec('harp', { release: 0.7, level: 0.6 }), len: 3, most: 16, pan: -0.1 },
    horn: { ...rec('horn', { attack: 0.1, release: 0.9, level: 0.9 }), len: 2, most: 4, pan: -0.05 },
    vlns: { ...rec('violins', { attack: 0.6, release: 2.2, level: 0.32, soften: 3600 }), len: 5, most: 4, pan: 0.1 },
    cellos: { ...rec('cellos', { attack: 0.5, release: 2.2, level: 0.4, soften: 2000 }), len: 5, most: 2, pan: -0.1 },
    glass: { ...rec('wineglass', { attack: 0.05, release: 1.4, level: 0.75, soften: 4600 }), len: 2.5, most: 4, pan: 0.05 },
    shimmer: { ...hit('marktrees', { level: 0.13, release: 1.4 }), len: 4, most: 2, pan: 0.25 },
  },
  sections: [
    [A(43, [0, 4, 7], [2, 9], [[[0, 79, 2, 0], [2, 81, 1, 2], [3, 83, 1, 1], [4, 86, 3, 0], [7, 83, 1, 2]], [[0, 81, 2, 1], [2, 79, 2, 0], [4, 76, 2, 1], [6, 74, 2, 1]]]),
      A(40, [0, 3, 7], [2], [[[0, 79, 3, 0], [3, 78, 1, 2], [4, 76, 2, 1], [6, 71, 2, 1]], [[0, 74, 4, 0], [4, 76, 2, 1], [6, 78, 2, 2]]]),
      A(48, [0, 4, 7], [2, 9], [[[0, 76, 2, 1], [2, 79, 2, 0], [4, 84, 4, 0]], [[0, 83, 2, 1], [2, 81, 2, 1], [4, 79, 4, 0]]]),
      A(50, [0, 4, 7], [2], [[[0, 78, 3, 0], [3, 79, 1, 2], [4, 81, 2, 1], [6, 78, 2, 1]], [[0, 74, 6, 0], [6, 76, 1, 2], [7, 78, 1, 2]]])],
    [A(48, [0, 4, 7], [2, 6], [[[0, 84, 2, 0], [2, 83, 1, 2], [3, 81, 1, 1], [4, 79, 4, 0]]]),
      A(43, [0, 4, 7], [2], [[[0, 83, 3, 0], [3, 81, 1, 2], [4, 79, 2, 1], [6, 74, 2, 1]]]),
      A(45, [0, 3, 7], [2], [[[0, 76, 2, 0], [2, 79, 2, 1], [4, 84, 3, 0], [7, 83, 1, 2]]]),
      A(50, [0, 4, 7], [2, 5], [[[0, 81, 4, 0], [4, 79, 2, 1], [6, 78, 2, 1]]])],
    [A(40, [0, 3, 7], [2], [[[0, 83, 2, 0], [2, 86, 2, 1], [4, 88, 4, 0]]]),
      A(48, [0, 4, 7], [2, 6], [[[0, 84, 2, 0], [2, 83, 1, 2], [3, 84, 1, 2], [4, 88, 4, 0]]]),
      A(43, [0, 4, 7], [2], [[[0, 86, 3, 0], [3, 83, 1, 2], [4, 79, 2, 1], [6, 83, 2, 1]]]),
      A(50, [0, 4, 7], [2], [[[0, 81, 2, 0], [2, 78, 2, 1], [4, 81, 2, 1], [6, 86, 2, 0]]])],
  ],
  state: () => ({ downUntil: -9, airUntil: -9 }),
  groove(g) {
    const { add, t0, E, s, n, C, flow, ended } = g;
    if (ended) return;
    const down = t0 < this.downUntil, air = t0 < this.airUntil, k = down || air ? 0 : pulseOf(flow, s), P = C.pulse, v = 0.06 + 0.07 * flow;
    theme(g, this, C, 'lead', 0.16, down);
    if (!air && (s >= 1 || flow > 0.2)) add('bass', t0, C.low[0], 0.15 + 0.05 * flow, 1.4);
    if (k >= 2) add('bass', t0 + 4 * E, C.low[1] || C.low[0] + 7, 0.12, 1.2);
    const slots = [[], [2, 6], [0, 2, 4, 6], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]][Math.min(4, k)];
    slots.forEach((e, j) => add('pulse', t0 + e * E, P[(n * 2 + j) % P.length] + (k >= 4 && e % 2 ? 12 : 0), v * (e % 2 ? 0.7 : 1), 0.6));
    // really moving: the sleigh bells, a shake on 2 and 4, then every beat
    if (k >= 2) for (const e of k >= 3 ? [0, 2, 4, 6] : [2, 6]) add('sleigh', t0 + e * E, { which: 0 }, 0.07 + 0.05 * flow, 0.8);
  },
  arrive(x) { roll(x, 'run', x.t, x.C.ladder.slice(1, 5), 0.06, j => 0.07 + 0.01 * j, 0.5); },
  intro(x) {
    x.add('bed', x.t, 43, 0.16, 6); x.add('bed', x.t + 0.2, 50, 0.12, 6);
    roll(x, 'run', x.t + 0.3, [67, 71, 74, 79], 0.08, j => 0.08 + 0.01 * j, 0.6);
    x.add('sleigh', x.t + 0.7, { which: 1 }, 0.1, 0.8);
  },
  lead(x, note) { x.add('lead', x.t, note, 0.16, 1.2); },
  flip(x) {
    const o = x.o || {};
    if (o.gate) return gate(this, x, 'tap', 0.2, 0.8, 'bells');
    if (o.brush) { x.add('knock', x.t, { which: 0 }, o.pole ? 0.22 : 0.1, 0.2); if (o.pole) x.add('tap', x.t + 0.01, x.C.low[0] + 24, 0.06, 0.3); return; }
    if (o.jump) { this.airUntil = x.t + 0.7; roll(x, 'run', x.t, x.C.ladder.slice(2, 6), 0.05, 0.08, 0.4); return; }
    x.add('bells', x.t, x.C.high[0], 0.08, 2.5);                  // Hint
  },
  home(x) {
    const o = x.o || {};
    if (o.last) {                                                // the last gate: up the whole chord, the bells shake
      roll(x, 'run', x.t, x.C.ladder, 0.045, j => 0.1 + 0.008 * j, 0.6);
      x.add('sleigh', x.t, { which: 0 }, 0.18, 0.8); x.add('timp', x.t, { which: 0 }, 0.16, 2);
      return;
    }
    if (o.land) { x.add('timp', x.t, { which: 0 }, 0.14, 2); x.add('bells', x.t + 0.02, x.C.high[1], 0.14, 3); return; }
    x.add('bells', x.t, x.C.high[0], 0.1, 3);                     // slush skied smooth
  },
  // a gate missed: one soft low note, out of the chord's way (no buzzer). A fall: the music
  // stumbles, two soft falling notes, and the pulse sits out while the skier gets up (no thud).
  invalid(x) {
    const o = x.o || {}, L = x.C.ladder;
    if (!o.fall) { x.add('tap', x.t, L[0] - 1 > 60 ? L[0] - 1 : L[0], 0.1, 0.5); return; }
    letGo(this, x); this.downUntil = x.t + 2.4; x.hush?.(['pulse', 'sleigh', 'lead']);
    const m = L[Math.floor(L.length / 2)];
    x.add('run', x.t, m, 0.12, 0.5); x.add('run', x.t + 0.16, L[Math.max(0, L.indexOf(m) - 2)], 0.1, 0.8);
  },
  // The medal moment (Slalom's CEREMONY sound 'tiers', 2026-12-13): timed with the finish card.
  // The xylophone climbs as the medal falls; as it lands (o.at.medal) a timpani and the chord,
  // and a fanfare that grows with the medal: bronze a three-note call, silver the call answered
  // with sleigh bells, gold the whole call over a rolled timpani with bells and the band, Diamond
  // all that and a glockenspiel shimmering down from the top. Then each goal won this run rings
  // a bell, each a step higher (o.at.chips, o.at.gap apart), as its chip lights up.
  // o.graded (round 2, Jack: each medal more pleasing to hear than the one before, Diamond
  // refined and elite): see `ladder`.
  ceremony(x) {
    const o = x.o, t = x.t, A = o.at || { medal: 0.36, chips: 1.5, gap: 0.3 }, m = o.medal || 0, hit = t + A.medal;
    letGo(this, x);
    if (m && o.graded) ladder(x, m, t, hit, !!o.crystal);
    else if (m) {
      roll(x, 'run', t, [67, 71, 74, 79], (A.medal - 0.04) / 4, j => 0.06 + 0.012 * j, 0.4);
      x.add('timp', hit, { which: 0 }, 0.14 + 0.03 * m, 2);
      [43, 50, 55, 59].slice(0, 2 + Math.min(2, m)).forEach(m2 => x.add('bed', hit, m2, 0.14 + 0.02 * m, 5));
      x.add('bass', hit, 31, 0.18 + 0.03 * m, 2.5);
      const call = [[0, 79], [0.18, 83], [0.36, 86, 1.4]];
      call.forEach(([d, n, len]) => x.add('lead', hit + 0.12 + d, n, 0.17 + 0.01 * m, len || 0.5));
      x.add('bells', hit + 0.12, 91, 0.09 + 0.02 * m, 3);
      if (m >= 2) {
        [[0.9, 86], [1.08, 88], [1.26, 91, 1.6]].forEach(([d, n, len]) => x.add('lead', hit + d, n, 0.18, len || 0.5));
        [0.9, 1.08, 1.26].forEach((d, j) => x.add('sleigh', hit + d, { which: j ? 1 : 0 }, 0.1 + 0.02 * m, 0.8));
        x.add('bells', hit + 1.26, 95, 0.1 + 0.02 * m, 3);
      }
      if (m >= 3) {
        [-0.24, -0.16, -0.08].forEach((d, j) => x.add('timp', hit + d, { which: 0 }, 0.06 + 0.02 * j, 1));
        roll(x, 'run', hit + 0.12, [67, 71, 74, 79, 83, 86, 91], 0.045, j => 0.08 + 0.01 * j, 0.6);
        x.add('timp', hit + 1.26, { which: 0 }, 0.18, 2);
        [55, 59, 62].forEach(n => x.add('bed', hit + 1.26, n, 0.14, 4));
        x.add('bass', hit + 1.26, 43, 0.2, 2);
        roll(x, 'bells', hit + 1.5, [91, 95, 98], 0.12, 0.12, 4);
      }
      if (m >= 4) for (let j = 0; j < 9; j++) x.add('bells', hit + 1.9 + j * 0.09, [103, 98, 95, 91, 98, 95, 91, 86, 91][j], 0.07 - 0.004 * j, 2.5);
    } else if (o.best) {
      roll(x, 'run', t + A.medal, [67, 71, 74, 79, 83], 0.06, j => 0.08 + 0.01 * j, 0.6);
      [43, 50, 55].forEach(n => x.add('bed', t + A.medal, n, 0.14, 4));
    }
    const lad = [79, 83, 86, 91, 95];
    for (let i = 0; i < (o.goals || 0); i++) {
      const when = t + A.chips + A.gap * i, n = lad[Math.min(lad.length - 1, i + (m >= 3 ? 1 : 0))];
      if (o.graded && m === 4) { x.add('glass', when, n - 12 + (i === 3 ? 0 : 0), 0.1, 2); x.add('bells', when + 0.02, n, 0.08, 3); }
      else { x.add('bells', when, n, 0.12, 3); x.add('tap', when, n - 12, 0.08, 0.6); }
    }
  },
  win(x) {
    if (x.o && x.o.ceremony) return this.ceremony(x);
    const t = x.t, home = t + 1.0; letGo(this, x);
    roll(x, 'run', t, [67, 71, 74, 79, 83, 86, 91], 0.06, j => 0.09 + 0.01 * j, 0.6);
    [43, 50, 55, 59].forEach(m => x.add('bed', home, m, 0.2, 6));
    x.add('bass', home, 31, 0.24, 2.5); x.add('timp', home, { which: 0 }, 0.18, 2);
    [0, 0.22, 0.44].forEach(d => x.add('sleigh', home + d, { which: d ? 1 : 0 }, 0.14, 0.8));
    roll(x, 'bells', home + 0.3, [91, 95, 98], 0.16, 0.12, 4);
    [79, 83, 86].forEach((m, j) => x.add('lead', home + 0.6 + j * 0.22, m, 0.18, j === 2 ? 2 : 0.6));
  },
  // the open hill's last chance gone: the xylophone walks down and stops short of home
  over(x) {
    const t = x.t; letGo(this, x);
    [79, 76, 74, 71].forEach((m, j) => x.add('tap', t + 0.3 + j * 0.4, m, 0.14 - 0.015 * j, 0.9));
    [40, 47, 55].forEach(m => x.add('bed', t + 0.2, m, 0.16, 5));
    x.add('bass', t + 1.9, 40, 0.14, 2);
  },
};
