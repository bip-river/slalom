// The sound effects (Jack's picks, 2026-12-16): real recordings, one sound for each kind of
// moment and no notes (the music sets carry the music). Free recordings from Freesound (CC0),
// cut and evened out by tools/sfx/ into assets/sounds/sfx/ (each one's source: credits.html).
//   carve   skis on snow: a loop the whole run, louder and brighter with speed, quiet when down
//   edge    a hard turn: the edges bite (on top of the carve)
//   swish   a gate made           thwack  a pole brushed (and a stumble, a wobble, an edge caught)
//   miss    a gate missed         fall    a tumble
//   air     off a jump            land    a landing (lighter when clean, fuller when heavy)
//   beep    3, 2, 1               go      GO (start-hut beeps)
//   finish  the timing beep at the finish
//   tick    a tap on a button
// No reward sounds (every fifth gate, a sweet-spot landing, a flow streak): one sound per kind
// of moment. They play through the sound engine's mixer, so the device volume and the Sounds
// switch rule them; the game's old note names (gate, gatemiss, brush, spill, ...) are caught
// here, and the vibration still hears each one.
import { sound } from './sound.js';
import { switches } from './switches.js';
import { haptics } from './haptics.js';

export const SFX = ['carve', 'edge', 'swish', 'thwack', 'miss', 'fall', 'air', 'land', 'beep', 'go', 'finish', 'tick'];
// how loud each plays beside the music (the files are already evened out)
// Jack 2026-12-16: effects too loud against the music. Short, bright hits read louder than
// their measured level (and a phone speaker drops the music's bass), so they sit well under it.
// These are Jack's own levels, set by ear in the preview's mixer on a phone speaker.
export const LEVEL = { carve: 0.1, edge: 0.062, swish: 0.056, thwack: 0.119, miss: 0.119, fall: 0.139, air: 0.1, land: 0.127, beep: 0.111, go: 0.068, finish: 0.119, tick: 0.072 };
// the carve: how loud and how open with speed (the game's speed units; a run goes 35 to 100)
export const CARVE = { from: 4, full: 60, quiet: 0.12, low: 900, high: 4000, tau: 0.12 };
// ...and with the turn (Jack: the hiss got tiring): it swells as the skis carve and drops to
// `glide` on a straight run. turn = how fast her sideways speed changes (smoothed), lo..hi.
export const TURN = { glide: 0.15, lo: 8, hi: 120, curve: 0.8, bright: 0.4 };
// the old note names the game still calls, and what each now plays
export const NAMES = { gate: 'swish', gatemiss: 'miss', brush: 'thwack', spill: 'fall', skijump: 'air', tap: 'tick', select: 'tick' };
const SILENT = new Set(['zone', 'glow', 'deal']);   // reward sounds and the old new-run note: none now

const URL_OF = name => { try { return new URL('../../assets/sounds/sfx/' + name + '.mp3', import.meta.url).href; } catch { return 'assets/sounds/sfx/' + name + '.mp3'; } };
const bufs = new Map();          // name -> AudioBuffer
export const heard = {};         // how many times each has played (for the browser checks)
let loading = null;

function out() { return switches.sounds ? sound.toyOut() : null; }
export function load() {
  if (loading || typeof fetch === 'undefined') return loading;
  const o = sound.toyOut();
  if (!o) return null;
  loading = Promise.all(SFX.map(async name => {
    try {
      const r = await fetch(URL_OF(name));
      if (!r.ok) return;
      const a = await r.arrayBuffer();
      const b = await new Promise((ok, no) => { const p = o.ac.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); });
      bufs.set(name, b);
    } catch { /* that one stays quiet */ }
  })).catch(() => {});
  return loading;
}

// One sound: { pan -1..1, gain (times its level), rate (playback speed), delay (s) }
export function play(name, o = {}) {
  const b = bufs.get(name), dst = out();
  if (!dst) return;
  if (!b) { load(); return; }
  try {
    const { ac } = dst, t = ac.currentTime + 0.005 + (o.delay || 0);
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; if (o.rate) src.playbackRate.value = o.rate;
    g.gain.value = LEVEL[name] * (o.gain ?? 1);
    let tail = g;
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); tail = p; }
    src.connect(g); tail.connect(dst.out);
    src.start(t);
    heard[name] = (heard[name] || 0) + 1;
  } catch { /* a missed sound is not worth stopping the game for */ }
}

// The carve: call every frame while a run is on, with the speed and whether the skis are on the
// snow. When the calls stop (paused, the finish, the menu) it fades out by itself.
let carve = null;   // { ac, src, lp, g }
let fed = 0, watch = 0;
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
export function carveAt(speed, onSnow, turn = TURN.hi) {
  fed = clock();
  if (!watch && typeof setInterval !== 'undefined') watch = setInterval(() => { if (carve && clock() - fed > 150) carveStop(); }, 100);
  const dst = out();
  if (!dst || !bufs.has('carve')) { if (carve && !dst) carveStop(); if (!bufs.has('carve')) load(); return; }
  if (!carve || carve.ac !== dst.ac) {
    carveStop();
    const { ac } = dst, src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(), b = bufs.get('carve');
    src.buffer = b; src.loop = true; src.loopStart = 0.03; src.loopEnd = b.duration - 0.03;
    lp.type = 'lowpass'; lp.frequency.value = CARVE.low; g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(dst.out); src.start();
    carve = { ac, src, lp, g };
    heard.carve = (heard.carve || 0) + 1;
  }
  const x = onSnow ? Math.max(0, Math.min(1, (speed - CARVE.from) / (CARVE.full - CARVE.from))) : 0;
  const u = Math.pow(Math.max(0, Math.min(1, (turn - TURN.lo) / (TURN.hi - TURN.lo))), TURN.curve);
  const t = carve.ac.currentTime, level = onSnow && speed > CARVE.from ? LEVEL.carve * (CARVE.quiet + (1 - CARVE.quiet) * x) * (TURN.glide + (1 - TURN.glide) * u) : 0;
  carve.g.gain.setTargetAtTime(level, t, CARVE.tau);
  carve.lp.frequency.setTargetAtTime(CARVE.low * Math.pow(CARVE.high / CARVE.low, x * (1 - TURN.bright + TURN.bright * u)), t, CARVE.tau);
  sound.awake();
}
export function carveStop() {
  if (!carve) return;
  const c = carve; carve = null;
  try { const t = c.ac.currentTime; c.g.gain.setTargetAtTime(0, t, 0.08); c.src.stop(t + 0.5); } catch { /* gone */ }
}

// The game's old note names, caught: each plays its recording (or nothing), and the vibration
// still hears it.
const was = sound.play.bind(sound);
sound.play = (name, opts = {}) => {
  const to = NAMES[name];
  if (!to && !SILENT.has(name)) return was(name, opts);
  haptics.heard(name);
  if (!to) return undefined;
  play(to, { pan: opts.side ? opts.side * 0.45 : 0 });
  return undefined;
};
switches.watch(() => { if (!switches.sounds) carveStop(); });
