// The frame meter (cleanup, 2026-12-15): how smoothly the game draws, measured on the phone
// itself. Off unless turned on in Settings > About > Fixing problems. While a run moves, a
// small readout in the corner shows frames a second, how long drawing a frame takes, and how
// many frames came late. When the run stops, its numbers are kept for Details, to send along.
//
// The loop (realtime.js) calls start() when it goes, frame(gap, draw) every screen frame and
// stop() when it holds. Off, it costs one check per run.
import { store } from './store.js';

const KEY = 'opt:meter';
const SHOW_EVERY = 500;        // ms between readout updates

// The numbers for one stretch of play: gaps between frames and time spent drawing, in ms.
export function summary(gaps, draws) {
  if (!gaps.length) return null;
  const sorted = a => [...a].sort((x, y) => x - y);
  const g = sorted(gaps), d = sorted(draws);
  const at = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
  const usual = at(g, 0.5);                          // the screen's own rate (60 or 120 Hz)
  const secs = gaps.reduce((n, x) => n + x, 0) / 1000;
  return {
    frames: gaps.length,
    fps: Math.round(gaps.length / Math.max(secs, 1e-6)),
    hz: Math.round(1000 / usual),
    late: gaps.filter(x => x > usual * 1.5).length,   // a frame the screen had to wait for
    worst: Math.round(g[g.length - 1]),
    draw: Math.round((draws.reduce((n, x) => n + x, 0) / draws.length) * 10) / 10,
    draw95: Math.round(at(d, 0.95) * 10) / 10,
    drawMax: Math.round(d[d.length - 1] * 10) / 10,
  };
}

// One line, for the readout and for Details.
export const describe = s => (s ? `${s.fps} fps (screen ${s.hz} Hz), ${s.late} late of ${s.frames}, worst gap ${s.worst} ms; drawing ${s.draw} ms, 95% under ${s.draw95} ms, most ${s.drawMax} ms` : 'No run measured yet');

let live = false, gaps = [], draws = [], box = null, shown = 0, last = null;

function readout() {
  if (typeof document === 'undefined') return null;
  if (!box) {
    box = document.createElement('div');
    box.className = 'frame-meter';
    box.setAttribute('aria-hidden', 'true');
  }
  if (!box.isConnected) document.body.append(box);
  return box;
}

export const meter = {
  get on() { return store.get(KEY, false) === true; },
  setOn(v) { store.set(KEY, !!v); if (!v && box) box.remove(); },
  // the last stretch of play's numbers (see summary), or null
  get last() { return last; },
  start() {
    live = this.on;
    gaps = []; draws = []; shown = 0;
    if (!live && box) box.remove();
  },
  frame(gap, draw) {
    if (!live || !(gap > 0)) return;
    gaps.push(gap); draws.push(draw);
    shown += gap;
    if (shown >= SHOW_EVERY) {
      shown = 0;
      const s = summary(gaps.slice(-120), draws.slice(-120)), b = readout();
      if (b && s) b.textContent = `${s.fps} fps · draw ${s.draw} ms · ${s.late} late`;
    }
  },
  stop() {
    if (!live) return;
    live = false;
    if (gaps.length >= 30) last = summary(gaps, draws);
  },
};
