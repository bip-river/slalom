// The loudspeaker side of a Score: turns the notes core/score.js asks for into sound.
// Three kinds of instrument:
//   built in code    short and struck notes are worked out once (core/voices.js) and kept
//   held synthesizer pads and held leads are played by the browser's own oscillators,
//                    which costs no memory and no waiting
//   recorded         a real instrument's nearest recorded note (core/recordings.js), played
//                    faster or slower for the pitch, eased in and out, its edge taken off
// Everything goes through one small hall and a safety limiter.
import { hallImpulse, HALL_SEND, GLASS_TAIL } from './instruments.js';
import { VOICES, SHAPED } from './voices.js';
import { ScorePlayer } from './score.js';
import { RECORDED, nearest, numbered } from './recordings.js';
import { ENDINGS } from '../scores/endings.js';

const MAX_VOICES = 64;     // notes allowed to ring at once (each part also has its own, smaller limit)
const BUDGET = 12e6;       // samples of worked-out notes kept in memory
const LIMITER_LIFT = 1.1356;
const kept = new Map(), halls = new Map();
let held = 0;

// Held voices as the browser's oscillators: the strengths of the harmonics, how many
// copies a hair apart, and how the note swells in and dies away.
const LIVE = {
  synthPad: { parts: f => harmonics(f, 1800, 10, k => Math.pow(k, -1.7)), cents: [-9, 0, 8], level: 0.12, attack: 0.7, release: 1.6, breathe: [0.23, 0.15] },
  chipPad: { parts: f => harmonics(f, 2200, 9, k => (k % 2 ? 1 / (k * k) : 0)), cents: [-6, 6], level: 0.3, attack: 0.35, release: 0.8 },
  synthLead: { parts: () => [0, 1, 0.22, 0.08], cents: [0], level: 0.5, attack: 0.07, release: 0.35, vibrato: [5, 0.004, 0.4] },
};
function harmonics(f, top, most, amp) { const a = [0]; for (let k = 1; k * f < top && k <= most; k++) a.push(amp(k)); return a; }
const waves = new Map();
function wave(ac, id, f) {
  const key = id + '/' + f.toFixed(2) + '/' + ac.sampleRate;
  let w = waves.get(key);
  if (!w) {
    const parts = LIVE[id].parts(f), imag = new Float32Array(Math.max(2, parts.length));
    imag.set(parts);
    w = ac.createPeriodicWave(new Float32Array(imag.length), imag, { disableNormalization: true });
    if (waves.size > 200) waves.clear();
    waves.set(key, w);
  }
  return w;
}

function stored(ac, n) {
  const vel = SHAPED.has(n.voice) ? Math.max(0.1, Math.round(n.vel * 10) / 10) : 1;
  const key = `${n.voice}|${n.opt ? JSON.stringify(n.opt) : ''}|${n.f.toFixed(2)}|${n.len.toFixed(2)}|${vel}|${ac.sampleRate}`;
  let b = kept.get(key);
  if (b) { kept.delete(key); kept.set(key, b); return { b, vel }; }
  const data = VOICES[n.voice](n.f, vel, n.len, ac.sampleRate, Math.random, n.opt);
  b = ac.createBuffer(1, data.length, ac.sampleRate);
  b.getChannelData(0).set(data);
  kept.set(key, b); held += data.length;
  for (const [k, old] of kept) { if (held <= BUDGET) break; kept.delete(k); held -= old.length; }
  return { b, vel };
}

function hall(ac, S) {
  const key = JSON.stringify(S.hall) + '/' + ac.sampleRate;
  let buf = halls.get(key);
  if (!buf) {
    const [l, r] = hallImpulse(S.hall, ac.sampleRate);
    buf = ac.createBuffer(2, l.length, ac.sampleRate);
    buf.getChannelData(0).set(l); buf.getChannelData(1).set(r);
    halls.set(key, buf);
  }
  return buf;
}

