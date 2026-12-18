// The sound effects (Jack's picks, 2026-12-16): real recordings, one sound for each kind of
// moment and no notes (the music sets carry the music). Free recordings from Freesound (CC0),
// cut and evened out by tools/sfx/ into assets/sounds/sfx/ (each one's source: credits.html).
//   carve   skis on snow: a loop the whole run, louder and brighter with speed, quiet when down
//   edge    a hard turn: the edges bite (on top of the carve)
//   swish   a gate made           thwack  a pole brushed (and a stumble, a wobble, an edge caught)
//   miss    a gate missed         fall    a tumble
//   jump    off a jump            land    a landing (lighter when clean, fuller when heavy)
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

export const SFX = ['carve', 'edge', 'swish', 'thwack', 'miss', 'fall', 'jump', 'land', 'beep', 'go', 'finish', 'tick'];
// Jack 2026-12-17: effects follow the action, by how fast, how hard and what was hit. These are
// the extra recordings for that (tools/sfx/vary.py cuts them; sources.json says where each is
// from), in families from light to hard: a light fall is a different, duller recording than a
// hard one, not only a quieter copy. js/games/slalomsfx.js picks and layers them per event.
export const VARIED = ['body1', 'body2', 'body3', 'tumble', 'slide', 'clatter1', 'clatter2', 'poletick', 'trunk1', 'trunk2', 'trunk3', 'treehit',
  'needles', 'shake', 'twigs', 'snap', 'plop1', 'plop2', 'scrape', 'rock1', 'rock2', 'log1', 'log2', 'thud1', 'thud2', 'thud3', 'grunt', 'hooves',
  'splash1', 'slush', 'skid',
  // round 2 (Jack: the jump sounded like a room and the plunge echoey or underwater): dry,
  // outdoor takes he picked (the jump is above), and the skis' own sound on ice, slush and water
  'plunge1', 'plunge2', 'carveice', 'carveslush', 'carvewater',
  // life-like (2026-12-18, js/games/slalomreal.js): the wind rushing past at speed; the finish
  // area's people: a crowd under it all, cowbells shaken, a cheer at the line, an "ohh" at a fall
  'rush', 'crowd', 'cowbell', 'cheer', 'ohh'];
// How the effects vary (the options page sets these; VARY.mode 'fixed' is the game as it was):
//   fixed   one sound per kind of moment, always the same (0.18.0)
//   shape   the same sound per kind, louder, brighter and heavier the harder or faster
//   tiers   a lighter or heavier recording of that sound by how hard
//   layers  tiers, plus what you hit (trunk, rock, log, an animal), skis clattering on a big
//           fall, a slide as long as the slide, snow off the boughs after
// range: how far it moves (0 none .. 1 full); jitter: a touch of pitch and level so the same hit
// twice never sounds pasted (0 = exactly the same each time)
// gain: all of the varied sounds together (layers stack, so a big fall stays near today's level)
export const VARY = { mode: 'layers', range: 1, jitter: 0.02, gain: 0.8 };
export function setVary(o = {}) { Object.assign(VARY, o); }
// how loud each plays beside the music (the files are already evened out)
// Jack 2026-12-16: effects too loud against the music. Short, bright hits read louder than
// their measured level (and a phone speaker drops the music's bass), so they sit well under it.
// These are Jack's own levels, set by ear in the preview's mixer on a phone speaker.
export const LEVEL = { carve: 0.1, edge: 0.062, swish: 0.056, thwack: 0.119, miss: 0.119, fall: 0.139, jump: 0.1, land: 0.127, beep: 0.111, go: 0.068, finish: 0.119, tick: 0.072,
  // the varied recordings, each at the level of the sound it grows from (a family's light and hard
  // takes are a few dB apart in the files themselves, on purpose)
  body1: 0.139, body2: 0.139, body3: 0.139, tumble: 0.12, slide: 0.1, clatter1: 0.09, clatter2: 0.09, poletick: 0.08,
  trunk1: 0.12, trunk2: 0.12, trunk3: 0.12, treehit: 0.11, needles: 0.09, shake: 0.09, twigs: 0.08, snap: 0.09, plop1: 0.1, plop2: 0.1,
  scrape: 0.08, rock1: 0.11, rock2: 0.11, log1: 0.11, log2: 0.11, thud1: 0.13, thud2: 0.13, thud3: 0.13, grunt: 0.09, hooves: 0.1,
  splash1: 0.1, slush: 0.09, skid: 0.07,
  plunge1: 0.11, plunge2: 0.11, carveice: 0.08, carveslush: 0.08, carvewater: 0.08,
  rush: 0.07, crowd: 0.05, cowbell: 0.035, cheer: 0.07, ohh: 0.06 };
