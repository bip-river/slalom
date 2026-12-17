// The music: recorded Scores, a set of tracks for each place in the game (core/musicsets.js).
// It replaced the code-made Scores (Jack, 2026-12-14: "We will retire all other music in the
// app"). Snow Pop first; Alpine Jet Set will join and become the default.
//
// How it plays (Jack's picks, 2026-12-15, all my reads):
//   - one track at a time: the Lodge as the app opens, then each run its own track, changing
//     only when the course changes. Menus, Settings, guides, stats and the trail map only turn
//     the track down (Jack, 2026-12-15).
//   - a track's intro plays once, the first time it starts; after that it loops with no gap. A
//     track left and come back to carries on where it was, so a run's track never starts over
//     on Retry, and coming back from the menu doesn't replay its intro either.
//   - how loud: full while you ski or count in; quieter on a start card; turned down while a run
//     is paused, under the ••• menu and on the finish card.
//   - the speed: slow or down in the snow, the run's track goes gently muffled, and opens up
//     again as you pick up speed (a recording can't follow the skier any other way).
//   - a medal: no music of its own. The track just keeps going (Jack, 2026-12-15).
//   - the count-in lands on the track's beats (`beat`), gliding tempo and all.
//   - three minutes with no touch and nothing moving, and it fades out, to spare the battery;
//     a touch brings it back.
//
// Smooth and flowing (Jack's picks, 2026-12-17, page "Slalom music: fades and tempo changes"):
//   - every change of loudness is a fade "even to the ear" (smooth in loudness, eased at both
//     ends), its length set by the moment (FADES): long where nothing waits on you (the app
//     opening, rests, coming back), short where you just tapped (a menu goes down in 2 s).
//   - rests: after a couple of passes of the loop the music fades out over 25 s, wherever you
//     are, even mid-run; a minute of silence; then it fades back in over 20 s, wherever you are
//     (REST). A rest never starts during a tempo change.
//   - a new track: if its tempo is within 10% of the one playing (GLIDE.small), it starts on
//     the start card at the old tempo, pitch kept, on the old track's bar line, crossfades over
//     6 s, then glides to its own tempo over 1.25 s for each BPM of difference (30 to 60 s).
//     Bigger jumps echo out: the old track dissolves into echoes at its own tempo and the new
//     one comes in underneath at its own. Nothing is stretched then. During a rest, or with the
//     music down to nothing, the new track just takes over in the silence.
//   - the stretching (Signalsmith Stretch, js/core/stretch/signalsmith.mjs and its worklet in assets/worklets/, MIT) runs only during a change;
//     once a track is at its own tempo it hands back to plain playback on a bar line.
// Files: audio/music/<set>/<track>.mp4 (AAC). The one needed is fetched first, the rest of the
// set a little later, one at a time, so every track then works offline (sw.js keeps them).
// Nothing here runs at import time but reading the choice, so game modules stay testable in Node.
import { sound } from './sound.js';
import { store } from './store.js';
import { switches } from './switches.js';
import { SETS, TRACKS, DEFAULT_SET } from './musicsets.js';

export { SETS, TRACKS, DEFAULT_SET };

// Levels, as gain: the whole music sits under the game's own sounds.
export const MIX = { master: 0.62, full: 1, card: 0.55, quiet: 0.5, duck: 0.32 };
// How long each kind of fade takes, in seconds (Jack, 2026-12-17). `on`/`off`: the Music switch;
// `swap`: changing music set.
export const FADES = { open: 20, go: 8, card: 4, duckDown: 2, duckUp: 6, restOut: 25, restIn: 20, back: 10, idle: 30, on: 4, off: 1.4, swap: 1.4 };
// Rests (Jack, 2026-12-15 and -17): after `after` passes of the loop (at least `min` s heard) the
// music fades out (FADES.restOut), stays silent `for` s, then fades back in (FADES.restIn).
export const REST = { after: 2, min: 150, for: 60 };
// Changing track (Jack, 2026-12-17): `small` the biggest tempo gap that glides (as a fraction);
// the glide's length, `perBpm` s for each BPM between the tempos, from `min` to `max` s;
// `xfade` the crossfade; `wash` how long after the echoes the new track comes in (echo out);
// `handoff` the crossfade back to plain playback at the end of a glide.
export const GLIDE = { small: 0.10, perBpm: 1.25, min: 30, max: 60, xfade: 6, wash: 2, handoff: 0.25 };
// Tempos in these ratios share a beat (Jack, 2026-12-17: Backcountry 72 is half of Double black's
// 144, Spring 108 is 3:2 against it), so they glide beat to beat as if they were close.
export const RATIOS = [1, 2, 1 / 2, 3 / 2, 2 / 3];
// The muffle (Jack's pick 6b): the low-pass's lowest cutoff, and the speeds (the game's units)
// from which it starts to open and at which it is fully open.
export const MUFFLE = { low: 1300, from: 3, open: 15 };
export const IDLE = 180;          // seconds with no touch (and no run going) before it fades out
const KEEP = 4;                   // decoded tracks kept at once (each about 50 MB as samples)

