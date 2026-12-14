// Recordings of real instruments, for the Scores that use them: an orchestra, a pipe
// organ, a folk harp and so on (audio/README.md says where they come from). Each
// instrument is a "bank" of single recorded notes; any pitch is played from the nearest
// recorded note, sped up or slowed down a little.
//
// The files live in audio/ beside the app, about 45 KB a note. They are fetched the
// first time a Score needs them (the service worker then keeps them for offline use),
// and all of them in the background once the app has been used with Scores on.
// Nothing here runs at import time.

// A few parts are played by a family of instruments, chosen by how high the note is.
// A choir is four sections (real singers, several to a note), each singing where it sings
// best: basses to E3, tenors to C4, altos to G4, sopranos above. "choir" sings "oo" softly;
// "choir ah" opens to "ah", a little louder.
const part = (b, t, a, s) => f => (f < 165 ? b : f < 262 ? t : f < 392 ? a : s);
const FAMILY = {
  strings: f => (f < 150 ? 'cellos' : f < 300 ? 'violas' : 'violins'),
  'low strings': f => (f < 150 ? 'cellos' : 'violas'),
  choir: part('choirbass', 'choirtenor', 'choiralto', 'choirsop'),
  'choir ah': part('choirbassah', 'choirtenorah', 'choiraltoah', 'choirsopah'),
};
const MEMBERS = { strings: ['cellos', 'violas', 'violins'], 'low strings': ['cellos', 'violas'],
  choir: ['choirbass', 'choirtenor', 'choiralto', 'choirsop'], 'choir ah': ['choirbassah', 'choirtenorah', 'choiraltoah', 'choirsopah'] };
export const bankAt = (name, f) => (FAMILY[name] ? FAMILY[name](f) : name);
export const RECORDED = new Set(['rec', 'hit']);        // the two voices that play recordings

// The banks a Score needs before it can play.
export function banksOf(S) {
  const names = new Set();
  for (const P of Object.values(S.parts)) if (RECORDED.has(P.voice)) for (const b of MEMBERS[P.opt.bank] || [P.opt.bank]) names.add(b);
  return [...names];
}

const where = file => new URL('../../audio/' + file, import.meta.url).href;
const banks = new Map();        // name -> its notes, ready to play: { hz, gain, buf, start }
const asked = new Map();        // name -> the promise of them
let list = null, listing = null;

// The list of every recording: { pack, banks: { name: [{ file, hz, gain, seconds }] } }
export function index() {
  if (list) return Promise.resolve(list);
  if (!listing) {
    listing = fetch(where('manifest.json'))
      .then(r => { if (!r.ok) throw new Error('recordings list: ' + r.status); return r.json(); })
      .then(m => (list = m), e => { listing = null; throw e; });
  }
  return listing;
}

// Safari's older form of decodeAudioData takes callbacks; the newer returns a promise.
const decode = (ac, data) => new Promise((yes, no) => { try { const p = ac.decodeAudioData(data, yes, no); if (p && p.then) p.then(yes, no); } catch (e) { no(e); } });

// Where the sound begins in a decoded note. The files are cut to start with the note, but
// a decoder may leave a few hundredths of a second of silence in front.
function begins(buf) {
  const x = buf.getChannelData(0), n = Math.min(x.length, buf.sampleRate * 2);
  let peak = 0;
  for (let i = 0; i < n; i++) { const a = x[i] < 0 ? -x[i] : x[i]; if (a > peak) peak = a; }
  let first = 0;
  while (first < n && Math.abs(x[first]) < peak * 0.02) first++;
  return Math.max(0, first - 64) / buf.sampleRate;
}

// An organ pipe holds its loudness for as long as the key is down, but these recordings of
// one do not: several notes speak, fall away by as much as 10 dB within a quarter of a
// second and come back, or waver all the way through. In a held tune note that is heard as
// the note cutting out (Jack, 2026-12-07, in Cathedral, most of all in 2048 where every
// slide plays the tune). So the organ's notes are evened out once, as they are decoded.
//
// The correction has to be slower than the wavering it removes. 0.13.1 followed the note's
// loudness every fiftieth of a second, which put a flutter of its own on the sound (heard
// as static as each note begins, and as the note being cut at the end of its body, where the
// correction stopped at once). Now: the note's beginning is left as recorded; the correction
// (in decibels) is smoothed over about a tenth of a second on each side, so that it changes
// no faster than a swell; and it eases away over the last second of the body, so that it
// never stops with a jump. A dip a quarter of a second wide is mostly filled; a narrower
// one is only shallower. Only the organ and its pedal are touched; their pitch and tone stay.
const STEADY = new Set(['organ', 'pedal']);
const HOP = 0.02;                    // seconds between measurements of loudness
const SOFT = 4;                      // the correction is smoothed over this many steps either side (0.1 s)
const LIFT = 9, TRIM = 5;            // the most it will lift or lower a note, in dB

