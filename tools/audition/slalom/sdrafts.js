// Three drafts of Slalom's own Score and sounds (element 23, round 1, 2026-12-13). Slalom is not
// a conductor game (Jack, 2026-12-13): the skier is racing, not playing notes. So the music keeps
// its own course (its harmony moves on by itself, a chord every bar or two, `onBar`, and its lead
// plays the Score's own theme over it) and listens to the run:
//   - how fast the skier is going (the speed report, `flow`, 0 to 1, four times a second, the same
//     one Powder added) sets how much of the music plays. Slow: the theme's long notes over held
//     chords. Cruising: the whole theme and a pulse under it. Fast (the wall, a Super-G): grace
//     notes, the pulse doubled, a shimmer on top. The tempo never changes, so the theme is always
//     the same tune and can be learned.
//   - a gate made is one short note of the chord, heard on its side of the slope: a left gate a
//     note below the middle of the chord, a right gate a note above it (`gateBy` 'swing'). Gates
//     alternate sides, so the run itself is a pendulum inside the harmony; a long run of clean
//     gates widens the swing. Every fifth gate in a row adds a bell, higher the longer the row.
//     The course's last gate is a landmark (each draft its own).
//   - a gate missed: one soft low note, out of the chord's way (no buzzer). A flag touched: a
//     small knock on its side, the pole. A fall: the music stumbles (two soft falling notes) and
//     its pulse sits out while the skier gets up. A jump: the pulse holds its breath in the air,
//     and a landing in the zone is a bright struck note. The finish: the win.
//   - the run is the journey: three sections by how far down the course (thirds), the chords
//     changing faster on the last third.
// What the game reports (js/games/slalom.js; core/sound.js WAYS turns each into what the Score
// hears): deal, gate { streak, last, side } (flip { gate }, the last gate home { last }), gatemiss
// (invalid { miss }), brush { side, pole?, edge? } (flip { brush }), spill (invalid { fall }),
// skijump (flip { jump }), zone (home { land }), glow (home { glow }), win / clear / over, select
// (Hint), flow { f } (sound.flow), and progress.
import { roll, still } from '../../../js/core/score.js';
import { rec, hit } from '../../../js/scores/shared.js';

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

// The note of a gate: 'swing' (left below the middle of the chord, right above it, wider as the
// row of clean gates grows), 'climb' (a step up the chord every gate, turning at the top) or
// 'one' (the same note every gate).
function gateNote(S, me, x, side, streak) {
  const L = x.C.ladder, mid = Math.floor(L.length / 2), by = S.gateBy;
  if (by === 'one') return L[mid];
  if (by === 'climb') {
    let i = (me.ci ?? mid - 1) + (me.cdir ?? 1);
    if (i >= L.length) { me.cdir = -1; i = L.length - 2; } else if (i < 0) { me.cdir = 1; i = 1; }
    return L[(me.ci = Math.max(0, Math.min(L.length - 1, i)))];
  }
  const span = 1 + Math.min(2, Math.floor((streak || 0) / 5)), k = ((streak || 1) - 1) % span;
  return side < 0 ? L[Math.max(0, mid - 1 - k)] : L[Math.min(L.length - 1, mid + 1 + k)];
}
// A gate: its note on its side; every fifth in a row, a bell over it, higher the longer the row.
function gate(S, me, x, part, vel, len, bell) {
  const o = x.o || {}, m = gateNote(S, me, x, o.side || 1, o.streak);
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
  game: 'slalom', collection: 'Slalom', onBar: 0, drop: 999, gateBy: 'swing', spread: 0.6,
  sectionAt: (homes, p) => (p >= 2 / 3 ? 2 : p >= 1 / 3 ? 1 : 0),
  amb: { level: 1, hold: 'bed', notes: 'bed', bars: 2, low: null, arp: null, holdVel: 0.2 },
};
// how much of the pulse: by speed (f, 0 to 1) and how far down (s: 0 to 2), and none in the air
const pulseOf = (f, s) => (f < 0.3 ? 0 : f < 0.55 ? 1 : f < 0.8 ? 2 : 3) + (s >= 2 && f >= 0.3 ? 1 : 0);

