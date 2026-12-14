// The instruments, as plain arithmetic. Each function works out the samples of
// one note; nothing here touches the browser, so the same sums run in the tests.
//
// Every instrument here was chosen by ear from recorded samples (four in the first
// audition, nine more in the second). This is the code that made those samples, changed
// only to take the sample rate as an argument.

// D major pentatonic from A3 to D6: thirteen steps, one per card rank.
export const SCALE = [220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];

const TAU = 2 * Math.PI;

// Eases the start in, and the end out if asked, so nothing clicks.
function ease(out, rate, attack, release = 0) {
  const a = Math.floor(attack * rate), r = Math.floor(release * rate), n = out.length;
  for (let i = 0; i < a && i < n; i++) out[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / a);
  for (let i = 0; i < r && i < n; i++) out[n - 1 - i] *= i / r;
  return out;
}

// Soft piano: a felt-hammer tone. Harmonics fall away quickly, each string is
// doubled a hair out of tune, and the note has a quick bloom then a long tail.
export function piano(f, vel, dur, rate = 44100, rnd = Math.random, release = 0) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  const stiff = 0.0003, top = Math.min(9, Math.floor(2800 / f));
  for (let k = 1; k <= top; k++) {
    const fk = k * f * Math.sqrt(1 + stiff * k * k);
    const amp = 0.5 * vel * Math.pow(k, -1.9) * Math.exp(-(k - 1) / (2.2 + 2.5 * vel));
    const tLong = 1.5 * Math.pow(220 / f, 0.4) / (1 + 0.4 * (k - 1)), tFast = tLong * 0.16;
    const dF = Math.exp(-1 / (tFast * rate)), dL = Math.exp(-1 / (tLong * rate));
    for (const cents of [-0.5, 0.6]) {
      const w = TAU * fk * Math.pow(2, cents / 1200) / rate, ph = rnd() * 0.5;
      // The sine is kept as a point turning round a circle: no sin() per sample.
      const cw = Math.cos(w), sw = Math.sin(w);
      let s = Math.sin(ph), c = Math.cos(ph), eF = 0.55 * amp, eL = 0.45 * amp;
      for (let i = 0; i < n; i++) {
        out[i] += (eF + eL) * s;
        const s2 = s * cw + c * sw; c = c * cw - s * sw; s = s2;
        eF *= dF; eL *= dL;
      }
    }
  }
  return ease(out, rate, 0.012, release);
}

// Electric piano: a struck tine. Bright for an instant, then round and bell-like.
export function epiano(f, vel, dur, rate = 44100, rnd = Math.random, release = 0) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  const soft = Math.min(1, 440 / f), level = 0.5 * 0.9 * vel;
  const dI = Math.exp(-1 / (0.2 * rate)), dF = Math.exp(-1 / (0.35 * rate));
  const dL = Math.exp(-1 / (1.9 * Math.pow(220 / f, 0.3) * rate));
  for (const cents of [-1.2, 1.2]) {
    const w = TAU * f * Math.pow(2, cents / 1200) / rate;
    const cw = Math.cos(w), sw = Math.sin(w);
    let s = 0, c = 1, I = (0.3 + 1.3 * vel) * soft, eF = 0.5, eL = 0.5;
    for (let i = 0; i < n; i++) {
      out[i] += level * (eF + eL) * Math.sin(w * i + I * s);
      const s2 = s * cw + c * sw; c = c * cw - s * sw; s = s2;
      I *= dI; eF *= dF; eL *= dL;
    }
  }
  return ease(out, rate, 0.007, release);
}

// Singing bowl: a few slowly beating partials, struck softly, ringing long.
// Each part is a pure tone: its pitch, its strength, and how fast it dies away.
// The parts come in pairs a fraction of a hertz apart, and each pair beats slowly.
// A pair always starts nearly in step (within BOWL_STEP of a cycle), as a struck
// bowl does: started out of step it would cancel itself, and a short note would
// come out almost silent.
export function bowlParts(f, dur) {
  const base = 2.6 * Math.pow(330 / f, 0.3) * (dur / 6), parts = [];
  for (const [ratio, amp, life] of [[1, 1, 1], [2.71, 0.2, 0.4], [5.15, 0.04, 0.2]]) {
    const fk = f * ratio;
    if (fk > 3000) continue;
    for (const beat of [-0.33, 0.33]) parts.push({ hz: fk + beat * (0.6 + ratio * 0.4), amp: 0.5 * amp, tau: base * life });
  }
  return parts;
}
export const BOWL_ATTACK = 0.03, BOWL_RELEASE = 0.2, BOWL_STEP = 1 / 6;