const BASE = (() => { try { return new URL('../../audio/music/', import.meta.url).href; } catch { return 'audio/music/'; } })();
export const fileOf = (set, name) => `${BASE}${set}/${name}.mp4`;

let chosen = null;
export function setOf() {
  if (chosen == null) { const v = store.get('opt:musicset', ''); chosen = SETS[v] ? v : ''; }
  return chosen || DEFAULT_SET;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// The cutoff for a speed: exponential between MUFFLE.low and 20 kHz.
export const cutoffOf = v => { const x = clamp((v - MUFFLE.from) / (MUFFLE.open - MUFFLE.from), 0, 1); return MUFFLE.low * Math.pow(20000 / MUFFLE.low, x); };
// Where in its file a track is, `e` seconds after it started from its very beginning.
export const posIn = (e, [A, B]) => (e < B ? e : A + ((e - A) % (B - A)));
// The first beat-grid point (a bar line, if `bar` is a bar) at or after `p`, the grid running
// through `at` both ways.
export const gridAfter = (p, at, bar) => at + Math.ceil((p - at) / bar - 1e-9) * bar;
// A fade "even to the ear", from a to b over len s, x s in: loudness goes roughly as gain^0.6,
// so it moves evenly in that, eased at both ends. (A plain exponential fade does two thirds of
// its change in the first third, which is what made even a 3 s fade sound sudden.)
export function evenAt(a, b, len, x) {
  if (x <= 0) return a;
  if (len <= 0 || x >= len) return b;
  const u = x / len, e = u * u * (3 - 2 * u), la = Math.pow(Math.max(a, 0), 0.6), lb = Math.pow(Math.max(b, 0), 0.6);
  return Math.pow(la + (lb - la) * e, 1 / 0.6);
}
// Which fade a change of level takes (FADES): a tap down into a menu is quick, coming back up is
// gentle, GO rises over the first gates, the cards settle in between.
export function fadeFor(from, to) {
  if (to === 'duck') return 'duckDown';
  if (from === 'duck') return 'duckUp';
  if (to === 'full') return 'go';
  return 'card';
}
// How the music gets from a track at `from` BPM to one at `to` BPM: a
// glide (and how long the glide lasts) or an echo out. `m`: the ratio the two beats meet in (1,
// or 2 if the new track is half the tempo, and so on); a glide moves the new track from
// from / m to its own tempo.
export function changeOf(from, to) {
  if (!(from > 0) || !(to > 0)) return { kind: 'echo', secs: 0, m: 1 };
  let m = 1, gap = Infinity;
  // (another ratio only where the tempos were planned that way, within 2%: Snow Pop's Double
  // black 145 to Backcountry 101 is near 3:2 by chance, and echoes out as Jack chose for big jumps)
  for (const r of RATIOS) { const g = Math.abs((to * r) / from - 1); if (g < gap - 1e-9 && (r === 1 || g <= 0.02)) { gap = g; m = r; } }
  if (gap > GLIDE.small + 1e-9) return { kind: 'echo', secs: 0, gap, m: 1 };
  return { kind: 'glide', secs: clamp(GLIDE.perBpm * Math.abs(to - from / m), GLIDE.min, GLIDE.max), gap, m };
}

// A fade's value at time t: { a, b, t0, len, eq } (eq: an equal-power crossfade, for two tracks
// passing each other).
function curveAt(s, t) {
  const x = t - s.t0;
  if (x <= 0) return s.a;
  if (s.len <= 0 || x >= s.len) return s.b;
  if (!s.eq) return evenAt(s.a, s.b, s.len, x);
  const u = x / s.len, shape = s.b > s.a ? Math.sin(Math.PI / 2 * u) : 1 - Math.cos(Math.PI / 2 * u);
  return s.a + (s.b - s.a) * shape;
}
// Fades an AudioParam from where its last fade `s` has it now to `to`, over `len` s, starting
// at `at` (now, or later). Linear steps along the curve, a few a second. Returns the new fade.
function fadeParam(param, s, to, len, { at, eq } = {}) {
  const t = graph.ac.currentTime, start = Math.max(t, at ?? t);
  const from = s ? curveAt(s, start) : param.value;
  const n = { a: from, b: to, t0: start, len: Math.max(0, len), eq: !!eq };
  try {
    param.cancelScheduledValues(t);
    param.setValueAtTime(s ? curveAt(s, t) : param.value, t);
    if (start > t) param.setValueAtTime(from, start);
    const steps = Math.max(1, Math.min(60, Math.ceil(n.len * 4)));
    for (let i = 1; i <= steps; i++) { const tt = start + n.len * i / steps; param.linearRampToValueAtTime(curveAt(n, tt), tt); }
  } catch { param.value = to; }
  return n;
}

let graph = null;                 // the live AudioContext's music chain (wire())
let voice = null;                 // the track playing now (see `start`)
const leaving = new Set();        // tracks fading out, still sounding
let want = { name: '', level: 'quiet' }, speed = 99, follow = null, ticker = null;
let touched = now(), resting = false, stocked = new Set(), failed = '';
let heard = 0, lastTick = now(), breath = null, lastLevel = '', wasOn = true, began = false;
const bytes = new Map();          // url -> Promise<ArrayBuffer>
const decoded = new Map();        // url -> AudioBuffer (for graph.ac), most recently used last
const where = new Map();          // `${set}/${name}` -> position in its file when last left
const watchers = new Set();
const tell = () => { for (const f of watchers) { try { f(); } catch { /* a watcher's own trouble */ } } };

function fetchOf(url) {
  let p = bytes.get(url);
  if (!p) {
    p = fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); });
    p.catch(() => bytes.delete(url));
    bytes.set(url, p);
  }
  return p;
}
async function bufferOf(url) {
  const ac = graph.ac, have = decoded.get(url);
  if (have) { decoded.delete(url); decoded.set(url, have); return have; }
  const data = (await fetchOf(url)).slice(0);
  const buf = await new Promise((ok, no) => { const p = ac.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); });
  if (!graph || graph.ac !== ac) throw new Error('the audio was replaced');
  decoded.set(url, buf);
  const busy = new Set([voice && voice.url, ...[...leaving].map(v => v.url), url]);
  for (const k of decoded.keys()) { if (decoded.size <= KEEP) break; if (!busy.has(k)) decoded.delete(k); }
  return buf;
}

