// The music: recorded Scores, a set of tracks for each place in the game (core/musicsets.js).
// It replaced the code-made Scores (Jack, 2026-12-14: "We will retire all other music in the
// app"). Snow Pop first; Alpine Jet Set will join and become the default.
//
// How it plays (Jack's picks, 2026-12-15, all my reads):
//   - one track at a time, crossfading when the place changes: the Lodge on menus, the trail
//     map, Settings, guides and stats; each run its own track; the Open hill follows the day.
//   - a track's intro plays once, the first time it starts; after that it loops with no gap. A
//     track left and come back to carries on where it was, so a run's track never starts over
//     on Retry, and coming back from the menu doesn't replay its intro either.
//   - how loud: full while you ski or count in; quieter on a start card; turned down while a run
//     is paused, under the ••• menu, and under the finish card's medal sting.
//   - the speed: slow or down in the snow, the run's track goes gently muffled, and opens up
//     again as you pick up speed (a recording can't follow the skier any other way).
//   - a medal: a sting from the Summit finale over the turned-down track (bronze shortest,
//     Diamond longest); the whole finale once, the first time you win a medal on The Summit.
//   - the count-in lands on the track's beats (`beat`, the shape sound.beat had).
//   - the game's own notes (gates, falls: the sound-effects round replaces them next) move to
//     the track's key, so they stay in tune.
//   - three minutes with no touch and nothing moving, and it fades out, to spare the battery;
//     a touch brings it back.
// Files: audio/music/<set>/<track>.mp4 (AAC). The one needed is fetched first, the rest of the
// set a little later, one at a time, so every track then works offline (sw.js keeps them).
// Nothing here runs at import time but reading the choice, so game modules stay testable in Node.
import { sound } from './sound.js';
import { store } from './store.js';
import { switches } from './switches.js';
import { SETS, TRACKS, DEFAULT_SET } from './musicsets.js';

export { SETS, TRACKS, DEFAULT_SET };

// Levels, as gain: the whole music sits under the game's own sounds.
export const MIX = { master: 0.62, full: 1, card: 0.55, quiet: 0.5, duck: 0.32, under: 0.22 };
// Crossfades in seconds: between places; the Open hill's day turning; a sting's way in and out.
export const FADE = { place: 1.4, day: 5, duck: 0.35, sting: 0.25 };
// The muffle (Jack's pick 6b): the low-pass's lowest cutoff, and the speeds (the game's units)
// from which it starts to open and at which it is fully open.
export const MUFFLE = { low: 1300, from: 3, open: 15 };
export const IDLE = 180;          // seconds with no touch (and no run going) before it fades out
const KEEP = 3;                   // decoded tracks kept at once (each about 50 MB as samples)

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

let graph = null;                 // { ac, bus } for the live AudioContext
let voice = null;                 // the track playing: { set, name, src, gain, lp, t0, off, loop }
let want = { name: '', level: 'quiet' }, speed = 99, follow = null, ticker = null;
let touched = now(), resting = false, sting = null, stocked = new Set(), failed = '';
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
  for (const k of decoded.keys()) { if (decoded.size <= KEEP) break; if (k !== url && (!voice || voice.url !== k)) decoded.delete(k); }
  return buf;
}

// The live AudioContext's music bus, made again if the context was replaced.
function wire() {
  const out = sound.musicOut();
  if (!out) return null;
  if (!graph || graph.ac !== out.ac) {
    const bus = out.ac.createGain();
    bus.gain.value = MIX.master;
    bus.connect(out.out);
    if (graph && voice) where.set(voice.key, posNow());   // a replaced context: carry on from there
    graph = { ac: out.ac, bus };
    voice = null; sting = null; decoded.clear();
  }
  return graph;
}
function posNow() { if (!voice || !graph) return 0; return posIn(voice.off + (graph.ac.currentTime - voice.t0), voice.loop); }

function levelOf() {
  if (resting || !switches.music) return 0;
  const l = MIX[want.level] ?? MIX.full;
  return sting && graph && graph.ac.currentTime < sting.until ? Math.min(l, sting.under) : l;
}
function setGain(param, v, tau) {
  const t = graph.ac.currentTime;
  try { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.setTargetAtTime(v, t, tau); } catch { param.value = v; }
}

let starting = '';
async function start(name, fade) {
  const set = setOf(), S = SETS[set], loop = S.loops[name];
  if (!loop) return;
  const url = fileOf(set, name), key = `${set}/${name}`;
  starting = key;
  let buf;
  try { buf = await bufferOf(url); } catch (e) { if (starting === key) { starting = ''; failed = key; tell(); } return; }
  if (starting !== key || !graph || want.name !== name || setOf() !== set) { if (starting === key) starting = ''; return; }
  starting = ''; failed = '';
  const ac = graph.ac, t = ac.currentTime + 0.03;
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = buf; src.loop = true; src.loopStart = loop[0]; src.loopEnd = Math.min(loop[1], buf.duration);
  lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = 20000;
  gain.gain.value = 0;
  src.connect(lp); lp.connect(gain); gain.connect(graph.bus);
  const off = clamp(where.get(key) || 0, 0, src.loopEnd - 0.05);
  src.start(t, off);
  stop(voice, fade);
  voice = { set, name, key, url, src, lp, gain, t0: t, off, loop: [src.loopStart, src.loopEnd], bpm: loop[2], beatAt: loop[3] ?? loop[0] };
  sound.setKey(S.key[name] || 0);
  setGain(gain.gain, levelOf(), fade / 3);
  tell();
  stockUp(set);
}
function stop(v, fade) {
  if (!v || !graph) return;
  if (v === voice) where.set(v.key, posNow() + fade);
  const t = graph.ac.currentTime;
  setGain(v.gain.gain, 0, fade / 4);
  try { v.src.stop(t + fade + 0.1); } catch { /* already stopped */ }
  if (v === voice) voice = null;
}