// The app plays the bowl's parts live (see sound.js); this is the same note as samples.
export function bowl(f, vel, dur, rate = 44100, rnd = Math.random) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  let ph = 0;
  bowlParts(f, dur).forEach((p, k) => {
    ph = k % 2 ? ph + (rnd() * 2 - 1) * BOWL_STEP * TAU : rnd() * TAU;
    const w = TAU * p.hz / rate, d = Math.exp(-1 / (p.tau * rate));
    const cw = Math.cos(w), sw = Math.sin(w);
    let s = Math.sin(ph), c = Math.cos(ph), e = p.amp * vel;
    for (let i = 0; i < n; i++) {
      out[i] += e * s;
      const s2 = s * cw + c * sw; c = c * cw - s * sw; s = s2;
      e *= d;
    }
  });
  return ease(out, rate, BOWL_ATTACK, BOWL_RELEASE);
}

// Flute: a soft breath of tone that swells in and fades, with a little vibrato.
export function flute(f, vel, dur, rate = 44100, rnd = Math.random) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  const rel = Math.min(0.35, dur * 0.45), att = Math.min(0.07, dur * 0.25);
  // the breath: hiss with its top taken off, kept the same whatever the sample rate
  const smooth = 1 - Math.exp(-TAU * 585 / rate), hiss = Math.sqrt(rate / 44100);
  let ph = 0, air = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const vib = 1 + 0.0035 * Math.min(1, Math.max(0, (t - 0.2) / 0.3)) * Math.sin(TAU * 5 * t);
    ph += TAU * f * vib / rate;
    air += smooth * ((rnd() * 2 - 1) * hiss - air);
    let env = t < att ? 0.5 - 0.5 * Math.cos(Math.PI * t / att) : 1;
    const left = dur - t;
    if (left < rel) env *= 0.5 - 0.5 * Math.cos(Math.PI * left / rel);
    const s = Math.sin(ph), c = Math.cos(ph);
    // the note, its octave and the fifth above that
    out[i] = vel * 0.8 * env * (s + 0.16 * 2 * s * c + 0.05 * (3 * s - 4 * s * s * s) + 0.05 * air);
  }
  return out;
}

// ---------- nine more instruments (December 2026) ----------
// First sketched in tools/audition/synth2.mjs, where Jack chose them by ear. The same
// sums, taking the sample rate as an argument.

// A short soft knock: hiss with its top taken off, dying away in a few thousandths of a second.
export function knock(out, level, hz, ms, rate, rnd) {
  const k = 1 - Math.exp(-TAU * hz / rate), n = Math.min(out.length, Math.floor(ms * 6 * rate / 1000));
  const hiss = Math.sqrt(rate / 44100), rise = 30 * rate / 44100;
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    a += k * ((rnd() * 2 - 1) * hiss - a); b += k * (a - b);
    out[i] += level * 3 * b * Math.exp(-i / (ms * rate / 1000)) * Math.min(1, i / rise);
  }
}

