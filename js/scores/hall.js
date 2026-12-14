// Concert hall: Overture, Nocturne and Pizzicato. Every instrument here is a recording.
import { roll, below, pad, still, THIRDS, at, fall, voices, fills, rec, wind, HARP, UPRIGHT, CPIZZ, SECTION, SINGING, HORN, VIOLIN, K } from './shared.js';

// ============================== Overture ==============================
// An orchestra that the player conducts by playing. Every placed card is the next note of
// the tune, held until the next one, so the line sings. Three sections:
//   1  the theme, on a solo clarinet over low strings, a harp answering
//   2  to the minor: a flute takes the tune, plucked strings keep time at the player's
//      pace, a horn comes in underneath
//   3  the return: violins and clarinet carry the tune in the warm middle, cellos an
//      octave under them and a flute an octave over, with full strings and horns, the
//      harp running between the notes, and timpani under the stock
// The win is a drum roll on the dominant, a harp run, and the whole orchestra on the home chord.
// Lost: the strings turn to the minor and the clarinet comes down alone, slowing, to hold
// its last note; the harp's low string and two notes above it. Later in the game a horn
// holds under the clarinet, and one soft stroke of the timpani.
// Written for a phone's speaker: the warmth is in cellos, violas, horn and low clarinet
// (200 to 600 Hz), and bass notes are played where a phone can sound them.
const BOWED = { attack: 0.09, release: 0.4, level: 1, soften: 2400 };
export const Overture = {
  id: 'overture', bpm: 108, touch: { part: 'pizz' }, amb: { level: 0.9 }, name: 'Overture', collection: 'Concert hall', players: 'orchestra', leadName: 'Clarinet', leads: ['concertflute', 'violins'], leadIcon: 'clarinet', loud: 0.0925, gain: 0.63, sectionAt: THIRDS, hall: { room: 0.9, damp: 0.45, wet: 0.34 }, most: 12,
  crown: { part: 'glock', vel: 0.2 },
  cast: { level: [1.2, 1.1], keys: [50, 50, 50], chord: [['bed']], bass: [['low', -12], ['bass', 0]], sing: [['lead']], ring: [['bells']], hold: [['horn', 7, 1], ['violins', 16, 1], ['celli', 4, 0.9]] },
  parts: {
    lead: { ...wind('clarinet', 1.8), pan: -0.1 }, flute: { ...wind('flute', 1.6), pan: 0.15 },
    violins: { ...rec('violins', BOWED), pan: -0.2 }, celli: { ...rec('low strings', BOWED), pan: 0.1 },
    bed: { ...SECTION, len: 7, most: 16 }, horn: { ...HORN, len: 7, pan: 0.2 },
    bass: { ...CPIZZ, len: 1.6, pan: 0.15, pulse: true }, low: { ...UPRIGHT, vel: 0.5, len: 1.6 },
    pizz: { ...rec('violinpizz', { release: 0.1, level: 1 }), len: 0.8, pan: -0.25 },
    bells: { ...HARP, vel: 0.75, len: 3, pan: 0.25, most: 32 }, glock: { ...rec('glock', { release: 0.3, level: 0.3, soften: 3500 }), len: 2.5, pan: 0.3 },
    timp: { ...rec('timpani', { release: 0.6, level: 1 }), len: 3, most: 14 },
  },
  sections: [
    [   // D, F sharp minor, G, A7
      { root: 50, bed: [50, 57, 62, 66], high: [74, 78, 81], phrases: [[66, 69, 74, 73], [69, 66, 62, 64]] },
      { root: 54, bed: [49, 57, 61, 66], high: [73, 78, 81], phrases: [[73, 69, 66, 69], [66, 69, 73, 71]] },
      { root: 55, bed: [55, 59, 62, 67], high: [74, 79, 83], phrases: [[71, 74, 71, 67], [67, 71, 74, 76]] },
      { root: 57, bed: [52, 57, 61, 67], high: [73, 76, 81], phrases: [[69, 73, 76, 73], [76, 73, 69, 67]] },
    ],
    [   // B minor, F sharp 7, G, E minor
      { root: 47, bed: [47, 54, 59, 62], high: [74, 78, 83], phrases: [[78, 83, 86, 83], [83, 78, 74, 78]] },
      { root: 54, bed: [54, 58, 61, 64], high: [73, 78, 82], phrases: [[78, 82, 85, 82], [85, 82, 78, 76]] },
      { root: 55, bed: [55, 59, 62, 67], high: [74, 79, 83], phrases: [[79, 83, 86, 83], [86, 83, 79, 78]] },
      { root: 52, bed: [52, 55, 59, 64], high: [76, 79, 83], phrases: [[76, 79, 83, 79], [83, 79, 76, 78]] },
    ],
    [   // D, G, D over A, A7
      { root: 50, bed: [50, 57, 62, 66], high: [78, 81, 86], phrases: [[78, 81, 86, 85], [81, 78, 74, 76]] },
      { root: 55, bed: [55, 59, 62, 67], high: [79, 83, 86], phrases: [[83, 86, 83, 79], [79, 83, 86, 88]] },
      { root: 57, bed: [57, 62, 66, 69], high: [78, 81, 86], phrases: [[81, 78, 74, 78], [74, 78, 81, 86]] },
      { root: 57, bed: [52, 57, 61, 67], high: [76, 81, 85], phrases: [[81, 85, 88, 85], [88, 85, 81, 79]] },
    ],
  ],
  state: () => ({ strings: still(), horns: still() }),
  pads(x) {
    const C = x.C, sec = x.sec;
    pad(x, this.strings, 'bed', voices(x, C.bed), sec === 2 ? 0.26 : 0.2);
    if (sec >= 1) pad(x, this.horns, 'horn', sec === 2 ? [C.bed[0], C.bed[2]] : [C.bed[1]], 0.3);
  },
  intro(x) { pad(x, this.strings, 'bed', [50, 57], 0.2); roll(x, 'bells', x.t + 0.2, [50, 57, 62, 66, 74], 0.09, 0.22); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.5, held);
    else if (x.sec === 1) x.add('flute', x.t, note, 0.46, held);
    else { x.add('violins', x.t, note - 12, 0.46, held); x.add('lead', x.t, note - 12, 0.34, held); x.add('celli', x.t, note - 24, 0.4, held); x.add('flute', x.t, note, 0.22, held); }
  },
  change(x) { this.pads(x); },
  stock(x) {
    x.add('low', x.t, x.C.root - 12, 0.3);
    roll(x, 'bells', x.t + 0.1, x.C.bed.slice(1).map(m => m + 12), 0.07, 0.16);
    if (x.sec === 2) x.add('timp', x.t, x.C.root - 12, 0.2);
  },
  answer(x, kind) {
    this.pads(x);
    const C = x.C;
    if (x.sec === 0) { if (kind === 'place' && (x.stage >= 1 || x.moves % 2 === 0)) at(x, 0.5, w => x.add('bells', w, C.high[x.moves % 3] - 12, 0.16)); return; }
    if (kind !== 'stock') x.add('bass', x.t, C.root, 0.26);
    if (x.sec === 1) {
      at(x, 0.5, w => { x.add('pizz', w, C.bed[2] + 12, 0.24); x.add('pizz', w, C.bed[3] + 12, 0.2); });
      at(x, 1, w => x.add('bass', w, C.root, 0.18)); at(x, 1.5, w => x.add('pizz', w, C.bed[2] + 12, 0.16));
    } else [C.bed[1] + 12, C.bed[2] + 12, C.bed[3] + 12].forEach((m, j) => at(x, (j + 1) / 4, w => x.add('bells', w, m, 0.17)));
  },
  home(x, tone) {
    x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.08, tone, 0.26);
    if (x.sec >= 1) x.add('glock', x.t + 0.08, tone + 12, 0.3);
  },
  flip(x, tone) { x.add('pizz', x.t, tone - 12, 0.24); x.add('pizz', x.t + 0.08, x.C.high[1] - 12, 0.26); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.12); x.add('low', x.t, x.C.root - 12, 0.3, 0.12); },
  win(x) {
    const t = x.t;
    for (const st of [this.strings, this.horns]) for (const b of st.notes) b.dur = Math.min(b.dur, t - b.t + 1.2);
    for (const m of [45, 52, 57, 61, 67]) x.add('bed', t, m, 0.3, 2.6);                       // the dominant, swelling
    x.add('horn', t, 57, 0.3, 2.4); x.add('horn', t, 61, 0.26, 2.4);
    [0, 0.22, 0.4, 0.55, 0.68, 0.79, 0.89, 0.98, 1.06, 1.13, 1.2, 1.27, 1.34].forEach((d, j) => x.add('timp', t + d, 45, 0.1 + j * 0.022, 1.2));   // a roll, gathering
    roll(x, 'bells', t + 0.5, [57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86], 0.048, j => 0.14 + j * 0.008, 2.5);
    const home = t + 1.45;
    x.add('timp', home, 38, 0.5, 4); x.add('low', home, 38, 0.4, 3); x.add('bass', home, 50, 0.36, 3);
    for (const m of [38, 50, 57, 62, 66, 74]) x.add('bed', home, m, 0.28, 7);
    for (const m of [50, 57, 62, 66]) x.add('horn', home, m, 0.28, 6);
    x.add('lead', home, 66, 0.3, 5); x.add('flute', home, 86, 0.2, 5); x.add('violins', home, 74, 0.34, 6); x.add('violins', home, 78, 0.3, 6); x.add('celli', home, 62, 0.3, 6);
    roll(x, 'bells', home, [50, 57, 62, 66, 74, 78, 86], 0.035, 0.3, 5);
    x.add('glock', home + 0.1, 86, 0.3); x.add('glock', home + 0.35, 93, 0.24);
  },
  over(x) {
    this.strings = still(); this.horns = still();
    const t = x.t + 0.25;
    for (const m of [47, 54, 59, 62].slice(0, x.sec ? 4 : 3)) x.add('bed', t - 0.1, m, 0.16, 7);
    [[0, 74, 0.8], [0.7, 71, 0.9], [1.5, 69, 1.1], [2.5, 66, 3.6]].forEach(([d, m, len], j) => x.add('lead', t + d, m, 0.4 - j * 0.045, len));
    x.add('low', t + 2.5, 35, 0.24, 3); x.add('bass', t + 2.5, 47, 0.2, 3);
    roll(x, 'bells', t + 2.6, [47, 59, 66], 0.14, 0.18);
    if (x.sec >= 1) x.add('horn', t + 2.5, 54, 0.15, 3.6);
    if (x.sec === 2) x.add('timp', t + 2.5, 35, 0.12, 3);
  },
};

