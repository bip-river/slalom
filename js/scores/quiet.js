// Quiet rooms: Parlour and Still Water.
import { roll, below, pad, still, THIRDS, at, fall, voices, fills, rec, hit, wind, HARP, CPIZZ, SECTION, SINGING } from './shared.js';

// ============================== Parlour ==============================
// 1  soft piano over low strings, a harp on the stock and the cards going home
// 2  to G: a cello sings the tune two octaves under the piano, the harp runs between the notes
// 3  back in D: violins and cello hold the tune around the piano, the piano doubles it
//    above, full strings, a glass armonica when a card goes home
// Lost: the piano comes down a minor chord, slowing, over quiet strings; the harp's lowest
// string, then one high note.
const SCALE_UP = [57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86];   // D major, for a harp run
export const Parlour = {
  id: 'parlour', bpm: 104, amb: { level: 0.9 }, name: 'Parlour', collection: 'Quiet rooms', players: 'piano, harp, strings', leadName: 'Soft piano', leads: ['harp', 'guitar'], leadTrim: { harp: 0.52, guitar: 0.74 }, leadIcon: 'piano', loud: 0.2155, gain: 0.69, sectionAt: THIRDS, hall: { room: 0.86, damp: 0.5, wet: 0.3 }, most: 12,
  crown: { part: 'bells', vel: 0.14 },
  cast: { level: [1.08, 1.36], keys: [50, 55, 50], chord: [['bed']], bass: [['low', -12], ['bass', 0]], sing: [['lead']], ring: [['bells']], hold: [['line', 12, 0.9], ['glass', 31, 0.6]] },
  parts: {
    lead: { voice: 'piano', len: 2.6 }, top: { voice: 'piano', vel: 0.5, len: 2.2, pan: 0.2 }, orn: { voice: 'piano', vel: 0.8, len: 1.6, pan: 0.25 },
    line: { ...SINGING, vel: 1.3, pan: -0.15 }, bed: { ...SECTION, len: 7, most: 14 },
    bass: { ...CPIZZ, len: 1.8, pan: -0.2 }, low: { ...HARP, vel: 0.7, len: 4, pan: -0.25 },
    bells: { ...HARP, vel: 0.8, len: 3, pan: 0.25, most: 32 }, glass: { voice: 'glass', vel: 0.5, len: 4, pan: 0.1 },
  },
  sections: [
    [   // D, B minor, G, A
      { root: 50, bed: [50, 57, 62, 66], high: [78, 81, 86], phrases: [[66, 69, 74, 71], [74, 71, 69, 66]] },
      { root: 47, bed: [47, 54, 59, 62], high: [78, 83, 86], phrases: [[71, 74, 78, 74], [66, 71, 74, 71]] },
      { root: 55, bed: [55, 59, 62, 67], high: [79, 83, 86], phrases: [[67, 71, 74, 71], [74, 71, 67, 69]] },
      { root: 57, bed: [52, 57, 61, 64], high: [76, 81, 85], phrases: [[69, 73, 76, 73], [76, 73, 69, 64]] },
    ],
    [   // G, E minor, C, D7
      { root: 55, bed: [55, 59, 62, 67], high: [79, 83, 86], phrases: [[71, 74, 79, 78], [79, 74, 71, 74]] },
      { root: 52, bed: [52, 55, 59, 64], high: [76, 79, 83], phrases: [[76, 79, 83, 79], [71, 76, 79, 76]] },
      { root: 48, bed: [48, 55, 60, 64], high: [76, 79, 84], phrases: [[72, 76, 79, 76], [79, 76, 72, 74]] },
      { root: 50, bed: [50, 57, 60, 66], high: [78, 81, 84], phrases: [[74, 78, 81, 78], [81, 78, 74, 72]] },
    ],
    [   // D, G, B minor, A7
      { root: 50, bed: [50, 57, 62, 66], high: [78, 81, 86], phrases: [[78, 81, 86, 85], [81, 78, 74, 76]] },
      { root: 55, bed: [55, 59, 62, 67], high: [79, 83, 86], phrases: [[79, 83, 86, 83], [83, 79, 74, 76]] },
      { root: 47, bed: [47, 54, 59, 62], high: [78, 83, 86], phrases: [[78, 83, 86, 83], [83, 78, 74, 78]] },
      { root: 57, bed: [52, 57, 61, 67], high: [76, 81, 85], phrases: [[76, 81, 85, 81], [85, 81, 76, 79]] },
    ],
  ],
  state: () => ({ under: still() }),
  pads(x) { pad(x, this.under, 'bed', voices(x, x.C.bed), x.sec === 2 ? 0.3 : 0.24); },
  intro(x) { pad(x, this.under, 'bed', [50, 57], 0.2); roll(x, 'lead', x.t, [62, 66, 69, 74], 0.11, 0.3, 3); },
  lead(x, note, held) {
    x.add('lead', x.t, note, 0.42);
    if (x.sec === 1) x.add('line', x.t, note - 24, 0.32, held);
    if (x.sec === 2) { x.add('line', x.t, note - 12, 0.28, held); x.add('line', x.t, note - 24, 0.26, held); x.add('top', x.t + 0.02, note + 12 > 93 ? note : note + 12, 0.2); }
  },
  change(x) { this.pads(x); },
  stock(x) { x.add('low', x.t, x.C.root - 12, 0.3); x.add('bells', x.t + 0.16, x.C.bed[1], 0.22); x.add('bells', x.t + 0.32, x.C.bed[2], 0.2); },
  answer(x, kind) {
    this.pads(x);
    const C = x.C;
    if (x.sec === 0) { if (kind === 'place' && (x.stage >= 1 || x.moves % 2 === 0)) at(x, 0.5, w => x.add('bells', w, C.high[x.moves % 3] - 12, 0.15)); return; }
    [C.bed[1] + 12, C.bed[2] + 12, C.bed[3] + 12].slice(0, fills(x)).forEach((m, j, all) => at(x, (j + 1) / (all.length + 1), w => x.add('bells', w, m, 0.15)));
  },
  home(x, tone) { x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.09, tone, 0.24); if (x.sec === 2) x.add('glass', x.t, x.C.bed[2] + 12, 0.2); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.2); x.add('orn', x.t + 0.07, x.C.high[1], 0.2); },
  invalid(x) { x.add('lead', x.t, x.C.root - 12, 0.3, 0.16); },
  win(x) {
    const t = x.t, home = t + 1.45;
    for (const b of this.under.notes) b.dur = Math.min(b.dur, t - b.t + 1.5);
    x.add('low', t, 45, 0.34); x.add('bass', t, 57, 0.3); for (const m of [52, 57, 61, 67]) x.add('bed', t, m, 0.26, 2.6);     // the dominant
    roll(x, 'lead', t + 0.05, [61, 64, 67, 69], 0.05, 0.26, 2);
    roll(x, 'bells', t + 0.55, SCALE_UP, 0.045, j => 0.14 + j * 0.008, 2.5);
    roll(x, 'lead', home, [38, 50, 57, 62, 66, 69, 74], 0.03, 0.3, 6);
    for (const m of [38, 50, 57, 62, 66, 74]) x.add('bed', home, m, 0.26, 7);
    x.add('line', home, 62, 0.26, 6); x.add('bass', home, 50, 0.34, 3);
    x.add('bells', home + 0.1, 86, 0.3, 5); x.add('bells', home + 0.3, 90, 0.22, 4);
    x.add('glass', home + 0.2, 81, 0.2, 6); x.add('glass', home + 0.2, 86, 0.14, 6);
  },
  over(x) {
    const up = x.sec === 1 ? 5 : 0;                              // rests on B minor, or E minor in the middle section
    this.under = still();
    for (const m of [47, 54, 59, 62]) x.add('bed', x.t + 0.15, m + up, 0.22, 6.5);
    const end = fall(x, 'lead', [78, 74, 71, 66].map(m => m + up), { vel: 0.32, len: 4 });
    x.add('low', end, 35 + up, 0.26); x.add('bass', end, 47 + up, 0.24); x.add('lead', end + 0.02, 54 + up, 0.2, 4);
    x.add('bells', end + 1.2, 83 + up, 0.14);
  },
};

