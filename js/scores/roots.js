// Roots: Barn Dance, Harbour, Silent Picture and Tavern.
import { roll, below, THIRDS, at, fall, fills, rec, hit, wind, UPRIGHT, CPIZZ, SECTION, FIDDLE, K } from './shared.js';

// ============================== Barn Dance ==============================
// 1  a banjo leads and rolls; upright bass on root and fifth, a mandolin chops off the beat
// 2  to E minor: a fiddle (a real one) takes the tune, held and singing, over the banjo's
//    rolls; a guitar strums on the beat
// 3  back in G: banjo and fiddle together, guitar, mandolin, everyone in
// Lost: the bass walks down three steps to the minor, the fiddle comes down with it and
// holds, the guitar strums once, slowly, and the banjo has two last notes.
const G_SCALE = [55, 57, 59, 60, 62, 64, 66];
const BD = {
  G: (a, b) => ({ root: 43, fifth: 38, inner: [62, 59, 67], chop: [71, 74, 79], strum: [55, 59, 62, 67, 71], high: [71, 74, 79], phrases: [a, b] }),
  C: (a, b) => ({ root: 36, fifth: 43, inner: [64, 60, 67], chop: [72, 76, 79], strum: [48, 55, 60, 64, 67], high: [72, 76, 79], phrases: [a, b] }),
  D: (a, b) => ({ root: 38, fifth: 45, inner: [66, 62, 69], chop: [74, 78, 81], strum: [50, 57, 62, 66, 69], high: [69, 74, 78], phrases: [a, b] }),
  Em: (a, b) => ({ root: 40, fifth: 47, inner: [64, 59, 67], chop: [71, 76, 79], strum: [52, 59, 64, 67, 71], high: [71, 76, 79], phrases: [a, b] }),
};
export const BarnDance = {
  id: 'barndance', bpm: 126, amb: { level: 3.6, hold: null, arp: 'roll', arpNotes: 'inner', low: 'bass' }, name: 'Barn Dance', collection: 'Roots', players: 'banjo, fiddle, mandolin', leadName: 'Banjo', leads: ['fiddle', 'mandolin'], leadTrim: { fiddle: 0.45 }, leadIcon: 'banjo', loud: 0.0989, gain: 1.45, sectionAt: THIRDS, hall: { room: 0.8, damp: 0.55, wet: 0.2 }, most: 12,
  crown: { part: 'roll', vel: 0.2 },
  cast: { level: [1, 1.5], keys: [55, 55, 55], chord: [['strum']], rolled: 0.014, bass: [['bass', -12], ['bass2', 0]], sing: [['lead']], ring: [['bells']], hold: [['fiddle', 12, 1], ['fiddle', 19, 0.9]] },
  parts: {
    lead: { voice: 'banjo', vel: 1.8, len: 1.4 }, roll: { voice: 'banjo', vel: 0.7, len: 0.8, pan: 0.15 }, orn: { voice: 'banjo', vel: 1.0, len: 0.6 },
    fiddle: { ...FIDDLE, pan: -0.25 }, strum: { voice: 'guitar', vel: 0.22, len: 1.3, pan: 0.2, most: 16, pulse: true },
    bass: { ...UPRIGHT, vel: 0.55, len: 1.0, pan: -0.1, pulse: true }, bass2: { ...CPIZZ, vel: 0.75, len: 0.9, pan: -0.1, pulse: true },
    chop: { voice: 'chop', len: 0.12, pan: 0.3 }, bells: { voice: 'mandolin', vel: 0.7, len: 0.5, pan: 0.3, most: 24 },
  },
  sections: [
    [BD.G([67, 71, 74, 71], [74, 71, 67, 64]), BD.C([72, 76, 79, 76], [67, 72, 76, 72]), BD.G([74, 71, 67, 71], [67, 64, 62, 67]), BD.D([74, 78, 81, 78], [69, 66, 62, 66])],
    [BD.Em([71, 76, 79, 76], [79, 76, 71, 74]), BD.C([72, 76, 79, 76], [79, 76, 72, 74]), BD.G([71, 74, 79, 74], [79, 74, 71, 74]), BD.D([69, 74, 78, 74], [78, 74, 69, 72])],
    [BD.G([74, 71, 67, 71], [67, 71, 74, 79]), BD.C([76, 72, 67, 72], [72, 76, 79, 76]), BD.G([67, 71, 74, 79], [79, 74, 71, 67]), BD.D([78, 74, 69, 74], [74, 78, 81, 78])],
  ],
  state: () => ({ n: 0 }),
  boom(x, when, m, vel, len) { x.add('bass', when, m, vel, len); x.add('bass2', when, m + 12, vel, len); },       // the bass, and an octave up where a phone can sound it
  intro(x) { roll(x, 'lead', x.t, [55, 59, 62, 67], 0.1, 0.3); roll(x, 'strum', x.t + 0.5, [55, 59, 62, 67, 71], 0.012, 0.2); },
  lead(x, note, held) {
    if (x.sec === 1) x.add('fiddle', x.t, note, 0.5, held);
    else { x.add('lead', x.t, note, 0.42); if (x.sec === 2) x.add('fiddle', x.t, note, 0.34, held); }
  },
  stock(x) { x.add('bass2', x.t, x.C.root + 12, 0.36); },
  answer(x, kind) {
    const C = x.C, n = this.n++;
    if (kind !== 'stock') this.boom(x, x.t, n % 2 ? C.fifth : C.root, 0.32);
    if (x.sec >= 1) roll(x, 'strum', x.t, C.strum, 0.012, 0.2);
    at(x, 0.25, w => x.add('roll', w, C.inner[n % 3], 0.3));
    if (x.moves >= 3) at(x, 0.5, w => roll(x, 'chop', w, C.chop, 0.006, 0.3));
    if (x.sec >= 1 || x.homes >= 1 || x.stage >= 1) at(x, 0.75, w => x.add('roll', w, x.sec === 1 ? C.inner[(n + 1) % 3] : 67, 0.26));
    at(x, 1, w => this.boom(x, w, n % 2 ? C.root : C.fifth, 0.24)); at(x, 1.5, w => roll(x, 'chop', w, C.chop, 0.006, 0.2));
  },
  home(x, tone) { const under = below(tone, x.C.chop); for (let j = 0; j < 7; j++) { x.add('bells', x.t + j * 0.055, tone, 0.3 - j * 0.015); if (j % 2 === 0) x.add('bells', x.t + j * 0.055, under, 0.18); } },
  flip(x, tone) { x.add('orn', x.t, below(tone - 12, G_SCALE), 0.2, 0.2); x.add('orn', x.t + 0.06, tone - 12, 0.28); },      // a hammer-on
  invalid(x) { x.add('bass', x.t, x.C.root, 0.3, 0.1); x.add('bass2', x.t, x.C.root + 12, 0.3, 0.1); },
  win(x) {
    const t = x.t, home = t + 0.75;
    this.boom(x, t, 38, 0.34); roll(x, 'lead', t, [55, 57, 59, 62, 64, 67, 71, 74], 0.085, j => 0.3 + j * 0.01, 0.6);
    x.add('fiddle', t, 66, 0.3, 0.7); x.add('fiddle', t, 62, 0.26, 0.7);
    this.boom(x, home, 43, 0.4); roll(x, 'lead', home, [55, 62, 67, 71, 74, 79], 0.035, 0.34, 2.5); roll(x, 'strum', home, [55, 59, 62, 67, 71], 0.014, 0.3, 3);
    x.add('fiddle', home, 67, 0.36, 2.6); x.add('fiddle', home, 74, 0.3, 2.6);
    for (let j = 0; j < 20; j++) { x.add('bells', home + j * 0.055, 79, 0.28 - j * 0.008); if (j % 2 === 0) x.add('bells', home + j * 0.055, 74, 0.2 - j * 0.006); }
    this.boom(x, home + 1.3, 38, 0.3); roll(x, 'chop', home + 1.55, [71, 74, 79], 0.006, 0.3);
    this.boom(x, home + 1.8, 43, 0.36); roll(x, 'lead', home + 1.8, [55, 62, 67, 71], 0.02, 0.3, 2.5); roll(x, 'strum', home + 1.8, [55, 59, 62, 67, 71], 0.014, 0.26, 3);
  },
  over(x) {
    const t = x.t, steps = [[0.25, 43, 71, 0.65], [0.85, 42, 69, 0.8], [1.6, 40, 64, 3.2]];
    steps.forEach(([d, low, high, len], j) => { this.boom(x, t + d, low, 0.3 - j * 0.02, j === 2 ? 2.5 : undefined); x.add('fiddle', t + d, high, 0.32 - j * 0.04, len); });
    roll(x, 'strum', t + 1.6, [52, 59, 64, 67, 71], 0.035, 0.2, 3);
    x.add('roll', t + 2.5, 64, 0.2); x.add('roll', t + 3.2, 59, 0.15, 1.6);
  },
};