// ============================== Nocturne ==============================
// One violin, singing, over a harp and quiet strings.
// 1  the violin alone carries the tune; the harp answers
// 2  to D minor: the cellos take the tune low, the violin an echo high above them
// 3  back in F: the violin again, a clarinet in harmony under it, horn and full strings
// Lost: the violin comes down alone over a minor chord, slowing, and holds; the harp lays
// the chord out slowly under it. Later in the game the cellos hold the low note.
const F_UP = [60, 62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84, 86];
export const Nocturne = {
  id: 'nocturne', bpm: 96, amb: { level: 1.13 }, name: 'Nocturne', collection: 'Concert hall', players: 'violin, harp, strings', leadName: 'Violin', leads: ['clarinet', 'harp'], leadIcon: 'violin', loud: 0.0848, gain: 0.59, sectionAt: THIRDS, hall: { room: 0.9, damp: 0.45, wet: 0.36 }, most: 12,
  crown: { part: 'bells', vel: 0.14 },
  cast: { level: [1.3, 1], keys: [53, 53, 53], chord: [['bed']], bass: [['low', -12], ['bass', 0]], sing: [['lead']], ring: [['bells']], hold: [['horn', 7, 0.9], ['cello', 0, 0.9], ['duet', 16, 0.8]] },
  parts: {
    lead: { ...VIOLIN, pan: -0.1 }, cello: { ...SINGING, vel: 1.3, pan: 0.15 }, duet: { ...wind('clarinet', 2.4), pan: 0.2 },
    bed: { ...SECTION, vel: 0.85, len: 7, most: 16 }, horn: { ...HORN, len: 7, pan: 0.2 },
    bass: { ...CPIZZ, len: 1.8, pan: -0.15 }, low: { ...HARP, vel: 0.7, len: 4, pan: -0.25 }, bells: { ...HARP, vel: 0.8, len: 3, pan: 0.25, most: 32 },
  },
  sections: [
    [K(53, [53, 57, 60, 65], [72, 77, 81], [69, 72, 77, 76], [77, 72, 69, 67]), K(50, [50, 53, 57, 62], [74, 77, 81], [69, 74, 77, 74], [77, 74, 69, 72]),
      K(58, [53, 58, 62, 65], [74, 77, 82], [70, 74, 77, 74], [77, 74, 70, 72]), K(48, [52, 55, 58, 64], [72, 76, 79], [70, 72, 76, 79], [79, 76, 72, 70])],
    [K(50, [50, 53, 57, 62], [74, 77, 81], [74, 77, 81, 77], [81, 77, 74, 76]), K(55, [55, 58, 62, 67], [74, 79, 82], [74, 79, 82, 79], [82, 79, 74, 77]),
      K(58, [53, 58, 62, 65], [74, 77, 82], [74, 77, 82, 81], [82, 77, 74, 70]), K(57, [57, 61, 64, 67], [73, 76, 81], [73, 76, 79, 76], [79, 76, 73, 69])],
    [K(53, [53, 57, 60, 65], [72, 77, 81], [77, 81, 84, 81], [81, 77, 72, 76]), K(58, [53, 58, 62, 65], [74, 77, 82], [74, 77, 82, 81], [82, 77, 74, 77]),
      K(48, [48, 53, 57, 65], [72, 77, 81], [72, 77, 81, 77], [81, 77, 72, 76]), K(48, [52, 55, 58, 64], [72, 76, 79], [76, 79, 82, 79], [82, 79, 76, 72])],
  ],
  state: () => ({ under: still(), brass: still() }),
  pads(x) {
    pad(x, this.under, 'bed', voices(x, x.C.bed), x.sec === 2 ? 0.28 : 0.22);
    if (x.sec === 2) pad(x, this.brass, 'horn', [x.C.bed[0], x.C.bed[2]], 0.26);
  },
  intro(x) { pad(x, this.under, 'bed', [53, 60], 0.2); roll(x, 'bells', x.t + 0.2, [53, 57, 60, 65, 69], 0.1, 0.22); },
  lead(x, note, held) {
    if (x.sec === 1) { x.add('cello', x.t, note - 24, 0.42, held); x.add('lead', x.t, note, 0.18, held); }
    else { x.add('lead', x.t, note, 0.46, held); if (x.sec === 2) x.add('duet', x.t, below(note - 2, x.C.bed), 0.28, held); }
  },
  change(x) { this.pads(x); },
  stock(x) { x.add('low', x.t, x.C.root - 12, 0.3); roll(x, 'bells', x.t + 0.1, x.C.bed.slice(1).map(m => m + 12), 0.07, 0.16); },
  answer(x, kind) {
    this.pads(x);
    const C = x.C, between = [C.bed[1] + 12, C.bed[2] + 12, C.bed[3] + 12];
    if (x.sec === 0) { if (kind === 'place' && (x.stage >= 1 || x.moves % 2 === 0)) at(x, 0.5, w => x.add('bells', w, between[1], 0.16)); return; }
    between.slice(0, fills(x)).forEach((m, j, all) => at(x, (j + 1) / (all.length + 1), w => x.add('bells', w, m, 0.16)));
  },
  home(x, tone) { x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.08, tone, 0.26); },
  flip(x, tone) { x.add('bells', x.t, tone, 0.16, 1.2); x.add('bells', x.t + 0.07, x.C.high[1], 0.18, 1.2); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.12); x.add('low', x.t, x.C.root - 12, 0.24, 0.15); },
  win(x) {
    const t = x.t, home = t + 1.45;
    for (const st of [this.under, this.brass]) for (const b of st.notes) b.dur = Math.min(b.dur, t - b.t + 1.2);
    for (const m of [48, 52, 55, 58, 64]) x.add('bed', t, m, 0.28, 2.6); x.add('horn', t, 55, 0.26, 2.4); x.add('horn', t, 58, 0.24, 2.4);      // the dominant
    roll(x, 'bells', t + 0.5, F_UP, 0.055, j => 0.14 + j * 0.008, 2.5);
    for (const m of [41, 53, 57, 60, 65, 72]) x.add('bed', home, m, 0.28, 7);
    for (const m of [53, 57, 60]) x.add('horn', home, m, 0.26, 6);
    x.add('lead', home, 77, 0.4, 6); x.add('lead', home, 81, 0.26, 6); x.add('duet', home, 69, 0.28, 5); x.add('cello', home, 53, 0.3, 6);
    roll(x, 'bells', home, [53, 57, 60, 65, 69, 72, 77], 0.04, 0.3, 5); x.add('bass', home, 53, 0.34, 3); x.add('low', home, 41, 0.3, 5);
  },
  over(x) {
    this.under = still(); this.brass = still();
    const t = x.t + 0.25;
    for (const m of [50, 53, 57, 62].slice(0, x.sec ? 4 : 3)) x.add('bed', t - 0.1, m, 0.15, 7);
    [[0, 77, 0.8], [0.7, 74, 0.9], [1.5, 72, 1.1], [2.5, 69, 3.6]].forEach(([d, m, len], j) => x.add('lead', t + d, m, 0.36 - j * 0.04, len));
    x.add('low', t + 2.5, 38, 0.24); x.add('bass', t + 2.5, 50, 0.2, 3);
    roll(x, 'bells', t + 2.7, [50, 57, 62, 65], 0.22, j => 0.18 - j * 0.02);
    if (x.sec >= 1) x.add('cello', t + 2.5, 38, 0.18, 3.6);
  },
};

