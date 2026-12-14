// The clock under the real-time games: fixed steps, no catching up, beats in play time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Clock, STEP, MAX_FRAME } from '../js/core/realtime.js';

test('time moves in whole fixed steps, whatever the frame rate', () => {
  for (const fps of [30, 60, 120, 144]) {
    const c = new Clock();
    let ticks = 0;
    for (let i = 0; i < fps * 2; i++) c.advance(1 / fps, dt => { assert.equal(dt, STEP); ticks++; });
    assert.ok(Math.abs(ticks - 120) <= 1, `${fps} fps gave ${ticks} steps in 2 s`);
    assert.ok(Math.abs(c.time - ticks * STEP) < 1e-9);
    assert.ok(c.alpha >= 0 && c.alpha < 1);
  }
});

test('a long gap counts for no more than MAX_FRAME', () => {
  const c = new Clock();
  const n = c.advance(30);
  assert.equal(n, Math.round(MAX_FRAME / STEP));
  assert.equal(c.advance(-5), 0);
});

test('beats fall in play time: the first at once, then evenly', () => {
  const c = new Clock({ bpm: 120 });
  const at = [];
  for (let i = 0; i < 60 * 3; i++) c.advance(STEP, null, (n, t) => { assert.equal(n, at.length); at.push(t); });
  assert.equal(at.length, 6);
  assert.equal(at[0], 0);
  for (let i = 1; i < at.length; i++) assert.ok(Math.abs(at[i] - at[i - 1] - 0.5) <= STEP + 1e-9);
  assert.ok(Math.abs(at[5] - 2.5) <= STEP + 1e-9, 'beats do not drift');
});

test('no tempo, no beats; a tempo given as a function is asked again each beat', () => {
  const quiet = new Clock();
  let beats = 0;
  for (let i = 0; i < 120; i++) quiet.advance(STEP, null, () => beats++);
  assert.equal(beats, 0);
  assert.equal(quiet.phase, 0);
  let bpm = 60;
  const c = new Clock({ bpm: () => bpm });
  const at = [];
  for (let i = 0; i < 60 * 4; i++) { c.advance(STEP, null, (n, t) => at.push(t)); if (at.length === 2) bpm = 120; }
  assert.ok(Math.abs(at[1] - 1) <= STEP + 1e-9);
  assert.ok(Math.abs(at[3] - at[2] - 0.5) <= STEP + 1e-9, 'the new tempo holds from the next beat');
  assert.ok(c.phase >= 0 && c.phase <= 1);
});

test('time not played is not counted: stopping between frames loses no beat', () => {
  const a = new Clock({ bpm: 90 }), b = new Clock({ bpm: 90 });
  let na = 0, nb = 0;
  for (let i = 0; i < 600; i++) a.advance(STEP, null, () => na++);
  for (let i = 0; i < 600; i++) { b.advance(STEP, null, () => nb++); if (i % 100 === 0) b.left = 0; }   // what go() does after a hold
  assert.equal(na, nb);
});
