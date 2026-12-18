// The loop the real-time games share (Blocks first; Bubbles, Walls and Slalom after it).
//
// A game hands over three functions and gets a clock that it starts and stops:
//
//   import { realtime, tapToGo } from '../core/realtime.js';
//
//   const loop = realtime({
//     tick(dt, time) {},       // the rules move on by one fixed step (dt is always STEP seconds)
//     draw(alpha, time) {},    // once a screen frame; alpha (0 to 1) is how far into the next step
//     beat(n, time) {},        // optional: called on every beat, n counting from 0
//     bpm: 108,                // optional: beats a minute, a number or a function giving one
//     onHold(why) {},          // optional: the loop stopped itself or was stopped
//     onGo() {},               // optional: the loop started
//     onError(e) {},           // optional: a tick or a drawing threw (the loop carries on)
//   });
//
//   loop.go()         start, or carry on (call it from a tap: see tapToGo below)
//   loop.hold(why)    stop the clock where it is; why is 'asked' unless given
//   loop.held         true while stopped (a new loop starts held)
//   loop.time         seconds of play so far (held time is not counted)
//   loop.phase        0 to 1 through the current beat, for anything drawn in time
//   loop.clock        the Clock underneath (below), for saving `time` or changing `bpm`
//   loop.stop()       for good: call from the game's destroy()
//
// What it does for every game, so none of them has to:
//   - Fixed steps. tick() always moves the rules on by the same STEP (1/60 s), however fast
//     the screen draws, so a game plays the same on every phone and can be tested in Node
//     by calling tick() in a plain loop.
//   - No catching up. A long gap between frames (a slow phone, a notification) counts as
//     at most MAX_FRAME seconds, so nothing ever jumps.
//   - Holds by itself, and tells the game with onHold(why):
//       'menu'  a sheet or dialog opened on top (the game menu, Sound, a toast is not one)
//       'away'  the player left the app or the screen locked
//   - Never starts by itself. After any hold the game waits for a tap and calls go().
//     tapToGo() below is the shared "Tap to go" banner for that.
//   - Beats. With `bpm` set, beat(n) is called in step with play time (so a hold never
//     drops or doubles a beat). Until the Scores share their own tempo, a game picks one;
//     pass a function to follow whatever is playing, and it is asked again at every beat.
//
// The clock is separate from the screen (Clock, below) so rules can be tested without one.

import { meter } from './framemeter.js';
export const STEP = 1 / 60;
export const MAX_FRAME = 0.1;

// Counts play time in fixed steps and in beats. Nothing here touches the screen.
export class Clock {
  constructor({ step = STEP, bpm = 0, time = 0 } = {}) {
    this.step = step;
    this.bpm = bpm;
    this.time = time;        // seconds of play
    this.ticks = 0;
    this.beats = 0;          // beats called so far
    this.left = 0;           // real time not yet made into a step
    this.beatAt = time;      // play time of the next beat: the first lands on the first step
  }

  get tempo() { const b = typeof this.bpm === 'function' ? this.bpm() : this.bpm; return b > 0 ? b : 0; }
  // 0 to 1 through the current beat (0 with no tempo).
  get phase() {
    const b = this.tempo;
    if (!b) return 0;
    const len = 60 / b;
    return Math.min(1, Math.max(0, 1 - (this.beatAt - this.time) / len));
  }
  // How far (0 to 1) the screen is into the step that has not happened yet.
  get alpha() { return this.left / this.step; }

  // Moves on by `real` seconds: calls onTick(step, time) for each whole step, and
  // onBeat(n, time) before the step a beat falls in. Returns the number of steps.
  advance(real, onTick, onBeat) {
    this.left += Math.min(MAX_FRAME, Math.max(0, real));
    let n = 0;
    while (this.left >= this.step - 1e-9) {
      this.left = Math.max(0, this.left - this.step);
      const b = this.tempo;
      if (b && this.time >= this.beatAt - 1e-9) {
        if (onBeat) onBeat(this.beats, this.time);
        this.beats++;
        this.beatAt += 60 / b;
      }
      this.time += this.step;
      this.ticks++;
      n++;
      if (onTick) onTick(this.step, this.time);
    }
    return n;
  }
}