// ============================== Pizzicato ==============================
// A string orchestra with the bows put down: everything is plucked, on tiptoe.
// 1  plucked violins carry the tune over plucked cellos, a second desk answering off the beat
// 2  to E minor: a harp doubles the tune an octave down, the inner strings fill every eighth note
// 3  back in G: violins in thirds, the harp above them, the basses walking
// Lost: the violins come down, slowing, to a soft E minor chord on the harp.
const PLUCK = rec('violinpizz', { release: 0.2, level: 1.5 });
const G_MAJOR = [55, 57, 59, 60, 62, 64, 66];
const PZ = (root, inner, high, a, b) => ({ root, inner, high, phrases: [a, b] });
const PZ_CHORD = {
  G: (a, b) => PZ(43, [59, 62, 67], [74, 79, 83], a, b), Em: (a, b) => PZ(40, [59, 64, 67], [76, 79, 83], a, b),
  C: (a, b) => PZ(48, [60, 64, 67], [76, 79, 84], a, b), D7: (a, b) => PZ(50, [60, 62, 66], [74, 78, 81], a, b),
  Am: (a, b) => PZ(45, [60, 64, 69], [76, 81, 84], a, b), B7: (a, b) => PZ(47, [59, 63, 66], [75, 78, 83], a, b),
  GD: (a, b) => PZ(50, [59, 62, 67], [74, 79, 83], a, b),
};
export const Pizzicato = {
  id: 'pizzicato', bpm: 132, touch: { part: 'orn', vel: 0.12, len: 0.3 }, amb: { level: 1.8, hold: null, arp: 'inner', arpNotes: 'inner', low: 'bass' }, name: 'Pizzicato', collection: 'Concert hall', players: 'plucked strings, harp', leadName: 'Plucked violins', leads: ['harp', 'kalimba'], leadTrim: { harp: 0.4, kalimba: 0.67 }, leadIcon: 'violin', loud: 0.1232, gain: 1.16, sectionAt: THIRDS, hall: { room: 0.84, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.14 },
  cast: { level: [1.3, 1.16], keys: [55, 55, 55], chord: [['inner']], rolled: 0.012, bass: [['low', -12], ['bass', 0]], sing: [['lead']], ring: [['bells']], hold: [['harp', 12, 0.8]], top: 93 },
  parts: {
    lead: { ...PLUCK, len: 1.2 }, second: { ...PLUCK, vel: 0.7, len: 1, pan: 0.2 }, inner: { ...PLUCK, vel: 0.5, len: 0.8, pan: -0.25, most: 16, pulse: true },
    orn: { ...PLUCK, vel: 0.6, len: 0.5, pan: 0.2 },
    bass: { ...CPIZZ, vel: 0.9, len: 1, pan: -0.1, pulse: true }, low: { ...UPRIGHT, vel: 0.5, len: 1, pulse: true },
    bells: { ...HARP, vel: 0.8, len: 2.5, pan: 0.25, most: 24 }, harp: { ...HARP, vel: 0.7, len: 3, pan: 0.15 },
  },
  sections: [
    [PZ_CHORD.G([67, 71, 74, 71], [74, 71, 67, 62]), PZ_CHORD.Em([64, 67, 71, 67], [76, 71, 67, 64]), PZ_CHORD.C([72, 76, 79, 76], [72, 67, 64, 67]), PZ_CHORD.D7([66, 69, 72, 69], [74, 72, 69, 66])],
    [PZ_CHORD.Em([71, 76, 79, 76], [79, 76, 71, 67]), PZ_CHORD.Am([72, 76, 81, 76], [69, 72, 76, 72]), PZ_CHORD.B7([66, 71, 75, 71], [78, 75, 71, 69]), PZ_CHORD.Em([67, 71, 76, 79], [76, 71, 67, 64])],
    [PZ_CHORD.G([74, 79, 74, 71], [67, 71, 74, 79]), PZ_CHORD.C([76, 79, 76, 72], [79, 76, 72, 76]), PZ_CHORD.GD([79, 74, 71, 74], [71, 74, 79, 81]), PZ_CHORD.D7([78, 74, 72, 69], [66, 69, 72, 78])],
  ],
  state: () => ({ n: 0 }),
  intro(x) { roll(x, 'lead', x.t, [55, 59, 62, 67], 0.12, 0.3); x.add('bass', x.t + 0.6, 43, 0.3); },
  lead(x, note) {
    x.add('lead', x.t, note, 0.44);
    if (x.sec === 1) x.add('harp', x.t + 0.01, note - 12, 0.24);
    if (x.sec === 2) { x.add('second', x.t, below(note, x.C.inner), 0.3); x.add('harp', x.t + 0.01, note + 12, 0.18); }
  },
  stock(x) { x.add('low', x.t, x.C.root - (x.C.root >= 46 ? 12 : 0), 0.3); roll(x, 'bells', x.t + 0.1, [x.C.inner[0], x.C.inner[1], x.C.inner[2]], 0.07, 0.2); },
  answer(x, kind) {
    const C = x.C, n = this.n++;
    if (kind !== 'stock') { x.add('bass', x.t, C.root, 0.32); if (x.sec === 2) x.add('low', x.t, C.root - (C.root >= 46 ? 12 : 0), 0.24); }
    at(x, 0.5, w => { x.add('inner', w, C.inner[1], 0.3); x.add('inner', w, C.inner[2], 0.26); });
    if (x.stage >= 1 || x.homes >= 1) at(x, 0.25, w => x.add('second', w, C.inner[n % 3] + 12, 0.2));
    if (x.sec >= 1) at(x, 0.75, w => x.add('second', w, C.inner[(n + 1) % 3] + 12, 0.2));
    at(x, 1, w => x.add('bass', w, C.root + 7, 0.24)); at(x, 1.5, w => { x.add('inner', w, C.inner[0], 0.24); x.add('inner', w, C.inner[2], 0.22); });
  },
  home(x, tone) { roll(x, 'bells', x.t, [below(below(tone, x.C.inner), x.C.inner), below(tone, x.C.inner), tone], 0.07, j => 0.22 + j * 0.04); },
  flip(x, tone) { x.add('orn', x.t, below(tone, G_MAJOR), 0.22); x.add('orn', x.t + 0.07, tone, 0.28); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.1); x.add('low', x.t, x.C.root - (x.C.root >= 46 ? 12 : 0), 0.26, 0.1); },
  win(x) {
    const t = x.t, home = t + 1.1;
    x.add('bass', t, 50, 0.32); x.add('low', t, 38, 0.3);
    roll(x, 'lead', t, [62, 64, 66, 67, 69, 71, 72, 74, 76, 78], 0.09, j => 0.26 + j * 0.012);
    roll(x, 'inner', t + 0.45, [60, 62, 66], 0.01, 0.26);
    x.add('low', home, 31, 0.3, 3); x.add('bass', home, 43, 0.32, 3);
    roll(x, 'lead', home, [55, 62, 67, 71, 74, 79], 0.012, 0.28, 2.5); roll(x, 'inner', home, [55, 59, 62, 67], 0.012, 0.22, 2);
    roll(x, 'harp', home + 0.05, [55, 59, 62, 67, 71, 74, 79, 83, 86, 91], 0.05, j => 0.16 + j * 0.008, 4);
    x.add('bass', home + 0.9, 50, 0.26); x.add('bass', home + 1.35, 43, 0.3, 3); roll(x, 'lead', home + 1.35, [59, 67, 74, 79], 0.012, 0.24, 2.5);
  },
  over(x) {
    const end = fall(x, 'lead', [79, 76, 72, 71], { vel: 0.32, gap: 0.42 });
    x.add('bass', x.t + 0.25, 45, 0.26); x.add('bass', end, 40, 0.28, 3);
    roll(x, 'harp', end + 0.05, [52, 59, 64, 67], 0.06, 0.2, 4);
    x.add('bells', end + 1.3, 83, 0.14);
  },
};

