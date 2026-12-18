// Work done a little at a time between frames (Jack, 2026-12-18: "Improve performance of the
// game too. The Narrows is quite glitchy. Mogul field kinda freezes up for a moment or two when
// I hit retry or next").
//
// Some things are slow to work out once: a banked wall's light and shadow, a stretch of the
// hill's relief, the medal times (the game skis the course several times to find them). Done
// the moment they are needed, each one stops the screen for a moment. So each is a job, cut into
// small pieces (a generator that yields between pieces), and the jobs are worked through a few
// milliseconds at a time: after each frame is drawn, in the time left before the next (the
// game calls work()), or, while the game is held under a card, from a timer. Each job has a
// priority (lower first: for things on the hill, how far down the hill they are), so what comes
// into view soonest is ready first. If something is needed before its job is done, need()
// finishes that job at once, so nothing is ever drawn wrong, only sooner or later.
//
// Pure scheduling: no drawing here, and safe to import in Node (tests never start a timer).

const jobs = new Map();        // key -> { pri, make, it }
let timer = 0, lastFrame = -1e9;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const browser = () => typeof document !== 'undefined' && typeof setTimeout === 'function';

// held: how long the timer works at a time while no frames are drawing (ms); share: of each
// frame's time (16.7 ms at 60 Hz, 8.3 at 120), how much drawing and work together may fill;
// most/least: the most and least work after one frame (ms); idle: how long after the last frame
// the timer takes over.
// urgent: the least work after a frame while a job is needed within a screen or so (near).
export const WORK = { held: 10, share: 0.7, most: 8, least: 1, urgent: 4, idle: 120, on: true };
export const setWork = o => Object.assign(WORK, o);

// Adds a job (once per key; a second ask only raises its priority). make: a function that
// returns an iterator (a generator's), worked one next() at a time, or does all its work at
// once and returns nothing.
export function job(key, make, pri = 0) {
  if (!WORK.on) return;
  const j = jobs.get(key);
  if (j) { if (pri < j.pri) j.pri = pri; return; }
  jobs.set(key, { pri, make, it: null });
  pump();
}
export const pending = key => jobs.has(key);
export const count = () => jobs.size;
// Drops every job not yet started whose key starts with prefix (e.g. a course left behind).
export function drop(prefix) { for (const [k, j] of jobs) if (k.startsWith(prefix) && !j.it) jobs.delete(k); }

// Finishes one job now, if it is waiting (the thing is needed this frame).
export function need(key) {
  const j = jobs.get(key);
  if (!j) return;
  jobs.delete(key);
  run(j, Infinity);
}

// one job, until it finishes or the time is up; true when finished
function run(j, until) {
  if (!j.it) { const it = j.make(); if (!it || typeof it.next !== 'function') return true; j.it = it; }
  while (true) {
    if (j.it.next().done) return true;
    if (now() >= until) return false;
  }
}

// Works through the jobs, soonest-needed first, for up to ms milliseconds.
export function work(ms) {
  const until = now() + ms;
  while (jobs.size && now() < until) {
    let best = null, bk = null;
    for (const [k, j] of jobs) if (!best || j.pri < best.pri) { best = j; bk = k; }
    if (run(best, until)) jobs.delete(bk);
  }
}

// After each frame: the game passes how long that frame's drawing took, and the work gets
// what is left of a frame's time (at least WORK.least).
let near = -Infinity, nearer = -Infinity;
// The game says how far down the hill the next screen or so reaches (y), and the next half
// screen (y2): a job needed above y is urgent, above y2 more so (the most a frame allows).
export const nearTo = (y, y2 = -Infinity) => { near = y; nearer = y2; };
let every = 16.7;       // the screen's own time between frames (ms): the shorter gaps, since a late frame is longer
export function afterFrame(drawMs) {
  const t = now(), gap = t - lastFrame;
  if (gap > 4 && gap < 40) every += (gap - every) * (gap < every ? 0.3 : 0.01);
  lastFrame = t;
  if (!jobs.size) return;
  let soon = 0;
  for (const j of jobs.values()) if (j.pri < nearer) { soon = 2; break; } else if (j.pri < near) soon = 1;
  work(Math.max(soon === 2 ? WORK.most : soon ? WORK.urgent : WORK.least, Math.min(WORK.most, every * WORK.share - drawMs)));
}

// While no frames are drawing (a card is up, the run is held), a timer does the work.
function pump() {
  if (timer || !browser()) return;
  timer = setTimeout(() => {
    timer = 0;
    if (!jobs.size) return;
    if (now() - lastFrame > WORK.idle) work(WORK.held);
    pump();
  }, now() - lastFrame > WORK.idle ? 0 : 50);
}