// Jack 2026-12-17: "I am worried about the sounds tiring the ear." What tires it is the same
// steady noise for a long time, a bright top end, and many sounds landing at once. So:
//   settle  a surface's own loop eases down the longer you stay on it (to `low` of its level,
//           starting after `after` s, over `over` s) and comes back fresh on the next surface
//   top     the surface loops never go brighter than this (Hz): the scrape stays, the sizzle goes
//   most    at most this many sounds start within `within` s (a big fall in a tree stacks up);
//           the quietest extras are dropped. The fixed sounds (beeps, finish, miss, a tap)
//           always play.
export const EASE = { settle: { after: 4, over: 10, low: 0.55 }, top: 6500, most: 4, within: 0.25 };
// the carve: how loud and how open with speed (the game's speed units; a run goes 35 to 100)
export const CARVE = { from: 4, full: 60, quiet: 0.12, low: 900, high: 4000, tau: 0.12 };
// ...and with the turn (Jack: the hiss got tiring): it swells as the skis carve and drops to
// `glide` on a straight run. turn = how fast her sideways speed changes (smoothed), lo..hi.
export const TURN = { glide: 0.15, lo: 8, hi: 120, curve: 0.8, bright: 0.4 };
// ...and with what's underfoot (Jack's round 1, Q4): each surface changes the snow's hiss
// (carve: its level, lp: how open it is) and may add its own loop on top (layer, at mix), which
// follows the speed and, by turn (0 steady .. 1 only in turns), the carving. Crossfades as you go.
//   ice    the edges scraping a hard sheet       deep   powder: softer, darker, quieter
//   slush  wet heavy snow under the skis        water  skimming a pond: spray, no snow at all
export const SURFACE = {
  on: true, tau: 0.18,
  ice: { carve: 0.45, lp: 1.3, layer: 'carveice', mix: 0.8, turn: 0.6 },
  deep: { carve: 0.65, lp: 0.45 },
  well: { carve: 0.65, lp: 0.45 },
  moguls: { carve: 0.9, lp: 0.8 },
  slush: { carve: 0.35, lp: 0.6, layer: 'carveslush', mix: 0.9, turn: 0.3 },
  water: { carve: 0, lp: 1, layer: 'carvewater', mix: 0.9, turn: 0.2 },
};
export function setSurface(o = {}) { for (const k in o) { if (SURFACE[k] && typeof o[k] === 'object') Object.assign(SURFACE[k], o[k]); else SURFACE[k] = o[k]; } }
// the old note names the game still calls, and what each now plays
export const NAMES = { gate: 'swish', gatemiss: 'miss', brush: 'thwack', spill: 'fall', skijump: 'jump', tap: 'tick', select: 'tick' };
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
  loading = Promise.all(SFX.concat(VARIED).map(async name => {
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

// One sound: { pan -1..1, gain (times its level), rate (playback speed), delay (s),
// lp (a low-pass in Hz: a softer hit is duller), dur (stop after this long, easing out the way a
// slide slows: loudest at first, fading as it stops), loop (loop the file for dur) }
const ALWAYS = new Set(['beep', 'go', 'finish', 'miss', 'tick']);
let recent = [];      // start times (s) of the sounds just played, for EASE.most
// A mirrored remix shows the hill flipped, so what sounds on the left comes from the right.
let panSide = 1;
export const setPanFlip = on => { panSide = on ? -1 : 1; };
export function play(name, o = {}) {
  const b = bufs.get(name), dst = out();
  if (!dst) return;
  if (!b) { load(); return; }
  try {
    const { ac } = dst, t = ac.currentTime + 0.005 + (o.delay || 0);
    if (!ALWAYS.has(name)) {
      recent = recent.filter(x => Math.abs(x - t) < EASE.within);
      // a crowd already: only a sound at least as strong as most of it gets in
      if (recent.length >= EASE.most && (o.gain ?? 1) < 0.6) return;
      if (recent.length >= EASE.most + 1) return;
      recent.push(t);
    }
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; if (o.rate) src.playbackRate.value = o.rate;
    if (o.loop) { src.loop = true; src.loopStart = 0.03; src.loopEnd = b.duration - 0.03; }
    const level = LEVEL[name] * (o.gain ?? 1);
    g.gain.value = level;
    let head = g;
    if (o.lp && o.lp < 16000) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; f.connect(g); head = f; }
    let tail = g;
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan * panSide)); g.connect(p); tail = p; }
    src.connect(head); tail.connect(dst.out);
    if (o.dur) {
      // a slide slowing evenly: its loudness falls with the speed (a curve), gone at the stop
      const n = 12;
      g.gain.setValueAtTime(level, t);
      for (let i = 1; i <= n; i++) { const k = i / n; g.gain.linearRampToValueAtTime(level * Math.pow(1 - k, 1.6), t + o.dur * k); }
    }
    src.start(t);
    if (o.dur) src.stop(t + o.dur + 0.05);
    heard[name] = (heard[name] || 0) + 1;
  } catch { /* a missed sound is not worth stopping the game for */ }
}

