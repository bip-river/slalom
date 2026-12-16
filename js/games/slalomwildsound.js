// The Open hill's wild sounds. Most are real recordings (Jack, round 2: the made-up ones "sound
// terrible and fake"): the grizzly's roar, growl and snarl, the den's snow giving way, her landing
// and her skid, ptarmigan going up, a moose and an elk, the groomer, wind in a whiteout, a lift, a
// step into deep powder. Free recordings from Freesound, cut and evened out by
// tools/wildsounds/make.py into assets/sounds/wild/ (where each comes from: credits.html). The fox's
// yip and the chimes (a gold gate, the hut's yard, a chance back) are still made here: Jack liked
// those. Each plays quietly beside the music through sound.noise (so it follows the sound level, and
// plays nothing when sound is off).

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

// the recordings: fetched and decoded once (wildLoad, as an Open hill run starts), kept as samples
// at RATE, played at the sound's own rate (a straight line between samples where they differ)
const RECORDED = ['roar', 'growl', 'lunge', 'burst', 'knock', 'miss', 'birds', 'moose', 'elk', 'cat', 'wind', 'lift', 'stash'];
const RATE = 44100, got = new Map();
let loading = null;
function decode(buf) {
  const O = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
  if (!O) return Promise.resolve(null);
  const ac = new O(1, 1, RATE);
  return new Promise((ok, no) => { const p = ac.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); });
}
export function wildLoad() {
  if (loading || typeof fetch === 'undefined') return loading;
  loading = Promise.all(RECORDED.map(async name => {
    try {
      const r = await fetch(new URL('../../assets/sounds/wild/' + name + '.mp3', import.meta.url));
      if (!r.ok) return;
      const b = await decode(await r.arrayBuffer());
      if (b) got.set(name, { data: b.getChannelData(0).slice(), rate: b.sampleRate });
    } catch { /* that one stays quiet */ }
  }));
  return loading;
}
const recorded = name => rate => {
  const s = got.get(name);
  if (!s) return new Float32Array(1);
  if (s.rate === rate) return s.data;
  const k = s.rate / rate, n = Math.floor(s.data.length / k), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), f = p - j; out[i] = s.data[j] * (1 - f) + (s.data[j + 1] || 0) * f; }
  return out;
};

// what each thing sounds like, and how loud beside the music
const WILD_SOUNDS = {
  roar: 0.6, growl: 0.55, lunge: 0.5, burst: 0.45, knock: 0.55, miss: 0.4, birds: 0.45, moose: 0.5, elk: 0.45, cat: 0.35, wind: 0.45, lift: 0.35, stash: 0.4,
  fox: [yip, 0.3], warm: [() => chime([784, 988, 1175]), 0.28], yard: [() => chime([659]), 0.3], bonus: [() => chime([1047, 1568], 0.08), 0.24],
};
const entry = name => { const s = WILD_SOUNDS[name]; return s == null ? null : typeof s === 'number' ? [recorded(name), s] : [s[0](), s[1]]; };
// play one, by name (nothing if it isn't one, or its recording isn't in yet)
export function wildSound(name) {
  const s = entry(name);
  if (s && (!RECORDED.includes(name) || got.has(name))) sound.noise(s[0], s[1]);
  else if (RECORDED.includes(name)) wildLoad();
}
export const WILD_SOUND_NAMES = Object.keys(WILD_SOUNDS);
// for the options page: a sound's samples maker and its level, to play on its own (after wildLoad)
export const wildSamples = name => entry(name);
