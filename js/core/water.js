// The pond's own voice (Klondike, Jack's picks 2026-12-09, after "way too gamey and
// aggressive"): no water noises at all, only a soft bell for the notes a touch plays and a
// real frog. The bell is pure tones (a fundamental, a faint octave and a fainter twelfth)
// that swell in over 50 ms and ring away slowly; the frog is a recording (CC0, OpenGameArt
// "ribbit frog sounds", assets/sounds/frog.mp3). The notes themselves are chosen in sound.js
// (sound.water), from whatever music is playing.
//
// Every sound starts from silence and dies away by itself, so overlapping notes only blend,
// never click or cut each other off (Jack's rule for anything a touch plays).

function env(g, t, peak, att, tau) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + att);
  g.gain.setTargetAtTime(0, t + att, tau);
}
// A short open-air space: a bell over water rings a little, not like a hall.
function space(ac, secs = 1.8) {
  const n = Math.floor(ac.sampleRate * secs), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); }
  return b;
}

// The pond's own volume (the Water slider), and a little space around it.
export function waterBus(ac, dest) {
  const gain = ac.createGain(), room = ac.createConvolver(), wet = ac.createGain();
  room.buffer = space(ac); wet.gain.value = 0.22;
  gain.connect(dest);
  gain.connect(room); room.connect(wet); wet.connect(dest);
  return { ac, gain, in: gain };
}

// One soft bell note at `hz`, `vel` 0 to 1, panned -1 (left) to 1 (right).
export function bell(ac, bus, t, hz, vel = 1, pan = 0) {
  const g = ac.createGain();
  g.gain.value = vel * 0.2;
  let out = g;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(bus.in);
  const part = (ratio, amp, tau) => {
    const pg = ac.createGain(), o = ac.createOscillator();
    env(pg, t, amp, 0.05, tau);
    o.type = 'sine'; o.frequency.value = hz * ratio;
    o.connect(pg); pg.connect(g);
    o.start(t); o.stop(t + 0.05 + tau * 7);
  };
  part(1, 1, 1.8); part(2, 0.12, 0.9); part(3, 0.03, 0.5);
}

// The frog: a real one. Fetched and decoded the first time it is wanted; until then, silent.
const frogs = new WeakMap();
export function frog(ac, bus, t, vel = 1, pan = 0, rate = 1) {
  let f = frogs.get(ac);
  if (!f) {
    f = { buf: null };
    frogs.set(ac, f);
    const url = new URL('assets/sounds/frog.mp3', typeof document !== 'undefined' ? document.baseURI : location.href);
    fetch(url).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no)))
      .then(b => { f.buf = b; if (f.wait) { const w = f.wait; f.wait = null; play(ac, bus, f.buf, Math.max(ac.currentTime + 0.01, w.t), w.vel, w.pan, w.rate); } })
      .catch(() => {});
  }
  if (f.buf) play(ac, bus, f.buf, t, vel, pan, rate);
  else if (!f.wait) f.wait = { t, vel, pan, rate };
}
// Tuned (`rate`), its hiss and thump trimmed so it sits with the bell.
function play(ac, bus, buf, t, vel, pan, rate = 1) {
  const s = ac.createBufferSource(), g = ac.createGain(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
  s.buffer = buf; g.gain.value = vel * 0.7;
  s.playbackRate.value = rate;
  hp.type = 'highpass'; hp.frequency.value = 300; lp.type = 'lowpass'; lp.frequency.value = 3200;
  let out = g;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  s.connect(hp); hp.connect(lp); lp.connect(g); out.connect(bus.in); s.start(t);
}