// ============================== Harbour ==============================
// A folk harp, a whistle, a fiddle and a hand drum, over a drone that does not move.
// 1  the harp alone carries the tune over the drone
// 2  to the minor: the whistle takes the tune, held; the harp runs under it, the drum comes in softly
// 3  back home: fiddle and whistle together, harp, drum on and off the beat
// Lost: the drone stays. The harp comes down over it, slowing, to rest on a note that is
// not the drone's; later in the game the whistle holds that note with it.
const FOLKHARP = rec('folkharp', { release: 0.4, level: 1.4 });
const WHISTLE = rec('recorder', { attack: 0.04, release: 0.25, level: 1.2, soften: 3000 });      // an alto recorder, standing in for a whistle
// The hand drum's two strokes. (As auditioned and approved: the open stroke of the large
// drum, and a muted tap on the small one.)
const OPEN = { which: 0 }, TAP = { which: 1 };
export const Harbour = {
  id: 'harbour', bpm: 112, touch: { part: 'bells' }, amb: { hold: 'drone' }, name: 'Harbour', collection: 'Roots', players: 'harp, whistle, fiddle', leadName: 'Folk harp', leads: ['whistle', 'fiddle'], leadTrim: { whistle: 0.48, fiddle: 0.54 }, leadIcon: 'harp', loud: 0.1015, gain: 1.13, sectionAt: THIRDS, hall: { room: 0.84, damp: 0.5, wet: 0.26 }, most: 12,
  crown: { part: 'arp', vel: 0.2 },
  cast: { level: [1.1, 1.28], keys: [50, 55, 50], chord: [['drone'], ['arp']], rolled: 0.05, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['fiddle', 12, 1], ['whistle', 24, 0.8]] },
  parts: {
    lead: { ...FOLKHARP, len: 3 }, arp: { ...FOLKHARP, vel: 0.6, len: 2, pan: 0.25, most: 18 }, bass: { ...FOLKHARP, vel: 0.9, len: 3.5, pan: -0.2 },
    whistle: { ...WHISTLE, pan: 0.15 }, fiddle: { ...FIDDLE, pan: -0.25 },
    drone: { ...SECTION, vel: 0.6, len: 7 }, drum: { ...hit('framedrum', { level: 0.9 }), len: 2, pan: -0.05, pulse: true },
    bells: { ...FOLKHARP, vel: 0.8, len: 2.5, pan: 0.25 }, orn: { ...WHISTLE, vel: 0.7, len: 0.16, pan: 0.2 },
  },
  sections: [
    [K(50, [50, 57, 62, 66], [74, 78, 81], [69, 74, 78, 76], [78, 74, 69, 71]), K(48, [48, 55, 60, 64], [72, 76, 79], [67, 72, 76, 72], [76, 72, 67, 69]),
      K(55, [55, 59, 62, 67], [74, 79, 83], [67, 71, 74, 71], [74, 71, 67, 69]), K(50, [50, 57, 62, 66], [74, 78, 81], [66, 69, 74, 69], [74, 69, 66, 64])],
    [K(52, [52, 59, 64, 67], [76, 79, 83], [71, 76, 79, 76], [79, 76, 71, 74]), K(50, [50, 57, 62, 66], [74, 78, 81], [69, 74, 78, 74], [78, 74, 69, 73]),
      K(57, [57, 61, 64, 69], [73, 76, 81], [69, 73, 76, 73], [76, 73, 69, 71]), K(52, [52, 59, 64, 67], [76, 79, 83], [67, 71, 76, 74], [76, 71, 67, 69])],
    [K(50, [50, 57, 62, 66], [74, 78, 81], [74, 78, 81, 78], [81, 78, 74, 76]), K(55, [55, 59, 62, 67], [74, 79, 83], [74, 79, 83, 79], [83, 79, 74, 78]),
      K(57, [57, 61, 64, 69], [73, 76, 81], [73, 76, 81, 76], [81, 76, 73, 76]), K(50, [50, 57, 62, 66], [74, 78, 81], [78, 74, 69, 74], [74, 78, 81, 86])],
  ],
  state: () => ({ held: [], humSec: -1, until: 0 }),
  hum(x) {                                             // the drone: two notes, renewed while the player plays
    if (this.humSec === x.sec && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.7);
    this.held = (x.sec === 1 ? [52, 59] : [50, 57]).map(m => x.add('drone', x.t, m, 0.3));
    this.humSec = x.sec; this.until = x.t + 7;
  },
  intro(x) { this.hum(x); roll(x, 'lead', x.t + 0.2, [50, 57, 62, 66, 69], 0.1, 0.3); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.44);
    else if (x.sec === 1) { x.add('whistle', x.t, note, 0.46, held); x.add('lead', x.t, note - 12, 0.2); }
    else { x.add('fiddle', x.t, note - 12, 0.32, held); x.add('whistle', x.t, note, 0.34, held); x.add('lead', x.t, note - 12, 0.26); }
  },
  change(x) { this.hum(x); },
  stock(x) { x.add('bass', x.t, x.C.root - 12, 0.26); },
  answer(x, kind) {
    this.hum(x);
    const C = x.C, between = [C.bed[1] + 12, C.bed[2] + 12, C.bed[3] + 12];
    if (x.sec === 0) { if (kind === 'place' && (x.stage >= 1 || x.moves % 2 === 0)) at(x, 0.5, w => x.add('arp', w, between[1], 0.24)); return; }
    between.slice(0, fills(x)).forEach((m, j, all) => at(x, (j + 1) / (all.length + 1), w => x.add('arp', w, m, 0.24)));
    if (kind === 'stock') return;
    x.add('drum', x.t, x.sec === 2 ? TAP : OPEN, 0.3);
    if (x.sec === 2) at(x, 0.5, w => x.add('drum', w, OPEN, 0.2));
    at(x, 1, w => x.add('drum', w, OPEN, 0.16));
  },
  home(x, tone) { x.add('bells', x.t, tone - 12, 0.3); x.add('bells', x.t + 0.08, tone, 0.26); },
  flip(x, tone) { x.add('orn', x.t, x.C.high[1], 0.22); x.add('orn', x.t + 0.07, tone, 0.26, 0.22); },       // a quick grace note, as a whistle player cuts a note
  invalid(x) { x.add('drum', x.t, OPEN, 0.3); x.add('bass', x.t, x.C.root - 12, 0.26, 0.15); },
  win(x) {
    const t = x.t, home = t + 1.0;
    roll(x, 'arp', t, [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86], 0.05, j => 0.2 + j * 0.01, 2);
    roll(x, 'whistle', t + 0.3, [74, 76, 78, 81], 0.14, 0.3, 0.16);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.0);
    for (const m of [50, 57, 62]) x.add('drone', home, m, 0.34, 7);
    roll(x, 'lead', home, [50, 57, 62, 66, 69, 74, 78], 0.04, 0.34, 5);
    x.add('fiddle', home, 62, 0.34, 4.5); x.add('fiddle', home, 69, 0.3, 4.5); x.add('whistle', home, 74, 0.3, 4);
    x.add('drum', home, TAP, 0.4); x.add('bass', home, 38, 0.34, 5);
  },
  over(x) {
    const minor = x.sec === 1;                                    // the middle section's drone is on E
    this.held = []; this.until = 0; this.humSec = -1;
    for (const m of minor ? [52, 59] : [50, 57]) x.add('drone', x.t + 0.1, m, 0.28, 6.5);
    const end = fall(x, 'lead', minor ? [79, 76, 74, 71] : [78, 76, 74, 71], { vel: 0.34, len: 3.5 });
    x.add('bass', end, minor ? 40 : 47, 0.26);
    if (x.sec >= 1) { x.add('whistle', end + 0.05, 71, 0.2, 2.6); x.add('drum', end, TAP, 0.2); }
  },
};