// The live AudioContext's music chain, made again if the context was replaced:
//   each track -> its own gain (crossfades) -> muffle -> level (FADES) -> bus (MIX.master) -> out
function wire() {
  const out = sound.musicOut();
  if (!out) return null;
  if (!graph || graph.ac !== out.ac) {
    const ac = out.ac;
    if (graph && voice) where.set(voice.key, posAt(voice, graph.ac.currentTime));   // a replaced context: carry on from there
    const bus = ac.createGain(), level = ac.createGain(), lp = ac.createBiquadFilter();
    bus.gain.value = MIX.master; level.gain.value = 0;
    lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = 20000;
    lp.connect(level); level.connect(bus); bus.connect(out.out);
    // the first music of the session fades in as the app opens; after that, a fresh context
    // (iPhone, coming back to the app) fades in as a return
    graph = { ac, bus, level, lp, lvl: { a: 0, b: 0, t0: 0, len: 0 }, aim: 0, slow: 0, from: began ? 'back' : 'open', lpAim: 20000, ss: [] };
    voice = null; leaving.clear(); decoded.clear();
  }
  return graph;
}

// ---- a track playing: plain, or through the stretcher while its tempo glides ----
//   { set, name, key, url, loop, bpm, beatAt, gain, fade, out, kind: 'plain' | 'stretch',
//     plain: src, t0, off; stretch: node, seg { out, input, rate } (the stretcher's own
//     bookkeeping, mirrored), glide { t0, r0, t1 } }
function posAt(v, t) {
  if (v.kind === 'plain') return posIn(v.off + (t - v.t0), v.loop);
  const p = v.seg.input + (t - v.seg.out) * v.seg.rate, [A, B] = v.loop;
  return p < B ? p : A + ((p - A) % (B - A));
}
function rateAt(v, t) {
  if (v.kind === 'plain') return 1;
  const g = v.glide;
  if (!g) return v.seg.rate;
  if (t <= g.t0) return g.r0;
  if (t >= g.t1) return 1;
  return g.r0 + (1 - g.r0) * (t - g.t0) / (g.t1 - g.t0);
}
// The ctx time of a track's next bar line after `t` (at least a quarter second away).
function nextBar(v, t) {
  const r = rateAt(v, t), p = posAt(v, t), bar = 240 / v.bpm;
  let d = gridAfter(p, v.beatAt, bar) - p;
  if (d / r < 0.25) d += bar;
  return t + d / r;
}
function voiceOf(set, name, buf) {
  const S = SETS[set], loop = S.loops[name], ac = graph.ac;
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.connect(graph.lp);
  return { set, name, key: `${set}/${name}`, url: fileOf(set, name), buf, loop: [loop[0], Math.min(loop[1], buf.duration)], bpm: loop[2], beatAt: loop[3] ?? loop[0], gain, fade: null };
}
function playPlain(v, when, off) {
  const src = graph.ac.createBufferSource();
  src.buffer = v.buf; src.loop = true; src.loopStart = v.loop[0]; src.loopEnd = v.loop[1];
  src.connect(v.gain);
  v.kind = 'plain'; v.src = src; v.out = src; v.t0 = when; v.off = clamp(off, 0, v.loop[1] - 0.05);
  src.start(when, v.off);
}
// Fades a track out (from `at`) and stops it, remembering where it was.
function retire(v, len, { at, eq = true } = {}) {
  if (!v || v.retired) return;
  v.retired = true;
  if (v === voice) voice = null;
  leaving.add(v);
  const t = graph.ac.currentTime, start = Math.max(t, at ?? t), end = start + len;
  v.fade = fadeParam(v.gain.gain, v.fade, 0, len, { at: start, eq });
  where.set(v.key, posAt(v, end));
  if (v.kind === 'plain') { try { v.src.stop(end + 0.1); } catch { /* stopped */ } }
  // (the stretcher is silenced only once its fade is over: a change it is told of ahead of time
  // takes effect at once, so it can't be queued)
  const ac = graph.ac;
  setTimeout(() => {
    leaving.delete(v);
    try { v.gain.disconnect(); } catch { /* gone */ }
    if (v.kind === 'stretch') { try { v.node.schedule({ active: false }); } catch { /* gone */ } if (graph && graph.ac === ac) freeStretch(v.node); }
  }, (end - t + 0.4) * 1000);
}

