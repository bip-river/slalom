// Instruments built in code for the Scores (see core/score.js). Plain arithmetic: each
// takes a pitch in Hz, a strength, a length in seconds and the sample rate, and returns
// the note as samples. These are the voices Jack approved by ear in the Score auditions.
// The single instruments (core/instruments.js) can all be played in a Score too.
import { bowl, accordion, steelpan, epiano, piano, flute, naflute, shakuhachi, harp, handpan, dulcimer, kalimba, koto, guitar, glass, strung, modes, knock } from './instruments.js';

const TAU = 2 * Math.PI;

function ease(out, attack, release, rate) {
  const a = Math.floor(attack * rate), r = Math.floor(release * rate), n = out.length;
  for (let i = 0; i < a && i < n; i++) out[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / a);
  for (let i = 0; i < r && i < n; i++) out[n - 1 - i] *= i / r;
  return out;
}

export const VOICES = {
  // ---- game-chip voices, kept soft ----
  chip(f, vel, dur, rate, rnd, { duty = 0.25, vib = 0, tau = 0.5 } = {}) {
    const n = Math.floor(dur * rate), out = new Float32Array(n), K = Math.max(1, Math.floor(4500 / f));
    for (let k = 1; k <= K; k++) {
      const a = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty) * (1 - 0.6 * k / (K + 1));
      if (Math.abs(a) < 1e-3) continue;
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / rate, wob = vib ? 1 + 0.006 * vib * Math.sin(TAU * 6 * t) * Math.min(1, t / 0.15) : 1;
        ph += TAU * k * f * wob / rate;
        out[i] += a * Math.sin(ph);
      }
    }
    for (let i = 0; i < n; i++) { const t = i / rate; out[i] *= vel * 0.5 * (0.55 + 0.45 * Math.exp(-t / 0.05)) * Math.exp(-t / tau); }
    return ease(out, 0.002, 0.03, rate);
  },
  chipBass(f, vel, dur, rate) {
    const n = Math.floor(dur * rate), out = new Float32Array(n);
    for (let k = 1, sign = 1; k * f < 3000 && k <= 15; k += 2, sign = -sign) {
      const w = TAU * k * f / rate, a = sign * 8 / (Math.PI * Math.PI * k * k);
      for (let i = 0; i < n; i++) out[i] += a * Math.sin(w * i);
    }
    for (let i = 0; i < n; i++) out[i] *= vel * 0.9 * Math.exp(-i / (0.6 * rate));
    return ease(out, 0.004, 0.04, rate);
  },
  // A drum made from a falling tone, with no hiss in it.
  chipThump(f, vel, dur, rate) {
    const n = Math.floor(0.12 * rate), out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / rate; ph += TAU * (90 + 170 * Math.exp(-t / 0.025)) / rate; out[i] = vel * 0.8 * (Math.asin(Math.sin(ph)) * 2 / Math.PI) * Math.exp(-t / 0.05); }
    return ease(out, 0.002, 0.02, rate);
  },
  chipPad(f, vel, dur, rate) {
    const n = Math.floor(dur * rate), out = new Float32Array(n);
    for (const cents of [-6, 6]) for (let k = 1; k * f < 2200 && k <= 9; k += 2) {
      const w = TAU * k * f * Math.pow(2, cents / 1200) / rate, a = 1 / (k * k);
      for (let i = 0; i < n; i++) out[i] += a * Math.sin(w * i);
    }
    for (let i = 0; i < n; i++) out[i] *= vel * 0.3;
    return ease(out, 0.35, 0.8, rate);
  },

  // ---- a music box, and a small steel bar struck with a hard mallet ----
  musicbox(f, vel, dur, rate, rnd) {
    const k = Math.pow(880 / f, 0.35);
    const out = modes(f, vel, dur, rate, [[1, 1, 1.5 * k, 0.15], [2.0, 0.07, 0.8 * k], [3.0, 0.03, 0.5 * k], [6.27, 0.09 * Math.min(1, 1300 / f), 0.1]]);
    knock(out, vel * 0.03, 2500, 2, rate, rnd);
    return ease(out, 0.0015, 0.08, rate);
  },
  glock(f, vel, dur, rate) {
    const k = Math.pow(1000 / f, 0.3);
    return ease(modes(f, vel, dur, rate, [[1, 1, 2.2 * k, 0.1], [2.76, 0.22, 0.7 * k], [5.4, 0.06, 0.2]]), 0.001, 0.1, rate);
  },

  // ---- bluegrass strings ----
  // Banjo: a steel string picked near the bridge over a drum skin. Bright, quick to die.
  banjo(f, vel, dur, rate) {
    const out = strung(f, vel, dur, rate, { pick: 0.09, roll: 0.95, cut: 13, tau: 0.5, damp: 0.5, top: 5200, fast: 0.45, glide: 0.004, glideT: 0.02 });
    const thump = Math.min(out.length, Math.floor(0.05 * rate));       // the skin
    for (let i = 0; i < thump; i++) out[i] += vel * 0.12 * Math.sin(TAU * 310 * i / rate) * Math.exp(-i / (0.012 * rate));
    return ease(out, 0.001, 0.05, rate);
  },
  // Mandolin: pairs of steel strings a hair apart, picked.
  mandolin(f, vel, dur, rate) {
    return ease(strung(f, vel, dur, rate, { pick: 0.13, roll: 1.05, cut: 10, tau: 0.75, damp: 0.42, top: 5200, cents: [-4, 4], fast: 0.3 }), 0.001, 0.05, rate);
  },
  // The mandolin's off-beat "chop": the strings struck and stopped at once.
  chop(f, vel, dur, rate) {
    return ease(strung(f, vel, 0.12, rate, { pick: 0.13, roll: 1.0, cut: 9, tau: 0.045, damp: 0.6, top: 4500, cents: [-4, 4] }), 0.001, 0.03, rate);
  },

  // ---- soft synthesizers ----
  synthPad(f, vel, dur, rate, rnd) {
    const n = Math.floor(dur * rate), out = new Float32Array(n);
    for (const cents of [-9, 0, 8]) for (let k = 1; k * f < 1800 && k <= 10; k++) {
      const w = TAU * k * f * Math.pow(2, cents / 1200) / rate, a = Math.pow(k, -1.7), ph = rnd() * TAU;
      for (let i = 0; i < n; i++) out[i] += a * Math.sin(w * i + ph);
    }
    for (let i = 0; i < n; i++) out[i] *= vel * 0.12 * (1 + 0.15 * Math.sin(TAU * 0.23 * i / rate));
    return ease(out, 0.7, 1.6, rate);
  },
  synthLead(f, vel, dur, rate) {
    const n = Math.floor(dur * rate), out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate; ph += TAU * f * (1 + 0.004 * Math.sin(TAU * 5 * t) * Math.min(1, t / 0.4)) / rate;
      out[i] = vel * 0.5 * (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph));
    }
    return ease(out, 0.07, 0.35, rate);
  },
  synthPluck(f, vel, dur, rate) {
    const n = Math.floor(dur * rate), out = new Float32Array(n);
    for (let k = 1; k * f < 3000 && k <= 8; k++) {
      const w = TAU * k * f / rate, d = Math.exp(-1 / (0.22 / k * rate));
      let e = 1 / (k * k);
      for (let i = 0; i < n; i++) { out[i] += e * Math.sin(w * i); e *= d; }
    }
    for (let i = 0; i < n; i++) out[i] *= vel * 0.6;
    return ease(out, 0.003, 0.05, rate);
  },
  synthSub(f, vel, dur, rate) {
    const n = Math.floor(dur * rate), out = new Float32Array(n), w = TAU * f / rate;
    for (let i = 0; i < n; i++) out[i] = vel * 0.7 * (Math.sin(w * i) + 0.25 * Math.sin(2 * w * i)) * Math.exp(-i / (0.9 * rate));
    return ease(out, 0.02, 0.15, rate);
  },

  // the app's single instruments: some Scores are written for them, and any of them can
  // take a Score's lead
  epiano: (f, vel, dur, rate, rnd) => epiano(f, vel, dur, rate, rnd, 0.05),
  piano: (f, vel, dur, rate, rnd) => piano(f, vel, dur, rate, rnd, 0.05),
  // The quiet sound of a touch (core/score.js): a short soft knock on a pitch, heard the
  // moment the player moves, before the move's music lands on the beat.
  touch(f, vel, dur, rate, rnd) {
    const out = modes(f, vel * 0.5, dur, rate, [[1, 1, 0.05], [2.76, 0.25, 0.02], [5.4, 0.08, 0.01]]);
    knock(out, vel * 0.04, 1500, 3, rate, rnd);
    return ease(out, 0.001, 0.02, rate);
  },
  flute, naflute, shakuhachi, harp, handpan, dulcimer, kalimba, koto, guitar, glass,
  // the singing bowl of the single instruments, for a Score that rings chords on bowls
  bowl,
  // chosen from the new-instrument auditions (2026-12-08): Island's steel pan, Café's accordion
  accordion, steelpan,
};

