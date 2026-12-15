// The Open hill's wild sounds (Jack's pick, round 2: sounds next): the grizzly's roar, growl and
// leap, ptarmigan wings, a fox's yip, a moose's grunt, the groomer's engine, a sluff's hiss, the
// wind in a whiteout, a lift's hum and the clack of its chairs, and chimes for the warming hut
// and a powder stash's bonus gates. Each is made here as samples, played quietly beside the
// music through sound.noise (so it follows the sound level, and plays nothing when sound is off).

import { sound } from '../core/sound.js';

// a little noise maker: white noise through one-pole filters
const white = () => Math.random() * 2 - 1;
function lowpass(cut, rate) { const a = Math.exp(-2 * Math.PI * cut / rate); let y = 0; return x => (y = (1 - a) * x + a * y); }
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
// make samples: f(t, i, rate) for dur seconds, eased in and out at the edges so nothing clicks
function make(dur, f) {
  return rate => {
    const n = Math.ceil(dur * rate), out = new Float32Array(n), edge = Math.min(n / 2, rate * 0.006);
    for (let i = 0; i < n; i++) out[i] = f(i / rate, i, rate) * Math.min(1, i / edge, (n - 1 - i) / edge);
    return out;
  };
}

// the grizzly
function roar() {
  let lp, lp2, ph = 0;
  return make(1.4, (t, i, rate) => {
    if (!i) { lp = lowpass(900, rate); lp2 = lowpass(140, rate); }
    const f = 92 - 26 * t + 6 * Math.sin(t * 37), cut = 1;
    ph += f / rate;
    const saw = 2 * (ph % 1) - 1, gr = 0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 28);
    const v = lp(saw * gr * 0.8 + white() * 0.5) * 1.6 + lp2(white()) * 2.2 * cut;
    return v * env(t, 0.12, 0.55) * 0.9;
  });
}
function growl() {
  let lp, ph = 0;
  return make(0.6, (t, i, rate) => {
    if (!i) lp = lowpass(420, rate);
    ph += (62 + 8 * Math.sin(t * 30)) / rate;
    const v = lp((2 * (ph % 1) - 1) * (0.55 + 0.45 * Math.sin(t * 2 * Math.PI * 24)) + white() * 0.4);
    return v * env(t, 0.06, 0.3) * 1.6;
  });
}
// snow breaking: a crunch of crackles
function crunch(dur = 0.4, bright = 2600) {
  let a, b;
  return make(dur, (t, i, rate) => {
    if (!i) { a = lowpass(bright, rate); b = lowpass(260, rate); }
    const x = white() * (Math.random() < 0.06 ? 3 : 0.6);
    return (a(x) - b(x)) * env(t, 0.005, dur * 0.35) * 1.2;
  });
}
// her leap: air rushing
function whoosh(dur = 0.45, lo = 350, hi = 3200) {
  let y = 0;
  return make(dur, (t, i, rate) => {
    const k = t / dur, cut = lo + (hi - lo) * Math.sin(Math.PI * k), a = Math.exp(-2 * Math.PI * cut / rate);
    y = (1 - a) * white() + a * y;
    return y * Math.sin(Math.PI * k) * 1.4;
  });
}
function thud() {
  let lp;
  return make(0.35, (t, i, rate) => {
    if (!i) lp = lowpass(500, rate);
    return (Math.sin(2 * Math.PI * (68 - 30 * t) * t) * 0.9 + lp(white()) * 1.4) * env(t, 0.004, 0.09);
  });
}
// claws and snow sliding: her miss
function skid() {
  let a, b;
  return make(0.55, (t, i, rate) => {
    if (!i) { a = lowpass(5000, rate); b = lowpass(900, rate); }
    const x = white();
    return (a(x) - b(x)) * (0.3 + 0.7 * Math.sin(Math.PI * t / 0.55)) * 0.9;
  });
}

// ptarmigan put up: a clatter of quick wingbeats, several birds, fading away
function wings(n = 5) {
  let a, b;
  const starts = Array.from({ length: n }, (_, k) => k * 0.06 + Math.random() * 0.05), rates = starts.map(() => 15 + Math.random() * 6);
  return make(1.1, (t, i, rate) => {
    if (!i) { a = lowpass(4200, rate); b = lowpass(1100, rate); }
    let am = 0;
    for (let k = 0; k < n; k++) { const e = t - starts[k]; if (e < 0) continue; am += Math.max(0, Math.sin(2 * Math.PI * rates[k] * e)) ** 3 * Math.exp(-e * 2.6); }
    const x = white();
    return (a(x) - b(x)) * am * 0.8;
  });
}
// a fox's yip, twice, far off
function yip() {
  let ph = 0;
  return make(0.42, (t, i, rate) => {
    const k = t < 0.12 ? t / 0.12 : t > 0.22 && t < 0.34 ? (t - 0.22) / 0.12 : -1;
    if (k < 0) return 0;
    ph += (850 + 650 * Math.sin(Math.PI * k)) / rate;
    return Math.sin(2 * Math.PI * ph) * Math.sin(Math.PI * k) * 0.35;
  });
}
// a moose (or an elk's) low grunt and breath
function grunt(elk = false) {
  let lp, ph = 0;
  return make(elk ? 0.9 : 0.7, (t, i, rate) => {
    if (!i) lp = lowpass(elk ? 1400 : 650, rate);
    const f = elk ? 380 + 900 * Math.sin(Math.PI * Math.min(1, t / 0.6)) : 105 - 25 * t;
    ph += f / rate;
    const v = elk ? Math.sin(2 * Math.PI * ph) * 0.45 : 2 * (ph % 1) - 1;
    return lp(v + white() * 0.35) * env(t, 0.05, elk ? 0.35 : 0.22) * 1.3;
  });
}

