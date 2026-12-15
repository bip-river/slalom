// The frame meter's numbers (Settings > About > Fixing problems).
import test from 'node:test';
import assert from 'node:assert/strict';
import { summary, describe } from '../js/core/framemeter.js';

test('a smooth 60 Hz run: every frame on time', () => {
  const s = summary(Array(120).fill(1000 / 60), Array(120).fill(3));
  assert.deepEqual({ fps: s.fps, hz: s.hz, late: s.late, draw: s.draw }, { fps: 60, hz: 60, late: 0, draw: 3 });
});

test('a 120 Hz phone with a few late frames and one slow draw', () => {
  const gaps = Array(240).fill(1000 / 120); gaps[50] = 25; gaps[90] = 17; gaps[91] = 40;
  const draws = Array(240).fill(2); draws[91] = 30;
  const s = summary(gaps, draws);
  assert.equal(s.hz, 120);
  assert.equal(s.late, 3, 'gaps of 1.5 frames or more are late');
  assert.equal(s.worst, 40);
  assert.equal(s.drawMax, 30);
  assert.equal(s.draw95, 2);
  assert.match(describe(s), /^\d+ fps \(screen 120 Hz\), 3 late of 240, worst gap 40 ms; drawing /);
});

test('nothing measured yet', () => {
  assert.equal(summary([], []), null);
  assert.equal(describe(null), 'No run measured yet');
});