// ============================== Still Water ==============================
// A handpan over singing bowls, in a five-note scale on E flat. Nothing keeps time, and
// there is a lot of room between the notes.
// 1  the handpan alone carries the tune; a bowl is struck under it now and then
// 2  to C minor: low strings come in very quietly, a glass armonica shadows the tune
// 3  back in E flat: a flute holds the tune over the handpan, higher; the bowls ring in fuller chords
// Lost: the handpan comes down to rest on C, a low bowl under it, and one high glass note.
const SW = (root, bed, high, a, b) => ({ root, bed, high, phrases: [a, b] });
const DEEP = rec('low strings', { attack: 0.9, release: 2, level: 0.45, soften: 2200 });
export const StillWater = {
  id: 'stillwater', bpm: 72, amb: { level: 1.57 }, name: 'Still Water', collection: 'Quiet rooms', players: 'handpan, singing bowls, flute', leadName: 'Handpan', leads: ['glass', 'concertflute'], leadTrim: { concertflute: 0.58 }, leadIcon: 'handpan', loud: 0.2339, gain: 0.48, sectionAt: THIRDS, hall: { room: 0.92, damp: 0.4, wet: 0.36 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 94 },
  cast: { level: [1.38, 1.35], keys: [51, 51, 51], chord: [['bed']], rolled: 0.09, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['glass', 12, 0.6], ['flute', 31, 0.6]], top: 94 },
  parts: {
    lead: { voice: 'handpan', len: 2.8 }, bells: { voice: 'handpan', vel: 0.6, len: 2.2, pan: 0.25, most: 20 }, orn: { voice: 'handpan', vel: 0.5, len: 1.2, pan: 0.2 },
    bed: { voice: 'bowl', vel: 0.5, len: 8, most: 12, pan: -0.1 }, glass: { voice: 'glass', vel: 0.45, len: 4, pan: 0.15 },
    low: { ...DEEP, len: 8, most: 6 }, bass: { ...HARP, vel: 0.7, len: 4.5, pan: -0.2 }, flute: { ...wind('flute', 2.2), pan: 0.1 },
  },
  sections: [
    [SW(51, [51, 58, 63, 67], [75, 79, 82], [70, 72, 75, 72], [75, 72, 70, 67]), SW(48, [48, 55, 60, 63], [72, 75, 79], [67, 70, 72, 75], [72, 70, 67, 65]),
      SW(44, [56, 60, 63, 67], [75, 79, 84], [72, 75, 79, 75], [79, 75, 72, 70]), SW(46, [46, 53, 58, 63], [75, 77, 82], [65, 70, 72, 70], [72, 70, 67, 63])],
    [SW(48, [48, 55, 60, 63], [72, 75, 79], [72, 75, 79, 77], [79, 75, 72, 70]), SW(44, [56, 60, 63, 67], [75, 79, 84], [75, 79, 82, 79], [77, 75, 72, 70]),
      SW(43, [55, 58, 63, 67], [75, 79, 82], [70, 75, 79, 75], [82, 79, 75, 72]), SW(46, [46, 53, 58, 62], [74, 77, 82], [70, 74, 77, 74], [77, 74, 72, 70])],
    [SW(51, [51, 58, 63, 67], [75, 79, 82], [75, 79, 82, 79], [82, 79, 75, 77]), SW(48, [48, 55, 60, 63], [72, 75, 79], [79, 75, 72, 75], [72, 75, 79, 84]),
      SW(44, [56, 60, 63, 67], [75, 79, 84], [84, 79, 75, 79], [75, 72, 70, 72]), SW(46, [46, 53, 58, 63], [75, 77, 82], [77, 75, 70, 72], [70, 72, 75, 79])],
  ],
  state: () => ({ under: still(), deep: still() }),
  pads(x) {
    pad(x, this.under, 'bed', voices(x, x.C.bed), 0.26, 8);
    if (x.sec >= 1) pad(x, this.deep, 'low', [x.C.root, x.C.root + 7], 0.2, 8);
  },
  intro(x) { x.add('bed', x.t, 51, 0.3); x.add('bed', x.t + 0.5, 58, 0.24); roll(x, 'lead', x.t + 1, [63, 67, 70, 75], 0.3, 0.28); },
  lead(x, note, held) {
    x.add('lead', x.t, note, 0.42);
    if (x.sec === 1) x.add('glass', x.t + 0.04, note, 0.14, held);
    if (x.sec === 2) { x.add('flute', x.t, note, 0.26, held); x.add('glass', x.t + 0.04, note + 12 > 94 ? note : note + 12, 0.1, held); }
  },
  change(x) { this.pads(x); },
  stock(x) { x.add('bass', x.t, x.C.root - 12, 0.28); x.add('bed', x.t + 0.3, x.C.bed[1], 0.2); },
  answer(x, kind) {
    this.pads(x);
    if (kind === 'stock' || x.moves < 2) return;
    const C = x.C;
    if (x.sec === 0) { if (x.stage >= 1 || x.moves % 2 === 0) at(x, 0.5, w => x.add('bells', w, C.high[x.moves % 3] - 12, 0.14)); return; }
    [C.bed[2], C.bed[3], C.high[0]].slice(0, fills(x)).forEach((m, j, all) => at(x, (j + 1) / (all.length + 1), w => x.add('bells', w, m, 0.14)));
  },
  home(x, tone) { x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.14, tone, 0.24); x.add('glass', x.t + 0.1, x.C.high[1], 0.12); },
  flip(x, tone) { x.add('orn', x.t, x.C.high[0] - 12, 0.2); x.add('orn', x.t + 0.11, tone, 0.22); },
  invalid(x) { x.add('lead', x.t, x.C.root, 0.28, 0.18); },
  win(x) {
    const t = x.t, home = t + 1.6;
    for (const b of this.under.notes) b.dur = Math.min(b.dur, t - b.t + 1.8);
    for (const m of [46, 53, 58, 62]) x.add('bed', t, m, 0.24, 3);                                   // B flat: the way home
    roll(x, 'lead', t + 0.1, [58, 63, 65, 67, 70, 75, 77, 79], 0.17, j => 0.22 + j * 0.012);
    roll(x, 'bed', home, [39, 51, 58, 63, 67], 0.12, 0.3, 9);
    x.add('bass', home, 39, 0.34, 6); x.add('low', home, 51, 0.24, 7); x.add('low', home, 58, 0.2, 7);
    roll(x, 'lead', home + 0.1, [63, 70, 75, 79, 82], 0.2, 0.32, 5);
    x.add('flute', home + 0.6, 75, 0.24, 5); x.add('glass', home + 1, 87, 0.14, 5); x.add('glass', home + 1, 82, 0.12, 5);
    x.add('bells', home + 1.6, 87, 0.22, 4);
  },
  over(x) {
    this.under = still(); this.deep = still();
    for (const m of [48, 55, 60]) x.add('bed', x.t + 0.15, m, 0.24, 7);
    const end = fall(x, 'lead', [75, 72, 70, 67], { vel: 0.32, gap: 0.6, len: 4 });
    x.add('bass', end, 36, 0.26); x.add('lead', end + 0.03, 60, 0.22, 4);
    if (x.sec >= 1) x.add('low', end, 48, 0.2, 5);
    x.add('glass', end + 1.4, 79, 0.1, 3);
  },
};

