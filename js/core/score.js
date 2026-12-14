// A Score is several instruments sharing the music the player makes. This file is the
// part that listens to a game and decides which notes sound; it makes no sound itself
// (core/sound.js does, in the app; the tests give it a notebook instead).
//
// What a game reports, and what it becomes:
//   place    a card placed, a tile slid, a square dug: the next note of the tune (lead)
//   stock    the stock turned: the harmony moves to the next chord (bass)
//   home     a card sent home, a pair removed: bells
//   flip     a card turned over: an ornament
//   invalid  a refused move: a short muted low note; the tune stays where it was
//   undo     the tune steps back a note
//   deal     a new game: the opening, and everything starts again
//   win      the ending that resolves        over   a lost game: the tune comes down and rests
// After either, if play goes on (an undo out of a dead end), the music goes on with it.
//
// A Score is written as hooks (intro, lead, change, stock, answer, home, flip, invalid,
// win, over) that call x.add(part, when, pitch, strength, length). Three things are true of
// every Score:
//   - The tune is in phrases of a few notes over a chord. At the end of a phrase, or
//     when the stock turns, the harmony moves on by itself.
//   - Music is in sections; it moves to the next as the game gets further along.
//   - The band keeps time at the player's own pace (x.G, the usual gap between moves).
//     Anything it plays between moves is dropped if the player moves first, and a held
//     note is let go as the next note of the tune begins.
//
// Fast play (0.10.0). Jack: "I don't like it when the sounds get cut off when user clicks
// or taps in quick succession... I want the music to flow." So when moves come faster than
// RUSH apart (a run), nothing is started that cannot finish:
//   - the player's own note still sounds on every move, and overlaps the last
//   - the band holds its between-move figures back until the run ends, then answers once;
//     a figure already under way is finished, never cut
//   - parts that mark the beat (a part with `pulse`) keep the band's own pace: they sit
//     out a move that comes too soon after their last note
//   - the stock turned fast is a quick soft bass figure on one chord; the harmony keeps
//     its own step
//   - cards flying home ring one bell each, climbing
//
// Building (0.10.0). Jack: "I also want the scores to build more as the game progresses."
//   - how far along a game is (x.p) is what the game reports, or failing that how much has
//     been played: a game with nothing yet home still moves through the music
//   - x.stage runs 0 to 5 (two steps to each section); the last stretch is x.crest
//   - the band swells as the game goes on, an instrument's first entries are eased in,
//     each new section is announced with a short lift, and near the end a Score's `crown`
//     doubles the tune
//
// Time and ambience (0.15.0). Jack: "it would be nice to always have some ambience playing,
// even on the main menu" and "the notes tend to hit whenever the user clicks, which may not
// be in rhythm... I want good tempo and rhythm too." He chose (2026-12-07), for a player
// made with { timed: true } (the app's; the tests' notebooks keep the old way unless asked):
//   - every Score has a tempo (`bpm`). A move is heard at once as a quiet touch sound, and
//     its music (the tune note, bells, harmony) lands on the next eighth note. A move just
//     after an eighth note (NEAR) counts as on it, and then the touch sound is not needed.
//   - moves faster than that merge: the tune moves on by each, but one eighth note sounds
//     one tune note, the latest. The tune keeps pace with the player and never queues.
//   - the band's figures between moves (shared.js at()) fall on eighth notes too.
//   - a Score may swing (`swing`: where the eighth note off the beat falls, 0.5 to 0.67) or
//     count three beats to the bar (`beats: 3`, a waltz); see slot() and down().
//   - ambient(): a soft bed in the Score's key plays all the time, a bar at a time, and
//     thickens as the game goes on (held chord, then a low note, then a gentle pulse). With
//     nobody moving the harmony moves on by itself every few bars. Before a game (the
//     launcher) it is the Score at its calmest. It rests under an ending. Its notes are
//     marked `amb`, and the loudspeaker sends them through their own volume (the Ambience
//     slider). A Score can shape it with `amb` (see ambient()).
//
// Endings: a Score writes one ending for a won game (win) and one for a lost game (over);
// four more of each come from scores/endings.js, played by the Score's own instruments
// (its `cast`). They are taken in turn, never the same twice running.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hz = m => 440 * Math.pow(2, (m - 69) / 12);
export const HELD = 3.4;                 // a held note lasts this long if the player does nothing more
const MOVES = new Set(['place', 'home', 'stock']);
const RUSH = 0.42;                       // moves closer together than this are a run
const HOLD = 0.4;                        // in a run, how long the band waits before answering
const SPAN = 150;                        // moves by which a game counts as four fifths played, whatever is home
const ENDINGS = 5;
export const NEAR = 0.035;               // a move this soon after an eighth note is on it
const LATE = 0.03;                       // music this long after a move: the touch sound plays first
const TIMED = new Set(['place', 'home', 'stock', 'flip', 'deal', 'win', 'over']);
const TOUCHED = new Set(['place', 'home', 'stock', 'flip']);
// Played as a musician would (prototype, 2026-12-08). Jack: each tapped note "cuts off the
// preceding note and does not allow it to play out. An actual musical score would not do that."
// The tune's notes follow how their instrument is really played:
//   - an instrument that rings (piano, guitar, harp, bells, kalimba, mandolin...) is never
//     stopped by the next note. It rings out as with the sustain pedal down; when the harmony
//     changes the pedal lifts, and notes outside the new chord die away over PEDAL seconds. A
//     string struck again (the same pitch) damps its last note gently, as a real string does.
//   - an instrument that holds (clarinet, flute, violin, horn, organ, sax, accordion, voice) plays
//     one note at a time, legato: the note stays full until the next one has begun to sound
//     (SPEAK: a recorded note takes a moment to speak), then hands over on an equal-loudness
//     curve in SLUR seconds (plus the part's `linger`); the last note of a run is held and breathes out.
//   - in quick succession each note is a little softer, so a run does not pile up louder
//   - the touch sound sounds once to an eighth note, not once to a tap
// A part can say which it is with `ring: true | false`.
const SPEAK = 0.1, SLUR = 0.3, PEDAL = 0.9, RING_MOST = 6, DENSE = 0.5;
const HOLDS_REC = new Set(['cellos', 'clarinet', 'fiddle', 'flute', 'harmontrumpet', 'horn', 'organ', 'pedal', 'recorder', 'sax', 'violas', 'violins', 'strings', 'low strings', 'choir', 'choir ah', 'chiaki', 'chiakiwin', 'choiralto', 'choiraltoah', 'choirbass', 'choirbassah', 'choirsop', 'choirsopah', 'choirtenor', 'choirtenorah']);
const HOLDS_CODE = new Set(['synthLead', 'synthPad', 'chipPad', 'accordion', 'naflute', 'shakuhachi', 'flute']);
export const headNote = v => (Array.isArray(v) ? headNote(v[0]) : v);
export const holds = P => (P.ring != null ? !P.ring : P.voice === 'rec' ? HOLDS_REC.has(P.opt && P.opt.bank) : HOLDS_CODE.has(P.voice));
export const BPM = 108;                  // a Score's tempo, unless it names its own
// The quiet sound of a touch: a short soft note of the chord, high up, on one of the Score's
// own instruments (Jack, 2026-12-07: a knock shared by every Score "sounds mismatched").
// A Score names it with `touch`: { part, vel, len }; otherwise its ornament part, or its
// bells. The built-in knock is only for a Score with neither.
const TOUCH = { voice: 'touch', vel: 1, len: 0.3 };