// After the first track plays: the rest of its set, one file at a time, so it works offline.
async function stockUp(set) {
  if (stocked.has(set)) return;
  stocked.add(set);
  if (typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData) return;
  await new Promise(r => setTimeout(r, 8000));
  const S = SETS[set], names = [...Object.keys(S.loops), ...Object.keys(S.stings).map(k => 'sting' + k), 'finale'];
  for (const n of names) { try { await fetchOf(fileOf(set, n)); } catch { stocked.delete(set); return; } }
}

// Four times a second: where the game is, and so what should play, and how loud.
function tick() {
  if (follow) { try { const w = follow(); if (w) want = { name: w.track || 'lodge', level: w.level || 'full', moving: !!w.moving }; } catch { /* keep the last */ } }
  if (!switches.music) { if (voice && graph) stop(voice, FADE.place); return; }
  if (!wire()) return;
  // resting: no touch for a while and nothing moving
  const idle = !want.moving && now() - touched > IDLE;
  if (idle !== resting) { resting = idle; if (voice) setGain(voice.gain.gain, levelOf(), resting ? 2 : FADE.duck); }
  if (resting) return;
  sound.awake();
  const name = want.name;
  if (!voice || voice.name !== name || voice.set !== setOf()) {
    const key = `${setOf()}/${name}`;
    if (starting !== key && failed !== key) start(name, voice ? (dayTurn(voice.name, name) ? FADE.day : FADE.place) : FADE.place);
  }
  if (voice) {
    if (sting && graph.ac.currentTime >= sting.until) sting = null;
    // a run starting cuts a long sting or the finale short
    if (sting && want.level === 'full' && sting.long) { cut(sting); sting = null; }
    const g = levelOf();
    if (Math.abs(voice.gain.gain.value - g) > 0.01 || voice.aim !== g) { voice.aim = g; setGain(voice.gain.gain, g, FADE.duck); }
    const f = want.level === 'full' ? cutoffOf(speed) : 20000;
    if (Math.abs((voice.lpAim || 20000) - f) > 50) { voice.lpAim = f; setGain(voice.lp.frequency, f, 0.25); }
  }
}
const DAY = new Set(['open', 'dawn', 'dusk', 'night']);
const dayTurn = (a, b) => want.moving && DAY.has(a) && DAY.has(b);
function cut(s) { try { setGain(s.gain.gain, 0, 0.2); s.src.stop(graph.ac.currentTime + 0.8); } catch { /* gone */ } }

async function playOnce(name, under, long) {
  if (!switches.music || !wire()) return;
  const set = setOf();
  let buf;
  try { buf = await bufferOf(fileOf(set, name)); } catch { return; }
  if (!graph) return;
  const ac = graph.ac, t = ac.currentTime + 0.02, src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = buf; gain.gain.value = 1; src.connect(gain); gain.connect(graph.bus); src.start(t);
  if (sting) cut(sting);
  sting = { src, gain, under, long, until: t + buf.duration };
  if (voice) { voice.aim = -1; }
}

export const music = {
  // What plays, asked four times a second: () => { track, level, moving } (see the top).
  follow(fn) {
    follow = fn;
    if (!ticker && typeof setInterval !== 'undefined') ticker = setInterval(tick, 250);
    if (typeof document !== 'undefined' && !music.listening) {
      music.listening = true;
      const wake = () => { touched = now(); if (resting) { resting = false; tick(); } };
      document.addEventListener('pointerdown', wake, true);
      document.addEventListener('keydown', wake, true);
    }
  },
  // How fast the skier is going (the game's units), a few times a second while a run goes on.
  speed(v) { speed = Number.isFinite(v) ? v : 99; },
  // A medal won: 1 bronze to 4 Diamond, over the track turned down.
  sting(tier) { const n = clamp(Math.round(tier) || 1, 1, 4); playOnce('sting' + n, MIX.under, n >= 4); },
  // The whole Summit finale, once: the track waits under it.
  finale() { playOnce('finale', 0, true); },
  // The track's beat, for the count-in: { eighth, since, count }, as sound.beat was. Null
  // with nothing playing.
  get beat() {
    if (!voice || !graph || !voice.bpm) return null;
    const E = 30 / voice.bpm, p = posNow() - voice.beatAt;
    return { eighth: E, since: ((p % E) + E) % E, count: Math.floor(p / E) };
  },
  get playing() { return voice ? { set: voice.set, track: voice.name } : null; },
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
};

// The Score's own moments ('deal', 'win', 'clear', 'over') belonged to the code-made Scores: the
// music sets play their own (the stings), so the single instrument doesn't answer them.
const MOMENTS = new Set(['deal', 'win', 'clear', 'over']);
const play = sound.play.bind(sound);
sound.play = (name, opts) => (MOMENTS.has(name) ? undefined : play(name, opts));
switches.watch(() => { tick(); tell(); });