// ============================== Silent Picture ==============================
// Ragtime, as a pianist played under a silent film: the left hand strides (a low note,
// then a chord), the right hand skips ahead of the beat.
// 1  C: the piano alone, the tune in octaves, a string bass under the left hand
// 2  to F, as a rag's trio goes: a clarinet takes the tune and holds it; the piano fills between
// 3  back in C: clarinet and piano together, the right hand an octave up, every off-beat filled
// Lost: the film runs out. The tune tumbles down to A minor, slowing; the clarinet holds the last note.
const UPRIGHT_PIANO = rec('grand', { release: 0.25, level: 1.1 });
const C_MAJOR = [60, 62, 64, 65, 67, 69, 71];
const RAG = (root, fifth, pah, high, a, b) => ({ root, fifth, pah, high, phrases: [a, b] });
const RG = {
  C: (a, b) => RAG(36, 43, [60, 64, 67], [76, 79, 84], a, b), G7: (a, b) => RAG(43, 38, [59, 62, 65], [74, 77, 79], a, b),
  D7: (a, b) => RAG(38, 45, [60, 62, 66], [74, 78, 81], a, b), F: (a, b) => RAG(41, 36, [60, 65, 69], [77, 81, 84], a, b),
  C7: (a, b) => RAG(36, 43, [58, 60, 64], [76, 79, 82], a, b), Bb: (a, b) => RAG(34, 41, [58, 62, 65], [74, 77, 82], a, b),
};
export const SilentPicture = {
  id: 'silentpicture', bpm: 100, amb: { level: 3.1, hold: null, arp: 'pah', arpNotes: 'pah', arpDown: 0, low: 'bass' }, name: 'Silent Picture', collection: 'Roots', players: 'ragtime piano, clarinet', leadName: 'Grand piano', leads: ['clarinet'], leadTrim: { clarinet: 0.53 }, leadIcon: 'piano', loud: 0.0892, gain: 1.43, sectionAt: THIRDS, hall: { room: 0.8, damp: 0.55, wet: 0.18 }, most: 14,
  crown: { part: 'bells', vel: 0.14 },
  cast: { level: [1.3, 1.8], keys: [48, 53, 48], chord: [['pah']], rolled: 0.012, bass: [['bass', -12], ['bass2', 0]], sing: [['lead']], ring: [['bells']], hold: [['clar', 12, 0.9]] },
  parts: {
    lead: { ...UPRIGHT_PIANO, len: 1.6 }, under: { ...UPRIGHT_PIANO, vel: 0.55, len: 1.4 }, orn: { ...UPRIGHT_PIANO, vel: 0.7, len: 0.5, pan: 0.2 },
    pah: { ...UPRIGHT_PIANO, vel: 0.42, len: 0.35, pan: -0.2, most: 16, pulse: true }, oom: { ...UPRIGHT_PIANO, vel: 0.6, len: 0.7, pan: -0.25, pulse: true },
    bass: { ...UPRIGHT, vel: 0.5, len: 0.9, pan: -0.1, pulse: true }, bass2: { ...CPIZZ, vel: 0.6, len: 0.8, pan: -0.1, pulse: true },
    clar: { ...wind('clarinet', 1.7), pan: 0.2 }, bells: { ...UPRIGHT_PIANO, vel: 0.6, len: 1.2, pan: 0.25, most: 24 },
  },
  sections: [
    [RG.C([76, 79, 84, 79], [81, 79, 76, 72]), RG.G7([74, 77, 79, 77], [83, 79, 77, 74]), RG.C([72, 76, 79, 76], [84, 79, 76, 79]), RG.D7([78, 81, 74, 78], [81, 78, 74, 72])],
    [RG.F([77, 81, 84, 81], [72, 77, 81, 77]), RG.C7([76, 79, 82, 79], [84, 82, 79, 76]), RG.Bb([74, 77, 82, 77], [82, 77, 74, 70]), RG.C7([72, 76, 79, 82], [79, 76, 72, 70])],
    [RG.C([84, 79, 76, 79], [76, 79, 84, 88]), RG.F([81, 84, 89, 84], [84, 81, 77, 81]), RG.C([79, 84, 88, 84], [88, 84, 79, 76]), RG.G7([79, 83, 86, 83], [86, 83, 79, 77])],
  ],
  state: () => ({ n: 0 }),
  // the left hand's low note: the piano's, with the string bass under it an octave below where a phone can sound it
  boom(x, when, m, vel) { x.add('oom', when, m + 12, vel); x.add('bass', when, m, vel * 0.9); x.add('bass2', when, m + 12, vel * 0.7); },
  intro(x) { roll(x, 'lead', x.t, [67, 69, 71, 72, 76, 79, 84], 0.085, j => 0.24 + j * 0.012); this.boom(x, x.t + 0.75, 36, 0.3); roll(x, 'pah', x.t + 1.05, [60, 64, 67], 0.008, 0.26); },
  lead(x, note, held) {
    if (x.sec === 1) { x.add('clar', x.t, note - 12, 0.44, held); x.add('lead', x.t, note, 0.24); return; }
    x.add('lead', x.t, note, 0.42); x.add('under', x.t, note - 12, 0.26);
    if (x.sec === 2) x.add('clar', x.t, note - 12, 0.3, held);
  },
  stock(x) { this.boom(x, x.t, x.C.root, 0.26); at(x, 0.25, w => x.add('oom', w, x.C.root + 16, 0.2)); },
  answer(x, kind) {
    const C = x.C, n = this.n++;
    if (kind !== 'stock') this.boom(x, x.t, n % 2 ? C.fifth : C.root, 0.3);
    at(x, 0.5, w => roll(x, 'pah', w, C.pah, 0.008, 0.28));
    at(x, 1, w => this.boom(x, w, n % 2 ? C.root : C.fifth, 0.22)); at(x, 1.5, w => roll(x, 'pah', w, C.pah, 0.008, 0.2));
    // the right hand between the beats: ragtime's skip
    if (x.stage >= 1 || x.homes >= 1) at(x, 0.75, w => x.add('orn', w, C.high[n % 3], 0.2));
    if (x.sec === 2 || x.stage >= 4) at(x, 0.25, w => x.add('orn', w, C.high[(n + 1) % 3] - 12, 0.18));
  },
  home(x, tone) { x.add('bells', x.t, tone - 1, 0.2, 0.12); x.add('bells', x.t + 0.06, tone, 0.3); x.add('bells', x.t + 0.06, tone + 12 > 96 ? tone - 12 : tone + 12, 0.2); },       // a crushed note into an octave
  flip(x, tone) { x.add('orn', x.t, below(tone, C_MAJOR), 0.2, 0.12); x.add('orn', x.t + 0.06, tone, 0.26); },
  invalid(x) { x.add('oom', x.t, x.C.root + 12, 0.3, 0.12); x.add('bass2', x.t, x.C.root + 12, 0.26, 0.1); },
  win(x) {
    const t = x.t, home = t + 1.2;
    this.boom(x, t, 43, 0.32); roll(x, 'pah', t + 0.3, [59, 62, 65], 0.008, 0.26);
    roll(x, 'lead', t, [67, 69, 71, 72, 74, 76, 77, 79, 81, 83], 0.1, j => 0.26 + j * 0.012, 0.5);
    x.add('clar', t, 62, 0.3, 1.1); x.add('clar', t, 65, 0.26, 1.1);
    this.boom(x, home, 36, 0.32); roll(x, 'lead', home, [72, 76, 79, 84], 0.012, 0.28, 1.2); roll(x, 'pah', home, [60, 64, 67], 0.008, 0.24, 1);
    x.add('clar', home, 76, 0.34, 2.9); x.add('clar', home, 67, 0.28, 2.9);
    roll(x, 'pah', home + 0.3, [60, 64, 67], 0.008, 0.26); this.boom(x, home + 0.6, 43, 0.3); roll(x, 'pah', home + 0.9, [59, 62, 65], 0.008, 0.26);
    roll(x, 'bells', home + 0.3, [84, 88, 91, 96], 0.075, j => 0.22 + j * 0.02);
    // the button: two chords, short and together
    this.boom(x, home + 1.5, 43, 0.28); roll(x, 'lead', home + 1.5, [71, 74, 77, 79], 0.008, 0.24, 0.3);
    this.boom(x, home + 2.1, 36, 0.32); roll(x, 'lead', home + 2.1, [64, 67, 72, 76, 84], 0.008, 0.26, 2.5); roll(x, 'pah', home + 2.1, [48, 55, 60, 64], 0.008, 0.22, 2.5);
  },
  over(x) {
    const t = x.t, up = x.sec === 1 ? 5 : 0;                    // A minor; D minor in the trio
    const end = fall(x, 'lead', [81, 79, 76, 72, 69].map(m => m + up), { from: 0.2, gap: 0.26, slow: 1.34, vel: 0.32 });
    this.boom(x, t + 0.2, 40 + up, 0.26); this.boom(x, end, 33 + up, 0.28);
    roll(x, 'pah', end + 0.02, [57, 60, 64].map(m => m + up), 0.03, 0.2, 2.5);
    if (x.sec >= 1) x.add('clar', end, 57 + up, 0.24, 3.2);
    x.add('bells', end + 1.3, 88 + up, 0.12);
  },
};