// A plucked string as the sum of its partials. Where it is plucked sets which partials
// sound (pick: 0.5 is the middle, mellow; near 0 is by the bridge, hollow and bright).
//   roll, cut  how quickly the partials fall away in strength
//   tau, damp  how long the note rings, and how much faster the high partials die
//   glide      the pitch starts this much sharp and settles (a hard-plucked or pressed string)
//   cents      more than one value makes a pair of strings a hair apart
//   fast       share of the sound that dies quickly, for a sharper "pluck then ring"
export function strung(f, vel, dur, rate, o = {}) {
  const { pick = 0.2, roll = 1.2, cut = 8, tau = 2, damp = 0.35, stiff = 0.00004, top = 5000, glide = 0, glideT = 0.06, cents = [0], fast = 0, level = 1 } = o;
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  const K = Math.max(1, Math.min(40, Math.floor(top / f))), bright = cut * (0.55 + 0.9 * vel), amps = [];
  let norm = 0;
  for (let k = 1; k <= K; k++) { const a = Math.sin(k * Math.PI * pick) / Math.pow(k, roll) * Math.exp(-(k - 1) / bright); amps.push(a); norm += Math.abs(a); }
  // While the pitch is still settling each sample needs its own sine; after that the
  // tone is kept as a point turning round a circle, which is far less work. And a partial
  // is only worked out until it has died away (to less than a millionth of its strength):
  // the high ones are gone in a fraction of a second.
  const bent = glide ? Math.min(n, Math.ceil(glideT * 7 * rate)) : 0;
  for (let k = 1; k <= K; k++) {
    const a = amps[k - 1] / norm;
    if (Math.abs(a) < 2e-4) continue;
    const fk = k * f * Math.sqrt(1 + stiff * k * k), tk = tau * Math.pow(220 / f, 0.35) / (1 + damp * (k - 1));
    const dS = Math.exp(-1 / (tk * rate)), dF = Math.exp(-1 / (tk * 0.18 * rate)), stop = Math.min(n, Math.ceil(tk * 14 * rate));
    for (const c of cents) {
      const w = TAU * fk * Math.pow(2, c / 1200) / rate, amp = a * vel * level / cents.length;
      let eS = 1 - fast, eF = fast, ph = 0, i = 0;
      for (; i < bent && i < stop; i++) { ph += w * (1 + glide * Math.exp(-i / (glideT * rate))); out[i] += amp * (eS + eF) * Math.sin(ph); eS *= dS; eF *= dF; }
      const cw = Math.cos(w), sw = Math.sin(w);
      let s = Math.sin(ph + w), co = Math.cos(ph + w);
      if (!bent) { s = 0; co = 1; }
      for (; i < stop; i++) { out[i] += amp * (eS + eF) * s; const s2 = s * cw + co * sw; co = co * cw - s * sw; s = s2; eS *= dS; eF *= dF; }
    }
  }
  return out;
}

// Struck metal: a few partials, each [ratio, strength, seconds it rings, share that dies
// quickly]. `beat` splits the main tone into a pair a little apart, so it shimmers;
// `settle` starts the pitch a touch sharp.
export function modes(f, vel, dur, rate, parts, { settle = 0, settleT = 0.03, beat = 0 } = {}) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  const bent = settle ? Math.min(n, Math.ceil(settleT * 7 * rate)) : 0;        // as in strung(): the slow sums only while the pitch settles
  for (const [ratio, amp, life, quick = 0] of parts) {
    if (f * ratio > 5000) continue;
    for (const off of beat && ratio === 1 ? [-beat, beat] : [0]) {
      const d = Math.exp(-1 / (life * rate)), dq = Math.exp(-1 / (life * 0.15 * rate)), stop = Math.min(n, Math.ceil(life * 14 * rate)), w = TAU * (f * ratio + off) / rate;
      let e = amp * vel * (1 - quick) / (off ? 2 : 1), eq = amp * vel * quick / (off ? 2 : 1), ph = 0, i = 0;
      for (; i < bent && i < stop; i++) { ph += w * (1 + settle * Math.exp(-i / (settleT * rate))); out[i] += (e + eq) * Math.sin(ph); e *= d; eq *= dq; }
      const cw = Math.cos(w), sw = Math.sin(w);
      let s = Math.sin(ph + w), co = Math.cos(ph + w);
      for (; i < stop; i++) { out[i] += (e + eq) * s; const s2 = s * cw + co * sw; co = co * cw - s * sw; s = s2; e *= d; eq *= dq; }
    }
  }
  return out;
}

// Harp, played delicately: plucked near the middle of the string with the pad of the finger.
export function harp(f, vel, dur, rate = 44100) {
  return ease(strung(f, vel, dur, rate, { pick: 0.42, roll: 1.7, cut: 4.5, tau: 3.4, damp: 0.3, top: 3600 }), rate, 0.004, 0.08);
}