// ---- the stretcher (Signalsmith Stretch), two at most, made when first needed ----
let stretchMod = null, stretchBroken = false;
async function stretchNode() {
  if (stretchBroken || typeof AudioWorkletNode === 'undefined') return null;
  const g = graph, free = g.ss.find(x => !x.busy);
  if (free) { free.busy = true; return free.node; }
  if (g.ss.length >= 2) return null;
  const slot = { busy: true, node: null };
  g.ss.push(slot);
  try {
    if (!stretchMod) {
      stretchMod = (await import('./stretch/signalsmith.mjs')).default;
      try { stretchMod.moduleUrl = new URL('../../assets/worklets/signalsmith-worklet.js', import.meta.url).href; } catch { /* it makes its own */ }
    }
    slot.node = await Promise.race([stretchMod(g.ac), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 5000))]);
    return slot.node;
  } catch {
    stretchBroken = true;
    g.ss.splice(g.ss.indexOf(slot), 1);
    return null;
  }
}
function freeStretch(node) {
  const slot = graph && graph.ss.find(x => x.node === node);
  try { node.disconnect(); } catch { /* not connected */ }
  try { node.dropBuffers(); } catch { /* gone */ }
  if (slot) slot.busy = false;
}
async function loadInto(node, buf) {
  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c).slice());
  if (chans.length === 1) chans.push(chans[0].slice());
  await node.dropBuffers();
  await node.addBuffers(chans, chans.map(c => c.buffer));
}