// ============================== Tavern ==============================
// A back room with a fire going: a fiddle, a whistle, a mandolin and a hand drum, in the
// old minor scale with a raised sixth (D dorian), so it is dark without being sad.
// 1  the fiddle carries the tune over a held fifth, the drum on the player's moves
// 2  to A minor: the whistle takes the tune, the fiddle holds a note under it; a mandolin strums off the beat
// 3  back to D: fiddle and whistle an octave apart, the mandolin on every beat, the drum on and off it
// Lost: the tune comes down to A and stays there, unresolved, over the held fifth; one drum stroke.
const REED = rec('recorder', { attack: 0.04, release: 0.25, level: 1.2, soften: 3000 });
const D_DORIAN = [62, 64, 65, 67, 69, 71, 72];
const TV = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const TC = {
  Dm: (a, b) => TV(50, [62, 65, 69], [74, 77, 81], a, b), C: (a, b) => TV(48, [60, 64, 67], [72, 76, 79], a, b),
  G: (a, b) => TV(43, [59, 62, 67], [71, 74, 79], a, b), Am: (a, b) => TV(45, [60, 64, 69], [72, 76, 81], a, b),
};
const STROKE = { which: 0 }, TAPPED = { which: 1 };
export const Tavern = {
  id: 'tavern', bpm: 120, touch: { part: 'bells', vel: 0.14, len: 0.3 }, amb: { level: 0.9, hold: 'drone', notes: 'chord', arp: 'strum', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Tavern', collection: 'Roots', players: 'fiddle, whistle, mandolin, drum', leadName: 'Fiddle', leads: ['whistle', 'mandolin'], leadTrim: { mandolin: 1.6 }, leadIcon: 'violin', loud: 0.0866, gain: 1.47, sectionAt: THIRDS, hall: { room: 0.8, damp: 0.55, wet: 0.2 }, most: 12,
  crown: { part: 'bells', vel: 0.16, top: 93 },
  cast: { level: [0.78, 0.86], keys: [53, 48, 53], chord: [['strum']], rolled: 0.014, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['whistle', 24, 0.8], ['lead', 12, 0.9]], top: 86 },
  parts: {
    lead: { ...FIDDLE, pan: -0.15 }, whistle: { ...REED, pan: 0.15 }, orn: { ...REED, vel: 0.7, len: 0.16, pan: 0.2 },
    strum: { voice: 'mandolin', vel: 0.5, len: 0.9, pan: 0.25, most: 16, pulse: true }, bells: { voice: 'mandolin', vel: 0.7, len: 0.6, pan: 0.3, most: 24 },
    bass: { ...CPIZZ, vel: 0.8, len: 1, pan: -0.1, pulse: true }, drum: { ...hit('framedrum', { level: 0.9 }), len: 2, pan: -0.05, pulse: true },
    drone: { ...SECTION, vel: 0.5, len: 7 },
  },
  sections: [
    [TC.Dm([69, 74, 77, 76], [77, 74, 72, 69]), TC.C([67, 72, 76, 72], [76, 72, 71, 67]), TC.G([71, 74, 79, 74], [74, 71, 69, 67]), TC.Dm([65, 69, 74, 72], [69, 67, 65, 62])],
    [TC.Am([76, 81, 79, 76], [72, 76, 74, 72]), TC.C([76, 79, 84, 79], [79, 76, 72, 74]), TC.G([74, 79, 83, 79], [79, 74, 71, 74]), TC.Am([72, 76, 81, 79], [76, 74, 72, 69])],
    [TC.Dm([74, 77, 81, 77], [81, 77, 74, 76]), TC.G([79, 83, 79, 74], [71, 74, 79, 83]), TC.C([84, 79, 76, 79], [76, 72, 76, 79]), TC.Dm([77, 74, 69, 74], [74, 77, 81, 86])],
  ],
  state: () => ({ n: 0, held: [], humSec: -1, until: 0 }),
  hum(x) {                                             // the held fifth, renewed while the player plays
    if (this.humSec === x.sec && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.7);
    this.held = (x.sec === 1 ? [45, 52] : [50, 57]).map(m => x.add('drone', x.t, m, 0.26));
    this.humSec = x.sec; this.until = x.t + 7;
  },
  intro(x) { this.hum(x); x.add('drum', x.t, STROKE, 0.3); roll(x, 'strum', x.t + 0.25, [50, 57, 62, 69], 0.02, 0.26); x.add('drum', x.t + 0.5, TAPPED, 0.2); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.38, held);
    else if (x.sec === 1) { x.add('whistle', x.t, note, 0.44, held); x.add('lead', x.t, below(note - 2, x.C.chord), 0.24, held); }
    else { x.add('lead', x.t, note - 12, 0.42, held); x.add('whistle', x.t, note, 0.38, held); }
  },
  change(x) { this.hum(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); x.add('drum', x.t, TAPPED, 0.22); },
  answer(x, kind) {
    this.hum(x);
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('drum', x.t, STROKE, 0.3); x.add('bass', x.t, C.root, 0.3);
    if (x.sec >= 1 || x.stage >= 1) at(x, 0.5, w => roll(x, 'strum', w, C.chord, 0.014, 0.24));
    if (x.sec === 2) at(x, 0.25, w => x.add('bells', w, C.chord[n % 3] + 12, 0.2));
    at(x, 1, w => { x.add('drum', w, TAPPED, 0.2); x.add('bass', w, C.root + 7, 0.22); });
    if (x.sec === 2) at(x, 1.5, w => roll(x, 'strum', w, C.chord, 0.014, 0.2));
  },
  home(x, tone) { const m = tone > 76 ? tone - 12 : tone; for (let j = 0; j < 6; j++) x.add('bells', x.t + j * 0.06, m, 0.3 - j * 0.02); x.add('bells', x.t, below(m, x.C.chord), 0.18); },       // a mandolin's tremolo, kept out of its thin top octave
  flip(x, tone) { x.add('orn', x.t, below(tone + 3, D_DORIAN), 0.22); x.add('orn', x.t + 0.07, tone, 0.26, 0.22); },       // cut from the note above, as a whistle player does
  invalid(x) { x.add('drum', x.t, STROKE, 0.3); x.add('bass', x.t, x.C.root, 0.26, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.0;
    roll(x, 'lead', t, [62, 64, 65, 67, 69, 71, 72, 74], 0.11, j => 0.3 + j * 0.01, 0.14);
    x.add('drum', t, STROKE, 0.3); x.add('drum', t + 0.5, TAPPED, 0.24); x.add('drum', t + 0.75, TAPPED, 0.26);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.0);
    for (const m of [50, 57, 62]) x.add('drone', home, m, 0.3, 6);
    x.add('drum', home, STROKE, 0.4); x.add('bass', home, 50, 0.36, 3); x.add('bass', home, 38, 0.3, 3);
    roll(x, 'strum', home, [50, 57, 62, 69, 74], 0.016, 0.32, 3);                                    // an open fifth: neither major nor minor
    x.add('lead', home, 74, 0.38, 4.2); x.add('lead', home, 69, 0.32, 4.2); x.add('whistle', home, 86, 0.28, 3.8);
    for (let j = 0; j < 18; j++) x.add('bells', home + 0.1 + j * 0.06, j % 2 ? 69 : 74, 0.26 - j * 0.008);
    x.add('drum', home + 1.5, TAPPED, 0.24); x.add('drum', home + 2, STROKE, 0.36); roll(x, 'strum', home + 2, [50, 57, 62, 69], 0.016, 0.28, 3);
  },
  over(x) {
    const up = x.sec === 1 ? -5 : 0;                              // rests on A; on E in the middle section
    this.held = []; this.until = 0; this.humSec = -1;
    for (const m of x.sec === 1 ? [45, 52] : [50, 57]) x.add('drone', x.t + 0.1, m, 0.26, 6.5);
    const end = fall(x, 'lead', [77, 74, 72, 69].map(m => m + up), { vel: 0.24, len: 1.5 });
    x.add('lead', end + 0.02, 69 + up, 0.18, 3.5);
    x.add('bass', end, 45 + up, 0.26, 3); x.add('drum', end, TAPPED, 0.22);
    if (x.sec >= 1) x.add('whistle', end + 0.05, 76 + up, 0.18, 2.6);
  },
};

