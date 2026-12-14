// Late night: Sunday and Veranda.
import { roll, below, pad, still, THIRDS, at, fall, voices, rec, wind, organ, UPRIGHT, CPIZZ, VIOLIN } from './shared.js';

// ============================== Sunday ==============================
// Gospel and soul, with no drums: the walking bass keeps the time, at the player's pace.
// 1  an electric piano leads over the bass
// 2  to F: a tenor saxophone sings the tune an octave under; an organ holds the chords
// 3  up a step to D: the saxophone stays, a grand piano answers off the beat and doubles the tune
// Lost: the bass walks down three steps and the electric piano comes down with it, on to
// a soft minor seventh chord that the organ holds; later in the game the saxophone holds
// one low note through it.
const SAX = rec('sax', { attack: 0.05, release: 0.3, level: 2, soften: 2600 });
const GRAND = rec('grand', { release: 0.3, level: 1 });
const KS = (walk, bed, high, a, b) => ({ root: walk[0] + 12, walk, bed, high, phrases: [a, b] });
export const Sunday = {
  id: 'sunday', bpm: 100, amb: { level: 2.0 }, name: 'Sunday', collection: 'Late night', players: 'electric piano, saxophone', leadName: 'Electric piano', leads: ['sax', 'piano'], leadTrim: { sax: 0.53 }, leadIcon: 'epiano', loud: 0.2044, gain: 0.84, sectionAt: THIRDS, hall: { room: 0.82, damp: 0.5, wet: 0.22 }, most: 12,
  crown: { part: 'bells', vel: 0.16 },
  cast: { level: [0.8, 1.5], keys: [48, 53, 50], chord: [['bed']], bass: [['low', -12], ['bass', 0]], sing: [['lead']], ring: [['bells']], hold: [['sax', 7, 1]] },
  parts: {
    lead: { voice: 'epiano', len: 2.4 }, bells: { voice: 'epiano', vel: 0.7, len: 2.4, pan: 0.25 }, orn: { voice: 'epiano', vel: 0.7, len: 1, pan: 0.2 },
    sax: { ...SAX, pan: -0.2 }, bed: { ...organ({ attack: 0.25, release: 1.2, level: 0.5 }), len: 7, pan: 0.15, most: 14 },
    comp: { ...GRAND, vel: 0.8, len: 1.2, pan: 0.2 }, bass: { ...CPIZZ, vel: 0.8, len: 1.0, pan: -0.1, pulse: true }, low: { ...UPRIGHT, vel: 0.55, len: 1.1, pan: -0.1, pulse: true },
  },
  sections: [
    [KS([36, 40, 43, 45], [48, 55, 60, 64], [72, 76, 79], [67, 69, 72, 76], [76, 72, 69, 67]), KS([40, 44, 47, 50], [52, 56, 59, 62], [71, 76, 80], [68, 71, 74, 76], [76, 74, 71, 68]),
      KS([41, 45, 48, 50], [53, 57, 60, 65], [72, 77, 81], [69, 72, 77, 74], [77, 72, 69, 65]), KS([43, 47, 50, 41], [55, 59, 62, 65], [71, 74, 79], [67, 71, 74, 77], [77, 74, 71, 67])],
    [KS([41, 45, 48, 50], [53, 57, 60, 65], [72, 77, 81], [72, 74, 77, 81], [81, 77, 74, 72]), KS([45, 49, 52, 43], [57, 61, 64, 67], [73, 76, 81], [73, 76, 79, 81], [81, 79, 76, 73]),
      KS([46, 50, 53, 55], [53, 58, 62, 65], [74, 77, 82], [74, 77, 82, 79], [82, 77, 74, 70]), KS([36, 40, 43, 46], [48, 55, 58, 64], [72, 76, 82], [72, 76, 79, 82], [82, 79, 76, 72])],
    [KS([38, 42, 45, 47], [50, 57, 62, 66], [74, 78, 81], [69, 71, 74, 78], [78, 74, 71, 69]), KS([42, 46, 49, 40], [54, 58, 61, 64], [73, 78, 82], [70, 73, 76, 78], [78, 76, 73, 70]),
      KS([43, 47, 50, 52], [55, 59, 62, 67], [74, 79, 83], [71, 74, 79, 76], [79, 74, 71, 67]), KS([45, 49, 52, 43], [57, 61, 64, 67], [73, 76, 81], [69, 73, 76, 79], [79, 76, 73, 69])],
  ],
  state: () => ({ under: still(), w: 0, ahead: null }),
  pads(x) { if (x.sec || x.stage >= 1 || x.moves >= 4) pad(x, this.under, 'bed', x.sec === 2 ? voices(x, x.C.bed) : x.C.bed.slice(1, x.sec ? 4 : 3), 0.3); },
  // One step of the walking bass. If the band's own beat was dropped because the player
  // moved first, the walk takes that step again, so it stays in step with the chords.
  step(x, when, vel, dur) {
    if (this.ahead && this.ahead.gone) this.w--;
    this.ahead = null;
    const m = x.C.walk[this.w++ % 4];
    x.add('low', when, m, vel, dur);
    return x.add('bass', when, m + 12, vel, dur);
  },
  intro(x) { roll(x, 'lead', x.t, [60, 64, 67, 72], 0.07, 0.3, 2.5); x.add('low', x.t, 36, 0.3, 2); x.add('bass', x.t, 48, 0.3, 2); },
  lead(x, note, held) {
    x.add('lead', x.t, note, 0.42);
    if (x.sec >= 1) x.add('sax', x.t, note - 12, 0.4, held);
    if (x.sec === 2) { x.add('comp', x.t, note, 0.3); x.add('comp', x.t + 0.015, note + 12, 0.2); }
  },
  change(x) { this.pads(x); },
  stock(x) { this.w = 1; this.ahead = null; x.add('low', x.t, x.C.walk[0], 0.36); },
  answer(x, kind) {
    this.pads(x);
    const C = x.C;
    if (kind !== 'stock') this.step(x, x.t, 0.3);
    at(x, 0.5, w => {
      this.step(x, w, 0.24);
      if (x.sec === 2 || (x.sec === 1 && (x.stage >= 3 || x.moves % 2 === 0))) roll(x, 'comp', w, [C.bed[1] + 12, C.bed[2] + 12, C.bed[3] + 12], 0.015, x.sec === 2 ? 0.26 : 0.2);
    });
    at(x, 1, w => { this.ahead = this.step(x, w, 0.2); });
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.34); x.add('bells', x.t + 0.02, tone + 12, 0.18); },
  flip(x, tone) { x.add('orn', x.t, tone - 1, 0.16, 0.14); x.add('orn', x.t + 0.07, tone, 0.24); },          // a blue note, sliding up
  invalid(x) { this.step(x, x.t, 0.3, 0.12); this.w--; },
  win(x) {
    const t = x.t, home = t + 1.35;
    for (const b of this.under.notes) b.dur = Math.min(b.dur, t - b.t + 0.8);
    x.add('low', t, 45, 0.36); x.add('bass', t, 57, 0.34); for (const m of [57, 61, 64, 67]) x.add('bed', t, m, 0.3, 0.9); roll(x, 'comp', t, [61, 64, 67, 73], 0.012, 0.44); x.add('sax', t, 64, 0.36, 0.6);
    x.add('low', t + 0.6, 43, 0.36); x.add('bass', t + 0.6, 55, 0.34); for (const m of [55, 59, 62, 67]) x.add('bed', t + 0.6, m, 0.3, 1.0); roll(x, 'comp', t + 0.6, [59, 62, 67, 71], 0.012, 0.44); x.add('sax', t + 0.6, 67, 0.36, 0.75);
    x.add('low', home, 38, 0.42, 4); x.add('bass', home, 50, 0.4, 4); for (const m of [50, 57, 62, 66, 69]) x.add('bed', home, m, 0.34, 7);
    roll(x, 'comp', home, [50, 57, 62, 66, 69, 74, 78], 0.03, 0.4, 5); roll(x, 'bells', home + 0.1, [74, 78, 81], 0.09, 0.3, 4);
    x.add('sax', home, 69, 0.4, 4.5);
  },
  over(x) {
    const up = [0, 5, 2][x.sec], t = x.t;                         // rests on A minor seventh; D minor seventh in F; B minor seventh in D
    this.under = still();
    [[0.25, 48, 76], [0.85, 47, 74], [1.6, 45, 72]].forEach(([d, low, high], j) => {
      x.add('low', t + d, low - 12 + up, 0.26 - j * 0.02, j === 2 ? 2.5 : 1.2); x.add('bass', t + d, low + up, 0.26 - j * 0.02, j === 2 ? 2.5 : 1.2);
      x.add('lead', t + d, high + up, 0.32 - j * 0.03, j === 2 ? 4 : undefined);
    });
    for (const m of [57, 60, 64, 67]) x.add('bed', t + 1.5, m + up, 0.22, 5.5);
    roll(x, 'bells', t + 1.62, [57, 64, 67].map(m => m + up), 0.05, 0.2, 4);
    if (x.sec >= 1) x.add('sax', t + 1.6, 52 + up, 0.26, 3.2);
  },
};