// The carve: call every frame while a run is on, with the speed and whether the skis are on the
// snow. When the calls stop (paused, the finish, the menu) it fades out by itself.
let carve = null;   // { ac, src, lp, g, lay: { name: { src, g } } }
let fed = 0, watch = 0;
const LAYERS = ['carveice', 'carveslush', 'carvewater'];
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
export function carveAt(speed, onSnow, turn = TURN.hi, surf = null) {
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
    carve = { ac, src, lp, g, lay: {} };
    heard.carve = (heard.carve || 0) + 1;
  }
  const x = onSnow ? Math.max(0, Math.min(1, (speed - CARVE.from) / (CARVE.full - CARVE.from))) : 0;
  const u = Math.pow(Math.max(0, Math.min(1, (turn - TURN.lo) / (TURN.hi - TURN.lo))), TURN.curve);
  const on = onSnow && speed > CARVE.from, sf = (SURFACE.on && surf && SURFACE[surf]) || null;
  const t = carve.ac.currentTime, level = on ? LEVEL.carve * (CARVE.quiet + (1 - CARVE.quiet) * x) * (TURN.glide + (1 - TURN.glide) * u) : 0;
  const tau = sf || carve.sf ? Math.max(CARVE.tau, SURFACE.tau) : CARVE.tau;
  carve.g.gain.setTargetAtTime(level * (sf ? sf.carve ?? 1 : 1), t, tau);
  carve.lp.frequency.setTargetAtTime(Math.min(16000, CARVE.low * Math.pow(CARVE.high / CARVE.low, x * (1 - TURN.bright + TURN.bright * u)) * (sf ? sf.lp ?? 1 : 1)), t, tau);
  carve.sf = sf;
  // the surface's own loop on top; any other surface's loop fades out. The longer you stay on
  // one surface, the further its loop settles back (EASE.settle); a new surface starts fresh.
  const now = clock() / 1000, layer = sf && on ? sf.layer : null;
  // (a moment off it, between two patches of ice, doesn't count as a new surface)
  if (layer && (layer !== carve.layer || now - (carve.seen || 0) > 1.5)) { carve.since = now; carve.layer = layer; }
  if (layer) carve.seen = now;
  const S2 = EASE.settle, long = now - (carve.since || now);
  const settle = 1 - (1 - S2.low) * Math.max(0, Math.min(1, (long - S2.after) / S2.over));
  for (const name of LAYERS) {
    const want = sf && sf.layer === name && on ? LEVEL[name] * (sf.mix ?? 1) * settle * (CARVE.quiet + (1 - CARVE.quiet) * x) * (1 - (sf.turn ?? 0) + (sf.turn ?? 0) * u) : 0;
    let l = carve.lay[name];
    if (!l && want > 0 && bufs.has(name)) {
      const ls = carve.ac.createBufferSource(), lf = carve.ac.createBiquadFilter(), lg = carve.ac.createGain(), b = bufs.get(name);
      ls.buffer = b; ls.loop = true; ls.loopStart = 0.03; ls.loopEnd = b.duration - 0.03; lg.gain.value = 0;
      lf.type = 'lowpass'; lf.frequency.value = EASE.top; lf.Q.value = 0.5;
      ls.connect(lf); lf.connect(lg); lg.connect(dst.out); ls.start();
      l = carve.lay[name] = { src: ls, g: lg };
      heard[name] = (heard[name] || 0) + 1;
    }
    if (l) l.g.gain.setTargetAtTime(want, t, SURFACE.tau);
  }
  sound.awake();
}
export function carveStop() {
  if (!carve) return;
  const c = carve; carve = null;
  try {
    const t = c.ac.currentTime; c.g.gain.setTargetAtTime(0, t, 0.08); c.src.stop(t + 0.5);
    for (const l of Object.values(c.lay || {})) { l.g.gain.setTargetAtTime(0, t, 0.08); l.src.stop(t + 0.5); }
  } catch { /* gone */ }
}