// ============================== Workshop ==============================
// A bench, a vice, wood shavings: everything here is plucked or knocked and made of wood,
// and nothing is held. A thumb piano has the tune, a guitar picks under it, a plucked cello
// is the bass and a hand drum knocks on the player's moves.
// 1  F: thumb piano over the knock and the bass
// 2  to D minor: the guitar takes the tune, lower; the thumb piano keeps a two-note figure above
// 3  back in F: both together an octave apart, the guitar picking every eighth note
// Lost: the tune comes down to D minor in the guitar, slowing; one soft knock.
const F_MAJOR = [65, 67, 69, 70, 72, 74, 76];
const WS = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const WK = {
  F: (a, b) => WS(41, [53, 57, 60], [69, 72, 77], a, b), Bb: (a, b) => WS(46, [58, 62, 65], [70, 74, 77], a, b),
  C: (a, b) => WS(48, [55, 60, 64], [72, 76, 79], a, b), Dm: (a, b) => WS(50, [57, 62, 65], [69, 74, 77], a, b),
  Am: (a, b) => WS(45, [57, 60, 64], [72, 76, 81], a, b), Gm: (a, b) => WS(43, [58, 62, 67], [70, 74, 79], a, b),
};
const KNOCK = { which: 1 }, THUD = { which: 0 };
export const Workshop = {
  id: 'workshop', bpm: 96, touch: { part: 'bells', vel: 0.14, len: 0.4 }, amb: { level: 2.4, hold: null, arp: 'pick', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Workshop', collection: 'Quiet rooms', players: 'thumb piano, guitar, hand drum', leadName: 'Kalimba', leads: ['guitar', 'harp'], leadTrim: { harp: 0.66 }, leadIcon: 'kalimba', loud: 0.2360, gain: 0.75, sectionAt: THIRDS, hall: { room: 0.7, damp: 0.6, wet: 0.14 }, most: 14,
  crown: { part: 'bells', vel: 0.14, top: 89 },
  cast: { level: [1.58, 1.05], keys: [53, 50, 53], chord: [['pick']], rolled: 0.12, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['gtr', 0, 0.8]], top: 89 },
  parts: {
    lead: { voice: 'kalimba', len: 1.6, most: 16 }, bells: { voice: 'kalimba', vel: 0.6, len: 1.2, pan: 0.25, most: 24 }, orn: { voice: 'kalimba', vel: 0.6, len: 0.7, pan: 0.2 },
    gtr: { voice: 'guitar', len: 2, pan: -0.15 }, pick: { voice: 'guitar', vel: 0.6, len: 1.2, pan: -0.25, most: 16, pulse: true },
    bass: { ...CPIZZ, vel: 1.2, len: 1, pan: -0.1, pulse: true }, knock: { ...hit('framedrum', { level: 1.1 }), len: 1.5, pan: 0.05, pulse: true },
  },
  sections: [
    [WK.F([72, 69, 72, 77], [76, 74, 72, 69]), WK.Bb([70, 74, 77, 74], [72, 70, 69, 65]), WK.C([72, 76, 79, 76], [74, 72, 70, 67]), WK.F([69, 72, 77, 76], [72, 69, 67, 65])],
    [WK.Dm([74, 77, 81, 77], [76, 74, 72, 69]), WK.Gm([70, 74, 79, 74], [77, 74, 70, 67]), WK.C([72, 76, 79, 84], [79, 76, 72, 76]), WK.Am([72, 76, 81, 76], [79, 76, 72, 69])],
    [WK.F([77, 81, 84, 81], [79, 77, 76, 72]), WK.Dm([74, 77, 81, 77], [81, 77, 74, 69]), WK.Bb([77, 74, 70, 74], [77, 82, 81, 77]), WK.C([76, 79, 84, 79], [76, 72, 74, 76])],
  ],
  state: () => ({ n: 0 }),
  intro(x) { x.add('knock', x.t, THUD, 0.26); x.add('knock', x.t + x.G / 2, KNOCK, 0.2); x.add('knock', x.t + x.G, KNOCK, 0.22); roll(x, 'pick', x.t + 1.5 * x.G, [53, 60, 65, 69], 0.06, 0.24); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, held);
    else if (x.sec === 1) { x.add('gtr', x.t, note - 12, 0.42, held); const h = x.C.high; at(x, 0.5, w => x.add('bells', w, h[this.n % 2 ? 2 : 1], 0.18)); }
    else { x.add('lead', x.t, note, 0.38, held); x.add('gtr', x.t, note - 12, 0.32, held); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); x.add('knock', x.t, KNOCK, 0.2); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('knock', x.t, THUD, 0.26); x.add('bass', x.t, C.root, 0.3);
    at(x, 0.5, w => x.add('pick', w, C.chord[n % 3], 0.22));
    at(x, 1, w => { x.add('knock', w, KNOCK, 0.2); x.add('pick', w, C.chord[(n + 1) % 3] + (x.sec === 2 ? 12 : 0), 0.22); });
    if (x.sec === 2 || x.stage >= 2) at(x, 1.5, w => { x.add('pick', w, C.chord[(n + 2) % 3], 0.2); x.add('bass', w, C.root + 7, 0.2); });
    if (x.stage >= 4) at(x, 1.75, w => x.add('knock', w, KNOCK, 0.16));
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.3); x.add('bells', x.t + 0.09, below(tone - 1, x.C.high.concat(x.C.high.map(m => m - 12))), 0.2); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.26); x.add('knock', x.t, KNOCK, 0.14); },
  invalid(x) { x.add('knock', x.t, THUD, 0.3); x.add('bass', x.t, x.C.root, 0.24, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.0;
    roll(x, 'lead', t, [65, 67, 69, 72, 74, 77, 79, 81], 0.11, j => 0.3 + j * 0.01, 0.6);
    x.add('knock', t, THUD, 0.26); x.add('knock', t + 0.5, KNOCK, 0.2); x.add('knock', t + 0.75, KNOCK, 0.22);
    x.add('knock', home, THUD, 0.34); x.add('bass', home, 41, 0.36, 3); x.add('bass', home, 53, 0.26, 3);
    roll(x, 'gtr', home, [53, 60, 65, 69, 72], 0.03, 0.32, 3.5);
    roll(x, 'lead', home, [77, 81, 84], 0.04, 0.34, 3);
    [72, 77, 81, 84, 81, 77].forEach((m, j) => x.add('bells', home + 0.5 + j * 0.25, m, 0.24 - j * 0.02));
    x.add('knock', home + 2, KNOCK, 0.2); roll(x, 'gtr', home + 2.25, [53, 60, 65, 69, 77], 0.05, 0.26, 3.5);
  },
  over(x) {
    const end = fall(x, 'gtr', [69, 65, 62, 57], { vel: 0.3, len: 2.2 });
    x.add('bass', end, 50, 0.26, 3); x.add('knock', end + 0.6, KNOCK, 0.16);
    roll(x, 'pick', end + 0.05, [50, 57, 62, 65], 0.12, j => 0.2 - j * 0.02, 3);
    if (x.sec >= 1) x.add('lead', end + 1.0, 69, 0.18, 2.5);
  },
};