// ============================== Veranda ==============================
// Guitar, built in code (neither library of recordings has one). No drums.
// 1  fingerstyle: the tune on top, the thumb on the bass, two inner notes between
// 2  to A minor, the Spanish way: strummed chords falling to E, down-strokes and up-strokes
// 3  back in D, bossa nova: seventh chords plucked off the beat, an upright bass, a flute
//    holding the tune over the guitar
// Lost: the guitar comes down a minor chord, slowing, then lays the chord out one string at
// a time from the bass up.
const KV = (bed, high, a, b) => ({ root: bed[0] + 12, bed, high, phrases: [a, b] });
export const Veranda = {
  id: 'veranda', bpm: 108, amb: { level: 2.8 }, name: 'Veranda', collection: 'Late night', players: 'guitar, bass, flute', leadName: 'Classical guitar', leads: ['concertflute', 'epiano'], leadTrim: { concertflute: 0.65 }, leadIcon: 'guitar', loud: 0.1561, gain: 0.66, sectionAt: THIRDS, hall: { room: 0.82, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.16 },
  cast: { level: [1.4, 1.47], keys: [50, 48, 50], chord: [['strum']], rolled: 0.016, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['flute', 28, 0.7]] },
  parts: {
    lead: { voice: 'guitar', len: 3 }, bass: { voice: 'guitar', vel: 0.8, len: 2.5, pan: -0.15, pulse: true }, arp: { voice: 'guitar', vel: 0.55, len: 1.6, pan: 0.25 },
    strum: { voice: 'guitar', vel: 0.4, len: 1.6, pan: 0.15, most: 24, pulse: true }, bells: { voice: 'guitar', vel: 0.7, len: 2.5, pan: 0.3 }, orn: { voice: 'guitar', vel: 0.7, len: 1, pan: 0.2 },
    flute: { ...wind('flute', 3), pan: 0.1 }, low: { ...UPRIGHT, vel: 0.5, len: 1.1, pulse: true }, bass2: { ...CPIZZ, vel: 0.7, len: 1, pulse: true },
  },
  sections: [
    [KV([50, 57, 62, 66, 69], [74, 78, 81], [69, 74, 78, 76], [78, 74, 69, 71]), KV([43, 50, 55, 59, 67], [74, 79, 83], [71, 74, 79, 78], [79, 74, 71, 69]),
      KV([47, 54, 59, 62, 66], [74, 78, 83], [71, 74, 78, 74], [78, 74, 71, 73]), KV([45, 52, 57, 61, 67], [73, 76, 79], [69, 73, 76, 79], [79, 76, 73, 71])],
    [KV([45, 52, 57, 60, 64], [72, 76, 81], [69, 72, 76, 72], [76, 72, 69, 71]), KV([43, 50, 55, 59, 67], [71, 74, 79], [67, 71, 74, 71], [74, 71, 67, 69]),
      KV([41, 48, 53, 57, 65], [72, 77, 81], [65, 69, 72, 69], [72, 69, 65, 67]), KV([40, 47, 52, 56, 64], [71, 76, 80], [64, 68, 71, 68], [71, 68, 65, 64])],
    [KV([50, 57, 61, 66, 69], [73, 78, 81], [69, 73, 74, 78], [78, 74, 73, 69]), KV([47, 54, 57, 63, 66], [75, 78, 81], [71, 75, 78, 81], [81, 78, 75, 71]),
      KV([52, 59, 62, 67, 71], [74, 79, 83], [71, 74, 76, 79], [79, 76, 74, 71]), KV([45, 52, 57, 61, 67], [73, 76, 79], [73, 76, 79, 81], [81, 79, 76, 73])],
  ],
  intro(x) { roll(x, 'lead', x.t, [50, 57, 62, 66, 69], 0.06, 0.3); },
  lead(x, note, held) { x.add('lead', x.t, note, 0.44); if (x.sec === 2) x.add('flute', x.t, note, 0.26, held); },
  stock(x) { x.add('bass', x.t, x.C.bed[0], 0.3); if (x.sec === 2) x.add('low', x.t, x.C.bed[0], 0.34); },
  answer(x, kind) {
    const B = x.C.bed;
    if (x.sec === 0) {
      if (kind !== 'stock') x.add('bass', x.t, B[0] + 12, 0.28);
      at(x, 0.25, w => x.add('arp', w, B[2], 0.24)); if (x.stage >= 1 || x.moves % 2 === 0) at(x, 0.5, w => x.add('arp', w, B[3], 0.24)); at(x, 0.75, w => x.add('arp', w, B[2], 0.2));
    } else if (x.sec === 1) {
      if (kind !== 'stock') x.add('bass', x.t, B[0] + 12, 0.28);
      roll(x, 'strum', x.t, B, 0.016, 0.26);
      at(x, 0.5, w => roll(x, 'strum', w, B.slice(1).reverse(), 0.012, 0.16));
    } else {
      if (kind !== 'stock') { x.add('low', x.t, B[0], 0.3); x.add('bass2', x.t, B[0] + 12, 0.3); }
      at(x, 0.25, w => roll(x, 'strum', w, B.slice(2), 0.004, 0.22)); at(x, 0.5, w => { x.add('low', w, B[1], 0.22); x.add('bass2', w, B[1] + 12, 0.2); });
      at(x, 0.75, w => roll(x, 'strum', w, B.slice(2), 0.004, 0.18));
    }
    at(x, 1, w => x.add('bass', w, B[0] + 12, 0.2));
  },
  home(x, tone) { x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.08, tone, 0.26); },
  flip(x, tone) { x.add('orn', x.t, x.C.high[1], 0.2, 0.3); x.add('orn', x.t + 0.06, tone, 0.26); },
  invalid(x) { x.add('bass', x.t, x.C.bed[0], 0.3, 0.1); },
  win(x) {
    const t = x.t, home = t + 1.25, A7 = [45, 52, 57, 61, 67];
    roll(x, 'strum', t, A7, 0.014, 0.3); roll(x, 'strum', t + 0.18, A7.slice(1).reverse(), 0.012, 0.22); roll(x, 'strum', t + 0.36, A7, 0.014, 0.32);
    roll(x, 'lead', t + 0.6, [62, 64, 66, 67, 69, 71, 73, 74], 0.065, j => 0.3 + j * 0.012, 0.6);
    roll(x, 'lead', home, [50, 57, 62, 66, 69, 73, 76], 0.05, 0.36, 5);
    x.add('low', home, 38, 0.36, 3); x.add('bass2', home, 50, 0.34, 3); x.add('flute', home, 78, 0.26, 4);
  },
  over(x) {
    const minor = x.sec === 1;                                    // rests on B minor seventh, or on A minor in the Spanish section
    const end = fall(x, 'lead', minor ? [76, 74, 72, 69] : [78, 74, 71, 66], { vel: 0.34, len: 3.5 });
    x.add('bass', end, minor ? 45 : 47, 0.3, 4);
    roll(x, 'arp', end + 0.5, minor ? [52, 57, 60, 64] : [54, 57, 62, 66], 0.2, j => 0.24 - j * 0.02, 3.5);
    if (x.sec === 2) x.add('flute', end, 66, 0.2, 3);
  },
};