// Everything a Score plays goes in at `input`: straight to the output, and through the hall.
// The ambience (core/score.js ambient()) comes in through its own volume, `ambience`.
export function scoreRig(ac, S, volume, ambience = 1) {
  const input = ac.createGain(), out = ac.createGain();
  out.gain.value = S.gain * volume;
  const send = ac.createGain();
  send.channelCount = 1; send.channelCountMode = 'explicit'; send.channelInterpretation = 'speakers';
  send.gain.value = HALL_SEND * 2;
  const room = ac.createConvolver();
  room.normalize = false; room.buffer = hall(ac, S);
  const limit = ac.createDynamicsCompressor();
  limit.threshold.value = -3; limit.knee.value = 3; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.25;
  const trim = ac.createGain();
  trim.gain.value = 1 / LIMITER_LIFT;
  input.connect(out); input.connect(send); send.connect(room); room.connect(out);
  // The band can step back a little while the player plays (`duck`): its own gain, after the Ambience slider's.
  const amb = ac.createGain(), duck = ac.createGain();
  amb.gain.value = ambience; amb.connect(duck); duck.connect(input);
  out.connect(limit); limit.connect(trim); trim.connect(ac.fader || ac.destination);       // (ac.fader: sound.js fades everything out when the app is left)
  const r = { ac, S, input, out, send, amb, duck, voices: [], started: 0 };
  r.speaker = speaker(r);
  r.player = new ScorePlayer(S, r.speaker, { endings: ENDINGS, timed: true });          // the game's music
  r.preview = new ScorePlayer(S, r.speaker, { endings: ENDINGS, timed: true });         // "hear each game sound": the same instruments, without disturbing the game's music
  // Lets everything go quietly, when another Score or instrument takes over.
  r.hush = () => { try { out.gain.setTargetAtTime(0, ac.currentTime, 0.06); setTimeout(() => { try { out.disconnect(); } catch { /* gone already */ } }, 900); } catch { /* the context is closed */ } };
  return r;
}