// ============================== Front Porch ==============================
// A summer evening with nowhere to be: one guitar, fingerpicked, with a lazy swing in it,
// a string bass that plays half as often as it could, and later a fiddle.
// 1  D: the guitar has the tune, the thumb keeps the low strings going under it
// 2  to G: the fiddle takes the tune, long and slow; the guitar picks up through each chord
// 3  back in D: guitar and fiddle together, the fiddle a third under and holding
// Lost: the sun goes down. The guitar comes down to B minor, slowing, and the fiddle holds one low note.
const VIOLIN_ = rec('fiddle', { attack: 0.08, release: 0.45, level: 1.1, soften: 2400 });
const D_MAJOR = [62, 64, 66, 67, 69, 71, 73];
const FP = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const PC = {
  D: (a, b) => FP(38, [57, 62, 66], [69, 74, 78], a, b), G: (a, b) => FP(43, [59, 62, 67], [71, 74, 79], a, b),
  A: (a, b) => FP(45, [57, 61, 64], [69, 73, 76], a, b), Bm: (a, b) => FP(47, [59, 62, 66], [71, 74, 78], a, b),
  Em: (a, b) => FP(40, [59, 64, 67], [71, 76, 79], a, b),
};
export const FrontPorch = {
  id: 'frontporch', bpm: 88, swing: 0.62, touch: { part: 'bells', vel: 0.14, len: 0.5 }, amb: { level: 1.7, hold: null, arp: 'pick', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Front Porch', collection: 'Roots', players: 'guitar, fiddle, string bass', leadName: 'Guitar', leads: ['fiddle', 'mandolin'], leadTrim: { fiddle: 0.6, mandolin: 1.56 }, leadIcon: 'guitar', loud: 0.1547, gain: 1.13, sectionAt: THIRDS, hall: { room: 0.75, damp: 0.6, wet: 0.16 }, most: 12,
  crown: { part: 'bells', vel: 0.14, top: 86 },
  cast: { level: [0.92, 1.13], keys: [50, 55, 50], chord: [['pick']], rolled: 0.1, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['fiddle', 12, 0.9]], top: 86 },
  parts: {
    lead: { voice: 'guitar', len: 2.2, pan: -0.1 }, pick: { voice: 'guitar', vel: 0.55, len: 1.6, pan: -0.25, most: 16, pulse: true },
    bells: { voice: 'guitar', vel: 0.6, len: 1.4, pan: 0.2, most: 24 }, orn: { voice: 'guitar', vel: 0.6, len: 0.6, pan: 0.2 },
    fiddle: { ...VIOLIN_, pan: 0.2 }, bass: { ...UPRIGHT, vel: 0.55, len: 1.4, pan: -0.05, pulse: true },
  },
  sections: [
    [PC.D([66, 69, 74, 69], [71, 69, 66, 62]), PC.G([67, 71, 74, 71], [74, 71, 69, 67]), PC.A([69, 73, 76, 73], [76, 73, 71, 69]), PC.D([66, 69, 74, 78], [74, 69, 66, 62])],
    [PC.G([71, 74, 79, 74], [76, 74, 71, 67]), PC.Em([71, 76, 79, 76], [76, 71, 67, 64]), PC.A([73, 76, 81, 76], [79, 76, 73, 69]), PC.D([74, 78, 81, 78], [74, 69, 66, 69])],
    [PC.D([74, 78, 81, 78], [83, 81, 78, 74]), PC.Bm([71, 74, 78, 74], [78, 74, 71, 66]), PC.G([74, 79, 83, 79], [79, 74, 71, 67]), PC.A([76, 81, 85, 81], [79, 76, 73, 69])],
  ],
  state: () => ({ n: 0 }),
  intro(x) { x.add('bass', x.t, 38, 0.3); roll(x, 'pick', x.t + x.G / 2, [50, 57, 62, 66], x.G * 0.62, j => 0.26 - j * 0.02); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.42, held);
    else if (x.sec === 1) x.add('fiddle', x.t, note, 0.42, Math.max(held || 0, 1.8));
    else { x.add('lead', x.t, note, 0.4, held); x.add('fiddle', x.t, below(note - 3, x.C.chord.concat(x.C.high)), 0.26, Math.max(held || 0, 1.2)); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    if (n % 2 === 0 || x.stage >= 2 || x.sec === 1) x.add('bass', x.t, n % 4 === 2 ? C.root + 7 : C.root, 0.32);
    at(x, 0.5, w => x.add('pick', w, C.chord[0], 0.2));                        // the thumb, then two fingers; the swing puts each a little late
    at(x, 1, w => x.add('pick', w, C.chord[1 + n % 2], 0.24));
    if (x.sec >= 1 || x.stage >= 1) at(x, 1.5, w => x.add('pick', w, C.chord[2 - n % 2] + (x.sec === 1 ? 12 : 0), 0.2));
    if (x.sec === 2) at(x, 2, w => x.add('pick', w, C.chord[0] + 12, 0.2));
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.3); x.add('bells', x.t, tone - 12, 0.16); },                                  // an octave, as two strings
  flip(x, tone) { x.add('orn', x.t, below(tone - 1, D_MAJOR.concat(D_MAJOR.map(m => m + 12))), 0.2); x.add('orn', x.t + 0.09, tone, 0.26); },   // hammered on from the note below
  invalid(x) { x.add('pick', x.t, 50, 0.26, 0.12); x.add('bass', x.t, x.C.root, 0.24, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.2;
    roll(x, 'lead', t, [62, 66, 69, 74, 78], 0.2, j => 0.3 + j * 0.01, 0.8);
    x.add('bass', t, 45, 0.3, 1); x.add('bass', home, 38, 0.38, 3.5);
    roll(x, 'pick', home, [50, 57, 62, 66, 69, 74], 0.04, 0.3, 4);
    x.add('fiddle', home, 66, 0.3, 4.4); x.add('fiddle', home, 74, 0.32, 4.4);
    [78, 74, 69, 74, 78, 81].forEach((m, j) => x.add('bells', home + 0.6 + j * 0.3, m, 0.26 - j * 0.02));
    roll(x, 'pick', home + 2.6, [50, 62, 66, 74], 0.07, 0.24, 3.5); x.add('bass', home + 2.6, 50, 0.3, 3);
  },
  over(x) {
    const end = fall(x, 'lead', [74, 71, 69, 66], { vel: 0.28, len: 2.4, gap: 0.6 });
    x.add('bass', end, 47, 0.28, 3.5); roll(x, 'pick', end + 0.05, [59, 62, 66], 0.14, j => 0.2 - j * 0.02, 3);
    x.add('fiddle', end + 0.1, x.sec >= 1 ? 59 : 62, 0.18, 3.6);
  },
};