// ============================== Noir ==============================
// Rain on the window, one lamp on, a question nobody has answered: a tenor saxophone,
// low and unhurried, over a string bass that walks and a piano that only speaks between
// the saxophone's notes. It swings, slowly, in C minor.
// 1  saxophone and walking bass, the piano one soft chord at a time
// 2  to A flat: the piano takes the tune, high and in single notes; the saxophone holds long notes under it
// 3  back in C minor: the saxophone again, a clarinet in its low register a third under it, the piano answering off the beat
// Lost: the case goes cold. The saxophone comes down the scale to a low G and holds it,
// the dominant, never reaching home; the bass stops under it.
const TENOR = rec('sax', { attack: 0.06, release: 0.35, level: 2, soften: 2200 });
const C_MINOR = [48, 50, 51, 53, 55, 56, 58];
const NR = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const NC = {
  Cm: (a, b) => NR(36, [51, 55, 58, 62], [72, 75, 79], a, b), Fm: (a, b) => NR(41, [53, 56, 60, 63], [72, 77, 80], a, b),
  G7: (a, b) => NR(43, [53, 56, 59, 62], [71, 74, 79], a, b), Ab: (a, b) => NR(44, [51, 55, 56, 60], [72, 75, 80], a, b),
  Dm: (a, b) => NR(38, [53, 56, 60, 62], [72, 77, 80], a, b), Eb: (a, b) => NR(39, [50, 55, 58, 63], [70, 75, 79], a, b),
};
export const Noir = {
  id: 'noir', bpm: 84, swing: 0.64, touch: { part: 'bells', vel: 0.12, len: 0.6 }, amb: { level: 2.7, hold: null, arp: 'comp', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Noir', collection: 'Late night', players: 'saxophone, piano, string bass', leadName: 'Saxophone', leads: ['clarinet', 'epiano'], leadTrim: { epiano: 1.92 }, leadIcon: 'sax', loud: 0.0857, gain: 1.05, sectionAt: THIRDS, hall: { room: 0.86, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 91 },
  cast: { level: [0.85, 1.19], keys: [48, 56, 48], chord: [['comp']], rolled: 0.02, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['clar', 0, 0.8]], top: 91 },
  parts: {
    lead: { ...TENOR, pan: -0.15 }, clar: { ...wind('clarinet', 2.1), pan: 0.2 },
    comp: { ...GRAND, vel: 0.9, len: 1.6, pan: 0.2, most: 16 }, bells: { ...GRAND, vel: 0.9, len: 2, pan: 0.25, most: 24 }, orn: { ...GRAND, vel: 0.6, len: 0.8, pan: 0.25 },
    bass: { ...UPRIGHT, vel: 0.6, len: 1.1, pan: -0.05, pulse: true },
  },
  sections: [
    [NC.Cm([67, 63, 60, 62], [63, 67, 70, 67]), NC.Fm([68, 65, 60, 63], [65, 68, 72, 68]), NC.G7([67, 62, 59, 62], [65, 62, 59, 55]), NC.Cm([63, 67, 72, 70], [67, 63, 62, 60])],
    [NC.Ab([63, 68, 72, 68], [70, 68, 63, 60]), NC.Fm([65, 68, 72, 65], [68, 65, 63, 60]), NC.Dm([65, 68, 62, 65], [68, 65, 62, 60]), NC.G7([62, 67, 71, 67], [65, 62, 59, 62])],
    [NC.Cm([72, 70, 67, 63], [67, 70, 72, 75]), NC.Eb([70, 67, 63, 67], [70, 75, 74, 70]), NC.Ab([72, 68, 63, 68], [72, 75, 72, 68]), NC.G7([71, 67, 65, 62], [59, 62, 65, 67])],
  ],
  state: () => ({ n: 0 }),
  intro(x) { [36, 39, 41, 43].forEach((m, j) => x.add('bass', x.t + j * x.G, m, 0.28 - j * 0.01)); roll(x, 'comp', x.t + 2 * x.G * 0.64 + 2 * x.G, [51, 55, 58, 62], 0.02, 0.2); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, Math.max(held || 0, 0.8));
    else if (x.sec === 1) { x.add('bells', x.t, note + 12, 0.4, held); x.add('bells', x.t, note, 0.22, held); if (this.n % 2 === 0) x.add('lead', x.t, below(note - 1, x.C.chord), 0.3, 3); }
    else { x.add('lead', x.t, note, 0.4, Math.max(held || 0, 0.8)); x.add('clar', x.t, below(note - 3, x.C.chord.concat(x.C.chord.map(m => m + 12))), 0.22, Math.max(held || 0, 0.8)); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++, r = C.root, walk = [r, r + 3 + (C.chord[1] - C.chord[0] === 4 ? 1 : 0), r + 7, r + 10][n % 4];        // root, third, fifth, seventh: the bass walks
    x.add('bass', x.t, walk, 0.32);
    if (x.stage >= 2 || x.sec >= 1) at(x, 1, w => x.add('bass', w, n % 4 === 3 ? r + 11 : walk + (n % 2 ? -2 : 2), 0.24));
    if (n % 2 === 0) at(x, 0.5, w => roll(x, 'comp', w, x.sec === 0 ? C.chord.slice(1) : C.chord, 0.02, 0.2));                        // the piano, late and soft
    else if (x.sec === 2) at(x, 1.5, w => roll(x, 'comp', w, C.chord.slice(1).map(m => m + 12), 0.02, 0.16));
  },
  home(x, tone) { let m = tone; while (m < 72) m += 12; x.add('bells', x.t, m, 0.28); x.add('bells', x.t, m - 12, 0.14); },
  flip(x, tone) { let m = tone; while (m < 67) m += 12; x.add('orn', x.t, m - 1, 0.16); x.add('orn', x.t + 0.1, m, 0.24); },        // leaned on from the half step below
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.14); x.add('comp', x.t, 49, 0.2, 0.2); },
  win(x) {
    const t = x.t, home = t + 1.3;
    [43, 45, 47].forEach((m, j) => x.add('bass', t + j * 0.4, m, 0.3));                                 // the bass walks up to C
    roll(x, 'lead', t, [55, 59, 62, 65], 0.3, j => 0.3 + j * 0.01, 0.5);
    x.add('bass', home, 36, 0.38, 4); x.add('bass', home, 48, 0.24, 4);
    roll(x, 'comp', home, [52, 55, 59, 62, 67], 0.03, 0.3, 4.5);                                        // C major with its seventh and ninth: the lamp goes out, the case is closed
    x.add('lead', home, 64, 0.38, 4.6); x.add('clar', home, 55, 0.24, 4.4);
    [76, 79, 83, 86, 83, 79, 84].forEach((m, j) => x.add('bells', home + 0.7 + j * 0.3, m, 0.24 - j * 0.015));
  },
  over(x) {
    const end = fall(x, 'lead', [63, 62, 60, 58, 55], { vel: 0.28, len: 1.2, gap: 0.45 });
    x.add('lead', end + 0.02, 55, 0.2, 4);
    x.add('bass', end, 43, 0.28, 2); roll(x, 'comp', end + 0.5, [53, 56, 59, 63], 0.05, j => 0.18 - j * 0.02, 3.5);
  },
};