// Classical guitar: nylon string, a little "pluck then ring", and the body answering low down.
export function guitar(f, vel, dur, rate = 44100) {
  const out = strung(f, vel, dur, rate, { pick: 0.23, roll: 1.3, cut: 6.5, tau: 2.1, damp: 0.5, top: 4500, glide: 0.0012, glideT: 0.04, fast: 0.25 });
  const n = Math.min(out.length, Math.floor(0.6 * rate));
  for (const [hz, amp, t] of [[105, 0.10, 0.09], [208, 0.07, 0.07]]) {
    const w = TAU * hz / rate;
    for (let i = 0; i < n; i++) out[i] += vel * amp * Math.exp(-i / (t * rate)) * Math.sin(w * i);
  }
  return ease(out, rate, 0.002, 0.06);
}

// Koto: plucked close to the bridge with a pick, so hollow and clear; the pitch starts
// a touch sharp and settles, and the first bite fades into a long quiet ring.
export function koto(f, vel, dur, rate = 44100, rnd = Math.random) {
  const out = strung(f, vel, dur, rate, { pick: 0.11, roll: 1.3, cut: 5, tau: 2.0, damp: 0.33, top: 4500, glide: 0.007, glideT: 0.11, fast: 0.4 });
  knock(out, vel * 0.03, 1800, 4, rate, rnd);
  return ease(out, rate, 0.0015, 0.06);
}

// Mountain dulcimer: a pair of melody strings a hair apart, strummed across two quiet
// drone strings on D and A, which sound under every note. (The drones are the same for
// every note of a given strength and length, so they are worked out once and kept.)
const drones = new Map();
function droning(vel, dur, rate) {
  const key = `${vel}/${dur}/${rate}`;
  let d = drones.get(key);
  if (!d) {
    const o = { pick: 0.16, roll: 1.2, cut: 5, tau: 1.5, damp: 0.4, top: 3200 }, a = strung(220.0, vel, dur, rate, { ...o, level: 0.17 }), at = Math.floor(0.012 * rate);
    d = strung(146.83, vel, dur, rate, { ...o, level: 0.2 });
    for (let i = 0; i + at < d.length; i++) d[i + at] += a[i];
    if (drones.size >= 6) drones.delete(drones.keys().next().value);
    drones.set(key, d);
  }
  return d;
}
export function dulcimer(f, vel, dur, rate = 44100) {
  const out = Float32Array.from(droning(vel, dur, rate)), n = out.length, at = Math.floor(0.024 * rate);
  const tune = strung(f, vel, dur, rate, { pick: 0.15, roll: 1.2, cut: 7, tau: 2.3, damp: 0.32, top: 4500, cents: [-3, 3], fast: 0.15 });
  for (let i = 0; i + at < n; i++) out[i + at] += tune[i];
  return ease(out, rate, 0.0015, 0.06);
}

// Kalimba: a thumb-plucked steel tine on a small wooden box. A soft tick, then a warm round note.
export function kalimba(f, vel, dur, rate = 44100, rnd = Math.random) {
  const k = Math.pow(330 / f, 0.4);
  const out = modes(f, vel, dur, rate, [[1, 1, 1.15 * k, 0.3], [2, 0.03, 0.4 * k], [6.27, 0.1 * Math.min(1, 660 / f), 0.06]]);
  knock(out, vel * 0.05, 900, 5, rate, rnd);
  return ease(out, rate, 0.003, 0.06);
}

// Handpan: the note with its octave and twelfth, a slow breathing in the main tone, and
// the soft pat of the hand.
export function handpan(f, vel, dur, rate = 44100, rnd = Math.random) {
  const k = Math.pow(330 / f, 0.3);
  const out = modes(f, vel * 0.75, dur, rate, [[1, 1, 1.7 * k], [2, 0.5, 1.2 * k], [3, 0.28, 0.8 * k], [4.02, 0.05, 0.25 * k]], { settle: 0.004, beat: 0.25 });
  knock(out, vel * 0.05, 700, 9, rate, rnd);
  return ease(out, rate, 0.005, 0.08);
}