// ============================== Courtyard ==============================
// A tiled courtyard with a fountain, in the afternoon: a harp plucked close, a flute, a
// hand drum and two low strings holding one note. The scale has a flattened second and a
// raised third (D, E flat, F sharp), which is what gives it its warmth and its shade.
// 1  the harp has the tune over the held note; the drum answers each move
// 2  to G minor: the flute takes the tune, the harp plays the chords under it
// 3  back to D: harp and flute together, the drum on and off the beat
// Lost: the tune comes down by step to E flat and stops there, one step above home, over the held note.
const NEAR = rec('folkharp', { release: 0.3, level: 1.3, soften: 3200 });
const HOLD = rec('cellos', { attack: 0.8, release: 1.8, level: 0.5, soften: 1800 });
const D_HIJAZ = [62, 63, 66, 67, 69, 70, 72];
const CY = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const CT = {
  D: (a, b) => CY(50, [62, 66, 69], [74, 78, 81], a, b), Eb: (a, b) => CY(51, [63, 67, 70], [75, 79, 82], a, b),
  Cm: (a, b) => CY(48, [60, 63, 67], [72, 75, 79], a, b), Gm: (a, b) => CY(43, [58, 62, 67], [70, 74, 79], a, b),
};
const DUM = { which: 0 }, TEK = { which: 1 };
export const Courtyard = {
  id: 'courtyard', bpm: 100, touch: { part: 'bells', vel: 0.14, len: 0.4 }, amb: { level: 1, hold: 'drone', notes: 'chord', arp: 'strum', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Courtyard', collection: 'Roots', players: 'harp, flute, hand drum', leadName: 'Harp', leads: ['concertflute', 'guitar'], leadTrim: { concertflute: 0.55 }, leadIcon: 'harp', loud: 0.0901, gain: 1.55, sectionAt: THIRDS, hall: { room: 0.86, damp: 0.5, wet: 0.24 }, most: 12,
  crown: { part: 'bells', vel: 0.14, top: 90 },
  cast: { level: [1.38, 1.5], keys: [50, 55, 50], chord: [['strum']], rolled: 0.03, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['flute', 12, 0.8]], top: 90 },
  parts: {
    lead: { ...NEAR, len: 1.8, pan: -0.1 }, strum: { ...NEAR, vel: 0.5, len: 1.4, pan: -0.25, most: 16, pulse: true },
    bells: { ...NEAR, vel: 0.6, len: 1.2, pan: 0.25, most: 24 }, orn: { ...NEAR, vel: 0.6, len: 0.6, pan: 0.2 },
    flute: { ...wind('flute', 1.5), pan: 0.2 }, bass: { ...CPIZZ, vel: 0.8, len: 1, pan: -0.05, pulse: true },
    drum: { ...hit('framedrum', { level: 0.9 }), len: 2, pan: 0.05, pulse: true }, drone: { ...HOLD, vel: 0.5, len: 7 },
  },
  sections: [
    [CT.D([66, 69, 74, 70], [69, 66, 63, 62]), CT.Eb([67, 70, 75, 70], [70, 67, 63, 62]), CT.Cm([67, 72, 75, 72], [70, 67, 63, 60]), CT.D([66, 69, 70, 69], [66, 63, 62, 62])],
    [CT.Gm([70, 74, 79, 74], [75, 74, 70, 67]), CT.Cm([72, 75, 79, 75], [74, 72, 70, 67]), CT.Eb([70, 75, 79, 75], [79, 75, 74, 70]), CT.D([69, 74, 78, 74], [75, 74, 70, 69])],
    [CT.D([74, 78, 81, 78], [82, 81, 78, 74]), CT.Gm([74, 79, 82, 79], [81, 79, 75, 74]), CT.Eb([75, 79, 82, 79], [79, 75, 74, 70]), CT.D([78, 74, 69, 70], [66, 69, 74, 78])],
  ],
  state: () => ({ n: 0, held: [], humSec: -1, until: 0 }),
  hum(x) {                                             // the held note, renewed while the player plays
    if (this.humSec === x.sec && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.9);
    this.held = (x.sec === 1 ? [43, 50] : [50]).map(m => x.add('drone', x.t, m, 0.26));
    this.humSec = x.sec; this.until = x.t + 7;
  },
  intro(x) { this.hum(x); x.add('drum', x.t, DUM, 0.28); x.add('drum', x.t + x.G * 0.75, TEK, 0.18); x.add('drum', x.t + x.G, TEK, 0.2); roll(x, 'strum', x.t + 1.5 * x.G, [62, 66, 69, 74], 0.05, 0.24); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, held);
    else if (x.sec === 1) x.add('flute', x.t, note, 0.4, Math.max(held || 0, 0.9));
    else { x.add('lead', x.t, note, 0.4, held); x.add('flute', x.t, note, 0.28, Math.max(held || 0, 0.9)); }
  },
  change(x) { this.hum(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); x.add('drum', x.t, TEK, 0.2); },
  answer(x, kind) {
    this.hum(x);
    if (kind === 'stock') return;
    const C = x.C;
    this.n++;
    x.add('drum', x.t, DUM, 0.3); x.add('bass', x.t, C.root, 0.3);
    if (x.sec >= 1) at(x, 0.5, w => roll(x, 'strum', w, C.chord, 0.03, 0.22));
    at(x, 1, w => x.add('drum', w, TEK, 0.2));
    at(x, 1.5, w => { x.add('drum', w, TEK, 0.16); if (x.sec === 2 || x.stage >= 2) x.add('bass', w, C.root + 7, 0.2); });
    if (x.sec === 2 || x.stage >= 3) at(x, 2, w => { x.add('drum', w, DUM, 0.24); roll(x, 'strum', w, C.chord, 0.03, 0.2); });
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.3); x.add('bells', x.t + 0.07, below(tone - 1, D_HIJAZ.concat(D_HIJAZ.map(m => m + 12), D_HIJAZ.map(m => m + 24))), 0.18); x.add('bells', x.t + 0.14, tone, 0.24); },      // a turn on the note
  flip(x, tone) { x.add('orn', x.t, tone, 0.26); },
  invalid(x) { x.add('drum', x.t, DUM, 0.3); x.add('bass', x.t, x.C.root, 0.24, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.0;
    roll(x, 'lead', t, [62, 63, 66, 67, 69, 70, 72, 74], 0.11, j => 0.3 + j * 0.01, 0.6);
    x.add('drum', t, DUM, 0.28); x.add('drum', t + 0.5, TEK, 0.2); x.add('drum', t + 0.75, TEK, 0.22);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.0);
    for (const m of [38, 50]) x.add('drone', home, m, 0.3, 6);
    x.add('drum', home, DUM, 0.38); x.add('bass', home, 50, 0.36, 3);
    roll(x, 'strum', home, [50, 57, 62, 66, 69, 74], 0.03, 0.32, 4);                                 // home is major here
    x.add('flute', home, 78, 0.3, 4); x.add('flute', home, 69, 0.24, 4);
    [74, 75, 78, 79, 81, 82, 81, 78].forEach((m, j) => x.add('bells', home + 0.5 + j * 0.2, m, 0.26 - j * 0.015));
    x.add('drum', home + 1.5, TEK, 0.2); x.add('drum', home + 2.25, DUM, 0.3); roll(x, 'strum', home + 2.25, [62, 66, 69, 74, 78], 0.04, 0.28, 3.5);
  },
  over(x) {
    this.held = []; this.until = 0; this.humSec = -1;
    x.add('drone', x.t + 0.1, 50, 0.26, 6.5);
    const end = fall(x, 'lead', [70, 69, 67, 66, 63], { vel: 0.28, len: 2, gap: 0.42 });
    x.add('bass', end, 51, 0.24, 3); x.add('drum', end + 0.5, TEK, 0.16);
    if (x.sec >= 1) x.add('flute', end + 0.05, 75, 0.16, 2.8);
  },
};