// ============================== Rainy Day ==============================
// Indoors, with nowhere to go and no wish to. A viola has the tune, low and warm; an
// electric piano puts a soft chord after the beat, a string bass plays on it, and high on
// a piano single notes fall like rain on the window: few at first, steady by the end.
// It swings a little.
// 1  E flat: the viola over bass and chords, a drop here and there
// 2  to C minor: the electric piano takes the tune an octave up; the viola holds long notes under it
// 3  back in E flat: viola and electric piano together, the rain steady
// Lost: the rain eases off. The viola comes down to C and holds; three last drops, each later than the last.
const VIOLA = rec('violas', { attack: 0.1, release: 0.5, level: 1.3, soften: 2200 });
const RAIN = [75, 77, 79, 82, 84, 87];
const RD = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const RC = {
  Eb: (a, b) => RD(39, [55, 58, 62, 65], [67, 70, 75], a, b), Cm: (a, b) => RD(36, [55, 58, 60, 63], [67, 72, 75], a, b),
  Ab: (a, b) => RD(44, [56, 60, 63, 67], [68, 72, 75], a, b), Bb: (a, b) => RD(34, [56, 58, 62, 65], [70, 74, 77], a, b),
  Fm: (a, b) => RD(41, [56, 60, 63, 65], [68, 72, 77], a, b), Gm: (a, b) => RD(43, [53, 58, 62, 65], [70, 74, 77], a, b),
};
export const RainyDay = {
  id: 'rainyday', bpm: 76, swing: 0.6, touch: { part: 'bells', vel: 0.1, len: 0.5 }, amb: { level: 0.9, hold: 'comp', notes: 'chord', arp: 'bells', arpNotes: 'high', arpDown: -12, low: 'bass' }, name: 'Rainy Day', collection: 'Late night', players: 'viola, electric piano, string bass, piano', leadName: 'Viola', leads: ['epiano', 'piano'], leadTrim: { epiano: 2.41, piano: 2.47 }, leadIcon: 'violin', loud: 0.0862, gain: 1.0, sectionAt: THIRDS, hall: { room: 0.84, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.1, top: 91 },
  cast: { level: [0.95, 0.99], keys: [51, 48, 51], chord: [['comp']], rolled: 0.03, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['keys', 12, 0.7]], top: 91 },
  parts: {
    lead: { ...VIOLA, pan: -0.15 }, keys: { voice: 'epiano', len: 2.2, pan: 0.15 }, comp: { voice: 'epiano', vel: 0.5, len: 2.4, pan: 0.2, most: 16 },
    bass: { ...UPRIGHT, vel: 0.6, len: 1.4, pan: -0.05, pulse: true }, bells: { ...GRAND, vel: 1.3, len: 1.2, pan: 0.3, most: 28 }, orn: { ...GRAND, vel: 0.5, len: 0.8, pan: -0.3 },
  },
  sections: [
    [RC.Eb([67, 65, 63, 58], [63, 65, 67, 70]), RC.Cm([67, 63, 60, 63], [65, 63, 60, 58]), RC.Ab([68, 67, 63, 60], [63, 65, 68, 67]), RC.Bb([65, 62, 58, 62], [65, 68, 67, 65])],
    [RC.Cm([63, 67, 70, 67], [63, 60, 58, 60]), RC.Fm([65, 68, 72, 68], [65, 63, 60, 65]), RC.Bb([65, 70, 68, 65], [62, 65, 68, 70]), RC.Eb([67, 70, 67, 63], [65, 63, 62, 58])],
    [RC.Eb([70, 67, 63, 67], [70, 72, 70, 67]), RC.Gm([70, 67, 62, 65], [67, 70, 72, 70]), RC.Ab([72, 68, 63, 68], [72, 70, 68, 67]), RC.Bb([70, 68, 65, 62], [65, 68, 70, 72])],
  ],
  state: () => ({ n: 0, r: 0 }),
  drop(x, w, vel = 0.16) { const m = RAIN[(this.r = (this.r * 5 + 3) % 7) % 6]; x.add('bells', w, m, vel); },          // the same drops never twice running
  intro(x) { x.add('bass', x.t, 39, 0.28); at(x, 1, w => roll(x, 'comp', w, [55, 58, 62, 65], 0.03, 0.18)); this.drop(x, x.t + 1.7, 0.14); this.drop(x, x.t + 2.6, 0.1); },
  lead(x, note, held) {
    const long = Math.max(held || 0, 1.0);
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, long);
    else if (x.sec === 1) { x.add('keys', x.t, note + 12, 0.4, held); if (this.n % 2 === 0) x.add('lead', x.t, below(note - 2, x.C.chord), 0.28, 3); }
    else { x.add('lead', x.t, note, 0.4, long); x.add('keys', x.t, note + 12, 0.24, held); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.28); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, n % 4 === 3 ? C.root + 7 : C.root, 0.3);
    if (n % 2 === 0 || x.sec >= 1) at(x, 0.5, w => roll(x, 'comp', w, x.sec === 0 ? C.chord.slice(1) : C.chord, 0.03, 0.18));       // after the beat, and the swing puts it later still
    const drops = [0, 1, 1, 2, 3, 3][x.stage] + (x.sec === 2 ? 1 : 0);
    for (let j = 0; j < drops; j++) at(x, 1 + j * 0.5 + (n % 2 ? 0.5 : 0), w => this.drop(x, w, 0.16 - j * 0.02));
    if (drops === 0 && n % 3 === 0) at(x, 1.5, w => this.drop(x, w, 0.12));
  },
  home(x, tone) { let m = tone; while (m < 75) m += 12; x.add('bells', x.t, m, 0.26); x.add('bells', x.t + 0.13, m - (RAIN.includes(m - 2) ? 2 : 3), 0.16); },
  flip(x, tone) { let m = tone; while (m < 70) m += 12; x.add('orn', x.t, m, 0.2); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.28, 0.16); },
  win(x) {
    const t = x.t, home = t + 1.3;
    [34, 36, 38].forEach((m, j) => x.add('bass', t + j * 0.4, m, 0.28));
    roll(x, 'lead', t, [58, 62, 65], 0.4, j => 0.28 + j * 0.02, 0.5);
    x.add('bass', home, 39, 0.36, 4); roll(x, 'comp', home, [55, 58, 62, 65, 70], 0.04, 0.26, 5);                    // E flat with its seventh and ninth: the sun through the last of it
    x.add('lead', home, 67, 0.36, 4.8); x.add('lead', home, 58, 0.26, 4.8); x.add('keys', home + 0.4, 79, 0.2, 3);
    [87, 84, 82, 79, 77, 75, 79, 82].forEach((m, j) => x.add('bells', home + 0.5 + j * 0.27, m, 0.22 - j * 0.015));
  },
  over(x) {
    const end = fall(x, 'lead', [63, 62, 60], { vel: 0.28, len: 1.6, gap: 0.6 });
    x.add('lead', end + 0.02, 60, 0.2, 4.2); x.add('bass', end, 36, 0.28, 3); roll(x, 'comp', end + 0.4, [55, 58, 63], 0.06, 0.16, 4);
    [84, 79, 75].forEach((m, j) => x.add('bells', end + 0.5 + j * (0.5 + j * 0.2), m, 0.16 - j * 0.03));
  },
};