// ============================== Alpine ==============================
// A village band above the tree line: a zither picks the tune in wide leaps, the way a
// yodel leaps, over a plucked bass on the beat and plucked violins after it. A horn calls
// across the valley when the chord changes.
// 1  F: the zither over bass and after-beats
// 2  to B flat, as the middle of a country dance goes: a clarinet takes the tune, the horn holds under it, the zither trembles on one note between
// 3  back in F: zither and clarinet together, the horn calling at every change
// Lost: the horn alone, falling a fifth, on to D minor; the zither trembles and fades.
const ZPLUCK = rec('violinpizz', { release: 0.12, level: 1.2, soften: 2600 });
const AL = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const AC = {
  F: (a, b) => AL(41, [57, 60, 65], [69, 72, 77], a, b), Bb: (a, b) => AL(46, [58, 62, 65], [70, 74, 77], a, b),
  C: (a, b) => AL(48, [58, 60, 64], [72, 76, 79], a, b), Dm: (a, b) => AL(50, [57, 62, 65], [69, 74, 77], a, b),
};
export const Alpine = {
  id: 'alpine', bpm: 132, touch: { part: 'bells', vel: 0.14, len: 0.4 }, amb: { level: 0.65, hold: 'horn', notes: 'chord', arp: 'pah', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Alpine', collection: 'Concert hall', players: 'zither, clarinet, horn', leadName: 'Zither', leads: ['clarinet', 'harp'], leadTrim: { clarinet: 0.62, harp: 0.69 }, leadIcon: 'dulcimer', loud: 0.1066, gain: 1.03, sectionAt: THIRDS, hall: { room: 0.86, damp: 0.5, wet: 0.24 }, most: 14,
  crown: { part: 'bells', vel: 0.14, top: 89 },
  cast: { level: [1.24, 0.73], keys: [53, 58, 53], chord: [['pah']], rolled: 0.02, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['clar', 12, 0.8], ['horn', 0, 0.8]], top: 89 },
  parts: {
    lead: { voice: 'dulcimer', len: 1.8, pan: -0.1, most: 16 }, bells: { voice: 'dulcimer', vel: 0.6, len: 1.2, pan: 0.25, most: 24 }, orn: { voice: 'dulcimer', vel: 0.6, len: 0.6, pan: 0.2 },
    clar: { ...wind('clarinet', 1.8), pan: 0.15 }, horn: { ...HORN, vel: 1.7, len: 4, pan: 0.25 },
    pah: { ...ZPLUCK, vel: 1.2, len: 0.5, pan: -0.25, most: 16, pulse: true }, bass: { ...CPIZZ, vel: 1.2, len: 0.9, pan: -0.05, pulse: true },
  },
  sections: [
    [AC.F([72, 77, 81, 77], [84, 81, 77, 72]), AC.Bb([74, 77, 82, 77], [82, 77, 74, 70]), AC.C([72, 76, 79, 84], [82, 79, 76, 72]), AC.F([69, 77, 72, 81], [77, 72, 69, 65])],
    [AC.Bb([70, 77, 74, 82], [77, 74, 70, 65]), AC.F([69, 77, 72, 81], [77, 72, 69, 72]), AC.C([67, 76, 72, 79], [76, 72, 70, 67]), AC.Bb([70, 74, 77, 82], [77, 74, 70, 74])],
    [AC.F([77, 81, 84, 81], [86, 84, 81, 77]), AC.Dm([74, 77, 81, 77], [81, 77, 74, 69]), AC.Bb([74, 77, 82, 77], [86, 82, 77, 74]), AC.C([76, 79, 84, 79], [82, 79, 76, 72])],
  ],
  state: () => ({ n: 0 }),
  call(x, vel = 0.26) { const r = x.C.root + (x.C.root < 46 ? 12 : 0); x.add('horn', x.t, r, vel, 0.5); x.add('horn', x.t + x.G, r + 7 > 60 ? r - 5 : r + 7, vel, 2.2); },      // root, then the fifth, held
  intro(x) { x.add('horn', x.t, 53, 0.26, 0.5); x.add('horn', x.t + x.G, 60, 0.26, 2.4); at(x, 3, w => roll(x, 'pah', w, [57, 60, 65], 0.02, 0.2)); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.42, held);
    else if (x.sec === 1) { x.add('clar', x.t, note, 0.4, held); for (let j = 0; j < 4; j++) x.add('bells', x.t + x.G / 2 + j * 0.07, x.C.high[0], 0.16 - j * 0.02); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('clar', x.t, note - 12, 0.3, held); }
  },
  change(x) { if (x.sec === 2 || (x.sec === 1 && x.c % 2 === 0)) this.call(x, 0.22); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, n % 2 ? C.root + 7 : C.root, 0.3);
    at(x, 1, w => roll(x, 'pah', w, C.chord, 0.012, 0.22));
    if (x.sec === 1 && n % 2 === 0) x.add('horn', x.t, C.chord[1] - 12 < 46 ? C.chord[1] : C.chord[1] - 12, 0.2, 2.5);
    if (x.sec === 2 || x.stage >= 2) { at(x, 2, w => x.add('bass', w, C.root + 7, 0.24)); at(x, 3, w => roll(x, 'pah', w, C.chord, 0.012, 0.2)); }
    if (x.stage >= 4) at(x, 1.5, w => x.add('pah', w, C.chord[2], 0.16));
  },
  home(x, tone) { for (let j = 0; j < 5; j++) x.add('bells', x.t + j * 0.065, tone > 84 ? tone - 12 : tone, 0.3 - j * 0.03); },         // the zither trembles on the note
  flip(x, tone) { x.add('orn', x.t, tone - 12, 0.2); x.add('orn', x.t + 0.09, tone, 0.26); },                                   // a yodel's break: up the octave
  invalid(x) { x.add('pah', x.t, 53, 0.26, 0.12); x.add('bass', x.t, x.C.root, 0.26, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.1;
    x.add('horn', t, 48, 0.3, 0.45); x.add('horn', t + 0.5, 53, 0.3, 0.45); x.add('horn', t + 0.8, 57, 0.3, 0.3);
    roll(x, 'lead', t, [65, 69, 72, 77, 81], 0.2, j => 0.3 + j * 0.01, 0.6);
    x.add('bass', home, 41, 0.38, 3); x.add('bass', home, 53, 0.28, 3); roll(x, 'pah', home, [57, 60, 65, 69], 0.02, 0.3, 2);
    x.add('horn', home, 60, 0.34, 4.4); x.add('horn', home, 53, 0.3, 4.4); x.add('clar', home, 69, 0.3, 4.2); x.add('clar', home, 77, 0.3, 4.2);
    for (let j = 0; j < 20; j++) x.add('bells', home + 0.1 + j * 0.065, j % 2 ? 77 : 81, 0.28 - j * 0.01);
    [72, 77, 81, 84].forEach((m, j) => x.add('lead', home + 1.6 + j * 0.22, m, 0.3 + j * 0.01, 2.5));
    x.add('bass', home + 2.5, 41, 0.34, 3); roll(x, 'pah', home + 2.5, [57, 60, 65, 69], 0.02, 0.26, 2);
  },
  over(x) {
    x.add('horn', x.t + 0.25, 57, 0.28, 1.2); x.add('horn', x.t + 1.4, 50, 0.26, 4.2);
    for (let j = 0; j < 14; j++) x.add('bells', x.t + 1.5 + j * 0.08 * (1 + j * 0.04), 69, 0.2 - j * 0.012);
    x.add('bass', x.t + 1.4, 50, 0.26, 3); if (x.sec >= 1) x.add('clar', x.t + 1.5, 65, 0.16, 3.2);
  },
};