// ============================== Mesa ==============================
// Open country, a long way to the horizon, late in the day. A cedar flute has the tune
// in a five-note scale (A, C, D, E, G) and leaves room after every phrase; a guitar puts
// one low note under it, a hand drum beats like a slow heart, and two low strings hold.
// 1  the flute alone over the drum and the held note
// 2  to C, the light changes: the guitar takes the tune low down, the flute answers each note late and higher
// 3  back to A: the flute an octave up, the guitar under it note for note, the drum's second beat filled in
// Lost: the flute falls to a low E and holds; one heartbeat, and the held note goes on alone.
const A_FIVE = [57, 60, 62, 64, 67];
const MS = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const MC = {
  Am: (a, b) => MS(45, [57, 60, 64], [69, 72, 76], a, b), G: (a, b) => MS(43, [55, 59, 62], [67, 71, 74], a, b),
  C: (a, b) => MS(48, [55, 60, 64], [72, 76, 79], a, b), Em: (a, b) => MS(40, [55, 59, 64], [71, 76, 79], a, b),
  D: (a, b) => MS(50, [57, 62, 64], [69, 74, 76], a, b),
};
export const Mesa = {
  id: 'mesa', bpm: 80, touch: { part: 'bells', vel: 0.12, len: 0.6 }, amb: { level: 2.75, hold: 'drone', notes: 'chord', arp: 'pick', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Mesa', collection: 'Roots', players: 'cedar flute, guitar, hand drum', leadName: 'Cedar flute', leads: ['guitar', 'flute'], leadTrim: { guitar: 1.96 }, leadIcon: 'naflute', loud: 0.2392, gain: 0.4, sectionAt: THIRDS, hall: { room: 0.93, damp: 0.45, wet: 0.36 }, most: 12,
  crown: { part: 'bells', vel: 0.12, top: 88 },
  cast: { level: [0.86, 1.03], keys: [57, 48, 57], chord: [['pick']], rolled: 0.12, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['gtr', -12, 0.8]], top: 88 },
  parts: {
    lead: { voice: 'naflute', len: 2.6, most: 12 }, far: { voice: 'naflute', vel: 0.8, len: 2, pan: 0.3 }, orn: { voice: 'naflute', vel: 0.6, len: 0.3, pan: 0.15 },
    gtr: { voice: 'guitar', vel: 1.6, len: 2.6, pan: -0.15 }, pick: { voice: 'guitar', vel: 1.2, len: 2, pan: -0.25, most: 16 }, bells: { voice: 'guitar', vel: 1.0, len: 1.6, pan: 0.25, most: 24 },
    bass: { ...CPIZZ, vel: 1.7, len: 1.6, pan: -0.05, pulse: true }, drum: { ...hit('framedrum', { level: 1.7 }), len: 2.5, pulse: true }, drone: { ...HOLD, vel: 1.1, len: 7 },
  },
  sections: [
    [MC.Am([76, 72, 69, 72], [69, 67, 64, 69]), MC.G([74, 72, 67, 69], [67, 64, 62, 67]), MC.C([72, 76, 79, 76], [72, 69, 67, 72]), MC.Am([69, 72, 76, 74], [72, 69, 67, 69])],
    [MC.C([76, 79, 84, 79], [76, 74, 72, 76]), MC.D([74, 76, 81, 76], [74, 72, 69, 74]), MC.Em([76, 79, 81, 79], [76, 74, 71, 76]), MC.Am([72, 76, 81, 79], [76, 72, 69, 72])],
    [MC.Am([81, 84, 88, 84], [81, 79, 76, 81]), MC.C([79, 84, 88, 86], [84, 79, 76, 79]), MC.G([79, 83, 86, 83], [79, 74, 71, 74]), MC.Am([76, 81, 84, 81], [79, 76, 72, 69])],
  ],
  state: () => ({ n: 0, held: [], humSec: -1, until: 0 }),
  hum(x) {
    if (this.humSec === x.sec && x.t < this.until - 2.5) return;
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 1.9);
    this.held = (x.sec === 1 ? [48] : [45, 52]).map(m => x.add('drone', x.t, m, 0.26));
    this.humSec = x.sec; this.until = x.t + 7;
  },
  beat(x, vel = 0.3) { x.add('drum', x.t, DUM, vel); x.add('drum', x.t + 0.22, DUM, vel * 0.6); },             // a heart: strong, then weak
  intro(x) { this.hum(x); this.beat(x, 0.26); at(x, 2, w => x.add('pick', w, 45, 0.24)); },
  lead(x, note, held) {
    if (x.sec === 0) x.add('lead', x.t, note, 0.4, held);
    else if (x.sec === 1) { x.add('gtr', x.t, note - 12, 0.44, held); at(x, 1, w => x.add('far', w, below(note + 5, A_FIVE.map(m => m + 12).concat(A_FIVE.map(m => m + 24))), 0.2)); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('gtr', x.t, note - 12, 0.3, held); }
  },
  change(x) { this.hum(x); },
  stock(x) { x.add('bass', x.t, x.C.root, 0.28); },
  answer(x, kind) {
    this.hum(x);
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    this.beat(x, 0.28); x.add('pick', x.t, C.root + 12, 0.24);
    if (x.stage >= 1 || x.sec >= 1) at(x, 1, w => x.add('pick', w, C.chord[1 + n % 2], 0.2));
    if (x.sec === 2 || x.stage >= 3) at(x, 2, w => { x.add('drum', w, TEK, 0.18); x.add('pick', w, C.chord[2 - n % 2] + (x.sec === 2 ? 12 : 0), 0.2); x.add('bass', w, C.root, 0.22); });
    if (x.stage >= 5) at(x, 3, w => x.add('drum', w, TEK, 0.16));
  },
  home(x, tone) { x.add('bells', x.t, tone, 0.3); x.add('bells', x.t, tone + 12 > 88 ? tone - 12 : tone + 12, 0.14); },          // a harmonic over the note
  flip(x, tone) { x.add('orn', x.t, below(tone + 4, A_FIVE.map(m => m + 12).concat(A_FIVE.map(m => m + 24))), 0.2); x.add('orn', x.t + 0.08, tone, 0.24, 0.5); },   // the flute's bark: a quick fall on to the note
  invalid(x) { x.add('drum', x.t, DUM, 0.3); x.add('pick', x.t, 45, 0.22, 0.15); },
  win(x) {
    const t = x.t, home = t + 1.2;
    roll(x, 'lead', t, [64, 67, 69, 72, 76], 0.22, j => 0.3 + j * 0.01, 0.4);
    this.beat(x, 0.28);
    for (const b of this.held) b.dur = Math.min(b.dur, home - b.t + 1.0);
    for (const m of [45, 52, 57]) x.add('drone', home, m, 0.28, 6);
    x.add('drum', home, DUM, 0.36); x.add('drum', home + 0.22, DUM, 0.22); x.add('bass', home, 45, 0.34, 3.5);
    roll(x, 'gtr', home, [45, 52, 57, 61, 64, 69], 0.05, 0.3, 4);                                   // A major: the sun comes through
    x.add('lead', home, 81, 0.36, 4.6); x.add('far', home + 0.8, 85, 0.2, 3.4);
    [69, 73, 76, 81, 76, 73].forEach((m, j) => x.add('bells', home + 0.8 + j * 0.3, m, 0.26 - j * 0.02));
    x.add('drum', home + 2.6, DUM, 0.3); x.add('drum', home + 2.82, DUM, 0.18); roll(x, 'gtr', home + 2.6, [45, 57, 64, 69, 73], 0.07, 0.24, 3.5);
  },
  over(x) {
    for (const b of this.held) b.dur = Math.min(b.dur, x.t - b.t + 7);
    this.held = []; this.until = 0; this.humSec = -1;
    const end = fall(x, 'lead', [72, 69, 67, 64], { vel: 0.28, len: 1.6, gap: 0.55 });
    x.add('lead', end + 0.02, 64, 0.2, 4.2); x.add('drum', end + 0.8, DUM, 0.24); x.add('drum', end + 1.02, DUM, 0.14);
    x.add('pick', end, 40, 0.24, 3.5);
  },
};