// A steady sound that isn't the skis (the wind past her, a crowd): call every frame with how loud
// (0..1 of its level) and how open (a low-pass, Hz); when the calls stop it fades out (over
// `tau` s) by itself. Each runs through the same low-pass ceiling as the surface loops (EASE.top).
const loops = {};   // name -> { ac, src, g, lp, fed, tau }
let loopWatch = 0;
export function loopAt(name, k, lp = EASE.top, tau = 0.25) {
  const dst = out(), was = loops[name];
  if (!dst || !bufs.has(name)) { if (was && !dst) loopStop(name); if (!bufs.has(name)) load(); return; }
  if (!loopWatch && typeof setInterval !== 'undefined') loopWatch = setInterval(() => { for (const n of Object.keys(loops)) if (clock() - loops[n].fed > 150) loopStop(n); }, 100);
  let l = was;
  if (!l || l.ac !== dst.ac) {
    if (l) loopStop(name);
    if (!(k > 0.001)) return;
    const { ac } = dst, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), b = bufs.get(name);
    src.buffer = b; src.loop = true; src.loopStart = 0.03; src.loopEnd = b.duration - 0.03;
    // (each starts somewhere in its loop, so two runs never begin the same)
    f.type = 'lowpass'; f.frequency.value = Math.min(lp, EASE.top); f.Q.value = 0.5; g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(dst.out); src.start(0, Math.random() * (b.duration - 0.1));
    l = loops[name] = { ac, src, g, lp: f };
    heard[name] = (heard[name] || 0) + 1;
  }
  l.fed = clock(); l.tau = tau;
  const t = l.ac.currentTime;
  l.g.gain.setTargetAtTime(LEVEL[name] * Math.max(0, Math.min(1.5, k)), t, tau);
  l.lp.frequency.setTargetAtTime(Math.min(lp, EASE.top), t, tau);
}
export function loopStop(name) {
  const l = loops[name];
  if (!l) return;
  delete loops[name];
  try { const t = l.ac.currentTime, f = Math.max(0.08, l.tau || 0.08); l.g.gain.setTargetAtTime(0, t, f); l.src.stop(t + f * 6); } catch { /* gone */ }
}

// The game's old note names, caught: each plays its recording (or nothing), and the vibration
// still hears it.
const was = sound.play.bind(sound);
sound.play = (name, opts = {}) => {
  const to = NAMES[name];
  if (!to && !SILENT.has(name)) return was(name, opts);
  haptics.heard(name);
  if (!to) return undefined;
  if (opts.quiet) return undefined;     // felt only: slalomsfx.js plays its own sounds for it
  play(to, { pan: opts.side ? opts.side * 0.45 : 0 });
  return undefined;
};
switches.watch(() => { if (!switches.sounds) { carveStop(); for (const n of Object.keys(loops)) loopStop(n); } });