// ============================== Pastorale ==============================
// A hillside in the long light, sheep somewhere: the old shepherd's rhythm, three eighth
// notes to each beat, lilting (the Score swings by a full third to get it). A flute has
// the tune, stepping rather than leaping, over two low strings holding a fifth like a
// bagpipe's drone.
// 1  F: the flute over the held fifth, a harp on the beats
// 2  to D minor: a clarinet takes the tune lower down, the flute holds a note above it
// 3  back in F: flute and clarinet a sixth apart, a horn holding the middle
// Lost: the clarinet alone comes down to D minor, and the fifth under it thins to one note.
const MUSETTE = rec('low strings', { attack: 0.7, release: 1.8, level: 0.5, soften: 2000 });
const PA = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const PT = {
  F: (a, b) => PA(41, [57, 60, 65], [69, 72, 77], a, b), C: (a, b) => PA(48, [55, 60, 64], [72, 76, 79], a, b),
  Bb: (a, b) => PA(46, [58, 62, 65], [70, 74, 77], a, b), Dm: (a, b) => PA(50, [57, 62, 65], [69, 74, 77], a, b),
  Gm: (a, b) => PA(43, [58, 62, 67], [70, 74, 79], a, b),
};
export const Pastorale = {
  id: 'pastorale', bpm: 72, swing: 0.667, touch: { part: 'bells', vel: 0.12, len: 0.6 }, amb: { level: 2.1, hold: 'drone', notes: 'fifth', arp: 'harp', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Pastorale', collection: 'Concert hall', players: 'flute, clarinet, horn, harp', leadName: 'Concert flute', leads: ['clarinet', 'harp'], leadIcon: 'flute', loud: 0.0821, gain: 0.87, sectionAt: THIRDS, hall: { room: 0.88, damp: 0.5, wet: 0.28 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 91 },
  cast: { level: [1.03, 0.86], keys: [53, 50, 53], chord: [['harp']], rolled: 0.05, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['clar', 0, 0.8], ['horn', -12, 0.7]], top: 91 },
  parts: {
    lead: { ...wind('flute', 1.7), pan: -0.1 }, clar: { ...wind('clarinet', 1.8), pan: 0.2 }, horn: { ...HORN, vel: 2, len: 5, pan: 0.25 },
    harp: { ...HARP, vel: 0.8, len: 2.4, pan: -0.25, most: 16, pulse: true }, bells: { ...HARP, vel: 0.8, len: 2.5, pan: 0.25, most: 24 }, orn: { ...HARP, vel: 0.7, len: 1, pan: 0.2 },
    bass: { ...CPIZZ, vel: 1, len: 1.6, pan: -0.05, pulse: true }, drone: { ...MUSETTE, vel: 0.5, len: 7 },
  },
  sections: [
    [PT.F([72, 74, 77, 76], [74, 72, 69, 72]), PT.Bb([74, 77, 79, 77], [74, 72, 70, 74]), PT.C([76, 79, 77, 76], [72, 74, 76, 72]), PT.F([77, 76, 74, 72], [69, 72, 74, 77])],
    [PT.Dm([74, 77, 81, 79], [77, 76, 74, 69]), PT.Gm([74, 79, 82, 79], [77, 74, 70, 74]), PT.C([76, 79, 84, 82], [79, 76, 72, 76]), PT.F([77, 81, 84, 81], [77, 74, 72, 69])],
    [PT.F([81, 84, 86, 84], [81, 79, 77, 81]), PT.Bb([82, 86, 84, 82], [79, 77, 74, 77]), PT.Gm([79, 82, 81, 79], [77, 74, 70, 74]), PT.C([76, 79, 84, 82], [79, 76, 74, 72])],
  ].map(sec => sec.map(C => ({ ...C, fifth: [C.root < 43 ? C.root + 12 : C.root, (C.root < 43 ? C.root + 12 : C.root) + 7] }))),
  state: () => ({ n: 0, held: [], humC: null, until: 0 }),
  hum(x) {                                             // the held fifth moves with the chord, slowly
    if (this.humC === x.C && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.9);
    this.held = x.C.fifth.map(m => x.add('drone', x.t, m, 0.24));
    this.humC = x.C; this.until = x.t + 7;
  },
  intro(x) { this.hum(x); roll(x, 'harp', x.t + x.G, [53, 60, 65, 69], x.G * 0.333, j => 0.22 - j * 0.01); },
  lead(x, note, held) {
    const long = Math.max(held || 0, 1.0);
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, long);
    else if (x.sec === 1) { x.add('clar', x.t, note - 12, 0.42, long); if (this.n % 2 === 0) x.add('lead', x.t, x.C.high[1], 0.2, 2.6); }
    else { x.add('lead', x.t, note, 0.4, long); x.add('clar', x.t, below(note - 8, x.C.chord.concat(x.C.high)), 0.3, long); }
  },
  change(x) { this.hum(x); if (x.sec === 2) x.add('horn', x.t, x.C.chord[1] > 60 ? x.C.chord[1] - 12 : x.C.chord[1], 0.2); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.28); },
  answer(x, kind) {
    this.hum(x);
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, C.root, 0.28);
    at(x, 0.5, w => x.add('harp', w, C.chord[n % 3], 0.2));                     // long, short: the swing puts this one two thirds of the way through the beat
    at(x, 1, w => x.add('harp', w, C.chord[(n + 1) % 3] + 12, 0.24));
    if (x.sec >= 1 || x.stage >= 2) at(x, 1.5, w => x.add('harp', w, C.chord[(n + 2) % 3], 0.18));
    if (x.sec === 2 || x.stage >= 3) at(x, 2, w => { x.add('harp', w, C.chord[n % 3] + 12, 0.22); x.add('bass', w, C.root + 7, 0.2); });
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.3); x.add('bells', x.t + 0.1, tone + (x.C.high.includes(tone + 3) ? 3 : 4), 0.16); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.24); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.28, 0.14); x.add('harp', x.t, 53, 0.2, 0.2); },
  win(x) {
    const t = x.t, home = t + 1.2;
    roll(x, 'lead', t, [72, 74, 76, 77], 0.28, j => 0.3 + j * 0.01, 0.4);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.0);
    for (const m of [41, 53, 60]) x.add('drone', home, m, 0.28, 6);
    x.add('bass', home, 41, 0.34, 3.5); roll(x, 'harp', home, [53, 57, 60, 65, 69, 72, 77], 0.05, 0.3, 4);
    x.add('lead', home, 81, 0.36, 4.4); x.add('clar', home, 72, 0.3, 4.4); x.add('horn', home, 57, 0.3, 4.6);
    [77, 81, 84, 89, 84, 81].forEach((m, j) => x.add('bells', home + 0.8 + j * 0.28, m, 0.26 - j * 0.02));
    roll(x, 'harp', home + 2.8, [53, 60, 65, 69, 77], 0.07, 0.24, 3.5);
  },
  over(x) {
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.5);
    this.held = []; this.until = 0; this.humC = null;
    x.add('drone', x.t + 0.2, 50, 0.24, 6.5);
    const end = fall(x, 'clar', [69, 67, 65, 64, 62], { vel: 0.28, len: 1.3, gap: 0.5 });
    x.add('clar', end + 0.02, 62, 0.2, 3.6); x.add('bass', end, 50, 0.24, 3);
    roll(x, 'harp', end + 0.4, [57, 62, 65], 0.2, j => 0.18 - j * 0.02, 3);
  },
};