// A blown pipe: a nearly pure tone with a few overtones, a pitch that slides up into the
// note and droops at the end, a slow vibrato, and a little breath.
// The breath is hiss kept low and close around the note, with its top taken off twice
// over, and it is quiet: about 28 dB under the tone. As first built (and auditioned) it was
// 13 dB under, and 6 dB under as each note began, with up to half of it above 2 kHz. On an
// iPhone's speaker, held under other instruments, Jack heard that as a harsh fuzz (0.8.1).
function blown(f, vel, dur, rate, rnd, o) {
  const { parts, breath, puff = 0, scoop, scoopT, fall, fallT, vib, depth, vibAt = 0.25, vibGrow = 0.5, trem, att, rel, swell = 0 } = o;
  const n = Math.floor(dur * rate), out = new Float32Array(n), A = Math.min(att, dur * 0.3), R = Math.min(rel, dur * 0.45);
  const air = new Float32Array(n), lo = 1 - Math.exp(-TAU * f * 0.6 / rate), hi = 1 - Math.exp(-TAU * Math.min(f * 2, 1400) / rate);
  let a = 0, a2 = 0, b = 0, sum = 0;
  for (let i = 0; i < n; i++) { a += hi * ((rnd() * 2 - 1) - a); a2 += hi * (a - a2); b += lo * (a2 - b); air[i] = a2 - b; sum += air[i] * air[i]; }
  const airGain = 0.707 / Math.sqrt(sum / n || 1);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, left = dur - t;
    const cents = scoop * Math.exp(-t / scoopT) + (left < fallT ? fall * (1 - left / fallT) ** 2 : 0);
    const v = t > vibAt ? Math.min(1, (t - vibAt) / vibGrow) : 0, lfo = Math.sin(TAU * vib * t);
    ph += TAU * f * Math.pow(2, cents / 1200) * (1 + depth * v * lfo) / rate;
    let env = t < A ? 0.5 - 0.5 * Math.cos(Math.PI * t / A) : 1;
    if (left < R) env *= 0.5 - 0.5 * Math.cos(Math.PI * left / R);
    if (swell) env *= 1 - swell + swell * Math.sin(Math.PI * Math.min(1, t / dur));
    let tone = 0;
    for (let k = 0; k < parts.length; k++) tone += parts[k] * Math.sin((k + 1) * ph);
    out[i] = vel * 0.8 * env * (1 - trem * v * (0.5 + 0.5 * lfo)) * (tone + air[i] * airGain * (breath + puff * Math.exp(-t / 0.08)));
  }
  return out;
}

// Native American-style flute: warm, sliding up into each note, with a slow vibrato.
export function naflute(f, vel, dur, rate = 44100, rnd = Math.random) {
  return blown(f, vel, dur, rate, rnd, { parts: [1, 0.09, 0.07, 0.015], breath: 0.04, scoop: -35, scoopT: 0.09, fall: -22, fallT: 0.14, vib: 4.3, depth: 0.005, trem: 0.08, att: 0.085, rel: 0.4 });
}

// Shakuhachi (a bamboo flute): a wider bend into the note, a swell through it and a slow,
// wide vibrato.
export function shakuhachi(f, vel, dur, rate = 44100, rnd = Math.random) {
  return blown(f, vel, dur, rate, rnd, { parts: [1, 0.26, 0.13, 0.05], breath: 0.04, puff: 0.1, scoop: -70, scoopT: 0.14, fall: -45, fallT: 0.2, vib: 3.7, depth: 0.008, vibAt: 0.3, vibGrow: 0.6, trem: 0.14, att: 0.06, rel: 0.45, swell: 0.22 });
}

// Glass armonica: a wetted finger on a turning glass bowl. The note swells in slowly,
// shimmers a little while held, and rings on after the finger lifts (GLASS_TAIL seconds
// more than the length asked for).
export const GLASS_TAIL = 1.5;
export function glass(f, vel, dur, rate = 44100, rnd = Math.random) {
  const n = Math.floor((dur + GLASS_TAIL) * rate), out = new Float32Array(n);
  const att = Math.min(0.22, dur * 0.45), slow = 1 - Math.exp(-TAU * 6 / rate), hiss = Math.sqrt(rate / 44100);
  let wob = 0, p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const env = t < att ? 0.5 - 0.5 * Math.cos(Math.PI * t / att) : t < dur ? 1 : Math.exp(-(t - dur) / 0.42);
    wob += slow * ((rnd() * 2 - 1) * hiss - wob);
    p1 += TAU * (f - 0.35) / rate; p2 += TAU * (f + 0.35) / rate;
    let tone = 0.5 * Math.sin(p1) + 0.5 * Math.sin(p2);
    if (f * 2.32 < 4000) tone += 0.05 * Math.sin(2.32 * p1);
    if (f * 4.25 < 4000) tone += 0.012 * Math.sin(4.25 * p2);
    out[i] = vel * 0.8 * env * (1 + (t < dur ? 6 * wob : 0)) * tone;
  }
  return ease(out, rate, 0.001, 0.25);
}