// ============================== Snowfall ==============================
// Snow coming down past a window with no wind: everything here falls. A glass armonica
// has the tune, which comes down more than it goes up; a harp lets single notes drop
// through each chord; low strings hold very softly underneath.
// 1  E: glass over the strings, the harp one or two notes at a time
// 2  to C sharp minor: a flute doubles the glass, held; the harp falls through the whole chord
// 3  back in E, higher: glass with the harp an octave under it, note for note
// Lost: the harp's last notes fall slowly to C sharp minor; the glass holds one note over them.
const SN = (root, chord, high, a, b) => ({ root, bed: chord, chord, high, phrases: [a, b] });
const SF = {
  E: (a, b) => SN(40, [56, 59, 64], [68, 71, 76], a, b), A: (a, b) => SN(45, [57, 61, 64], [69, 73, 76], a, b),
  Cm: (a, b) => SN(49, [56, 61, 64], [68, 73, 76], a, b), B: (a, b) => SN(47, [54, 59, 63], [71, 75, 78], a, b),
  Fm: (a, b) => SN(42, [57, 61, 66], [69, 73, 78], a, b), Gm: (a, b) => SN(44, [56, 59, 63], [71, 75, 80], a, b),
};
export const Snowfall = {
  id: 'snowfall', bpm: 76, touch: { part: 'bells', vel: 0.12, len: 0.8 }, amb: { level: 0.79, hold: 'bed', notes: 'bed', arp: 'harp', arpNotes: 'high', arpDown: 0, low: 'bass' }, name: 'Snowfall', collection: 'Quiet rooms', players: 'glass armonica, harp, strings', leadName: 'Glass armonica', leads: ['harp', 'flute'], leadTrim: { flute: 0.69 }, leadIcon: 'glass', loud: 0.2354, gain: 0.43, sectionAt: THIRDS, hall: { room: 0.92, damp: 0.45, wet: 0.34 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 92 },
  cast: { level: [0.87, 0.96], keys: [52, 49, 52], chord: [['bed']], rolled: 0.09, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['flute', 12, 0.7]], top: 92 },
  parts: {
    lead: { voice: 'glass', len: 3, most: 14 }, flute: { ...wind('flute', 2.6), pan: 0.2 },
    harp: { ...HARP, vel: 1.7, len: 2.6, pan: -0.25, most: 16 }, bells: { ...HARP, vel: 1.5, len: 2.6, pan: 0.25, most: 24 }, orn: { ...HARP, vel: 0.7, len: 1.2, pan: 0.2 },
    bed: { ...SECTION, vel: 1.4, len: 7, most: 14 }, bass: { ...HARP, vel: 1.4, len: 3.5, pan: -0.1 },
  },
  sections: [
    [SF.E([83, 80, 76, 71], [80, 76, 75, 71]), SF.A([81, 76, 73, 69], [76, 73, 71, 69]), SF.Cm([80, 76, 73, 68], [76, 73, 71, 68]), SF.B([78, 75, 71, 66], [75, 71, 68, 66])],
    [SF.Cm([76, 80, 85, 80], [83, 80, 76, 73]), SF.Fm([73, 78, 81, 78], [81, 78, 73, 69]), SF.A([76, 81, 85, 81], [83, 81, 76, 73]), SF.B([75, 78, 83, 78], [80, 78, 75, 71])],
    [SF.E([88, 83, 80, 76], [83, 80, 76, 71]), SF.Gm([87, 83, 80, 75], [83, 80, 75, 71]), SF.A([85, 81, 76, 73], [81, 76, 73, 69]), SF.B([83, 78, 75, 71], [78, 75, 71, 68])],
  ],
  state: () => ({ n: 0, held: [], bedC: null, until: 0 }),
  lay(x) {
    if (this.bedC === x.C && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 2.2);
    this.held = voices(x, x.C.chord).map(m => x.add('bed', x.t, m, 0.2));
    this.bedC = x.C; this.until = x.t + 7;
  },
  intro(x) { this.lay(x); [83, 76, 71, 64].forEach((m, j) => x.add('harp', x.t + 0.4 + j * x.G * 0.75, m, 0.24 - j * 0.02)); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, held);
    else if (x.sec === 1) { x.add('lead', x.t, note, 0.38, held); x.add('flute', x.t, note, 0.24, Math.max(held || 0, 1.4)); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('harp', x.t, note - 12, 0.28); }
  },
  change(x) { this.lay(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.26); },
  answer(x, kind) {
    this.lay(x);
    if (kind === 'stock') return;
    const C = x.C, n = this.n++, drop = [C.high[2], C.high[1], C.high[0], C.chord[2], C.chord[1]];          // down through the chord, a flake at a time
    const many = x.sec === 1 ? 4 : [1, 2, 2, 3, 3, 4][x.stage];
    if (n % 2 === 0 || x.stage >= 2) x.add('bass', x.t, C.root, 0.26);
    for (let j = 0; j < many; j++) at(x, 0.5 + j * 0.5, w => x.add('harp', w, drop[(n + j) % 5], 0.22 - j * 0.02));
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.28); x.add('bells', x.t + 0.14, tone - (x.C.high.includes(tone - 3) ? 3 : x.C.high.includes(tone - 4) ? 4 : 5), 0.18); },   // one flake, then one just below
  flip(x, tone) { x.add('orn', x.t, tone, 0.22); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.26, 0.3); },
  win(x) {
    const t = x.t, home = t + 1.2;
    [71, 76, 80, 83].forEach((m, j) => x.add('harp', t + j * 0.26, m, 0.26 + j * 0.01));
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.2);
    for (const m of [52, 59, 64, 68]) x.add('bed', home, m, 0.24, 6.5);
    x.add('bass', home, 40, 0.34, 4); x.add('lead', home, 76, 0.34, 5); x.add('lead', home, 83, 0.3, 5); x.add('flute', home, 80, 0.2, 4.4);
    [88, 83, 80, 76, 71, 68, 64, 59, 52].forEach((m, j) => x.add('bells', home + 0.3 + j * 0.3, m, 0.28 - j * 0.015));      // the whole chord, falling
  },
  over(x) {
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.5);
    this.held = []; this.until = 0; this.bedC = null;
    for (const m of [49, 56, 61]) x.add('bed', x.t + 0.2, m, 0.2, 6.5);
    const end = fall(x, 'harp', [76, 73, 68, 64, 61], { vel: 0.26, len: 3, gap: 0.5, slow: 1.35 });
    x.add('lead', x.t + 0.6, 68, 0.22, 5); x.add('bass', end, 49, 0.26, 4);
  },
};

