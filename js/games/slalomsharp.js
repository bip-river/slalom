// How sharply the slope is drawn (performance, 2026-12-18; Jack: "make the other changes you
// think are best"). Newer iPhones have 3 screen pixels to every point, so a slope drawn at full
// sharpness fills 9 pixels where 2× fills 4: over half the painting, for detail hard to see on a
// moving picture. The game starts at the screen's own sharpness. When a whole run's frames come
// late often enough to see (SHARP.late of them), the next run is drawn at 2× instead, and the
// phone remembers. Phones of 2× or less never change.
//
// Phones slow down for a while too (warm, Low Power Mode), so after SHARP.retry smooth runs at 2×
// the next run tries full sharpness again; if it's late again it goes back to 2×, and the wait
// doubles each time, up to SHARP.most runs.
//
// Only between runs: changing mid-run would repaint every picture of the course at once, which is
// the very stall this is here to stop.
import { store } from '../core/store.js';

export const SHARP = {
  on: true,
  low: 2,          // the sharpness a slow phone drops to
  top: 3,          // never more than this, even on a sharper screen
  late: 0.08,      // share of a run's frames that came late, to drop to SHARP.low
  smooth: 0.02,    // under this, a run at SHARP.low counts as smooth
  frames: 240,     // a run needs this many frames to judge (4 s at 60 Hz)
  gap: 25,         // ms: a gap longer than this is a late frame (1.5 frames at 60 a second)
  retry: 20,       // smooth runs at SHARP.low before trying full sharpness again
  most: 160,       // the longest that wait grows to
};
const KEY = 'opt:slalom:sharp';
const read = () => { const s = store.get(KEY, null); return s && typeof s === 'object' ? s : { low: false, smooth: 0, wait: SHARP.retry }; };
let mem = null;
const state = () => (mem || (mem = read()));
const save = () => store.set(KEY, state());

const screen = () => (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
// the sharpness to draw at now
export function sharpness(dev = screen()) {
  const full = Math.min(SHARP.top, dev);
  return SHARP.on && state().low && full > SHARP.low ? SHARP.low : full;
}
export const lowered = () => SHARP.on && !!state().low && Math.min(SHARP.top, screen()) > SHARP.low;

// one run's frames: the gaps between them and the time drawing each (ms)
let gaps = [], draws = [], lastT = 0;
export function frame(now, draw = 0) {
  if (lastT && now > lastT) { gaps.push(now - lastT); draws.push(draw); }
  lastT = now;
}
export const pause = () => { lastT = 0; };

const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
// How far behind a run's frames were: the share of gaps over SHARP.gap, a frame missed at 60 a
// second. (Measured against the run's own usual gap, a phone slow on every frame would never
// count as late, and that's the phone this is for. In Low Power Mode Safari draws 30 a second,
// so every frame counts and the slope draws at 2×, which saves power too.)
export const lateShare = g => (g.length ? g.filter(x => x > SHARP.gap).length / g.length : 0);

// the last run judged, for Details and checks
export let judged = null;

// The run is over (finished, or left for another): judge it. True when the sharpness changed,
// so the canvas wants fitting again.
export function settle(dev = screen()) {
  const g = gaps, d = draws;
  gaps = []; draws = []; lastT = 0;
  if (g.length) judged = { frames: g.length, late: Math.round(lateShare(g) * 100) / 100, quick: Math.round(at(g, 0.1)), usual: Math.round(at(g, 0.5)), draw: d.length ? Math.round(at(d, 0.5)) : 0 };
  if (!SHARP.on || Math.min(SHARP.top, dev) <= SHARP.low || g.length < SHARP.frames) return false;
  const st = state(), late = lateShare(g);
  if (!st.low) {
    if (late < SHARP.late) return false;
    st.low = true; st.smooth = 0; save();
    return true;
  }
  if (late >= SHARP.smooth) { st.smooth = 0; save(); return false; }
  st.smooth = (st.smooth || 0) + 1;
  if (st.smooth < (st.wait || SHARP.retry)) { save(); return false; }
  // smooth for long enough: try full sharpness once more, and wait longer if it drops again
  st.low = false; st.smooth = 0; st.wait = Math.min(SHARP.most, (st.wait || SHARP.retry) * 2);
  save();
  return true;
}

// for tests
export function resetSharp() { store.del(KEY); mem = null; gaps = []; draws = []; lastT = 0; }