// A small hall (the Freeverb design): eight echoes that feed back and four that
// smear, on each side. This returns what the hall does to a single click, which
// the browser then applies to everything played. The delay lengths are written
// for 44,100 samples a second and stretched for other rates.
const ECHOES = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], SMEARS = [556, 441, 341, 225];

export function hallImpulse({ room, damp, wet }, rate = 44100, longest = 4) {
  const k = rate / 44100, max = Math.floor(longest * rate), block = 4096;
  const d = Math.pow(damp, 1 / k), dark = 1 - Math.pow(0.7, 1 / k);
  const sides = [0, 23].map(spread => ({
    out: new Float32Array(max), low: 0,
    combs: ECHOES.map(len => new Float32Array(Math.round((len + spread) * k))),
    passes: SMEARS.map(len => new Float32Array(Math.round((len + spread) * k))),
    ci: new Int32Array(ECHOES.length), cs: new Float64Array(ECHOES.length), pi: new Int32Array(SMEARS.length),
  }));
  let n = 0;
  while (n < max) {
    const end = Math.min(max, n + block);
    let peak = 0;
    for (const S of sides) {
      const { out, combs, passes, ci, cs, pi } = S;
      let low = S.low;
      for (let i = n; i < end; i++) {
        const x = i === 0 ? 1 : 0;
        let y = 0;
        for (let c = 0; c < combs.length; c++) {
          const b = combs[c], j = ci[c], v = b[j];
          const s = cs[c] = v * (1 - d) + cs[c] * d;
          b[j] = x + s * room;
          ci[c] = j + 1 === b.length ? 0 : j + 1;
          y += v;
        }
        for (let a = 0; a < passes.length; a++) {
          const b = passes[a], j = pi[a], v = b[j];
          b[j] = y + v * 0.5;
          pi[a] = j + 1 === b.length ? 0 : j + 1;
          y = v - y;
        }
        low += dark * (y - low);               // a darker tail
        const o = out[i] = wet * 3 * low;
        if (o > peak) peak = o; else if (-o > peak) peak = -o;
      }
      S.low = low;
    }
    n = end;
    if (n > rate * 0.5 && peak < 2e-5) break;  // the tail has died away
  }
  return sides.map(S => S.out.subarray(0, n));
}
// How much of each note is sent into the hall.
export const HALL_SEND = 0.015;