function speaker(r) {
  const ac = r.ac;
  const place = (n, node) => {
    let last = node;
    if (ac.createStereoPanner) { last = ac.createStereoPanner(); last.pan.value = Math.max(-1, Math.min(1, n.pan || 0)); node.connect(last); }
    // A part may ask for less of the hall than the rest of the band (`hall`, 0 to 1): it is
    // heard as loud as ever, and only that share of it goes on into the hall.
    if (n.amb) last.connect(r.amb);
    else if (n.hall != null && n.hall < 1) { const g = ac.createGain(); g.gain.value = Math.max(0, n.hall); last.connect(r.out); last.connect(g); g.connect(r.send); }
    else last.connect(r.input);
  };
  return {
    now: () => ac.currentTime + 0.004,
    // The band (the ambience bus) dips to `depth` at t and comes back after `hold` seconds.
    duck(t, depth, hold) {
      const g = r.duck.gain, at = Math.max(t, ac.currentTime);
      try { g.cancelScheduledValues(at); g.setTargetAtTime(depth, at, 0.03); g.setTargetAtTime(1, at + hold, 0.3); } catch { /* the context is closed */ }
    },
    start(n) {
      const now = ac.currentTime, when = Math.max(n.t, now);
      r.voices = r.voices.filter(v => v.end > now);
      while (r.voices.length >= MAX_VOICES) { const v = r.voices.shift(); v.gate.gain.setTargetAtTime(0, when, 0.06); v.stop(when + 0.4); }
      const gate = ac.createGain(), L = LIVE[n.voice];
      // h.at(t): how loud the note is at time t, by its own swell (1 once it has swelled in)
      const h = { gate, end: when + n.len, t: when, len: n.len, fade: n.fade || (L ? L.release : 0.15), level: 1, at: () => 1 };
      try {
        if (L) {
          // a held voice: silence, a swell to full, and a fall to silence at its end
          h.level = n.vel * L.level;
          const a = Math.min(L.attack, n.len * 0.4), z = Math.min(L.release, n.len * 0.5);
          h.at = t => Math.max(0, Math.min(1, (t - when) / Math.max(0.001, a)));
          gate.gain.setValueAtTime(0, when); gate.gain.linearRampToValueAtTime(h.level, when + a);
          gate.gain.setValueAtTime(h.level, when + n.len - z); gate.gain.linearRampToValueAtTime(0, when + n.len);
          const oscs = L.cents.map(c => { const o = ac.createOscillator(); o.setPeriodicWave(wave(ac, n.voice, n.f)); o.frequency.value = n.f * Math.pow(2, c / 1200); o.connect(gate); o.start(when); o.stop(when + n.len + 0.05); return o; });
          for (const [hzLfo, depth, grow, kind] of [L.vibrato && [...L.vibrato, 'pitch'], L.breathe && [...L.breathe, 0, 'level']].filter(Boolean)) {
            const lfo = ac.createOscillator(), amt = ac.createGain();
            lfo.frequency.value = hzLfo; lfo.connect(amt);
            if (kind === 'pitch') { amt.gain.setValueAtTime(0, when); amt.gain.linearRampToValueAtTime(n.f * depth, when + grow); for (const o of oscs) amt.connect(o.frequency); }
            else { const trem = ac.createGain(); trem.gain.value = 1; amt.gain.value = depth; amt.connect(trem.gain); gate.disconnect(); gate.connect(trem); h.out = trem; }
            lfo.start(when); lfo.stop(when + n.len + 0.05); oscs.push(lfo);
          }
          h.stop = at => { for (const o of oscs) { try { o.stop(Math.max(at, ac.currentTime)); } catch { /* already stopped */ } } };
        } else if (RECORDED.has(n.voice)) {
          // a recording: the nearest recorded note, at the speed that gives the pitch asked for
          const o = n.opt, hit = n.voice === 'hit', rec = hit ? numbered(o.bank, n.which) : nearest(o.bank, n.f);
          if (!rec) return;                           // its recordings have not arrived
          const speed = hit ? 1 : n.f / rec.hz, len = Math.min(n.len, (rec.buf.duration - rec.start) / speed - 0.02);
          if (!(len > 0.02)) return;
          const a = Math.min(o.attack ?? 0.002, len * 0.5), z = Math.min(o.release ?? (hit ? 0.2 : 0.12), len);
          h.level = (o.level ?? 1) * n.vel * rec.gain; h.end = when + len; h.len = len; h.fade = n.fade || Math.max(0.05, o.release ?? 0.12);
          h.at = t => (t >= when + a ? 1 : t <= when ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * (t - when) / a));
          const src = ac.createBufferSource();
          src.buffer = rec.buf; src.playbackRate.value = speed;
          if (o.vibrato && src.detune) {               // [times a second, cents either way, seconds before it begins]: a singer's vibrato, arriving once the note is held
            const [hzV, cents, after] = o.vibrato, lfo = ac.createOscillator(), amt = ac.createGain();
            lfo.frequency.value = hzV; lfo.connect(amt); amt.connect(src.detune);
            amt.gain.setValueAtTime(0, when); amt.gain.setValueAtTime(0, when + after); amt.gain.linearRampToValueAtTime(cents, when + after + 0.6);
            lfo.start(when); lfo.stop(when + len + 0.05);
          }
          let last = src;
          if (o.soften) {                              // two gentle slopes above `soften`: as a mute would, or a seat further back
            const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.soften; f.Q.value = -6.0206;
            src.connect(f); last = f;
          }
          last.connect(gate);
          const g = gate.gain;
          g.setValueAtTime(0, when);
          if (a > 0.01) for (let k = 1; k <= 6; k++) g.linearRampToValueAtTime(h.level * (0.5 - 0.5 * Math.cos(Math.PI * k / 6)), when + a * k / 6);
          else g.linearRampToValueAtTime(h.level, when + a);
          g.setValueAtTime(h.level, when + len - z); g.linearRampToValueAtTime(0, when + len);
          if (n.glide && src.detune) { src.detune.setValueAtTime(n.glide * 100, when); src.detune.linearRampToValueAtTime(0, when + 0.08); }
          src.start(when, rec.start + (n.from || 0)); src.stop(when + len + 0.05);
          h.stop = at => { try { src.stop(Math.max(at, ac.currentTime)); } catch { /* already stopped */ } };
        } else {
          const made = stored(ac, n), src = ac.createBufferSource();
          src.buffer = made.b; h.level = n.vel / made.vel;
          if (n.voice === 'glass') h.end += GLASS_TAIL;
          gate.gain.value = h.level;
          src.connect(gate); src.start(when);
          h.stop = at => { try { src.stop(Math.max(at, ac.currentTime)); } catch { /* already stopped */ } };
        }
      } catch { return; }       // a missed note is not worth stopping the game for
      place(n, h.out || gate);
      n.h = h; r.voices.push(h); r.started++;
    },
    // Let a note go early: it fades over its own release (or the time given) and stops.
    // (exact: fade over exactly `fade`, not the instrument's own release if that is longer: a legato hand-over begins when the next note does)
    release(n, at, fade, exact) {
      const h = n.h;
      if (!h || at >= h.end) return;
      const now = ac.currentTime, end = Math.max(at, now + 0.02), from = Math.max(now, h.t, end - (exact ? fade : Math.max(fade || 0, h.fade))), g = h.gate.gain;
      // where the note's loudness will be when the fade begins (it may still be swelling in,
      // or already fading from an earlier call)
      const was = h.let, level = was && from >= was.from ? was.level * Math.max(0, 1 - (from - was.from) / Math.max(0.001, was.end - was.from)) : h.level * h.at(from);
      try {
        if (g.cancelAndHoldAtTime && !was) g.cancelAndHoldAtTime(from); else { g.cancelScheduledValues(from); g.setValueAtTime(level, from); }
        // an equal-loudness fade (a quarter of a cosine), so a note handing over to the next does not dip between them
        if (r.player.smooth && end - from > 0.06) for (let k = 1; k <= 8; k++) g.linearRampToValueAtTime(level * Math.cos(Math.PI / 2 * k / 8), from + (end - from) * k / 8);
        else g.linearRampToValueAtTime(0, end);
      } catch { /* leave it to end by itself */ }
      h.let = { from, end, level };
      h.stop(end + 0.05); h.end = end;
    },
    // A note that has not sounded yet is not to sound at all.
    cancel(n) {
      const h = n.h;
      if (!h) return;
      const now = ac.currentTime;
      // It has begun: fade it, never cut it dead. (One that began this very instant, the band's
      // beat falling exactly on the player's move, is gone before it is heard as a note.)
      if (h.t <= now) { const young = now - h.t < 0.015; h.gate.gain.setTargetAtTime(0, now, young ? 0.008 : 0.03); h.stop(now + (young ? 0.06 : 0.2)); h.end = now + (young ? 0.06 : 0.2); return; }
      try { h.gate.disconnect(); if (h.out) h.out.disconnect(); } catch { /* not connected */ }
      h.stop(0); h.end = 0;
    },
  };
}