// ============================== Ballroom ==============================
// A waltz: three beats to the bar, the low note on the first and the plucked chord on
// the second and third. The violins have the tune and lean into the top of each phrase.
// 1  D: violins over the waltz's one, two, three
// 2  to G, as the middle of a waltz goes: the cellos take the tune, the violins hold above them; a harp joins the chords
// 3  back in D, higher: violins and a flute together, a horn holding the middle, a second bar of waltz after every move
// Lost: the last couple leaves the floor. The violins come down to B minor, slowing; one plucked chord, late.
const BR = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const BC = {
  D: (a, b) => BR(50, [57, 62, 66], [69, 74, 78], a, b), A: (a, b) => BR(45, [55, 61, 64], [69, 73, 76], a, b),
  G: (a, b) => BR(43, [59, 62, 67], [71, 74, 79], a, b), Em: (a, b) => BR(52, [59, 64, 67], [71, 76, 79], a, b),
  Bm: (a, b) => BR(47, [59, 62, 66], [71, 74, 78], a, b),
};
export const Ballroom = {
  id: 'ballroom', bpm: 144, beats: 3, touch: { part: 'bells', vel: 0.12, len: 0.6 }, amb: { level: 0.54, hold: 'bed', notes: 'chord', arp: 'pah', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Ballroom', collection: 'Concert hall', players: 'string orchestra, flute, horn, harp', leadName: 'Violins', leads: ['concertflute', 'harp'], leadIcon: 'violin', loud: 0.0597, gain: 0.9, sectionAt: THIRDS, hall: { room: 0.9, damp: 0.45, wet: 0.3 }, most: 14,
  crown: { part: 'bells', vel: 0.12, top: 91 },
  cast: { level: [1.7, 0.92], keys: [50, 55, 50], chord: [['pah']], rolled: 0.02, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['celli', -12, 0.9], ['horn', -12, 0.7]], top: 91 },
  parts: {
    lead: { ...rec('violins', { ...BOWED, soften: 1700 }), pan: -0.2 }, celli: { ...rec('low strings', BOWED), pan: 0.15 }, flute: { ...wind('flute', 1.5), pan: 0.1 },
    bed: { ...SECTION, len: 6, most: 14 }, horn: { ...HORN, vel: 2, len: 5, pan: 0.2 },
    pah: { ...PLUCK, vel: 0.6, len: 0.5, pan: -0.1, most: 16, pulse: true }, bass: { ...CPIZZ, vel: 1.1, len: 1.2, pan: 0.1, pulse: true },
    bells: { ...HARP, vel: 0.75, len: 2.6, pan: 0.25, most: 28 }, orn: { ...HARP, vel: 0.6, len: 1, pan: 0.25 },
    timp: { ...rec('timpani', { release: 0.6, level: 1 }), len: 3, most: 8 },
  },
  sections: [
    [BC.D([78, 74, 69, 74], [78, 81, 78, 74]), BC.A([76, 73, 69, 73], [76, 79, 76, 73]), BC.A([79, 76, 73, 69], [73, 76, 79, 81]), BC.D([78, 74, 69, 66], [69, 74, 78, 74])],
    [BC.G([71, 74, 79, 74], [83, 79, 74, 79]), BC.Em([71, 76, 79, 76], [83, 79, 76, 71]), BC.A([73, 76, 81, 79], [76, 73, 69, 73]), BC.D([74, 78, 81, 78], [74, 69, 66, 69])],
    [BC.D([81, 78, 74, 78], [81, 86, 85, 81]), BC.Bm([78, 74, 71, 74], [78, 83, 81, 78]), BC.G([79, 74, 71, 74], [79, 83, 86, 83]), BC.A([81, 79, 76, 73], [76, 79, 81, 85])],
  ],
  state: () => ({ n: 0 }),
  bar(x, from, C, vel = 1, fifth = false) {                     // one bar of waltz: low note, chord, chord
    at(x, from, w => x.add('bass', w, fifth ? C.root + 7 : C.root, 0.3 * vel));
    at(x, from + 1, w => roll(x, 'pah', w, C.chord, 0.012, 0.2 * vel));
    at(x, from + 2, w => roll(x, 'pah', w, C.chord, 0.012, 0.17 * vel));
  },
  intro(x) { x.add('bass', x.t, 50, 0.3); x.add('pah', x.t + x.G, 62, 0.2); x.add('pah', x.t + x.G, 66, 0.2); x.add('pah', x.t + 2 * x.G, 62, 0.17); x.add('pah', x.t + 2 * x.G, 66, 0.17); },
  lead(x, note, held) {
    const long = Math.max(held || 0, 0.8);
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, long);
    else if (x.sec === 1) { x.add('celli', x.t, note - 12, 0.42, long); if (this.n % 2 === 0) x.add('lead', x.t, x.C.high[1], 0.2, 2.4); }
    else { x.add('lead', x.t, note, 0.4, long); x.add('flute', x.t, note, 0.26, long); if (this.n % 2 === 0) x.add('horn', x.t, x.C.chord[1] > 60 ? x.C.chord[1] - 12 : x.C.chord[1], 0.2, 2.6); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.28); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, C.root, 0.3);
    at(x, 1, w => roll(x, 'pah', w, C.chord, 0.012, 0.2)); at(x, 2, w => roll(x, 'pah', w, C.chord, 0.012, 0.17));
    if (x.sec >= 1) at(x, 1, w => x.add('bells', w, C.high[n % 3], 0.16));
    if (x.sec === 2 || x.stage >= 3) this.bar(x, 3, C, 0.85, true);
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.28); x.add('bells', x.t + 0.09, tone + (x.C.high.includes(tone + 3) ? 3 : x.C.high.includes(tone + 4) ? 4 : 5), 0.2); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.22); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.28, 0.14); x.add('pah', x.t, 57, 0.2, 0.14); },
  win(x) {
    const t = x.t, home = t + 1.25;
    roll(x, 'lead', t, [69, 73, 76, 81], 0.3, j => 0.3 + j * 0.02, 0.35);
    x.add('timp', t, 45, 0.24, 1.2); x.add('bass', t, 45, 0.3, 1);
    x.add('timp', home, 38, 0.34, 3); x.add('bass', home, 50, 0.36, 3);
    for (const m of [57, 62, 66]) x.add('bed', home, m, 0.26, 5.5);
    x.add('lead', home, 78, 0.38, 4.4); x.add('lead', home, 74, 0.3, 4.4); x.add('celli', home, 57, 0.3, 4.4); x.add('flute', home, 86, 0.24, 4); x.add('horn', home, 54, 0.28, 4.4);
    roll(x, 'bells', home, [62, 66, 69, 74, 78, 81, 86, 90], 0.07, j => 0.22 + j * 0.008, 3);
    [1, 2, 4, 5].forEach(b => { for (const m of [62, 66, 69]) x.add('pah', home + b * 0.417, m, 0.2); }); x.add('bass', home + 3 * 0.417, 45, 0.28, 1.2);
    x.add('bass', home + 6 * 0.417, 50, 0.34, 3); for (const m of [62, 66, 69, 74]) x.add('pah', home + 6 * 0.417, m, 0.24, 1.5);
  },
  over(x) {
    const end = fall(x, 'lead', [78, 76, 74, 71], { vel: 0.28, len: 1.4, gap: 0.5 });
    x.add('lead', end + 0.02, 71, 0.2, 3.6); x.add('celli', end, 59, 0.22, 3.6); x.add('bass', end, 47, 0.26, 3);
    for (const m of [59, 62, 66]) x.add('pah', end + 1.1, m, 0.16, 1.5);
  },
};