// Which ending comes next for a Score: all five in a shuffled order, then again, never
// the same twice running.
const turns = new Map();
function nextEnding(key, rnd) {
  let q = turns.get(key);
  if (!q || !q.list.length) {
    const list = [0, 1, 2, 3, 4];
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    if (q && list[list.length - 1] === q.last) list.unshift(list.pop());
    q = { list, last: q ? q.last : -1 };
    turns.set(key, q);
  }
  return (q.last = q.list.pop());
}


// ---- helpers for writing Scores ----
export const roll = (x, part, t, list, step, vel, dur) => list.map((m, j) => x.add(part, t + j * step, m, typeof vel === 'function' ? vel(j) : vel, dur));
// The nearest note below `m` that belongs to a chord or scale (given as any of its notes).
export const below = (m, members) => { const pcs = new Set(members.map(v => ((v % 12) + 12) % 12)); let v = m - 1; while (!pcs.has(((v % 12) + 12) % 12)) v--; return v; };
export const still = () => ({ notes: [], chord: null, until: 0, at: -9 });
// Long soft chords: started by a move when none is sounding or the chord has changed; the old chord lets go.
export function pad(x, state, part, list, vel, len = 7) {
  if (state.chord === x.C && x.t < state.until - 2.5) return;
  if (state.notes.length && x.t - state.at < 1.3) return;          // chords changing fast: the last one is held over, not restarted
  for (const b of state.notes) b.dur = Math.min(b.dur, x.t - b.t + 1.7);
  state.notes = list.map(m => x.add(part, x.t, m, vel, len));
  state.chord = x.C; state.until = x.t + len; state.at = x.t;
}
export const THIRDS = (homes, p) => (p >= 2 / 3 ? 2 : p >= 1 / 3 ? 1 : 0);