// ============================== Garden at Dusk ==============================
// The watering is done and the light is going. A harp has the tune; under it the harp's
// low strings run upward through each chord, the way water climbs a pipe. Strings hold,
// very softly, and now and then a bird has two notes to say before the dark.
// 1  G: the harp over held strings
// 2  to E minor: a cello takes the tune, low and long; the harp runs up under it
// 3  back in G, higher: the harp in octaves, the cello holding the middle of the chord
// Lost: three slow harp notes down to E minor; the cello holds the low E as the light goes.
const CELLO = rec('strings', { attack: 0.14, release: 0.6, level: 1, soften: 2200 });
const GD = (root, chord, high, a, b) => ({ root, bed: chord, chord, high, phrases: [a, b] });
const GC = {
  G: (a, b) => GD(43, [55, 59, 62], [67, 71, 74], a, b), Em: (a, b) => GD(40, [55, 59, 64], [67, 71, 76], a, b),
  C: (a, b) => GD(36, [55, 60, 64], [72, 76, 79], a, b), D: (a, b) => GD(38, [54, 57, 62], [69, 74, 78], a, b),
  Am: (a, b) => GD(45, [57, 60, 64], [69, 72, 76], a, b), Bm: (a, b) => GD(47, [54, 59, 62], [71, 74, 78], a, b),
};
export const GardenAtDusk = {
  id: 'gardenatdusk', bpm: 84, touch: { part: 'bells', vel: 0.12, len: 0.8 }, amb: { level: 0.9, hold: 'bed', notes: 'bed', arp: 'water', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Garden at Dusk', collection: 'Quiet rooms', players: 'harp, cello, strings', leadName: 'Concert harp', leads: ['flute', 'glass'], leadTrim: { flute: 0.36, glass: 0.54 }, leadIcon: 'harp', loud: 0.1816, gain: 0.96, sectionAt: THIRDS, hall: { room: 0.9, damp: 0.45, wet: 0.3 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 91 },
  cast: { level: [1.3, 1.37], keys: [55, 52, 55], chord: [['bed']], rolled: 0.09, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['cello', -12, 0.8]], top: 91 },
  parts: {
    lead: { ...HARP, vel: 1.5, len: 3, pan: -0.1 }, water: { ...HARP, vel: 0.9, len: 2, pan: -0.3, most: 16 }, bells: { ...HARP, vel: 0.7, len: 2.4, pan: 0.25, most: 24 },
    cello: { ...CELLO, pan: 0.15 }, bed: { ...SECTION, vel: 0.7, len: 7, most: 14 }, bass: { ...HARP, vel: 0.7, len: 3.5, pan: -0.05 },
    bird: { voice: 'flute', vel: 1.5, len: 0.3, pan: 0.35 }, orn: { ...HARP, vel: 0.6, len: 1, pan: 0.2 },
  },
  sections: [
    [GC.G([71, 74, 79, 74], [76, 74, 71, 67]), GC.Em([71, 76, 79, 76], [74, 71, 67, 71]), GC.C([72, 76, 79, 84], [79, 76, 72, 76]), GC.D([74, 78, 81, 78], [74, 72, 69, 74])],
    [GC.Em([76, 79, 83, 79], [76, 71, 67, 71]), GC.Am([72, 76, 81, 76], [72, 69, 72, 76]), GC.C([76, 79, 84, 79], [76, 72, 67, 72]), GC.D([78, 81, 86, 81], [78, 74, 69, 74])],
    [GC.G([79, 83, 86, 83], [79, 74, 71, 74]), GC.Bm([78, 83, 86, 83], [78, 74, 71, 74]), GC.C([79, 84, 88, 84], [79, 76, 72, 76]), GC.D([81, 86, 88, 86], [81, 78, 74, 69])],
  ],
  state: () => ({ n: 0, held: [], bedC: null, until: 0 }),
  lay(x) {
    if (this.bedC === x.C && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 2.2);
    this.held = voices(x, x.C.chord).map(m => x.add('bed', x.t, m, 0.2));
    this.bedC = x.C; this.until = x.t + 7;
  },
  intro(x) { this.lay(x); roll(x, 'water', x.t + 0.3, [43, 50, 55, 59, 62, 67], x.G / 2, j => 0.18 + j * 0.01); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.42, held);
    else if (x.sec === 1) { x.add('cello', x.t, note - 24 < 48 ? note - 12 : note - 24, 0.46, Math.max(held || 0, 2.2)); x.add('lead', x.t, note, 0.3, held); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('lead', x.t, note - 12, 0.28, held); if (this.n % 2 === 0) x.add('cello', x.t, x.C.chord[1], 0.22, 2.8); }
  },
  change(x) { this.lay(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.26); },
  answer(x, kind) {
    this.lay(x);
    if (kind === 'stock') return;
    const C = x.C, n = this.n++, up = [C.root + 12, C.chord[0], C.chord[1], C.chord[2], C.high[0]];            // up through the chord
    const many = x.sec === 1 ? 4 : [2, 2, 3, 3, 4, 5][x.stage];
    x.add('bass', x.t, C.root, 0.26);
    for (let j = 0; j < many; j++) at(x, 0.5 + j * 0.5, w => x.add('water', w, up[j], 0.16 + j * 0.015));
    if (n % 3 === 2 && x.stage >= 1) at(x, 2.5, w => { const m = C.high[2] + 12; x.add('bird', w, m, 0.14); x.add('bird', w + 0.16, m - (C.high[2] - C.high[1]), 0.16); });     // a bird: two notes, the second lower
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.28); x.add('bells', x.t + 0.12, tone + (x.C.high.includes(tone + 3) ? 3 : x.C.high.includes(tone + 4) ? 4 : 5), 0.18); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.22); },
  invalid(x) { x.add('bass', x.t, x.C.root, 0.26, 0.3); },
  win(x) {
    const t = x.t, home = t + 1.2;
    roll(x, 'water', t, [43, 50, 55, 59, 62, 67, 71, 74], 0.13, j => 0.2 + j * 0.012);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.2);
    for (const m of [55, 59, 62, 66]) x.add('bed', home, m, 0.24, 6.5);
    x.add('bass', home, 31, 0.3, 4); x.add('bass', home, 43, 0.3, 4); x.add('cello', home, 59, 0.3, 4.6); x.add('cello', home, 50, 0.26, 4.6);
    roll(x, 'lead', home, [67, 71, 74, 79, 83], 0.05, 0.32, 4);
    [86, 83, 79, 83, 86, 91].forEach((m, j) => x.add('bells', home + 0.9 + j * 0.3, m, 0.24 - j * 0.015));
    x.add('bird', home + 2.4, 91, 0.14); x.add('bird', home + 2.56, 88, 0.16); x.add('bird', home + 3.3, 91, 0.1); x.add('bird', home + 3.46, 88, 0.12);
  },
  over(x) {
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.5);
    this.held = []; this.until = 0; this.bedC = null;
    for (const m of [52, 55, 59]) x.add('bed', x.t + 0.2, m, 0.2, 6.5);
    const end = fall(x, 'lead', [71, 67, 64], { vel: 0.28, len: 3, gap: 0.7, slow: 1.4 });
    x.add('cello', x.t + 0.5, 52, 0.24, 5); x.add('bass', end, 40, 0.26, 4);
  },
};

