// How sharply the slope is drawn: 2× after a late run on a 3× screen, back to 3× after smooth runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHARP, sharpness, frame, settle, lateShare, resetSharp } from '../js/games/slalomsharp.js';

const run = (gap, lateEvery = 0, n = 300) => { let t = 1000; for (let i = 0; i < n; i++) { t += lateEvery && i % lateEvery === 0 ? gap * 3 : gap; frame(t); } };

test('late share counts gaps that miss 60 a second by half a frame', () => {
  assert.equal(lateShare([16, 16, 16, 40]), 0.25);
  assert.equal(lateShare([]), 0);
  assert.equal(lateShare([33, 33, 34, 33]), 1);     // steady at 30: every frame late
  assert.equal(lateShare([8, 9, 8, 17]), 0);        // 120 Hz dropping to 60 now and then: fine
});

test('a 3x screen drops to 2x after a late run and tries 3x again after smooth runs', () => {
  resetSharp();
  assert.equal(sharpness(3), 3);
  run(16.7, 0); assert.equal(settle(3), false);           // smooth: stays sharp
  assert.equal(sharpness(3), 3);
  run(16.7, 5); assert.equal(settle(3), true);            // 20% late: drops
  assert.equal(sharpness(3), SHARP.low);
  for (let i = 0; i < SHARP.retry - 1; i++) { run(16.7, 0); assert.equal(settle(3), false); }
  run(16.7, 0); assert.equal(settle(3), true);            // smooth long enough: tries 3x
  assert.equal(sharpness(3), 3);
  run(16.7, 5); assert.equal(settle(3), true);            // late again: back to 2x, waits longer
  for (let i = 0; i < SHARP.retry; i++) { run(16.7, 0); settle(3); }
  assert.equal(sharpness(3), SHARP.low);
});

test('short runs and 2x screens never change', () => {
  resetSharp();
  run(16.7, 5, 100); assert.equal(settle(3), false);
  run(16.7, 5); assert.equal(settle(2), false);
  assert.equal(sharpness(2), 2);
  assert.equal(sharpness(1), 1);
});