// ============================== Processional ==============================
// Slow, and in step: the doors open and everyone stands. A horn has the tune, low and
// broad; kettledrums mark the tread, strings fill the hall behind it.
// 1  B flat: the horn over held strings and the drums' tread
// 2  to G minor: the violins take the tune two octaves up; the horn holds under them
// 3  back in B flat: horn and violins together, the drums in a dotted march
// Lost: the procession halts. The horn falls to G minor and holds; one drum stroke, alone.
const PR = (root, chord, high, a, b) => ({ root, bed: chord, chord, high, phrases: [a, b] });
const PP = {
  Bb: (a, b) => PR(46, [58, 62, 65], [70, 74, 77], a, b), Eb: (a, b) => PR(51, [58, 63, 67], [70, 75, 79], a, b),
  F: (a, b) => PR(41, [57, 60, 65], [69, 72, 77], a, b), Gm: (a, b) => PR(43, [58, 62, 67], [70, 74, 79], a, b),
  Cm: (a, b) => PR(48, [60, 63, 67], [72, 75, 79], a, b), Dm: (a, b) => PR(50, [57, 62, 65], [69, 74, 77], a, b),
};
const drumOf = root => (root % 12 === 5 ? 41 : root % 12 === 10 ? 46 : root % 12 === 2 ? 38 : root % 12 === 7 ? 43 : root % 12 === 3 ? 39 : 36);
export const Processional = {
  id: 'processional', bpm: 72, touch: { part: 'bells', vel: 0.12, len: 0.6 }, amb: { level: 0.51, hold: 'bed', notes: 'chord', arp: 'bells', arpNotes: 'high', arpDown: 12, low: 'bass' }, name: 'Processional', collection: 'Concert hall', players: 'horn, strings, kettledrums', leadName: 'Horn', leads: ['harp', 'piano'], leadIcon: 'horn', loud: 0.0765, gain: 0.77, sectionAt: THIRDS, hall: { room: 0.94, damp: 0.42, wet: 0.34 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 89 },
  cast: { level: [1.07, 1.15], keys: [58, 55, 58], chord: [['bed']], rolled: 0.05, bass: [['bass', -12]], sing: [['lead', -12]], ring: [['bells']], hold: [['violins', 12, 0.8]], top: 89 },
  parts: {
    lead: { ...rec('horn', { attack: 0.12, release: 0.6, level: 1.4 }), pan: -0.1 }, violins: { ...rec('violins', { ...BOWED, soften: 1900 }), pan: 0.2 },
    bed: { ...SECTION, len: 7, most: 14 }, bass: { ...CPIZZ, vel: 1.1, len: 1.6, pan: 0.1, pulse: true },
    timp: { ...rec('timpani', { release: 0.6, level: 1 }), len: 2.5, most: 12, pulse: true },
    bells: { ...HARP, vel: 0.75, len: 2.6, pan: 0.25, most: 24 }, orn: { ...HARP, vel: 0.6, len: 1, pan: 0.25 },
  },
  sections: [
    [PP.Bb([46, 50, 53, 58], [57, 53, 50, 53]), PP.Eb([51, 55, 58, 55], [51, 48, 46, 51]), PP.F([53, 57, 60, 57], [53, 50, 48, 53]), PP.Bb([50, 53, 58, 53], [50, 48, 46, 46])],
    [PP.Gm([50, 55, 58, 55], [50, 46, 50, 55]), PP.Cm([51, 55, 60, 55], [51, 48, 51, 55]), PP.F([53, 57, 60, 57], [60, 57, 53, 48]), PP.Dm([53, 50, 57, 53], [50, 53, 57, 62])],
    [PP.Bb([58, 53, 50, 53], [58, 62, 60, 58]), PP.Gm([55, 58, 62, 58], [55, 50, 46, 50]), PP.Eb([55, 58, 63, 58], [55, 51, 46, 51]), PP.F([57, 60, 57, 53], [48, 53, 57, 60])],
  ],
  state: () => ({ n: 0, held: [], bedC: null, until: 0 }),
  lay(x) {
    if (this.bedC === x.C && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 2);
    this.held = voices(x, x.C.chord).map(m => x.add('bed', x.t, m, 0.2));
    this.bedC = x.C; this.until = x.t + 7;
  },
  intro(x) { this.lay(x); x.add('timp', x.t, 46, 0.26); x.add('timp', x.t + 1.5 * x.G, 46, 0.14); x.add('timp', x.t + 2 * x.G, 41, 0.24); },
  lead(x, note, held) {
    const long = Math.max(held || 0, 1.2);
    if (x.sec === 0) x.add('lead', x.t, note, 0.42, long);
    else if (x.sec === 1) { x.add('violins', x.t, note + 24, 0.4, long); if (this.n % 2 === 0) x.add('lead', x.t, x.C.chord[0] - 12 < 46 ? x.C.chord[0] : x.C.chord[0] - 12, 0.26, 3); }
    else { x.add('lead', x.t, note, 0.42, long); x.add('violins', x.t, note + 24, 0.28, long); }
  },
  change(x) { this.lay(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.28); },
  answer(x, kind) {
    this.lay(x);
    if (kind === 'stock') return;
    const C = x.C, d = drumOf(C.root);
    this.n++;
    x.add('timp', x.t, d, 0.28); x.add('bass', x.t, C.root, 0.3);
    if (x.sec >= 1 || x.stage >= 2) at(x, 2, w => { x.add('timp', w, d, 0.2); x.add('bass', w, C.root + 7, 0.22); });
    if (x.sec === 2 || x.stage >= 4) at(x, 1.5, w => x.add('timp', w, d, 0.13));            // the short note before the beat: a dotted march
    if (x.sec === 2) at(x, 1, w => roll(x, 'bells', w, C.chord, 0.04, 0.16));
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.28); x.add('bells', x.t, tone - 12, 0.18); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.22); },
  invalid(x) { x.add('timp', x.t, 36, 0.28, 0.5); },
  win(x) {
    const t = x.t, home = t + 1.3;
    for (let j = 0; j < 8; j++) x.add('timp', t + j * 0.15, 41, 0.12 + j * 0.02, 0.6);                // a roll on the fifth
    x.add('lead', t, 53, 0.3, 0.5); x.add('lead', t + 0.5, 55, 0.3, 0.35); x.add('lead', t + 0.9, 57, 0.32, 0.35);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1);
    for (const m of [46, 53, 58, 62, 65]) x.add('bed', home, m, 0.26, 6.5);
    x.add('timp', home, 46, 0.38, 3.5); x.add('bass', home, 46, 0.34, 3.5);
    x.add('lead', home, 58, 0.4, 4.8); x.add('lead', home, 50, 0.3, 4.8); x.add('violins', home, 77, 0.3, 4.6); x.add('violins', home, 82, 0.3, 4.6);
    roll(x, 'bells', home + 0.2, [58, 62, 65, 70, 74, 77, 82], 0.09, j => 0.2 + j * 0.008, 3.5);
    x.add('timp', home + 2.1, 41, 0.2, 1); x.add('timp', home + 2.5, 46, 0.32, 3.5);
  },
  over(x) {
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.5);
    this.held = []; this.until = 0; this.bedC = null;
    for (const m of [55, 58, 62]) x.add('bed', x.t + 0.2, m, 0.2, 6.5);
    const end = fall(x, 'lead', [58, 57, 55], { vel: 0.3, len: 1.6, gap: 0.6 });
    x.add('lead', end + 0.02, 55, 0.22, 4); x.add('bass', end, 43, 0.26, 3.5); x.add('timp', end + 1.2, 43, 0.22, 3);
  },
};