// the groomer: a diesel's beat, the tracks' squeak and clank, coming in and going out
function engine(dur = 3.4) {
  let lp, lp2, ph = 0;
  return make(dur, (t, i, rate) => {
    if (!i) { lp = lowpass(320, rate); lp2 = lowpass(3000, rate); }
    ph += 29 / rate;
    const pulse = Math.max(0, Math.sin(2 * Math.PI * ph)) ** 4;
    const clank = (t * 3.1) % 1 < 0.012 ? white() * 1.5 : 0;
    const v = lp(pulse * 2 + white() * 0.5) * 1.3 + lp2(clank) * 0.6;
    return v * Math.sin(Math.PI * t / dur) ** 0.7;
  });
}
// a sluff pouring: a long hiss with a rumble under it, swelling then gone
function pour(dur = 2.8) {
  let a, b, c;
  return make(dur, (t, i, rate) => {
    if (!i) { a = lowpass(2600, rate); b = lowpass(500, rate); c = lowpass(120, rate); }
    const x = white(), sw = Math.sin(Math.PI * Math.min(1, t / dur)) ** 0.8;
    return ((a(x) - b(x)) * 0.8 + c(white()) * 3) * sw * (0.8 + 0.2 * Math.sin(t * 11));
  });
}
// wind in a whiteout
function wind(dur = 4.5) {
  let y = 0;
  return make(dur, (t, i, rate) => {
    const cut = Math.max(90, 520 + 300 * Math.sin(t * 1.7) + 160 * Math.sin(t * 4.3)), a = Math.exp(-2 * Math.PI * cut / rate);
    y = (1 - a) * white() + a * y;
    return y * 2.2 * Math.sin(Math.PI * t / dur) * (0.7 + 0.3 * Math.sin(t * 2.3));
  });
}
// a lift going by: its motor's hum, a chair clacking over the wheel's sheaves
function lift(dur = 2.6) {
  let lp;
  const clacks = [0.6, 0.75, 1.7, 1.85];
  return make(dur, (t, i, rate) => {
    if (!i) lp = lowpass(1800, rate);
    let c = 0;
    for (const s of clacks) { const e = t - s; if (e >= 0 && e < 0.08) c += Math.sin(2 * Math.PI * 950 * e) * Math.exp(-e * 70) + white() * Math.exp(-e * 120) * 0.5; }
    const hum = Math.sin(2 * Math.PI * 100 * t) * 0.25 + Math.sin(2 * Math.PI * 200 * t) * 0.08;
    return (hum * Math.sin(Math.PI * t / dur) + lp(c) * 0.9);
  });
}
// a soft powder whump (into a stash)
function whump() {
  let lp;
  return make(0.5, (t, i, rate) => { if (!i) lp = lowpass(380, rate); return lp(white()) * env(t, 0.03, 0.14) * 3; });
}
// a chime, bell-like: notes in Hz, one after another
function chime(notes, gap = 0.11) {
  return make(0.25 + gap * notes.length + 0.9, t => {
    let v = 0;
    notes.forEach((f, k) => {
      const e = t - k * gap; if (e < 0) return;
      const d = Math.exp(-e * 3.2);
      v += (Math.sin(2 * Math.PI * f * e) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * e) * Math.exp(-e * 6) + 0.15 * Math.sin(2 * Math.PI * f * 5.4 * e) * Math.exp(-e * 10)) * d * Math.min(1, e / 0.004);
    });
    return v * 0.32;
  });
}

// what each thing sounds like, and how loud beside the music
const WILD_SOUNDS = {
  roar: [roar, 0.55], growl: [growl, 0.4], burst: [() => crunch(0.45, 3000), 0.4], lunge: [() => whoosh(0.45), 0.35], knock: [thud, 0.5], miss: [skid, 0.3],
  birds: [() => wings(5), 0.32], fox: [yip, 0.3], moose: [() => grunt(false), 0.35], elk: [() => grunt(true), 0.35],
  cat: [() => engine(3.4), 0.16], sluff: [() => pour(2.8), 0.5], sluffed: [() => crunch(0.4, 2000), 0.35], wind: [() => wind(4.5), 0.4], lift: [() => lift(2.6), 0.22],
  stash: [whump, 0.35], warm: [() => chime([784, 988, 1175]), 0.28], yard: [() => chime([659]), 0.3], bonus: [() => chime([1047, 1568], 0.08), 0.24],
};
// play one, by name (nothing if it isn't one)
export function wildSound(name) {
  const s = WILD_SOUNDS[name];
  if (s) sound.noise(s[0](), s[1]);
}
export const WILD_SOUND_NAMES = Object.keys(WILD_SOUNDS);
// for the options page: a sound's samples maker and its level, to play on its own
export const wildSamples = name => (WILD_SOUNDS[name] ? [WILD_SOUNDS[name][0](), WILD_SOUNDS[name][1]] : null);