export class ScorePlayer {
  // out: { now() -> seconds, start(note), release(note, at, fade), cancel(note) }
  // endings: the shared endings (scores/endings.js), if the Score has a cast for them
  constructor(S, out, { endings = null, rnd = Math.random, timed = false } = {}) {
    this.S = S; this.out = out; this.endings = endings; this.rnd = rnd; this.timed = timed; this.smooth = timed && S.smooth !== false && !globalThis.ARCADE_ROUGH;
    this.E = 30 / (S.bpm || BPM);                // an eighth note, in seconds
    this.swing = S.swing || 0.5;                 // where the eighth note off the beat falls (see slot())
    this.per = 2 * (S.beats || 4);               // eighth notes to the bar: eight, or six for a waltz (`beats: 3`)
    this.zero = out.now();                       // where the eighth notes are counted from
    this.bar = null; this.bars = 0; this.hushUntil = -9;
    this.reset();
  }
  // Where the k-th eighth note falls. In a Score that swings, the eighth note off the beat
  // comes late: `swing` is how far through the beat it falls (a half is even time, two
  // thirds a triplet's swing).
  slot(k) { const b = Math.floor(k / 2); return this.zero + b * 2 * this.E + (k - 2 * b ? 2 * this.E * this.swing : 0); }
  // The eighth notes around t: the beat before it, the one off the beat, and the next beat.
  around(t) { const b = Math.floor((t - this.zero) / (2 * this.E) + 1e-9); return [this.slot(2 * b), this.slot(2 * b + 1), this.slot(2 * b + 2)]; }
  // The first eighth note at or after t (or t itself, if it is only just past one).
  snap(t) { return Math.max(t, this.around(t).find(g => g >= t - NEAR - 1e-9)); }
  // The nearest eighth note to t.
  near(t) { return this.around(t).reduce((a, g) => (Math.abs(g - t) < Math.abs(a - t) - 1e-9 ? g : a)); }
  // The first bar line at or after t.
  down(t) { const len = this.per * this.E; return this.zero + Math.ceil((t - this.zero) / len - 1e-9) * len; }

  reset() {
    Object.assign(this, { sec: 0, c: 0, k: 0, homes: 0, moves: 0, G: 0.9, last: null, p: null, ended: false, closing: false, rush: false, run: 0, trem: 0, ev: 0,
      lastPulse: -9, lastTurn: -9, pulseEv: -1, skipEv: -1, said: [], mine: [], pending: [], held: [], pedal: [], ringing: [], visits: new Map(), sounding: new Map(), seen: new Map(),
      ambChord: null, ambUntil: -9, ambNotes: [], arpI: 0, ambTurn: null, flowing: 0 });
    // What a Score remembers while it plays (its pads, where its bass has got to) is kept
    // here, one copy for each player, so two players of the same Score never share it.
    this.me = Object.create(this.S);
    if (this.S.state) Object.assign(this.me, this.S.state());
  }

  onBar() { return this.S.onBar != null && this.sec >= this.S.onBar; }
  progress(p) { if (p >= 0 && p <= 1) this.p = p; }
  // When the bells last began a note, at or before t (a time long ago if they have not).
  lastBell(t) { let at = -99; for (const n of this.sounding.get('bells') || []) if (!n.gone && n.t <= t + 0.01 && n.t > at) at = n.t; return at; }
  // How far along the game is, 0 to 1: what the game reports, or how much has been played.
  get far() { return Math.max(this.p == null ? this.homes / 52 : this.p, Math.min(0.8, this.moves / SPAN)); }
  get stage() { return Math.min(5, Math.floor(this.far * 6)); }
  get chord() { return this.S.sections[this.sec][this.c]; }
  phrase() { const all = this.chord.phrases; return all[((this.visits.get(this.chord) || 0) + Math.floor(this.k / all[0].length)) % all.length]; }
  // A phrase's entry is one note, or a figure: a few notes played for one move, written
  // [note, [note, eighths after the move, length in eighths], ...]. The tune note is its first.
  figure(j) { const ph = this.phrase(); return ph[((j % ph.length) + ph.length) % ph.length]; }
  tune(j) { return headNote(this.figure(j)); }
  // On to the next chord, or the next section. Returns true if a new section has begun.
  // The harmony has changed: the pedal lifts, and ringing tune notes outside the new chord die away.
  lift(t) {
    if (!this.smooth || !this.pedal.length) return;
    const C = this.chord, pcs = new Set();
    for (const v of Object.values(C)) if (Array.isArray(v) && typeof v[0] === 'number') for (const m of v) pcs.add(((m % 12) + 12) % 12);
    if (typeof C.root === 'number') pcs.add(((C.root % 12) + 12) % 12);
    const pc = f => ((Math.round(12 * Math.log2(f / 440) + 69) % 12) + 12) % 12;
    this.pedal = this.pedal.filter(n => !n.gone && n.t + n.len > t);
    for (const n of this.pedal) if (n.f && n.t < t && !pcs.has(pc(n.f))) { this.out.release(n, Math.max(t, n.t) + PEDAL, PEDAL); n.lifted = true; }
    this.pedal = this.pedal.filter(n => !n.lifted);
  }
  turn(hold = false) {
    const S = this.S, want = Math.min(S.sections.length - 1, S.sectionAt ? S.sectionAt(this.homes, this.far) : 0), moved = want > this.sec && !hold;
    if (moved) { this.sec = want; this.c = 0; } else this.c = (this.c + 1) % S.sections[this.sec].length;
    this.visits.set(this.chord, (this.visits.get(this.chord) || 0) + 1); this.k = 0;
    this.lift(this.out.now());
    return moved;
  }