// ============================== Blue Hour ==============================
// The few minutes after sunset when everything turns blue: a vibraphone has the tune,
// its notes ringing on into the next; a trumpet with a harmon mute (the small, close,
// buzzing sound of a late set) answers it; a grand piano puts soft chords with sevenths
// and ninths after the beat, and a string bass walks. It swings, unhurried, in F.
// 1  the vibraphone over the walking bass, the piano now and then
// 2  to D minor: the trumpet takes the tune an octave down; the vibraphone rings the chord after each note
// 3  back in F: vibraphone and trumpet in octaves, the piano after every beat
// Lost: the light goes. The vibraphone comes down to D minor with its ninth, and the trumpet holds one low note.
const VIBES = rec('vibraphone', { release: 0.6, level: 1.4, soften: 3000 });
const HARMON = rec('harmontrumpet', { attack: 0.04, release: 0.25, level: 1.6, soften: 3200 });
const BH = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const BL = {
  F: (a, b) => BH(41, [52, 57, 60, 64], [69, 72, 76], a, b), Dm: (a, b) => BH(38, [53, 57, 60, 64], [69, 72, 77], a, b),
  Gm: (a, b) => BH(43, [53, 58, 62, 65], [70, 74, 77], a, b), C7: (a, b) => BH(36, [52, 55, 58, 62], [70, 72, 76], a, b),
  Bb: (a, b) => BH(46, [57, 58, 62, 65], [69, 74, 77], a, b), Am: (a, b) => BH(45, [55, 60, 64, 67], [69, 72, 76], a, b),
  A7: (a, b) => BH(45, [55, 59, 61, 64], [69, 73, 76], a, b),
};
export const BlueHour = {
  id: 'bluehour', bpm: 96, swing: 0.64, touch: { part: 'bells', vel: 0.1, len: 0.6 }, amb: { level: 1.36, hold: null, arp: 'comp', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Blue Hour', collection: 'Late night', players: 'vibraphone, muted trumpet, piano, bass', leadName: 'Vibraphone', leads: ['trumpet', 'piano'], leadTrim: { trumpet: 0.56, piano: 1.75 }, leadIcon: 'vibraphone', loud: 0.0667, gain: 1.46, sectionAt: THIRDS, hall: { room: 0.86, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 88 },
  cast: { level: [1.43, 1.29], keys: [53, 50, 53], chord: [['comp']], rolled: 0.02, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['horn', -12, 0.8]], top: 88 },
  parts: {
    lead: { ...VIBES, len: 2.4, most: 16 }, bells: { ...VIBES, vel: 0.7, len: 2, pan: 0.25, most: 24 }, orn: { ...VIBES, vel: 0.6, len: 1, pan: 0.2 },
    horn: { ...HARMON, pan: -0.2 }, comp: { ...GRAND, vel: 1, len: 1.6, pan: 0.2, most: 16 }, bass: { ...UPRIGHT, vel: 0.45, len: 1.1, pan: -0.05, pulse: true },
  },
  sections: [
    [BL.F([69, 72, 76, 74], [72, 69, 67, 65]), BL.Dm([69, 72, 77, 76], [74, 72, 69, 65]), BL.Gm([70, 74, 77, 74], [72, 70, 67, 65]), BL.C7([67, 70, 72, 76], [74, 72, 70, 67])],
    [BL.Dm([69, 74, 77, 74], [72, 69, 65, 62]), BL.Gm([70, 74, 77, 79], [77, 74, 70, 67]), BL.A7([69, 73, 76, 73], [76, 73, 69, 64]), BL.Dm([65, 69, 74, 72], [69, 65, 64, 62])],
    [BL.F([76, 79, 81, 79], [77, 76, 72, 69]), BL.Am([76, 79, 84, 79], [76, 72, 69, 72]), BL.Bb([74, 77, 81, 77], [74, 70, 69, 65]), BL.C7([72, 76, 79, 76], [74, 72, 70, 67])],
  ],
  state: () => ({ n: 0 }),
  intro(x) { [41, 45, 48, 52].forEach((m, j) => x.add('bass', x.t + j * x.G, m, 0.28 - j * 0.01)); at(x, 2.5, w => roll(x, 'comp', w, [52, 57, 60, 64], 0.02, 0.18)); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, Math.max(held || 0, 1.2));
    else if (x.sec === 1) { x.add('horn', x.t, note - 12, 0.42, Math.max(held || 0, 0.7)); at(x, 0.5, w => roll(x, 'bells', w, x.C.chord.slice(1).map(m => m + 12), 0.04, 0.16, 1.6)); }
    else { x.add('lead', x.t, note, 0.38, Math.max(held || 0, 1.2)); x.add('horn', x.t, note - 12, 0.3, Math.max(held || 0, 0.7)); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++, r = C.root, third = C.chord[1] - C.chord[0] === 3 || (C.chord[0] % 12 - r % 12 + 12) % 12 === 3 ? 3 : 4;
    const walk = [r, r + third, r + 7, r + (n % 8 < 4 ? 9 : 10)][n % 4];                                  // the bass walks up the chord
    x.add('bass', x.t, walk, 0.32);
    if (x.stage >= 2 || x.sec >= 1) at(x, 1, w => x.add('bass', w, walk + (n % 2 ? -1 : 2), 0.24));
    if (n % 2 === 0 || x.sec === 2) at(x, 0.5, w => roll(x, 'comp', w, x.sec === 0 ? C.chord.slice(1) : C.chord, 0.02, 0.2));   // after the beat, late with the swing
    if (x.sec === 2 || x.stage >= 4) at(x, 1.5, w => roll(x, 'comp', w, C.chord.slice(1).map(m => m + 12), 0.02, 0.15));
  },
  home(x, tone) { let m = tone; while (m > 84) m -= 12; x.add('bells', x.t, m, 0.28); x.add('bells', x.t + 0.12, m - (x.C.high.includes(m - 3) ? 3 : 4), 0.18); },
  flip(x, tone) { let m = tone; while (m > 84) m -= 12; x.add('orn', x.t, m - 1, 0.14); x.add('orn', x.t + 0.09, m, 0.22); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.14); x.add('comp', x.t, 47, 0.18, 0.2); },
  win(x) {
    const t = x.t, home = t + 1.3;
    [43, 45, 46, 47, 48].forEach((m, j) => x.add('bass', t + j * 0.26, m, 0.28));
    roll(x, 'lead', t, [67, 70, 72, 76], 0.3, j => 0.3 + j * 0.01, 1);
    x.add('bass', home, 41, 0.38, 4); x.add('bass', home, 53, 0.22, 4);
    roll(x, 'comp', home, [52, 57, 60, 64, 67], 0.03, 0.28, 4.5);                                            // F with its seventh and ninth
    x.add('horn', home, 57, 0.34, 4.2); x.add('lead', home, 81, 0.34, 4.4); x.add('lead', home, 76, 0.26, 4.4);
    [84, 81, 76, 72, 76, 81].forEach((m, j) => x.add('bells', home + 0.8 + j * 0.3, m, 0.22 - j * 0.015));
  },
  over(x) {
    const end = fall(x, 'lead', [76, 74, 72, 69], { vel: 0.28, len: 2.2, gap: 0.5 });
    x.add('bass', end, 38, 0.28, 3.5); roll(x, 'comp', end + 0.45, [53, 57, 60, 64], 0.05, j => 0.18 - j * 0.02, 4);
    x.add('horn', end + 0.1, 50, 0.22, 3.6);
  },
};