// The correction for a held note, in dB for every fiftieth of a second ({ hop, db } or null).
export function steadyCurve(x, rate) {
  const hop = Math.round(rate * HOP), n = Math.floor(x.length / hop);
  if (n < 30) return null;
  // loudness over a window three steps wide
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; const a = Math.max(0, (i - 1) * hop), b = Math.min(x.length, (i + 2) * hop); for (let j = a; j < b; j++) s += x[j] * x[j]; env[i] = Math.sqrt(s / (b - a)); }
  // what the note mostly is: the middle value of its first three and a half seconds, which is
  // as much of a note as play ever holds
  const body = Math.max(10, n - Math.round(0.5 / HOP)), mid = Array.from(env.subarray(5, Math.min(body, 175))).sort((p, q) => p - q), usual = mid[mid.length >> 1];
  if (!(usual > 1e-5)) return null;
  // the note has spoken once it first comes near its usual loudness; its first
  // twentieth of a second after that is left as recorded
  let from = 0; while (from < body && env[from] < usual * 0.7) from++;
  from += 3;
  const want = new Float32Array(n), ease = Math.round(1 / HOP);
  for (let i = from; i < body; i++) {
    const db = 20 * Math.log10(usual / Math.max(env[i], 1e-6));
    want[i] = Math.max(-TRIM, Math.min(LIFT, db)) * Math.min(1, (body - i) / ease);
  }
  // smoothed: a bell-shaped average over SOFT steps either side
  const w = []; for (let k = -SOFT; k <= SOFT; k++) w.push(Math.exp(-0.5 * (k / (SOFT / 2)) ** 2));
  const tot = w.reduce((a, b) => a + b, 0), db = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = -SOFT; k <= SOFT; k++) { const j = i + k; if (j >= 0 && j < n) s += want[j] * w[k + SOFT]; } db[i] = s / tot; }
  return { hop, db };
}

// Evens out one channel of a held note in place. Returns the most it lifted, in dB.
export function steady(x, rate) {
  const c = steadyCurve(x, rate);
  if (!c) return 0;
  const { hop, db } = c, n = db.length;
  let most = 0;
  for (const v of db) if (v > most) most = v;
  for (let i = 0; i < x.length; i++) {
    const at = i / hop - 0.5, k = Math.max(0, Math.min(n - 1, Math.floor(at))), k2 = Math.min(n - 1, k + 1), f = Math.max(0, Math.min(1, at - k));
    x[i] *= Math.pow(10, (db[k] + (db[k2] - db[k]) * f) / 20);
  }
  return most;
}

async function fetchBank(name, ac, tick) {
  const notes = (await index()).banks[name];
  if (!notes) throw new Error(`no recordings called "${name}"`);
  const out = await Promise.all(notes.map(async n => {
    const res = await fetch(where(n.file));
    if (!res.ok) throw new Error(`${n.file}: ${res.status}`);
    const buf = await decode(ac, await res.arrayBuffer());
    if (STEADY.has(name)) for (let c = 0; c < buf.numberOfChannels; c++) steady(buf.getChannelData(c), buf.sampleRate);
    tick();
    return { hz: n.hz, gain: n.gain, buf, start: begins(buf) };
  }));
  banks.set(name, out);
}

export const ready = names => names.every(n => banks.has(n));

// Fetches and decodes the named banks. `ac` is any audio context (one that makes no sound
// will do). progress(done, total) counts notes. Resolves when all are ready to play.
export async function load(names, ac, progress = () => {}) {
  const m = await index();
  const todo = names.filter(n => !banks.has(n)), total = todo.reduce((a, n) => a + (m.banks[n] ? m.banks[n].length : 0), 0);
  let done = 0;
  const tick = () => progress(++done, total);
  await Promise.all(todo.map(n => {
    if (!asked.has(n)) asked.set(n, fetchBank(n, ac, tick).finally(() => asked.delete(n)));
    return asked.get(n);
  }));
}

// Lets go of every decoded bank not named, to give the memory back. (The files stay stored.)
export function keep(names) { for (const k of [...banks.keys()]) if (!names.includes(k)) banks.delete(k); }

// The recorded note to play for a pitch, or for a drum the n-th recording. Null if the
// bank is not here yet.
export function nearest(bank, f) {
  const notes = banks.get(bankAt(bank, f));
  if (!notes || !notes.length) return null;
  let best = notes[0], d = Infinity;
  for (const n of notes) { const e = Math.abs(Math.log(n.hz / f)); if (e < d) { d = e; best = n; } }
  return best;
}
export function numbered(bank, which) { const notes = banks.get(bank); return notes && notes.length ? notes[Math.round(which) % notes.length] : null; }

// Fetches every recording without decoding any, so the service worker stores them all
// and every Score works offline afterwards. One at a time, so it never competes with play.
export async function stockUp(progress = () => {}) {
  const m = await index(), files = Object.values(m.banks).flat().map(n => n.file);
  let done = 0;
  for (const f of files) { const r = await fetch(where(f)); if (!r.ok) throw new Error(f + ': ' + r.status); await r.arrayBuffer(); progress(++done, files.length); }
  return m.pack;
}

// For the tools: how much memory the decoded banks hold, in seconds of sound.
export const held = () => [...banks.values()].flat().reduce((a, n) => a + n.buf.duration, 0);