// Voices whose tone, and not only loudness, changes with strength. Every other voice is
// worked out once per pitch and length and turned up or down as it is played.
export const SHAPED = new Set(['epiano', 'piano', 'banjo', 'mandolin', 'chop', 'harp', 'dulcimer', 'koto', 'guitar']);

// How loud each instrument is that can take over a Score's tune (a written strength of 1,
// by its loudest fifth of a second; tools/audition/loud.mjs measures this, and each
// Score's own `loud`). A swapped lead is set to play as loud as the one it replaces.
export const LOUD = { piano: 0.2158, epiano: 0.2041, flute: 0.2411, naflute: 0.2393, shakuhachi: 0.2353, harp: 0.2288, handpan: 0.2331, dulcimer: 0.1104, kalimba: 0.2358, koto: 0.1228, guitar: 0.1556, glass: 0.2420 };
// The same measure for the other instruments a Score may offer in place of its lead
// (LEADS in core/sound.js), each as the part is written there.
export const LEAD_LOUD = { mandolin: 0.0684, hollow: 0.0561, synth: 0.1526, concertflute: 0.0811, clarinet: 0.0931, violins: 0.0659, violin: 0.0741, fiddle: 0.0754, whistle: 0.0608, sax: 0.0909, trumpet: 0.0613 };