// Pond: Klondike's own Score, written for its "Night pond" look (Jack, 2026-12-08: koto
// lead, shakuhachi at the moments that matter, singing bowls under it, kalimba drops; kept
// apart from Still Water, which strikes and holds where this plucks and moves).
//   - D in the Dorian mode, soft and open (chords voiced in fourths and fifths), at a slow
//     66 to the minute. The last section darkens with the notes of the in scale (E flat
//     over G minor and E flat), and only there.
//   - Day and night: the same Score, brighter by day (Jack's "3a"). By day the drops ring
//     high and more often over the tune; by night they fall an octave, the bowls reach
//     lower and the shakuhachi joins the tune sooner. It follows the phone's light or dark
//     setting, as the pond's look does.
//   - The pond's own sounds, from the Score's own instruments: a card landing is heard at
//     once as a soft high drop (the touch); a card sent home is a koi coming up, a bowl
//     and a two-note breath on the shakuhachi, its shape different each time.
//   - Voices (Jack, 2026-12-08: "both, building as the game goes on"): a choir of real
//     singers (VocalSet) and CHiAKi, a sung voice made by DiffSinger. None while the water is
//     still. When the koi stir, the choir hums ("oo") under each new section and under every
//     third koi. In the evening CHiAKi sings the theme on "ah" with the koto, the choir under
//     her; near the end the choir opens to "ah". Words only at the win (Jack's "1c"): the
//     whole choir on "ah" and CHiAKi singing the theme's last line, "bring me home, bring me
//     home". A loss: the choir alone and low.
const night = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
const P = (root, bed, high, a, b) => ({ root, bed, high, phrases: [a, b] });
// The koi's breath: two notes, the second held, in three shapes taken in turn.
const BREATH = [m => [m - 2, m], m => [m + 3, m], m => [m - 5, m]];
export const Pond = {
  id: 'pond', game: 'klondike', bpm: 66, touch: { part: 'drop', vel: 0.13, len: 0.9 }, amb: { level: 0.8, hold: 'bed', notes: 'bed', arp: 'drop', arpNotes: 'high', arpDown: 12, low: 'low' }, name: 'Pond', collection: 'Quiet rooms', players: 'koto, shakuhachi, bowls, kalimba', leadName: 'Koto', leads: ['kalimba'], leadIcon: 'koto', loud: 0.1228, gain: 0.85, sectionAt: THIRDS, hall: { room: 0.9, damp: 0.35, wet: 0.38 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 93 },
  cast: { level: [1.11, 1.71], keys: [48, 48, 48], chord: [['bed']], rolled: 0.11, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['shaku', 12, 0.6], ['choirah', 0, 0.9], ['choirah', 7, 0.8]], top: 93 },
  parts: {
    lead: { voice: 'koto', len: 3.2, pan: -0.05, most: 6 }, orn: { voice: 'koto', vel: 0.55, len: 1.2, pan: -0.2 }, bass: { voice: 'koto', vel: 0.8, len: 4, pan: -0.15 },
    bells: { voice: 'kalimba', vel: 0.8, len: 1.8, pan: 0.25, most: 24 }, drop: { voice: 'kalimba', vel: 0.85, len: 1.4, pan: 0.3, most: 5 },
    bed: { voice: 'bowl', vel: 0.5, len: 8, most: 8, pan: -0.1 }, koi: { voice: 'bowl', vel: 0.5, len: 5, most: 2, pan: 0.2 }, low: { voice: 'bowl', vel: 0.45, len: 8, most: 6, pan: 0.05 },
    shaku: { voice: 'shakuhachi', vel: 0.45, len: 2.4, pan: 0.12, solo: true, fade: 0.35 },
    choir: { ...rec('choir', { attack: 0.9, release: 1.4, level: 1.8, soften: 3600 }), vel: 0.5, len: 6, pan: -0.05, most: 8 },
    choirah: { ...rec('choir ah', { attack: 0.7, release: 1.8, level: 1.6, soften: 3800 }), vel: 0.5, len: 7, pan: 0.05, most: 10 },
    voice: { ...rec('chiaki', { attack: 0.12, release: 0.45, level: 2.2, soften: 6000, vibrato: [5.2, 18, 0.4] }), vel: 0.5, len: 2, pan: 0.08, solo: true, most: 2 },
    sung: { ...hit('chiakiwin', { level: 2.4, release: 0.6 }), len: 8.4, pan: 0.05 },
  },
  // The koi's theme: up a fourth, a step more, and back (D G A F). It is the first phrase of
  // the game, sequenced down the first section, raised and turned in the second, and back
  // an octave higher at the start of the third: the homecoming. The third ends on A major,
  // whose C sharp leans hard toward D, and the next D minor is the release.
  sections: [
    // still water: D minor, C, G, A minor. The theme, sparse, in the middle of the koto.
    [P(50, [50, 57, 64, 65], [74, 76, 81], [62, 67, 69, 65], [69, 67, 64, 62]), P(48, [48, 55, 62, 64], [72, 74, 79], [60, 65, 67, 64], [67, 64, 62, 60]),
      P(55, [55, 62, 67, 69], [74, 79, 83], [62, 67, 69, 71], [74, 71, 69, 67]), P(57, [57, 64, 67, 72], [76, 79, 84], [64, 69, 72, 71], [69, 67, 64, 69])],
    // the koi stir: F, D minor, E minor, G. The theme raised, climbing to the B of G.
    [P(53, [53, 60, 64, 69], [77, 81, 84], [69, 74, 76, 72], [77, 76, 72, 69]), P(50, [50, 57, 60, 65], [74, 77, 81], [69, 74, 77, 76], [74, 72, 69, 65]),
      P(52, [52, 59, 62, 67], [76, 79, 83], [71, 76, 79, 74], [76, 74, 71, 67]), P(55, [55, 60, 62, 67], [74, 79, 84], [74, 79, 81, 79], [83, 81, 79, 74])],
    // evening: the theme an octave up over D minor, the in scale's colour (G minor, E flat),
    // and A major leaning home
    [P(50, [50, 57, 64, 65], [76, 81, 86], [74, 79, 81, 77], [81, 79, 76, 74]), P(55, [55, 62, 65, 70], [74, 79, 82], [74, 75, 79, 74], [70, 67, 63, 62]),
      P(51, [51, 58, 62, 67], [74, 79, 82], [70, 75, 79, 74], [75, 74, 70, 67]), P(57, [57, 64, 69, 73], [76, 81, 85], [69, 74, 76, 73], [76, 74, 73, 69])],
  ],
  state: () => ({ under: still(), deep: still(), n: 0, koi: 0 }),
  // The choir hums a chord: the bowls' root and fifth, and the chord's colour above.
  hum(x, vel, len, open) {
    const b = x.C.bed, part = open ? 'choirah' : 'choir';
    [b[0], b[1], b[2], b[3]].forEach((m, j) => x.add(part, x.t + 0.05 + j * 0.09, m, vel * [1, 0.85, 0.8, 0.75][j], len));
  },
  pads(x) {
    // by day the bowls' lowest note is lifted an octave; by night a deep bowl sounds under them
    const dark = night(), bed = voices(x, x.C.bed);
    pad(x, this.under, 'bed', dark ? bed : [...bed.slice(1), bed[0] + 12], 0.22, 8);
    if (dark) pad(x, this.deep, 'low', [x.C.root - 12], 0.14, 8);
    else if (x.sec >= 1) pad(x, this.deep, 'low', [x.C.root + 7], 0.14, 8);
  },
  intro(x) {
    const dark = night();
    x.add('bed', x.t, 50, 0.28); x.add('low', x.t + 0.2, dark ? 38 : 57, dark ? 0.14 : 0.2);
    roll(x, 'lead', x.t + 0.9, [57, 62, 64, 69, 72], 0.22, j => 0.24 + j * 0.012);
    if (dark) x.add('shaku', x.t + 2.2, 69, 0.2, 3); else x.add('drop', x.t + 2.3, 86, 0.14);
  },
  lead(x, note, held) {
    const n = this.n++, dark = night();
    x.add('lead', x.t, note, [0.46, 0.37, 0.42, 0.39][n % 4], held);
    if (!dark && (x.sec >= 1 ? n % 2 === 1 : n % 3 === 2)) x.add('drop', x.t + 0.03, note + 12 > 93 ? note : note + 12, 0.1);
    if (x.sec >= 1 && n % 2 === 0) x.add('orn', x.t + 0.02, note - 12, 0.2, 2);
    if ((x.sec === 2 || (dark && x.sec === 1)) && n % 4 === 0) x.add('shaku', x.t, note - 12 < 60 ? note : note - 12, 0.22, Math.max(held || 0, 2.2));
    if (x.sec === 2) {                                   // evening: the soprano sings the theme with the koto
      x.add('voice', x.t + 0.02, note < 64 ? note + 12 : note, n % 2 ? 0.3 : 0.36, Math.max(held || 0, 1.7));
      if (x.crest && n % 4 === 0) this.hum(x, 0.24, 5, true);
    }
  },
  change(x) { this.pads(x); },
  stock(x) { x.add('bed', x.t + 0.3, x.C.bed[1], 0.18); if (night()) x.add('low', x.t + 0.1, x.C.root - 12, 0.12); },
  // Drops between the player's moves: high by day, an octave lower and fewer by night.
  answer(x, kind) {
    this.pads(x);
    if (kind === 'stock' || x.moves < 2) return;
    const C = x.C, dark = night(), at0 = dark ? -12 : 0;
    if (x.sec === 0) { if (x.moves % 2 === 0) at(x, 0.5, w => x.add('drop', w, C.high[x.moves % 3] + at0, 0.13)); return; }
    const many = Math.max(1, fills(x) - (dark ? 1 : 0));
    [C.high[2], C.high[1], C.high[0]].slice(0, many).forEach((m, j, all) => at(x, (j + 1) / (all.length + 1), w => x.add('drop', w, m + at0, 0.13 - j * 0.01)));
  },
  // A new section: the drops climb the new chord and the shakuhachi takes a long breath.
  arrive(x) {
    const h = x.C.high;
    [h[0] - 12, h[1] - 12, h[2] - 12, h[0]].forEach((m, j) => x.add('bells', x.t + 0.05 + j * 0.12, m, 0.12 + j * 0.01));
    x.add('shaku', x.t + 0.35, h[0] - 12, 0.22, 2.8);
    if (x.sec >= 1) this.hum(x, x.sec === 1 ? 0.26 : 0.32, 7);
  },
  // A card home: a koi comes up. A bowl, and two notes on the shakuhachi.
  home(x, tone) {
    const [a, b] = BREATH[this.koi++ % BREATH.length](tone - 12);
    x.add('koi', x.t, x.C.bed[0] + 12, 0.18);
    x.add('shaku', x.t + 0.04, a, 0.2, 0.42); x.add('shaku', x.t + 0.4, b, 0.24, 1.8);
    if (!night()) x.add('bells', x.t + 0.9, tone, 0.14);
    if (x.sec >= 1 && this.koi % 3 === 0) this.hum(x, x.sec === 1 ? 0.2 : 0.24, 4.5, x.crest);
  },
  flip(x, tone) { x.add('orn', x.t, tone - 14, 0.18, 0.5); x.add('orn', x.t + 0.1, tone - 12, 0.22); },
  invalid(x) { x.add('lead', x.t, x.C.root + 12, 0.26, 0.16); },
  win(x) {
    const t = x.t, home = t + 1.7, dark = night();
    for (const b of this.under.notes) b.dur = Math.min(b.dur, t - b.t + 1.8);
    for (const m of [55, 62, 67, 69]) x.add('bed', t, m, 0.22, 3);                                     // G, open: the way home
    roll(x, 'lead', t + 0.1, [62, 64, 67, 69, 72, 74, 76, 79], 0.17, j => 0.22 + j * 0.012);
    roll(x, 'bed', home, [50, 57, 64, 69, 74], 0.13, 0.3, 9);                                          // D, open fifths: no third, still water
    x.add('bass', home, 50, 0.32, 6); x.add('low', home, dark ? 38 : 62, dark ? 0.16 : 0.2, 7);
    roll(x, 'lead', home + 0.1, [62, 69, 74, 76, 81], 0.22, 0.32, 5);
    x.add('shaku', home + 0.6, 69, 0.24, 2.4);
    [50, 57, 62, 69, 74].forEach((m, j) => x.add('choirah', home - 0.4 + j * 0.12, m, [0.36, 0.32, 0.3, 0.3, 0.26][j], 9));   // the whole choir, open, on "ah"
    x.add('sung', home + 0.9, { which: 0 }, 0.4);                                                      // "bring me home, bring me home": the theme's last line, sung
    if (dark) x.add('drop', home + 1.6, 74, 0.16); else { x.add('bells', home + 1.6, 86, 0.2, 4); x.add('drop', home + 2.2, 93, 0.12); }
  },
  over(x) {
    this.under = still(); this.deep = still();
    for (const m of [48, 55, 62]) x.add('bed', x.t + 0.15, m, 0.22, 7);
    const end = fall(x, 'lead', [72, 69, 67, 62], { vel: 0.32, gap: 0.6, len: 4 });
    x.add('bass', end, 50, 0.26); x.add('shaku', end + 0.3, 62, 0.2, 3);
    [48, 55, 62].forEach((m, j) => x.add('choir', end - 0.6 + j * 0.15, m, 0.24 - j * 0.03, 6));       // the choir alone, low
    if (x.sec >= 1) x.add('low', end, night() ? 38 : 57, 0.16, 5);
  },
};