// ---------- A  Crisp: a cold, bright race morning ----------
// Exhilaration with play in it: snow squeaking, flags snapping, the clock running. A xylophone
// is the gates (dry, quick, wooden: a gate is a tap you hear exactly where it is), plucked
// strings carry the theme and the pulse that builds with speed, sleigh bells come in when you're
// really moving, and a glockenspiel rings every fifth clean gate. G major with a Lydian lift in
// the middle third, 138 beats a minute. The last gate: the xylophone runs up the whole chord and
// the sleigh bells shake.
const AR = { gate: [67, 88], high: 86, pulse: [62, 79], low: [43, 55] };
const A = chordOf(AR);
const XYLO = rec('xylo', { release: 0.25, level: 0.9 });
const VPIZZ = rec('violinpizz', { release: 0.25, level: 1.0 });
const CPIZZ = rec('cellopizz', { release: 0.3, level: 1.1 });
const AVIOLA = rec('violas', { attack: 1.0, release: 2.0, level: 0.16, soften: 2200 });
const GLOCK = rec('glock', { release: 1.2, level: 0.5 });

export const Crisp = {
  ...common, id: 'crisp', bpm: 138, barsPer: [2, 1, 1],
  name: 'Crisp', players: 'xylophone, plucked strings, sleigh bells', leadName: 'Xylophone', leadIcon: 'marimba', leads: ['marimba', 'pizzicato'],
  touch: { part: 'tap', vel: 0.05, len: 0.3 },
  crown: null,
  cast: { keys: [43, 43, 43], chord: [['bed']], bass: [['bass', -12]], sing: [['lead']], ring: [['bell']], hold: [['bed', 12, 0.6]], top: 93, rolled: 0.03 },
  loud: 0.1, gain: 2.2, hall: { room: 0.8, damp: 0.5, wet: 0.2 }, most: 12,
  parts: {
    lead: { ...VPIZZ, vel: 1.1, len: 1.2, most: 6 }, tap: { ...XYLO, len: 0.8, most: 8 }, run: { ...XYLO, vel: 0.9, len: 0.6, most: 10 },
    pulse: { ...VPIZZ, len: 0.6, most: 8, pan: 0.15 }, bass: { ...CPIZZ, len: 1.4, most: 3, pan: -0.15 },
    bed: { ...AVIOLA, len: 9, most: 4 },
    bell: { ...GLOCK, len: 3, most: 6, pan: 0.1 },
    sleigh: { ...hit('sleigh', { level: 0.45, release: 0.3 }), len: 0.8, pan: 0.25 },
    knock: { ...hit('woodblock', { level: 0.35, release: 0.08 }), len: 0.2 },
    timp: { ...hit('timpani', { level: 0.45, release: 0.6 }), len: 2 },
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
    if (o.gate) return gate(this, this, x, 'tap', 0.2, 0.8, 'bell');
    if (o.brush) { x.add('knock', x.t, { which: 0 }, o.pole ? 0.22 : 0.1, 0.2); if (o.pole) x.add('tap', x.t + 0.01, x.C.low[0] + 24, 0.06, 0.3); return; }
    if (o.jump) { this.airUntil = x.t + 0.7; roll(x, 'run', x.t, x.C.ladder.slice(2, 6), 0.05, 0.08, 0.4); return; }
    x.add('bell', x.t, x.C.high[0], 0.08, 2.5);                  // Hint
  },
  home(x) {
    const o = x.o || {};
    if (o.last) {                                                // the last gate: up the whole chord, the bells shake
      roll(x, 'run', x.t, x.C.ladder, 0.045, j => 0.1 + 0.008 * j, 0.6);
      x.add('sleigh', x.t, { which: 0 }, 0.18, 0.8); x.add('timp', x.t, { which: 0 }, 0.16, 2);
      return;
    }
    if (o.land) { x.add('timp', x.t, { which: 0 }, 0.14, 2); x.add('bell', x.t + 0.02, x.C.high[1], 0.14, 3); return; }
    x.add('bell', x.t, x.C.high[0], 0.1, 3);                     // slush skied smooth
  },
  // a gate missed: one soft low note out of the way; a fall: two falling notes, the pulse sits out
  invalid(x) {
    const o = x.o || {}, L = x.C.ladder;
    if (!o.fall) { x.add('tap', x.t, L[0] - 1 > 60 ? L[0] - 1 : L[0], 0.1, 0.5); x.add('knock', x.t, { which: 0 }, 0.08, 0.2); return; }
    letGo(this, x); this.downUntil = x.t + 2.4;
    const m = L[Math.floor(L.length / 2)];
    x.add('run', x.t, m, 0.12, 0.5); x.add('run', x.t + 0.16, L[Math.max(0, L.indexOf(m) - 2)], 0.1, 0.8);
    x.add('bass', x.t + 0.2, x.C.low[0], 0.12, 1.2);
  },
  win(x) {
    const t = x.t, home = t + 1.0; letGo(this, x);
    roll(x, 'run', t, [67, 71, 74, 79, 83, 86, 91], 0.06, j => 0.09 + 0.01 * j, 0.6);
    [43, 50, 55, 59].forEach(m => x.add('bed', home, m, 0.2, 6));
    x.add('bass', home, 31, 0.24, 2.5); x.add('timp', home, { which: 0 }, 0.18, 2);
    [0, 0.22, 0.44].forEach(d => x.add('sleigh', home + d, { which: d ? 1 : 0 }, 0.14, 0.8));
    roll(x, 'bell', home + 0.3, [91, 95, 98], 0.16, 0.12, 4);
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

// ---------- B  Race Day: the start hut, the crowd at the finish ----------
// Triumph and nerve: a race with a band at the bottom of the hill. An open trumpet carries the
// theme, a tune you could march to; a tubular glockenspiel is the gates (bright, ringing, a
// little like a bell rung for each gate, heard high over the band); a rope-tension snare is the
// pulse that builds with speed, a tuba on the downbeats, horns holding the chords. D major,
// 120 beats a minute, a chord every two bars until the last third. The last gate: the snare
// rolls, the brass hits the chord.
const BR = { gate: [86, 98], high: 93, pulse: [62, 76], low: [38, 50] };
const B = chordOf(BR);
const TRUMPET = rec('trumpet', { attack: 0.06, release: 0.45, level: 0.8, soften: 3200 });
const TGLOCK = rec('tubglock', { release: 1.6, level: 0.45 });
const TUBA = rec('tuba', { release: 0.2, level: 1.1 });
const BHORN = rec('horn', { attack: 0.5, release: 1.2, level: 0.5, soften: 2000 });

export const RaceDay = {
  ...common, id: 'raceday', bpm: 120, barsPer: [2, 2, 1],
  name: 'Race Day', players: 'trumpet, tubular glockenspiel, snare drum, tuba', leadName: 'Trumpet', leadIcon: 'trumpet', leads: ['brass', 'clarinet'],
  touch: { part: 'ting', vel: 0.05, len: 0.6 },
  crown: null,
  cast: { keys: [50, 50, 50], chord: [['bed']], bass: [['tuba']], sing: [['lead']], ring: [['ting']], hold: [['bed', 12, 0.6]], top: 98, rolled: 0.03 },
  loud: 0.1, gain: 2.7, hall: { room: 0.88, damp: 0.5, wet: 0.24 }, most: 12,
  parts: {
    lead: { ...TRUMPET, len: 1.6, most: 4 }, call: { ...TRUMPET, vel: 0.9, len: 0.5, most: 6 },
    ting: { ...TGLOCK, len: 2.4, most: 8 }, bell: { ...TGLOCK, vel: 1.2, len: 3, most: 6 },
    snare: { ...hit('ropesnare', { level: 0.4, release: 0.12 }), len: 0.4, pan: 0.15 },
    tuba: { ...TUBA, len: 0.9, most: 3, pan: -0.1 },
    bed: { ...BHORN, len: 8, most: 4, pan: -0.2 },
    knock: { ...hit('woodblock', { level: 0.3, release: 0.08 }), len: 0.2 },
    cymbal: { ...hit('cymbal', { level: 0.3, release: 1.2 }), len: 3 },
    timp: { ...hit('timpani', { level: 0.5, release: 0.6 }), len: 2 },
  },
  sections: [
    [B(50, [0, 4, 7], [2], [[[0, 69, 3, 0], [3, 69, 1, 1], [4, 74, 4, 0]], [[0, 78, 3, 0], [3, 76, 1, 1], [4, 74, 2, 1], [6, 76, 2, 1]]]),
      B(47, [0, 3, 7], [2], [[[0, 78, 4, 0], [4, 74, 2, 1], [6, 71, 2, 1]], [[0, 73, 6, 0], [6, 74, 1, 2], [7, 76, 1, 2]]]),
      B(43, [0, 4, 7], [2], [[[0, 74, 2, 1], [2, 79, 4, 0], [6, 78, 2, 1]], [[0, 76, 2, 1], [2, 74, 2, 1], [4, 71, 4, 0]]]),
      B(45, [0, 4, 7], [2, 5], [[[0, 73, 3, 0], [3, 74, 1, 2], [4, 76, 4, 0]], [[0, 81, 4, 0], [4, 79, 2, 1], [6, 76, 2, 1]]])],
    [B(43, [0, 4, 7], [2], [[[0, 79, 3, 0], [3, 78, 1, 2], [4, 76, 2, 1], [6, 74, 2, 1]], [[0, 71, 4, 0], [4, 74, 4, 1]]]),
      B(50, [0, 4, 7], [2], [[[0, 74, 2, 1], [2, 78, 2, 1], [4, 81, 4, 0]], [[0, 81, 3, 0], [3, 79, 1, 2], [4, 78, 4, 1]]]),
      B(52, [0, 3, 7], [2], [[[0, 79, 4, 0], [4, 78, 2, 1], [6, 76, 2, 1]], [[0, 74, 6, 0], [6, 76, 2, 2]]]),
      B(45, [0, 4, 7], [2], [[[0, 76, 3, 0], [3, 78, 1, 2], [4, 79, 2, 1], [6, 81, 2, 1]], [[0, 81, 8, 0]]])],
    [B(50, [0, 4, 7], [2], [[[0, 81, 3, 0], [3, 79, 1, 2], [4, 78, 2, 1], [6, 81, 2, 1]]]),
      B(43, [0, 4, 7], [2], [[[0, 83, 4, 0], [4, 81, 2, 1], [6, 79, 2, 1]]]),
      B(45, [0, 4, 7], [2, 5], [[[0, 81, 2, 0], [2, 78, 2, 1], [4, 76, 2, 1], [6, 73, 2, 1]]]),
      B(50, [0, 4, 7], [2], [[[0, 74, 8, 0]]])],
  ],
  state: () => ({ downUntil: -9, airUntil: -9 }),
  groove(g) {
    const { add, t0, E, s, C, flow, ended } = g;
    if (ended) return;
    const down = t0 < this.downUntil, air = t0 < this.airUntil, k = down || air ? 0 : pulseOf(flow, s), v = 0.05 + 0.08 * flow;
    theme(g, this, C, 'lead', 0.14, down);
    if (!air && (s >= 1 || flow > 0.2)) add('tuba', t0, C.low[0], 0.16 + 0.05 * flow, 0.9);
    if (k >= 1) add('tuba', t0 + 4 * E, C.low[1] || C.low[0] + 7, 0.13, 0.9);
    // the snare: a march, busier with speed (accents on the beat, ghost notes between)
    const hits = [[], [2, 6], [0, 2, 4, 6], [0, 2, 3, 4, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]][Math.min(4, k)];
    hits.forEach(e => add('snare', t0 + e * E, { which: e % 2 ? 0 : 1 }, v * (e % 2 ? 0.55 : 1), 0.4));
  },
  arrive(x) { [0, 7, 12].forEach((d, j) => x.add('call', x.t + j * 0.16, x.C.root + 12 + d > 81 ? x.C.root + d : x.C.root + 12 + d, 0.1 + 0.02 * j, j === 2 ? 1 : 0.4)); },
  intro(x) {
    x.add('bed', x.t, 50, 0.16, 6); x.add('bed', x.t + 0.2, 57, 0.13, 6);
    [62, 66, 69, 74].forEach((m, j) => x.add('call', x.t + 0.3 + j * 0.18, m, 0.12 + 0.02 * j, j === 3 ? 1.4 : 0.4));
    x.add('snare', x.t + 0.3, { which: 1 }, 0.12, 0.4);
  },
  lead(x, note) { x.add('lead', x.t, note, 0.14, 1.6); },
  flip(x) {
    const o = x.o || {};
    if (o.gate) return gate(this, this, x, 'ting', 0.14, 2.4, 'bell');
    if (o.brush) { x.add('knock', x.t, { which: 0 }, o.pole ? 0.2 : 0.09, 0.2); return; }
    if (o.jump) { this.airUntil = x.t + 0.7; x.add('cymbal', x.t, { which: 0 }, 0.06, 2); return; }
    x.add('ting', x.t, x.C.high[0], 0.08, 2.5);
  },
  home(x) {
    const o = x.o || {};
    if (o.last) {                                                // the last gate: a snare roll and the brass on the chord
      for (let i = 0; i < 8; i++) x.add('snare', x.t + i * 0.05, { which: i % 2 }, 0.08 + 0.01 * i, 0.3);
      [x.C.root + 12, x.C.root + 19, x.C.root + 24].forEach(m => x.add('call', x.t + 0.42, m > 81 ? m - 12 : m, 0.16, 1.2));
      x.add('cymbal', x.t + 0.42, { which: 0 }, 0.12, 3);
      return;
    }
    if (o.land) { x.add('timp', x.t, { which: 0 }, 0.16, 2); x.add('bell', x.t + 0.02, x.C.high[1], 0.12, 3); return; }
    x.add('bell', x.t, x.C.high[0], 0.1, 3);
  },
  invalid(x) {
    const o = x.o || {}, L = x.C.ladder;
    if (!o.fall) { x.add('tuba', x.t, x.C.low[0] - 1, 0.1, 0.5); return; }
    letGo(this, x); this.downUntil = x.t + 2.4;
    x.add('call', x.t, x.C.root + 16 > 76 ? x.C.root + 4 : x.C.root + 16, 0.1, 0.4); x.add('call', x.t + 0.2, x.C.root + 12, 0.09, 0.9);
    x.add('tuba', x.t + 0.2, x.C.low[0], 0.12, 0.9);
    void L;
  },
  win(x) {
    const t = x.t, home = t + 0.9; letGo(this, x);
    for (let i = 0; i < 12; i++) x.add('snare', t + i * 0.06, { which: i % 2 }, 0.07 + 0.008 * i, 0.3);
    [62, 66, 69, 74].forEach(m => x.add('call', home, m, 0.18, 2.4));
    x.add('lead', home, 78, 0.18, 3); x.add('lead', home + 0.6, 81, 0.2, 3.2);
    [50, 57].forEach(m => x.add('bed', home, m, 0.22, 6)); x.add('tuba', home, 38, 0.24, 1.6);
    x.add('cymbal', home, { which: 0 }, 0.16, 3); x.add('timp', home, { which: 0 }, 0.18, 2);
    roll(x, 'bell', home + 0.3, [93, 98, 102], 0.18, 0.12, 4);
  },
  over(x) {
    const t = x.t; letGo(this, x);
    [74, 71, 69, 66].forEach((m, j) => x.add('lead', t + 0.3 + j * 0.5, m, 0.12 - 0.012 * j, j === 3 ? 2.6 : 0.6));
    [47, 54].forEach(m => x.add('bed', t + 0.2, m, 0.16, 5));
    x.add('tuba', t + 2, 43, 0.14, 1.5); x.add('snare', t + 2, { which: 0 }, 0.06, 0.4);
  },
};

// ---------- C  Alpenglow: the last light on the peaks ----------
// Calm under a fast game (a contrast pairing, like Hush under Powder): awe and stillness, the
// mountains lit pink while you race. An oboe sings the theme in long breaths; a kalimba is the
// gates (warm, close, plucked: each gate a soft drop of sound on its side); trombones hold the
// chords like far-off alphorns; at speed only a soft vibraphone shimmer joins, never a drum.
// E flat major, 76 beats a minute, a chord every two bars. The last gate: the trombones swell
// and the oboe holds a high note over a kalimba roll.
const CR = { gate: [58, 77], high: 82, pulse: [70, 84], low: [39, 51] };
const C3 = chordOf(CR);
const OBOE = rec('oboe', { attack: 0.12, release: 0.8, level: 0.7, soften: 3000 });
const KAL = rec('kalimba', { release: 0.6, level: 1.0 });
const TBN = rec('trombone', { attack: 0.7, release: 1.8, level: 0.4, soften: 1800 });
const VIBES = rec('vibraphone', { release: 1.2, level: 0.45 });

export const Alpenglow = {
  ...common, id: 'alpenglow', bpm: 76, barsPer: [2, 2, 2],
  name: 'Alpenglow', players: 'oboe, kalimba, trombones', leadName: 'Oboe', leadIcon: 'clarinet', leads: ['clarinet', 'concertflute'],
  touch: { part: 'pluck', vel: 0.05, len: 0.8 },
  crown: null,
  cast: { keys: [51, 51, 51], chord: [['bed']], bass: [['bed', -12]], sing: [['lead']], ring: [['shine']], hold: [['bed', 12, 0.5]], top: 88, rolled: 0.05 },
  loud: 0.1, gain: 2.2, hall: { room: 0.92, damp: 0.45, wet: 0.34 }, most: 10,
  parts: {
    lead: { ...OBOE, len: 3, most: 3 }, sigh: { ...OBOE, vel: 0.8, len: 0.8, most: 4 },
    pluck: { ...KAL, len: 2.2, most: 8 }, roll: { ...KAL, vel: 0.9, len: 2, most: 10 },
    bed: { ...TBN, len: 10, most: 4 },
    shine: { ...VIBES, len: 3, most: 6, pan: 0.2 },
    knock: { ...hit('woodblock', { level: 0.22, release: 0.08 }), len: 0.2 },
  },
  sections: [
    [C3(51, [0, 4, 7], [2], [[[0, 70, 4, 0], [4, 72, 2, 1], [6, 74, 2, 2]], [[0, 75, 6, 0], [6, 74, 2, 1]]]),
      C3(48, [0, 3, 7], [2], [[[0, 72, 4, 0], [4, 70, 4, 1]], [[0, 67, 8, 0]]]),
      C3(44, [0, 4, 7], [2, 6], [[[0, 68, 2, 1], [2, 72, 4, 0], [6, 75, 2, 1]], [[0, 77, 6, 0], [6, 75, 2, 2]]]),
      C3(46, [0, 4, 7], [2, 5], [[[0, 74, 4, 0], [4, 72, 2, 1], [6, 70, 2, 1]], [[0, 70, 8, 0]]])],
    [C3(44, [0, 4, 7], [2, 6], [[[0, 75, 4, 0], [4, 77, 4, 1]], [[0, 79, 6, 0], [6, 77, 2, 2]]]),
      C3(51, [0, 4, 7], [2], [[[0, 79, 4, 0], [4, 75, 4, 1]], [[0, 74, 4, 0], [4, 75, 4, 1]]]),
      C3(53, [0, 3, 7], [2], [[[0, 77, 4, 0], [4, 75, 2, 1], [6, 72, 2, 1]], [[0, 72, 8, 0]]]),
      C3(46, [0, 4, 7], [2, 5], [[[0, 74, 2, 1], [2, 77, 6, 0]], [[0, 82, 6, 0], [6, 79, 2, 2]]])],
    [C3(48, [0, 3, 7], [2], [[[0, 79, 4, 0], [4, 82, 4, 1]], [[0, 84, 8, 0]]]),
      C3(44, [0, 4, 7], [2, 6], [[[0, 84, 4, 0], [4, 82, 2, 1], [6, 80, 2, 1]], [[0, 79, 8, 0]]]),
      C3(46, [0, 4, 7], [2, 5], [[[0, 77, 4, 0], [4, 79, 2, 1], [6, 82, 2, 1]], [[0, 82, 8, 0]]]),
      C3(51, [0, 4, 7], [2], [[[0, 79, 4, 0], [4, 75, 4, 1]], [[0, 70, 8, 0]]])],
  ],
  state: () => ({ downUntil: -9, airUntil: -9 }),
  groove(g) {
    const { add, t0, E, s, n, C, flow, ended } = g;
    if (ended) return;
    const down = t0 < this.downUntil, air = t0 < this.airUntil, k = down || air ? 0 : pulseOf(flow, s), P = C.pulse;
    theme(g, this, C, 'lead', 0.13, down);
    // at speed only light: the vibraphone, up the chord in quarter notes, then eighths
    const slots = [[], [], [0, 4], [0, 2, 4, 6], [0, 1, 2, 3, 4, 5, 6, 7]][Math.min(4, k)];
    slots.forEach((e, j) => add('shine', t0 + e * E, P[(n * 3 + j) % P.length], 0.04 + 0.04 * flow, 2));
  },
  arrive(x) { roll(x, 'roll', x.t, x.C.ladder.slice(0, 5), 0.1, j => 0.08 + 0.01 * j, 2); },
  intro(x) {
    x.add('bed', x.t, 39, 0.18, 8); x.add('bed', x.t + 0.4, 46, 0.14, 8);
    x.add('lead', x.t + 0.8, 70, 0.11, 3); roll(x, 'roll', x.t + 0.4, [58, 63, 67, 70], 0.14, 0.08, 2);
  },
  lead(x, note) { x.add('lead', x.t, note, 0.13, 3); },
  flip(x) {
    const o = x.o || {};
    if (o.gate) return gate(this, this, x, 'pluck', 0.22, 2.2, 'shine');
    if (o.brush) { x.add('knock', x.t, { which: 0 }, o.pole ? 0.16 : 0.07, 0.2); return; }
    if (o.jump) { this.airUntil = x.t + 0.7; x.add('shine', x.t, x.C.high[1], 0.07, 3); return; }
    x.add('shine', x.t, x.C.high[0], 0.08, 3);
  },
  home(x) {
    const o = x.o || {};
    if (o.last) {
      x.C.bed.slice(0, 3).forEach(m => x.add('bed', x.t, m, 0.22, 6));
      roll(x, 'roll', x.t, x.C.ladder, 0.07, j => 0.1 + 0.008 * j, 2);
      x.add('sigh', x.t + 0.3, x.C.high[0] - 12 > 70 ? x.C.high[0] - 12 : x.C.high[0], 0.14, 2.5);
      return;
    }
    if (o.land) { x.add('shine', x.t, x.C.high[1], 0.12, 3); x.add('pluck', x.t, x.C.ladder[0], 0.16, 2); return; }
    x.add('shine', x.t, x.C.high[0], 0.1, 3);
  },
  invalid(x) {
    const o = x.o || {}, L = x.C.ladder;
    if (!o.fall) { x.add('pluck', x.t, L[0] - 1, 0.1, 1); return; }
    letGo(this, x); this.downUntil = x.t + 2.4;
    const m = L[Math.floor(L.length / 2)];
    x.add('pluck', x.t, m, 0.14, 1.4); x.add('pluck', x.t + 0.22, L[Math.max(0, L.indexOf(m) - 2)], 0.12, 2);
  },
  win(x) {
    const t = x.t, home = t + 1.2; letGo(this, x);
    roll(x, 'roll', t, [58, 63, 67, 70, 75, 79], 0.1, j => 0.09 + 0.01 * j, 2);
    [39, 46, 51, 55].forEach(m => x.add('bed', home, m, 0.24, 8));
    x.add('lead', home + 0.3, 79, 0.16, 4.5); x.add('lead', home + 2.2, 82, 0.14, 4);
    roll(x, 'shine', home + 0.5, [82, 87, 91], 0.22, 0.1, 4);
  },
  over(x) {
    const t = x.t; letGo(this, x);
    [75, 72, 70, 67].forEach((m, j) => x.add('lead', t + 0.3 + j * 0.8, m, 0.12 - 0.01 * j, j === 3 ? 3.5 : 1.0));
    [44, 51].forEach(m => x.add('bed', t + 0.2, m, 0.16, 6)); [43, 50].forEach(m => x.add('bed', t + 2.8, m, 0.16, 6));
  },
};

export const DRAFTS = { crisp: Crisp, raceday: RaceDay, alpenglow: Alpenglow };

// How today's app played Slalom (a conductor game: every gate made the next note of the tune),
// for comparing. The drafts play through the app's own way() (core/sound.js), as in the app.
export const TODAY = {
  gate: o => (o.last ? ['home', { ...o, rank: 6 }] : ['place', o.streak && o.streak % 5 === 0 ? { ...o, ring: Math.min(4, o.streak / 5) } : o]),
  gatemiss: o => ['invalid', o], brush: o => ['flip', o], spill: o => ['invalid', o], skijump: o => ['flip', o],
  zone: o => ['home', { ...o, rank: 6 }], glow: o => ['home', { ...o, rank: 6 }],
  deal: o => ['deal', o], select: o => ['flip', o], win: o => ['win', o], clear: o => ['win', o], over: o => ['over', o],
};