// The instruments on offer, in the order the sound menu shows them.
//   vel, len  how hard and how long this instrument plays a written note
//   gain      level, matched by measurement so all are equally loud (three are set a
//             touch lower, so their fullest chord, the win, stays under the limiter)
//   hall      the room it is heard in
//   make      works out a note as samples; layers are the strengths it is worked
//             out at (a note's strength changes its tone a little, as well as its level)
//   shaped    the note's length changes its shape, so each length is worked out separately
//   tail      it rings on this many seconds after its written length
//   parts     the note is a handful of pure tones, played live
const ROOM = (room, damp, wet) => ({ room, damp, wet });
export const INSTRUMENTS = {
  piano: { name: 'Soft piano', hint: 'Felt hammers', vel: 1, len: 1, gain: 0.73, hall: ROOM(0.84, 0.5, 0.26), make: piano, layers: [0.4], fade: 0.05 },
  bowls: { name: 'Singing bowls', hint: 'A long, slow ring', vel: 0.9, len: 1.6, gain: 0.48, hall: ROOM(0.9, 0.4, 0.32), parts: bowlParts },
  epiano: { name: 'Electric piano', hint: 'Round and bell-like', vel: 1, len: 1, gain: 0.75, hall: ROOM(0.84, 0.5, 0.26), make: epiano, layers: [0.28, 0.44], fade: 0.05 },
  flute: { name: 'Flute', hint: 'A soft breath', vel: 0.8, len: 0.34, gain: 0.52, hall: ROOM(0.88, 0.4, 0.34), make: flute, shaped: true },
  naflute: { name: 'Native American-style flute', hint: 'Warm, sliding into each note', vel: 0.8, len: 0.45, gain: 0.33, hall: ROOM(0.9, 0.4, 0.36), make: naflute, shaped: true },
  shakuhachi: { name: 'Shakuhachi', hint: 'Bamboo, with a swell', vel: 0.8, len: 0.5, gain: 0.32, hall: ROOM(0.9, 0.38, 0.36), make: shakuhachi, shaped: true },
  harp: { name: 'Harp', hint: 'Plucked softly', vel: 0.95, len: 1.2, gain: 0.4, hall: ROOM(0.88, 0.42, 0.32), make: harp, layers: [0.24, 0.4], fade: 0.08 },
  handpan: { name: 'Handpan', hint: 'Steel, played by hand', vel: 1, len: 1, gain: 0.56, hall: ROOM(0.86, 0.45, 0.3), make: handpan, layers: [0.4], fade: 0.08 },
  dulcimer: { name: 'Mountain dulcimer', hint: 'Over two drone strings', vel: 0.9, len: 0.9, gain: 1.02, hall: ROOM(0.84, 0.5, 0.26), make: dulcimer, layers: [0.24, 0.4], fade: 0.06 },
  kalimba: { name: 'Kalimba', hint: 'A thumb piano', vel: 1.05, len: 0.7, gain: 0.56, hall: ROOM(0.86, 0.45, 0.3), make: kalimba, layers: [0.4], fade: 0.06 },
  koto: { name: 'Koto', hint: 'Plucked, hollow and clear', vel: 0.9, len: 1, gain: 1.2, hall: ROOM(0.86, 0.45, 0.28), make: koto, layers: [0.24, 0.4], fade: 0.06 },
  guitar: { name: 'Classical guitar', hint: 'Nylon strings', vel: 0.95, len: 0.9, gain: 0.84, hall: ROOM(0.84, 0.5, 0.26), make: guitar, layers: [0.24, 0.4], fade: 0.06 },
  glass: { name: 'Glass armonica', hint: 'A finger on wet glass', vel: 0.75, len: 0.45, gain: 0.53, hall: ROOM(0.9, 0.38, 0.36), make: glass, shaped: true, tail: GLASS_TAIL },
};
export const DEFAULT_INSTRUMENT = 'piano';

// Accordion: two reeds a few cents apart (the slow beating is its shimmer) and a quieter
// one an octave up; a reed's buzz is every harmonic, falling away, with the top taken off
// so it stays warm. The bellows sway the level a little. Chosen from the auditions of
// 2026-12-08 (tools/audition/newcomers.mjs, 0.4% of its sound above 2 kHz).
export function accordion(f, vel, dur, rate = 44100) {
  const n = Math.floor(dur * rate), out = new Float32Array(n);
  for (const [mult, cents, level] of [[1, -5, 1], [1, 6, 0.9], [2, 0, 0.3]]) {
    const f0 = f * mult * Math.pow(2, cents / 1200);
    for (let k = 1; k * f0 < 3600 && k <= 14; k++) {
      const w = TAU * k * f0 / rate, a = level * Math.pow(k, -1.25) * Math.exp(-k * f0 / 2600);
      for (let i = 0; i < n; i++) out[i] += a * Math.sin(w * i + k);
    }
  }
  for (let i = 0; i < n; i++) out[i] *= vel * 0.22 * (1 + 0.05 * Math.sin(TAU * 0.7 * i / rate));
  return ease(out, rate, 0.05, 0.14);
}

// Steel pan: a struck steel note, its octave and a twelfth ringing together, the pitch
// settling as the dent springs back. Chosen from the same auditions (none of it above 2 kHz).
export function steelpan(f, vel, dur, rate = 44100) {
  const k = Math.pow(440 / f, 0.3);
  return ease(modes(f, vel * 0.7, dur, rate, [[1, 1, 0.9 * k], [2, 0.6, 0.55 * k], [3, 0.22, 0.3 * k], [4, 0.1, 0.16 * k]], { settle: 0.006, beat: 0.6 }), rate, 0.002, 0.08);
}