  // How strongly a part plays just now: the band swells as the game goes on, and an
  // instrument's first three entries in a game are eased in.
  swell(part, P, when) {
    if (this.amb) return 0.85 + 0.25 * (this.ended ? 0 : this.far);
    if (this.touching || part === 'touch') return 1;
    if (this.closing || this.kind === 'deal') { if (!this.seen.has(part)) this.seen.set(part, { n: 3, at: when }); return 1; }
    const lead = part === 'lead', far = this.far;
    let s = this.seen.get(part);
    if (!s) this.seen.set(part, s = { n: 0, at: when }); else if (when - s.at > 0.3) { s.n++; s.at = when; }
    return (lead ? 0.9 + 0.15 * far : 0.7 + 0.42 * far) * (lead ? 1 : [0.62, 0.8, 0.93][s.n] ?? 1);
  }

  add(now, t, part, when, pitch, vel = 0.4, dur) {
    const S = this.S, P = S.parts[part] || (part === 'touch' ? TOUCH : undefined), out = this.out, soft = this.answering && when > t + 0.05;
    // A part that marks the beat sits out a move that comes too soon after its last note.
    if (P.pulse && this.answering && !soft) {
      if (this.pulseEv !== this.ev) { this.pulseEv = this.ev; if (t - this.lastPulse < 0.62 * this.G) this.skipEv = this.ev; else this.lastPulse = t; }
      if (this.skipEv === this.ev) return { part, t: when, len: 0, vel: 0, dur: 0, gone: true, silent: true };
    }
    const beat = soft && !!P.pulse && when >= t + 0.9 * this.G;      // the band's own next beat, where the player's next move is expected
    if (soft && this.rush) when += HOLD;                 // in a run the band waits: its figure is played whole, later, or not at all
    // A pitch is a note number, or { hz } for a pitch outside the scale, or { which } for
    // the n-th recording of a drum, which has no pitch to change.
    const drum = typeof pitch === 'object' && pitch.which != null;
    const note = { part, t: when, f: drum ? 0 : typeof pitch === 'object' ? pitch.hz : (S.hz || hz)(pitch + (P.shift || 0)), vel: vel * (P.vel ?? 1) * this.swell(part, P, when), pan: this.panNext ?? P.pan ?? 0, voice: P.voice, opt: P.opt,
      len: dur ?? P.len ?? 2, soft, ev: this.ev, pulse: !!P.pulse, beat };
    if (P.hall != null) note.hall = P.hall;
    if (this.amb) note.amb = true;
    if (drum) note.which = pitch.which;
    // a sung note slurred from the last: it slides in from `glide` semitones away and starts `from` seconds into its recording (past the singers' attack)
    if (typeof pitch === 'object' && pitch.glide != null) { note.glide = pitch.glide; note.from = pitch.from || 0; }
    Object.defineProperty(note, 'dur', { get: () => note.len, set: v => { if (v < note.len) { note.len = v; out.release(note, note.t + v); } } });
    // A part can be one thing struck again and again (a gong, a deep bar): a new stroke
    // damps the last (solo). And no part may pile up more than a few notes at once.
    const alive = (this.sounding.get(part) || []).filter(n => !n.gone && n.t + n.len > when);
    if (P.solo) for (const n of alive.splice(0)) out.release(n, Math.max(when, n.t) + (P.fade ?? 0.3));
    if (this.leading && this.smooth) {
      const recent = alive.filter(n => n.t > when - DENSE && n.t <= when).length;
      if (recent) note.vel *= Math.max(0.7, 1 / Math.sqrt(1 + 0.35 * recent));
      if (!holds(P)) for (let i = alive.length - 1; i >= 0; i--) { const n = alive[i]; if (n.f && Math.abs(n.f / note.f - 1) < 0.01 && n.t < when) { out.release(n, Math.max(when, n.t) + 0.3, 0.3); alive.splice(i, 1); } }
    }
    const most = this.leading && this.smooth && !holds(P) ? Math.max(RING_MOST, P.most ?? S.most ?? 6) : (P.most ?? S.most ?? 6);
    while (alive.length >= most) { const n = alive.shift(); out.release(n, Math.max(when, n.t) + (this.smooth ? 0.8 : 0.35), this.smooth ? 0.8 : 0.3); }
    alive.push(note); this.sounding.set(part, alive);
    if (P.fade) note.fade = P.fade;
    out.start(note);
    if (when > now + 0.02) this.pending.push(note);
    if (this.leading && note.len >= HELD && (!this.smooth || holds(P))) this.held.push(note);
    if (this.leading && this.smooth && !holds(P)) this.pedal.push(note);
    this.ringing.push(note);
    return note;
  }

  // The ambience, scheduled a bar at a time up to `until` (seconds on the audio clock).
  // `rest`: the player has been inactive long enough (Jack, 2026-12-07: in a game it should
  // fade when the player is inactive, "perhaps 10-15 seconds"; core/sound.js decides how
  // long): what is sounding fades over a few seconds and nothing more is scheduled until
  // `rest` is false again.
  // A Score may shape it with `amb`: { level (all of it louder or softer), hold, notes, holdVel, bars, low, lowVel, arp, arpNotes,
  // arpDown, arpVel }: the part that holds the chord and which of the chord's notes, the part
  // for the low note, and the part and notes of the pulse. null for a part leaves it out.
  ambient(until, { rest = false } = {}) {
    const now = this.out.now(), len = this.per * this.E;
    if (this.bar == null || this.bar < now) this.bar = this.zero + Math.ceil((now - this.zero) / len) * len;
    if (rest) {
      if (!this.dozing) { this.dozing = true; for (const n of this.ambNotes) if (!n.gone && n.t + n.len > now) { if (n.t > now) { n.gone = true; this.out.cancel(n); } else this.out.release(n, now + 4, 4); } this.ambChord = null; this.ambNotes = []; }
      this.bar = null; return;
    }
    this.dozing = false;
    while (this.bar < until) { const t0 = this.bar; this.bar += len; if (t0 >= this.hushUntil) this.ambBar(now, t0, len); }
  }