// ============================== Island ==============================
// A dock in the afternoon with a steel band set up at the end of it. The steel pan has
// the tune and rolls its long notes, as pan players do; a guitar strums in threes and a
// two (the beat falls on one, the middle of two, and four), a string bass bounces under
// it, and a hand drum keeps the same pattern softly.
// 1  G: the pan over guitar, bass and drum
// 2  to C: a flute takes the tune, and a second pan answers each note with the chord, rolled
// 3  back in G: two pans a third apart, the flute an octave over them, the drum filled in
// Lost: the band winds down. The pan's roll slows on a falling line to E minor and stops.
const G_ISLE = [55, 57, 59, 60, 62, 64, 66];
const IS = (root, chord, high, a, b) => ({ root, chord, high, phrases: [a, b] });
const IC = {
  G: (a, b) => IS(43, [55, 59, 62], [67, 71, 74], a, b), C: (a, b) => IS(48, [55, 60, 64], [72, 76, 79], a, b),
  D: (a, b) => IS(50, [57, 62, 66], [69, 74, 78], a, b), Em: (a, b) => IS(52, [55, 59, 64], [67, 71, 76], a, b),
  Am: (a, b) => IS(45, [57, 60, 64], [69, 72, 76], a, b),
};
export const Island = {
  id: 'island', bpm: 112, touch: { part: 'bells', vel: 0.12, len: 0.4 }, amb: { level: 1.86, hold: null, arp: 'strum', arpNotes: 'chord', arpDown: 0, low: 'bass' }, name: 'Island', collection: 'Roots', players: 'steel pan, guitar, hand drum', leadName: 'Steel pan', leads: ['guitar', 'concertflute'], leadTrim: { concertflute: 1.81 }, leadIcon: 'steelpan', loud: 0.2013, gain: 0.74, sectionAt: THIRDS, hall: { room: 0.8, damp: 0.55, wet: 0.18 }, most: 14,
  crown: { part: 'bells', vel: 0.14, top: 91 },
  cast: { level: [1.16, 1.23], keys: [55, 48, 55], chord: [['strum']], rolled: 0.03, bass: [['bass', -12]], sing: [['lead']], ring: [['bells']], hold: [['flute', 12, 0.8]], top: 91 },
  parts: {
    lead: { voice: 'steelpan', len: 1.4, most: 16 }, pan2: { voice: 'steelpan', vel: 1.1, len: 1, pan: 0.3, most: 18 }, bells: { voice: 'steelpan', vel: 0.7, len: 1.2, pan: 0.25, most: 24 }, orn: { voice: 'steelpan', vel: 0.6, len: 0.5, pan: -0.2 },
    flute: { ...wind('flute', 2.6), pan: 0.15 }, strum: { voice: 'guitar', vel: 0.9, len: 0.8, pan: -0.25, most: 16, pulse: true },
    bass: { ...UPRIGHT, vel: 0.7, len: 0.9, pan: -0.05, pulse: true }, drum: { ...hit('framedrum', { level: 1 }), len: 1.5, pan: 0.1, pulse: true },
  },
  sections: [
    [IC.G([71, 74, 79, 74], [76, 74, 71, 67]), IC.C([72, 76, 79, 76], [79, 76, 72, 76]), IC.D([74, 78, 81, 78], [76, 74, 72, 69]), IC.G([71, 74, 79, 83], [79, 74, 71, 67])],
    [IC.C([76, 79, 84, 79], [81, 79, 76, 72]), IC.Am([76, 81, 84, 81], [79, 76, 72, 69]), IC.D([78, 81, 86, 81], [79, 78, 74, 69]), IC.G([74, 79, 83, 79], [76, 74, 71, 74])],
    [IC.G([79, 83, 86, 83], [84, 83, 79, 74]), IC.Em([79, 83, 88, 83], [86, 83, 79, 76]), IC.C([79, 84, 88, 84], [86, 84, 79, 76]), IC.D([78, 81, 86, 84], [83, 81, 78, 74])],
  ],
  state: () => ({ n: 0 }),
  trem(x, w, m, vel, beats) { const n = Math.max(2, Math.round(beats * 60 / 112 / 0.075)); for (let j = 0; j < n; j++) x.add('lead', w + j * 0.075, m, vel * (j ? 0.62 : 1), 0.4); },   // a long pan note is rolled
  intro(x) { x.add('bass', x.t, 43, 0.3); x.add('drum', x.t, DUM, 0.26); at(x, 1.5, w => { roll(x, 'strum', w, [55, 59, 62, 67], 0.012, 0.22); x.add('drum', w, TEK, 0.18); }); at(x, 3, w => x.add('drum', w, TEK, 0.2)); },
  lead(x, note, held) {
    if (x.sec === 0) { if (held && held > 0.8) this.trem(x, x.t, note, 0.4, 1.5); else x.add('lead', x.t, note, 0.42, held); }
    else if (x.sec === 1) { x.add('flute', x.t, note, 0.4, Math.max(held || 0, 0.6)); at(x, 0.5, w => roll(x, 'pan2', w, x.C.chord.map(m => m + 12), 0.03, 0.18)); }
    else { x.add('lead', x.t, note, 0.4, held); x.add('pan2', x.t, below(note - 2, x.C.chord.concat(x.C.high)), 0.3, held); x.add('flute', x.t, note + 12 > 93 ? note : note + 12, 0.22, Math.max(held || 0, 0.6)); }
  },
  stock(x) { x.add('bass', x.t, x.C.root, 0.3); x.add('drum', x.t, TEK, 0.18); },
  answer(x, kind) {
    if (kind === 'stock') return;
    const C = x.C, n = this.n++;
    x.add('bass', x.t, C.root, 0.32); x.add('drum', x.t, DUM, 0.26);
    at(x, 1.5, w => { roll(x, 'strum', w, C.chord, 0.012, 0.22); x.add('bass', w, C.root + 7, 0.24); x.add('drum', w, TEK, 0.18); });       // three, three, two
    if (x.sec >= 1 || x.stage >= 1) at(x, 3, w => { roll(x, 'strum', w, C.chord, 0.012, 0.2); x.add('drum', w, TEK, 0.2); });
    if (x.sec === 2 || x.stage >= 3) { at(x, 1, w => x.add('drum', w, TEK, 0.14)); at(x, 2.5, w => x.add('drum', w, TEK, 0.14)); at(x, 3.5, w => x.add('strum', w, C.chord[n % 3] + 12, 0.18)); }
  },
  home(x, tone) { const m = tone > 86 ? tone - 12 : tone; for (let j = 0; j < 4; j++) x.add('bells', x.t + j * 0.075, m, 0.28 - j * 0.04); },
  flip(x, tone) { x.add('orn', x.t, tone, 0.24); },
  invalid(x) { x.add('drum', x.t, DUM, 0.3); x.add('bass', x.t, x.C.root, 0.26, 0.12); },
  win(x) {
    const t = x.t, home = t + 1.1;
    roll(x, 'lead', t, [67, 71, 74, 79, 83], 0.16, j => 0.3 + j * 0.01, 0.5);
    x.add('drum', t, DUM, 0.28); x.add('drum', t + 0.4, TEK, 0.2); x.add('drum', t + 0.8, TEK, 0.22);
    x.add('bass', home, 43, 0.38, 2.5); x.add('drum', home, DUM, 0.36); roll(x, 'strum', home, [43, 55, 59, 62, 67], 0.015, 0.3, 2);
    this.trem(x, home, 79, 0.34, 4); x.add('pan2', home, 74, 0.26, 3); x.add('pan2', home, 71, 0.24, 3); x.add('flute', home, 83, 0.24, 3.4);
    [83, 86, 91, 86, 83, 79].forEach((m, j) => x.add('bells', home + 1.2 + j * 0.2, m, 0.24 - j * 0.015));
    x.add('bass', home + 2.4, 43, 0.32, 2.5); x.add('drum', home + 2.4, DUM, 0.3); roll(x, 'strum', home + 2.4, [55, 59, 62, 67, 71], 0.015, 0.26);
  },
  over(x) {
    let when = x.t + 0.25, g = 0.075;
    [76, 76, 76, 74, 74, 74, 71, 71, 71, 67, 67, 64, 64, 64].forEach((m, j) => { x.add('lead', when, m, 0.3 - j * 0.014, 0.4); when += g; g *= 1.1; });
    x.add('bass', when, 40, 0.28, 3); roll(x, 'strum', when + 0.05, [52, 55, 59, 64], 0.08, j => 0.2 - j * 0.02, 2.5); x.add('drum', when, TEK, 0.16);
  },
};