// Works out, a few at a time and ahead of need, the notes a Score is likely to ask for,
// so the first time each is played it is ready. It finds them by playing a made-up game
// into a notebook.
export function warmScore(ac, S, done = () => {}) {
  const want = new Map(), book = { clock: 0, now: () => book.clock, start(n) { if (!LIVE[n.voice] && !RECORDED.has(n.voice)) want.set(`${n.voice}|${n.f.toFixed(2)}|${n.len.toFixed(2)}|${JSON.stringify(n.opt || 0)}|${Math.round(n.vel * 10)}`, { ...n, len: n.len }); }, release() {}, cancel() {} };
  const p = new ScorePlayer(S, book, { endings: ENDINGS }), order = ['place', 'place', 'flip', 'stock', 'place', 'home', 'place', 'place', 'home', 'stock', 'invalid', 'place', 'undo', 'place', 'home', 'place'];
  p.event('deal');
  for (let i = 0; i < 96; i++) { book.clock += 0.9; p.progress(i / 96); p.event(order[i % order.length]); }
  const list = [...want.values()].sort((a, b) => a.len - b.len);
  let i = 0;
  const next = () => {
    const until = Date.now() + 12;
    try { while (i < list.length && Date.now() < until) stored(ac, list[i++]); } catch { i = list.length; }
    if (i < list.length) setTimeout(next, 30); else done(list.length);
  };
  setTimeout(next, 30);
}