  ambBar(now, t0, len) {
    const S = this.S, A = S.amb || {}, E = this.E, n = this.bars++, s = this.ended ? 0 : this.stage;
    const has = p => (p && S.parts[p] ? p : null), pick = (key, list) => (key in A ? has(A[key]) : list.map(has).find(Boolean) || null);
    // With nobody moving, the harmony moves on by itself every four bars.
    // (`idle` counts touches of the pond as playing too, `stir()`, Jack 2026-12-09: a player
    // making music on the water keeps the song going; only no touch at all lets it rest)
    const played = Math.max(this.last ?? -Infinity, this.stirred ?? -Infinity);
    const since = Math.max(this.lastTurn, this.last ?? -99, this.ambTurn ?? -99), idle = t0 - (played > -Infinity ? played : t0);
    // A Score whose harmony follows the bar from a section on (`onBar`): a chord to each bar,
    // whatever the player does, until nobody has moved for `drop` seconds (a song the player
    // plays along with, its words in time).
    let fresh = false, moved = false;
    if (this.onBar()) {
      // (`barsPer`: how many bars each chord lasts, section by section)
      const per = (S.barsPer || [])[this.sec] || 1;
      if (this.ambTurn == null) { this.ambTurn = t0; fresh = true; }
      // (a Score may wait for the player, `waits()`: nothing played since the chord came (a move,
      // or a touch of the pond), and the band stays on it, in time)
      else if (!this.ended && idle < (S.drop ?? 60) && t0 - this.ambTurn >= (per - 0.1) * len && !(this.me.waits?.() && played < this.ambTurn - 0.01)) { const was = this.sec; moved = this.turn(this.c < S.sections[this.sec].length - 1);   // (a new section waits for the end of the chords' round: a song's form)
        this.ambTurn = t0; fresh = true; if (moved && was === this.sec) moved = false; }
    }
    else if (t0 - since >= 4 * len - 0.01 && t0 - (this.last ?? -99) >= 2 * len) { this.turn(); this.ambTurn = t0; }
    const C = this.chord;
    this.amb = true;
    try {
      const add = (part, when, m, vel, dur) => { const note = this.add(now, t0, part, when, m, vel * (A.level ?? 1), dur); if (!note.silent) this.ambNotes.push(note); return note; };
      this.ambNotes = this.ambNotes.filter(m => !m.gone && m.t + m.len > now);
      // the held chord, unless the Score's own is sounding
      const hold = pick('hold', ['bed', 'pad', 'drone']), chord = C[A.notes || 'bed'] || C.bed || C.arp || C.strum;
      if (hold && chord) {
        const own = (this.sounding.get(hold) || []).some(m => !m.gone && !m.amb && m.t <= t0 && m.t + m.len > t0 + 1);
        const mine = this.ambNotes.filter(m => m.part === hold);
        if (own) { for (const m of mine) if (m.t + m.len > t0 + 1.5) this.out.release(m, t0 + 1.5, 1.5); this.ambChord = null; }
        else if (this.ambChord !== C || t0 >= this.ambUntil - 0.5 * len) {
          for (const m of mine) if (m.t + m.len > t0 + 1.2) this.out.release(m, t0 + 1.2, 1.2);
          // (`bars`: how many bars the held chord lasts before it is played again; fewer for an
          // instrument whose recorded notes are shorter than four bars, so the bed never runs out)
          const many = [2, 2, 3, 3, 4, 4][s], bars = A.bars ?? 4;
          chord.slice(0, many).forEach(m => add(hold, t0, m, (A.holdVel ?? 0.2) * (1 + 0.04 * s), bars * len + 1.5));
          this.ambChord = C; this.ambUntil = t0 + bars * len;
        }
      }
      // a low note on the first beat: every other bar, then every bar
      const low = pick('low', ['low', 'bass']);
      if (low && s >= 1 && (s >= 3 || n % 2 === 0)) add(low, t0, C.root, A.lowVel ?? 0.16, 2 * len);
      // a gentle pulse in the chord's notes, on the beats (eighth notes near the end)
      const arp = pick('arp', ['comb', 'arp', 'bells']);
      if (arp) {
        const slots = this.per === 6      // three beats to the bar: the second and third beats, then all three, then the eighth notes between
          ? (hold ? [[], [], [2, 4], [2, 4], [0, 2, 4], [0, 2, 4, 3, 5]][s] : [[0], [0], [0, 2, 4], [0, 2, 4], [0, 2, 4, 3, 5], [0, 2, 4, 3, 5]][s])
          : hold ? [[], [], [2, 6], [2, 6], [0, 2, 4, 6], [0, 2, 4, 6, 3, 7]][s] : [[0, 4], [0, 4], [0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 4, 6, 3, 7], [0, 2, 4, 6, 3, 7]][s];
        const tones = C[A.arpNotes || ''] || C.comb || C.arp || C.high, down = A.arpDown ?? (tones === C.high ? 12 : 0);
        for (const k of slots) add(arp, t0 + (k - k % 2) * E + (k % 2 ? 2 * E * this.swing : 0), tones[this.arpI++ % tones.length] - down, (A.arpVel ?? 0.12) * (k % 2 ? 0.7 : 1));
      }
      // A Score with a beat of its own (`groove`): its groove for this bar, which keeps going between moves.
      if (S.groove) this.me.groove({ add, t0, len, E, s, n, C, c: this.c, sec: this.sec, far: this.far, swing: this.swing, flow: this.flowing || 0, idle, ended: this.ended, fresh, moved });
    } finally { this.amb = false; }
  }