// ---- changing track ----
let starting = '';
async function start(name) {
  const set = setOf(), S = SETS[set];
  if (!S.loops[name]) return;
  const url = fileOf(set, name), key = `${set}/${name}`;
  starting = key;
  const stale = () => starting !== key || !graph || want.name !== name || setOf() !== set;
  let buf;
  try { buf = await bufferOf(url); } catch (e) { if (starting === key) { starting = ''; failed = key; tell(); } return; }
  if (stale()) { if (starting === key) starting = ''; return; }
  const ac = graph.ac, t = ac.currentTime, old = voice;
  const silent = !old || (graph.aim === 0 && curveAt(graph.lvl, t) < 0.02);
  let how = silent ? 'cut' : old.set !== set ? 'swap' : changeOf(old.bpm * rateAt(old, t), S.loops[name][2]).kind;
  let node = null;
  if (how === 'glide') {
    node = await stretchNode();
    if (node) { try { await loadInto(node, buf); } catch { freeStretch(node); node = null; } }
    if (!node) how = 'echo';
    if (stale() || voice !== old) { if (node) freeStretch(node); if (starting === key) starting = ''; return; }
  }
  starting = ''; failed = '';
  const v = voiceOf(set, name, buf), from = where.get(key) || 0, T = ac.currentTime;
  if (how === 'cut') {
    // nothing to hear: the new track takes over (the level fades it in, if it is to be heard)
    if (old) retire(old, 0.3);
    playPlain(v, T + 0.03, from);
    v.gain.gain.value = 1; v.fade = { a: 1, b: 1, t0: T, len: 0 };
  } else if (how === 'swap') {
    playPlain(v, T + 0.03, from);
    v.fade = fadeParam(v.gain.gain, null, 1, FADES.swap, { eq: true });
    retire(old, FADES.swap);
  } else if (how === 'glide') {
    // on the old track's next bar line, the new one starts at the old tempo, on a bar line of
    // its own, crossfades, then glides to its own tempo
    const tD = nextBar(old, T + 0.15), fromBpm = old.bpm * rateAt(old, tD);
    const bar = 240 / v.bpm;
    let p = gridAfter(from, v.beatAt, bar);
    if (p >= v.loop[1]) p = v.loop[0] + ((p - v.loop[0]) % (v.loop[1] - v.loop[0]));
    const { secs, m } = changeOf(fromBpm, v.bpm), r0 = fromBpm / (v.bpm * m);
    node.connect(v.gain);
    node.schedule({ active: true, outputTime: tD, input: p, rate: r0, semitones: 0, loopStart: v.loop[0], loopEnd: v.loop[1] });
    v.kind = 'stretch'; v.node = node; v.out = node;
    v.seg = { out: tD, input: p, rate: r0 };
    v.glide = { t0: tD + GLIDE.xfade, r0, t1: tD + GLIDE.xfade + secs };
    v.fade = fadeParam(v.gain.gain, { a: 0, b: 0, t0: T, len: 0 }, 1, GLIDE.xfade, { at: tD, eq: true });
    retire(old, GLIDE.xfade, { at: tD });
  } else {
    // echo out: the old track dissolves into echoes at its own tempo; the new one comes in
    // underneath at its own, nothing stretched
    const tD = nextBar(old, T + 0.05), beat = 60 / (old.bpm * rateAt(old, tD));
    const send = ac.createGain(), dl = ac.createDelay(2), fb = ac.createGain(), tone = ac.createBiquadFilter(), wet = ac.createGain();
    dl.delayTime.value = Math.min(1.9, beat * 0.75); fb.gain.value = 0.58;
    tone.type = 'lowpass'; tone.frequency.value = 2600; wet.gain.value = 0.75;
    send.gain.value = 0;
    send.gain.setValueAtTime(0, Math.max(T, tD - beat));
    send.gain.linearRampToValueAtTime(0.9, tD);
    send.gain.setValueAtTime(0.9, tD + beat);
    send.gain.linearRampToValueAtTime(0, tD + beat + 0.05);
    old.out.connect(send); send.connect(dl); dl.connect(tone); tone.connect(fb); fb.connect(dl); tone.connect(wet); wet.connect(graph.lp);
    setTimeout(() => { for (const n of [send, dl, fb, tone, wet]) { try { n.disconnect(); } catch { /* gone */ } } }, (tD - T + 12) * 1000);
    retire(old, beat, { at: tD, eq: false });
    const at = tD + GLIDE.wash;
    playPlain(v, at, from);
    v.fade = fadeParam(v.gain.gain, { a: 0, b: 0, t0: T, len: 0 }, 1, GLIDE.xfade, { at, eq: true });
  }
  voice = v;
  began = true;
  sound.setKey(S.key[name] || 0);
  tell();
  stockUp(set);
}
// Keeps a gliding track's tempo moving (four times a second), and once it is at its own tempo
// hands it back to plain playback on a bar line.
function glides() {
  const ac = graph.ac, t = ac.currentTime;
  for (const v of [voice, ...leaving]) {
    if (!v || v.kind !== 'stretch' || v.retired && v !== voice) continue;
    const T = t + 0.1;
    if (T <= v.seg.out + 0.01) continue;           // not started yet: leave its start alone
    const r = rateAt(v, T);
    if (Math.abs(r - v.seg.rate) > 1e-6) {
      v.seg = { out: T, input: v.seg.input + (T - v.seg.out) * v.seg.rate, rate: r };
      try { v.node.schedule({ outputTime: T, rate: r }); } catch { /* gone */ }
    }
    if (v === voice && v.glide && t > v.glide.t1 + 0.5 && !v.handing) {
      v.handing = true;
      const H = nextBar(v, t + 0.3), p = posAt(v, H);
      const w = voiceOf(v.set, v.name, v.buf);
      playPlain(w, H, p);
      w.fade = fadeParam(w.gain.gain, { a: 0, b: 0, t0: t, len: 0 }, 1, GLIDE.handoff, { at: H, eq: true });
      retire(v, GLIDE.handoff, { at: H });
      voice = w;
    }
  }
}
// Whether a change of track is still under way (no rest starts then).
const changing = () => leaving.size > 0 || (voice && voice.kind === 'stretch');