// ============================== Café ==============================
// A small room with tables close together and someone playing in the corner: an
// accordion has the tune, a guitar chops short chords on the second and fourth beats,
// a string bass plays the first and third, and a violin comes in for the middle. It
// swings lightly, in D minor, with the raised seventh the old café tunes lean on.
// 1  the accordion over the guitar and bass
// 2  to F: the violin takes the tune; the accordion holds the chord softly under it
// 3  back in D minor: accordion and violin together, the violin a third under, the guitar on every beat
// Lost: the last table leaves. The accordion slows down to A, the dominant, and breathes out on D minor.
const CF = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const CC = {
  Dm: (a, b) => CF(38, [57, 62, 65], [69, 74, 77], a, b), A7: (a, b) => CF(45, [55, 61, 64], [69, 73, 76], a, b),
  Gm: (a, b) => CF(43, [55, 58, 62], [70, 74, 79], a, b), F: (a, b) => CF(41, [57, 60, 65], [69, 72, 77], a, b),
  C7: (a, b) => CF(36, [55, 58, 64], [70, 72, 76], a, b), Bb: (a, b) => CF(46, [58, 62, 65], [70, 74, 77], a, b),
};
export const Cafe = {
  id: 'cafe', bpm: 132, swing: 0.6, touch: { part: 'bells', vel: 0.1, len: 0.4 }, amb: { level: 1.17, hold: 'held', notes: 'chord', arp: 'chop', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Café', collection: 'Late night', players: 'accordion, guitar, violin, bass', leadName: 'Accordion', leads: ['violin', 'guitar'], leadTrim: { guitar: 1.55 }, leadIcon: 'accordion', loud: 0.0954, gain: 1.27, sectionAt: THIRDS, hall: { room: 0.72, damp: 0.6, wet: 0.14 }, most: 14,
  crown: { part: 'bells', vel: 0.12, top: 88 },
  cast: { level: [1.02, 1.02], keys: [50, 53, 50], chord: [['chop']], rolled: 0.012, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['violin', 0, 0.8]], top: 88 },
  parts: {
    lead: { voice: 'accordion', len: 0.8, most: 16 }, held: { voice: 'accordion', vel: 0.4, len: 3, pan: 0.2, most: 12 }, orn: { voice: 'accordion', vel: 0.5, len: 0.25, pan: -0.2 },
    violin: { ...rec('fiddle', { attack: 0.07, release: 0.4, level: 1.1, soften: 1800 }), pan: 0.2 }, chop: { voice: 'guitar', vel: 0.8, len: 0.22, pan: -0.25, most: 18, pulse: true },
    bass: { ...UPRIGHT, vel: 0.65, len: 0.9, pan: -0.05, pulse: true }, bells: { voice: 'guitar', vel: 0.45, len: 1.4, pan: 0.25, most: 24 },
  },
  sections: [
    [CC.Dm([69, 74, 77, 74], [73, 74, 76, 69]), CC.Gm([70, 74, 79, 77], [74, 70, 69, 67]), CC.A7([69, 73, 76, 79], [76, 73, 69, 67]), CC.Dm([65, 69, 74, 73], [74, 69, 65, 62])],
    [CC.F([72, 77, 81, 77], [76, 74, 72, 69]), CC.Bb([74, 77, 82, 81], [77, 74, 72, 70]), CC.C7([72, 76, 79, 76], [79, 76, 72, 70]), CC.F([69, 72, 77, 76], [77, 72, 69, 65])],
    [CC.Dm([77, 81, 86, 81], [85, 86, 81, 77]), CC.Gm([79, 82, 86, 82], [79, 77, 74, 70]), CC.A7([76, 79, 85, 79], [81, 79, 76, 73]), CC.Dm([74, 77, 81, 77], [73, 74, 77, 81])],
  ],
  state: () => ({ n: 0 }),
  chops(x, at0, C, vel = 0.2) { at(x, at0, w => roll(x, 'chop', w, C.chord, 0.008, vel)); },
  intro(x) { x.add('bass', x.t, 38, 0.3); this.chops(x, 1, x.C); x.add('bass', x.t + 2 * x.G, 45, 0.26); this.chops(x, 3, x.C); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.42, held);
    else if (x.sec === 1) { x.add('violin', x.t, note > 79 ? note - 12 : note, 0.42, Math.max(held || 0, 0.7)); if (this.n % 2 === 0) for (const m of x.C.chord) x.add('held', x.t, m, 0.16, 2.4); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('violin', x.t, below(note - 2, x.C.chord.concat(x.C.high)), 0.28, Math.max(held || 0, 0.7)); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, C.root, 0.32); this.chops(x, 1, C);                                      // bass on one, the guitar's chop on two
    if (x.sec >= 1 || x.stage >= 1) { at(x, 2, w => x.add('bass', w, C.root + 7, 0.26)); this.chops(x, 3, C, 0.18); }
    if (x.sec === 2 || x.stage >= 3) { this.chops(x, 0, C, 0.14); this.chops(x, 2, C, 0.14); }
    if (x.stage >= 4 && n % 2) at(x, 3.5, w => x.add('bass', w, C.root + 11, 0.2));
  },
  home(x, tone) { x.add('bells', x.t, tone > 81 ? tone - 12 : tone, 0.28); x.add('bells', x.t + 0.08, (tone > 81 ? tone - 12 : tone) - 12, 0.16); },
  flip(x, tone) { x.add('orn', x.t, tone + 1, 0.16); x.add('orn', x.t + 0.07, tone, 0.22); },               // a turn from the note above
  invalid(x) { x.add('bass', x.t, x.C.root, 0.28, 0.14); x.add('chop', x.t, 49, 0.2, 0.1); },
  win(x) {
    const t = x.t, home = t + 1.1;
    roll(x, 'lead', t, [62, 65, 69, 73, 74], 0.18, j => 0.3 + j * 0.01, 0.4);
    x.add('bass', t, 45, 0.3); x.add('bass', t + 0.6, 45, 0.24);
    x.add('bass', home, 38, 0.38, 3); roll(x, 'chop', home, [50, 57, 62, 66, 69], 0.02, 0.28, 1.6);               // D major, a tierce de Picardie
    for (const m of [62, 66, 69]) x.add('held', home, m, 0.24, 4.2);
    x.add('lead', home, 74, 0.38, 4.4); x.add('violin', home, 78, 0.3, 4.4);
    [81, 78, 74, 78, 81, 86].forEach((m, j) => x.add('bells', home + 0.6 + j * 0.22, m, 0.22 - j * 0.015));
    roll(x, 'chop', home + 2.2, [50, 57, 62, 66], 0.02, 0.24, 1.6); x.add('bass', home + 2.2, 38, 0.3, 2.5);
  },
  over(x) {
    const end = fall(x, 'lead', [76, 73, 69, 64], { vel: 0.3, len: 1, gap: 0.42, slow: 1.35 });
    for (const m of [57, 62, 65]) x.add('held', end + 0.5, m, 0.2, 3.6);
    x.add('lead', end + 0.5, 62, 0.22, 3.2); x.add('bass', end + 0.5, 38, 0.26, 3);
  },
};