  // The player is playing without a move of the game (Klondike's pond): the song keeps
  // going as it would after a move, but nothing of a move is played or dropped.
  stir(t = this.out.now()) { this.stirred = t; }
  // A game in motion (Powder, 2026-12-13): how fast the player is going, 0 to 1, reported a few
  // times a second while the run goes on. It counts as playing, as stir() does, so a long run
  // without a turn never lets the music rest; a Score hears it as `flow` in its groove and as
  // this.flow in its hooks (its band can pick up as the rider does).
  flow(f, t = this.out.now()) { this.flowing = this.me.flow = clamp(+f || 0, 0, 1); this.stirred = t; }

  event(kind, o = {}) {
    const S = this.S, out = this.out, now = out.now(), move = MOVES.has(kind);
    let t = now + (o.delay || 0);
    const raw = t;                       // when the player moved (or the game asked)
    this.lastAct = raw;
    // An ending (won or lost) is not left playing over what comes next, and is not cut
    // either: what is about to sound still sounds, the rest fades over a second or two,
    // and a new game waits a breath before it begins.
    if (kind === 'deal' || (this.ended && (move || kind === 'undo'))) {
      const ended = this.ended;
      for (const n of this.pending) if (!n.gone && n.t > t + (ended ? 0.5 : 0)) { n.gone = true; out.cancel(n); }
      for (const n of this.ringing) if (!n.gone) out.release(n, Math.max(n.t + 0.4, t + (ended ? 1.9 : 1.5)), 1.1);
      this.ended = false;
      if (ended && kind === 'deal') t += 0.6;
    }
    // On the beat: the music of a move waits for the next eighth note. A move that comes
    // while the last one's tune note is still waiting takes its place (merges).
    if (this.timed && TIMED.has(kind)) t = this.snap(t);
    if (kind === 'deal') this.reset();
    this.ringing = this.ringing.filter(n => n.t + n.len > t);
    this.kind = kind; this.ev++;
    if (move) {
      const gap = this.last == null ? 9 : raw - this.last;
      this.rush = gap < RUSH;
      if (!this.rush) this.run = 0;
      // What the band was going to play between moves is dropped: the player has moved.
      // Only what has not begun is dropped, and not the rest of a figure already under way
      // (a roll, a strum): cutting either would be heard.
      for (const n of this.pending) if (n.soft && !n.gone && n.t > raw - 0.01) {
        const under = n.t - raw < 0.2 && this.ringing.some(m => m !== n && m.ev === n.ev && m.part === n.part && m.soft && !m.gone && m.t <= raw && raw - m.t < 0.2);
        if (!under) { n.gone = true; out.cancel(n); }
      }
      // A beat the band has played by itself counts as the beat: the player's move just
      // after it does not strike it again.
      for (const n of this.ringing) if (n.beat && !n.gone && n.t <= t - 0.01 && n.t > this.lastPulse) this.lastPulse = n.t;
      if (gap > 0.3 && gap < 1.7) this.G = 0.6 * this.G + 0.4 * clamp(gap, 0.6, 1.1);
      this.last = raw; this.moves++;
    }
    // Merging: the last move's tune note, if it has not sounded yet, gives way to this one's.
    if (kind === 'place') for (const n of this.pending) if (n.tune && !n.gone && n.t > raw + 0.005) { n.gone = true; out.cancel(n); }
    this.pending = this.pending.filter(n => n.t > raw && !n.gone);
    if (kind === 'place' || kind === 'undo' || kind === 'win' || kind === 'over') {
      // (a part may ask to linger a little into the next note, as an organist's fingers do)
      if (this.smooth) for (const n of this.held) { const from = Math.max(t + SPEAK, n.t), end = from + SLUR + (S.parts[n.part].linger || 0); out.release(n, end, end - from, true); }
      else for (const n of this.held) out.release(n, Math.max(t + 0.15 + (S.parts[n.part].linger || 0), n.t + 0.6), 0.3);
      this.held = [];
    }
    const self = this, me = this.me;
    const x = { t, o, G: this.G, moves: this.moves, homes: this.homes, p: this.far, stage: this.stage, crest: this.far >= 0.85, rush: this.rush, wrapped: false,
      add: (part, when, pitch, vel, dur) => self.add(now, t, part, when, pitch, vel, dur), room: () => true,
      // what the band had already lined up for these parts and not yet begun, dropped (Slalom's fall: the pulse sits out at once)
      hush: (parts, from = t) => { for (const n of self.ambNotes) if (!n.gone && n.t > from && parts.includes(n.part)) { n.gone = true; self.out.cancel(n); } },
      // the band steps back for a moment under what the player plays (its own beat keeps going)
      duck: (depth, hold, at = t) => self.out.duck?.(at, depth, hold),
      // a moment between this move and the next, on an eighth note when the player is timed
      grid: self.timed ? w => Math.max(t + self.E, self.near(w)) : null,
      // the next bar line after this move (a waltz's low note falls there), and the length of an eighth note
      down: self.timed ? () => self.down(t + 0.5 * self.E) : null, E: self.E, per: self.per,
      get C() { return self.chord; }, get c() { return self.c; }, get sec() { return self.sec; } };
    // Where on the screen the move was (o.pan, -1 left to 1 right): a Score with `spread` sounds its notes from there, a little.
    this.panNext = typeof o.pan === 'number' && S.spread ? Math.max(-1, Math.min(1, o.pan)) * S.spread : undefined;
    const answer = (...a) => { if (S.answer) { this.answering = true; try { me.answer(x, ...a); } finally { this.answering = false; } } };
    // A new section is announced: a short lift on the bells, up the new chord.
    const arrive = moved => { if (!moved) return; if (S.arrive) me.arrive(x); else if (S.parts.bells && x.C.high) { const h = x.C.high; [h[0] - 12, h[1] - 12, h[2] - 12, h[0]].forEach((m, j) => x.add('bells', t + 0.05 + j * 0.08, m, 0.2 + j * 0.02)); } };
    // Heard at once: the touch, when the music of the move is still to come.
    // (A pencil note in Sudoku is only this quiet touch, unless the Score plays pencil notes itself: `pencil`.)
    const penned = !!o.pencil && !!S.pencil;
    if (this.timed && TOUCHED.has(kind) && o.tapped !== false && !penned && t - raw > LATE && !this.ended && !(this.smooth && raw - (this.lastTouch ?? -9) < 0.9 * this.E)) {
      this.lastTouch = raw;        // (not for what the game does by itself: water flowing, cards flying home)
      const C = this.chord, top = (C.high || [C.root + 24])[0];
      let m = top; while (m < 79) m += 12; while (m > 91) m -= 12;
      const T = S.touch || {}, part = T.part || ['orn', 'bells'].find(p => S.parts[p]) || 'touch';
      this.touching = true;
      try { const n = this.add(now, raw, part, raw, m, T.vel ?? (part === 'touch' ? 0.5 : 0.16), T.len ?? (part === 'touch' ? undefined : 0.4)); n.touch = true; } finally { this.touching = false; }
    }
    if (kind === 'deal') { this.kind = 'deal'; this.hushUntil = t + 8 * this.E; me.intro(x); }
    else if (kind === 'place') {
      const mark = this.ringing.length;
      if (this.k >= this.chord.phrases[0].length && this.onBar()) this.k = 0;
      if (this.k >= this.chord.phrases[0].length) { const moved = this.turn(); this.lastTurn = t; me.change?.(x, 'phrase'); arrive(moved); }
      const fig = this.figure(this.k), note = this.tune(this.k++);
      this.said.push(note); if (this.said.length > 4) this.said.shift();
      this.leading = true;
      let sung = note;
      try { if (S.lead) { const r = me.lead(x, note, HELD, Array.isArray(fig) ? fig : [fig]); if (typeof r === 'number') sung = r; } else x.add('lead', t, note, 0.42); } finally { this.leading = false; }
      // Near the end the tune is crowned: doubled an octave up, softly, on the Score's choice of instrument.
      // (A Score whose lead plays a note of its own, a Sudoku digit, returns it, and that is what is doubled.)
      if (x.crest && S.crown) { const c = S.crown, m = sung + 12 > (c.top ?? 96) ? sung : sung + 12; x.add(c.part, t + 0.03, m, c.vel ?? 0.16, c.len); }
      // A game may ask for one bell over the tune (o.ring, a step: the higher the step, the
      // higher and a little stronger the bell): a run in Golf climbing, a larger tile in 2048.
      // Bells that ring long (a part with `rest`, in seconds: Cathedral's tubular bells) are
      // given room: no such bell within that long of the part's last note.
      if (o.ring != null && S.parts.bells && t - this.lastBell(t) >= (S.parts.bells.rest || 0)) {
        const h = x.C.high, i = Math.max(0, Math.round(o.ring));
        let m = h[i % h.length] - 12 + 12 * Math.floor(i / h.length);
        while (m > 96) m -= 12;
        x.add('bells', t + 0.05, m, Math.min(0.32, 0.16 + 0.02 * i));
        if (o.keep) this.mine.push(m);
      } else if (o.keep) this.mine.push(note);
      for (const n of this.ringing.slice(mark)) n.tune = true;
      answer('place', note);
    } else if (kind === 'stock') {
      if (t - this.lastTurn < 0.62 * this.G || this.onBar()) {
        // The stock turned fast: a quick soft figure on the bass, on the chord as it stands.
        x.add('bass', t, x.C.root + [7, 12, 7, 0][this.trem++ % 4], 0.2, Math.min(S.parts.bass.len ?? 2, 0.9));
      } else {
        this.trem = 0;
        const moved = this.turn(); this.lastTurn = t; x.wrapped = this.c === 0;
        me.change?.(x, 'stock'); arrive(moved);
        x.add('bass', t, x.C.root, 0.36);
        me.stock?.(x);
        answer('stock');
      }
    } else if (kind === 'home') {
      this.homes++; x.homes = this.homes;
      const high = x.C.high, rank = o.rank || this.homes;
      if (o.replay && this.mine.length && (S.parts.bells || S.parts.lead)) {
        // What the player played, played back (Chimes, a wall cleared): the notes they asked
        // to keep (o.keep on a move), in order, quickly on the bells, from the next eighth note.
        // The last 24 at most, so a long wall is a phrase, not a list.
        const part = S.parts.bells ? 'bells' : 'lead', notes = this.mine.slice(-24), at = x.grid ? x.grid(t) : t + 0.1, gap = Math.max(0.09, (this.E || 0.3) / 2);
        notes.forEach((m, i) => { let p = m; while (p > 96) p -= 12; while (p < 60) p += 12; x.add(part, at + i * gap, p, Math.min(0.3, 0.18 + 0.004 * i)); });
        this.mine = [];
      } else if (o.peal > 1 && S.peal) {
        // A Score may write its own peal (Mines' own Score: an area opening rolls across it).
        me.peal(x, Math.min(8, Math.round(o.peal)));
      } else if (o.peal > 1 && S.parts.bells) {
        // Many things at once (a wide area opening in Mines): that many bells, climbing.
        // (long-ringing bells, a part with `rest`: half as many, twice as far apart)
        const slow = !!S.parts.bells.rest;
        for (let i = 0, n = Math.min(8, Math.round(o.peal)), k = slow ? Math.max(2, Math.ceil(n / 2)) : n; i < k; i++) {
          const m = high[i % high.length];
          x.add('bells', t + i * (slow ? 0.18 : 0.08), Math.floor(i / high.length) % 2 && m + 12 <= 96 ? m + 12 : m, Math.min(0.32, 0.2 + 0.015 * i));
        }
      } else if (this.rush && S.parts.bells) {
        // Cards flying home: one bell each, climbing through the chord and its octave.
        // (long-ringing bells, a part with `rest`: every other card)
        const i = this.run++, m = high[i % high.length];
        if (!(S.parts.bells.rest && i % 2)) x.add('bells', t, Math.floor(i / high.length) % 2 && m + 12 <= 96 ? m + 12 : m, 0.3);
      } else {
        const tone = high[((rank - 1) % high.length + high.length) % high.length];
        me.home(x, tone, rank);
        answer('home', tone);
      }
    } else if (kind === 'flip') { if (!o.pencil || penned) me.flip(x, x.C.high[0]); }
    else if (kind === 'invalid') me.invalid(x);
    else if (kind === 'undo') {
      this.k = Math.max(0, this.k - 1); this.said.pop();
      // A Score may say what taking a move back sounds like (Sudoku's own: the digit taken out, damped).
      if (S.undo) me.undo(x); else { x.add('lead', t, this.tune(this.k + 1), 0.15, 0.5); x.add('lead', t + 0.09, this.tune(this.k), 0.24); }
    }
    else if (kind === 'win' || kind === 'over') {
      // An ending. If play goes on after it (an undo), so does the music.
      const which = o.ending ?? nextEnding(S.id + kind, this.rnd), shared = which > 0 && this.endings && S.cast ? this.endings[kind][which - 1] : null;
      this.closing = true; x.ending = shared ? which : 0; x.said = this.said.slice();
      try {
        if (kind === 'over' || shared) {
          // What is sounding dies away under the ending (the Score's own win lets its chords go itself).
          for (const n of this.ringing) if (!n.gone && (kind === 'over' || n.len >= 2.5)) out.release(n, Math.max(t + 1.4, n.t + 0.3), 0.9);
          for (const n of this.pending) if (!n.gone && n.t > t) { n.gone = true; out.cancel(n); }
        }
        if (shared) {
          // The shared endings are written once for every band: `level` brings them, on this
          // band's instruments, to the loudness of the ending the Score wrote for itself.
          const level = (S.cast.level || [1, 1])[kind === 'win' ? 0 : 1], add = x.add;
          x.add = (part, when, pitch, vel, dur) => add(part, when, pitch, vel * level, dur);
          shared(x, S.cast, kind === 'win' ? S.sections.length - 1 : this.sec);
        }
        else if (kind === 'win') me.win(x);
        else if (S.over) me.over(x); else x.add('bass', t, x.C.root, 0.3);
      } finally { this.closing = false; }
      this.ended = true; this.hushUntil = t + 7;
    }
    this.panNext = undefined;
  }
}