// Four times a second: where the game is, and so what should play, and how loud.
function tick() {
  if (follow) { try { const w = follow(); if (w) want = { name: w.track || 'lodge', level: w.level || 'full', moving: !!w.moving }; } catch { /* keep the last */ } }
  const on = switches.music;
  if (!on) {
    if (graph && wasOn) {
      graph.lvl = fadeParam(graph.level.gain, graph.lvl, 0, FADES.off); graph.aim = 0;
      for (const v of [voice]) if (v) retire(v, 0.1, { at: graph.ac.currentTime + FADES.off });
    }
    wasOn = false;
    return;
  }
  if (!wire()) return;
  const ac = graph.ac, t = ac.currentTime;
  if (Math.abs(graph.bus.gain.value - MIX.master) > 0.005) graph.bus.gain.setTargetAtTime(MIX.master, t, 0.1);
  let cause = null;
  if (!wasOn) { wasOn = true; cause = 'on'; }
  // resting for the battery: no touch for a while and nothing moving
  const idle = !want.moving && now() - touched > IDLE;
  if (idle !== resting) { resting = idle; cause = idle ? 'idle' : 'wake'; }
  if (!resting) {
    sound.awake();
    const name = want.name;
    if (!voice || voice.name !== name || voice.set !== setOf()) {
      const key = `${setOf()}/${name}`;
      if (starting !== key && failed !== key) start(name);
    }
  }
  // the first track of the session, or back to the app: from silence, slowly
  if (voice && graph.from) { cause = graph.from; graph.from = ''; if (cause === 'back') graph.lvl = { a: 0, b: 0, t0: t, len: 0 }; }
  cause = rests() || cause;
  if (want.level !== lastLevel) { if (!cause && lastLevel) cause = fadeFor(lastLevel, want.level); lastLevel = want.level; }
  const aim = voice || !graph.from ? levelOf() : 0;     // (nothing rises before the first track plays)
  if (aim !== graph.aim || cause === 'open' || cause === 'back') {
    let len = (cause === 'wake' ? FADES.back : FADES[cause]) ?? FADES[fadeFor(lastLevel, want.level)];
    const cur = curveAt(graph.lvl, t);
    if (aim > cur) len = Math.max(len, graph.slow - t);    // a slow return isn't cut short
    graph.lvl = fadeParam(graph.level.gain, graph.lvl, aim, len);
    graph.aim = aim;
    if (cause === 'open' || cause === 'back' || cause === 'wake' || cause === 'restIn') graph.slow = t + len;
  }
  if (voice) glides();
  const f = want.level === 'full' ? cutoffOf(speed) : 20000;
  if (Math.abs(graph.lpAim - f) > 50) { graph.lpAim = f; try { graph.lp.frequency.setTargetAtTime(f, t, 0.25); } catch { graph.lp.frequency.value = f; } }
}
function levelOf() {
  if (resting || breath || !switches.music) return 0;
  return MIX[want.level] ?? MIX.full;
}
// The rests (REST): counts the time heard, starts a rest at the right moment and ends it.
// Returns the fade to use when one starts ('restOut') or ends ('restIn').
function rests() {
  const t = now(), dt = Math.min(1, t - lastTick);
  lastTick = t;
  if (!voice) return null;
  if (!breath) {
    if (!resting) heard += dt;
    const [A, B] = voice.loop;
    if (heard < Math.max(REST.min, REST.after * (B - A)) || changing()) return null;
    breath = { at: t };
    return 'restOut';
  }
  if (t - breath.at < FADES.restOut + REST.for) return null;
  breath = null; heard = 0;
  return 'restIn';
}