// Something on top of the game that should stop it.
const covered = () => typeof document !== 'undefined' && !!document.querySelector('.scrim');

export function realtime(opts = {}) {
  const clock = new Clock({ step: opts.step || STEP, bpm: opts.bpm || 0, time: opts.time || 0 });
  let raf = 0, last = 0, held = true, dead = false;

  const frame = t => {
    raf = 0;
    if (dead || held) return;
    if (covered()) { loop.hold('menu'); return; }
    const real = last ? (t - last) / 1000 : 0;
    last = t;
    // A step or a drawing that throws no longer stops the loop: through Slalom 0.30.0 one error
    // left the screen frozen for good, and a saved run brought the same error back after a reload.
    try { clock.advance(real, opts.tick, opts.beat); } catch (e) { fault(e); }
    if (dead || held) return;                    // a tick may end the game or hold it
    const t0 = performance.now();
    try { if (opts.draw) opts.draw(clock.alpha, clock.time); } catch (e) { fault(e); }
    meter.frame(real * 1000, performance.now() - t0);
    raf = requestAnimationFrame(frame);
  };
  // (each different error said once, for whoever is looking at the console; opts.onError hears every one)
  const said = new Set();
  const fault = e => {
    const k = String(e && e.stack || e);
    if (!said.has(k) && said.size < 20) { said.add(k); console.error('realtime: a frame failed and the game went on', e); }
    if (opts.onError) try { opts.onError(e); } catch { /* nothing more to do */ }
  };
  const away = () => { if (typeof document === 'undefined' || document.hidden) loop.hold('away'); };
  const gone = () => loop.hold('away');

  const loop = {
    clock,
    get held() { return held; },
    get time() { return clock.time; },
    get phase() { return clock.phase; },
    go() {
      if (dead || !held) return;
      held = false;
      last = 0;
      clock.left = 0;
      meter.start();
      if (opts.onGo) opts.onGo();
      if (!held && !raf) raf = requestAnimationFrame(frame);
    },
    hold(why = 'asked') {
      if (dead || held) return;
      held = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      meter.stop();
      if (opts.onHold) opts.onHold(why);
    },
    stop() {
      if (dead) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (!held) meter.stop();
      held = true;
      dead = true;
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('pagehide', gone);
    },
  };
  document.addEventListener('visibilitychange', away);
  window.addEventListener('pagehide', gone);
  return loop;
}

// The banner a held game shows: a title, a line, and "Tap to go". Tapping it (or anything
// the game passes the tap on from) calls onGo. Styled by .rt-banner in css/app.css, and
// centered in `parent`, which must be positioned.
//
//   const banner = tapToGo(wrap, () => loop.go());
//   banner.show('Paused', 'The blocks are waiting.');     banner.hide();     banner.shown
export function tapToGo(parent, onGo) {
  const node = document.createElement('div');
  node.className = 'rt-banner';
  node.hidden = true;
  node.setAttribute('role', 'button');
  const title = document.createElement('b'), line = document.createElement('span'), tap = document.createElement('i');
  const more = document.createElement('div');   // a game's own extra (a picture, goals), or nothing
  more.className = 'rt-more'; more.hidden = true;
  tap.textContent = 'Tap to go';
  node.append(title, line, more, tap);
  node.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onGo(); });
  parent.append(node);
  return {
    node,
    get shown() { return !node.hidden; },
    show(head, text = '', extra = null) { title.textContent = head; line.textContent = text; line.hidden = !text; more.replaceChildren(...(extra ? [extra] : [])); more.hidden = !extra; node.hidden = false; },
    hide() { node.hidden = true; },
  };
}