// After the first track plays: the rest of its set, one file at a time, so it works offline.
async function stockUp(set) {
  if (stocked.has(set)) return;
  stocked.add(set);
  if (typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData) return;
  await new Promise(r => setTimeout(r, 8000));
  const names = Object.keys(SETS[set].loops);
  for (const n of names) { try { await fetchOf(fileOf(set, n)); } catch { stocked.delete(set); return; } }
}

export const music = {
  // What plays, asked four times a second: () => { track, level, moving } (see the top).
  follow(fn) {
    follow = fn;
    if (!ticker && typeof setInterval !== 'undefined') ticker = setInterval(tick, 250);
    if (typeof document !== 'undefined' && !music.listening) {
      music.listening = true;
      const wake = () => { touched = now(); if (resting) tick(); };
      document.addEventListener('pointerdown', wake, true);
      document.addEventListener('keydown', wake, true);
      // back to the app (the same sound, resumed): the music fades in again, as a return
      document.addEventListener('visibilitychange', () => { if (!document.hidden && graph && voice && began) graph.from = 'back'; });
    }
  },
  // How fast the skier is going (the game's units), a few times a second while a run goes on.
  speed(v) { speed = Number.isFinite(v) ? v : 99; },
  // The track's beat, for the count-in: { eighth, since, count }, as sound.beat was, in real
  // seconds (a gliding track's beat moves with its tempo). Null with nothing playing.
  get beat() {
    if (!voice || !graph || !voice.bpm) return null;
    const t = graph.ac.currentTime, r = rateAt(voice, t), E = 30 / voice.bpm, p = posAt(voice, t) - voice.beatAt;
    return { eighth: E / r, since: (((p % E) + E) % E) / r, count: Math.floor(p / E) };
  },
  get resting() { return !!breath; },
  get playing() { return voice ? { set: voice.set, track: voice.name, stretched: voice.kind === 'stretch', tempo: voice.bpm * (graph ? rateAt(voice, graph.ac.currentTime) : 1) } : null; },
  get set() { return setOf(); },
  get failed() { return failed; },
  setSet(id) {
    if (!SETS[id]) return;
    chosen = id; store.set('opt:musicset', id);
    failed = '';
    touched = now(); resting = false;
    tell(); tick();
  },
  watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
  // Starts fetching the track most likely needed first, before the first touch.
  prepare(name = 'lodge') { if (switches.music) fetchOf(fileOf(setOf(), name)).catch(() => {}); },
  // For checks in a browser (tools/browser): the level now, and its aim.
  get level() { return graph ? { now: curveAt(graph.lvl, graph.ac.currentTime), aim: graph.aim } : null; },
};

// The Score's own moments ('deal', 'win', 'clear', 'over') belonged to the code-made Scores: with
// the music sets the track just keeps going, so the single instrument doesn't answer them.
const MOMENTS = new Set(['deal', 'win', 'clear', 'over']);
const play = sound.play.bind(sound);
sound.play = (name, opts) => (MOMENTS.has(name) ? undefined : play(name, opts));
switches.watch(() => { tick(); tell(); });
