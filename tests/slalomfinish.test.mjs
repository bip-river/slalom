// The finish card's buttons, how often the pace ghost's gap shows, and the pause button
// (Jack, 2026-12-14).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

test('gaps: Jack\'s picks are the default', () => {
  assert.deepEqual(M.GAPS, { flip: 3, hold: 2.2 });
});

test('gaps: splits show at a quarter, half and three quarters, not every gate', () => {
  const at = [];
  let last = -1, was = null;
  for (let i = 0; i < 20; i++) if (M.gapShows(i, 20, 0.4, last, was)) { at.push(i + 1); last = i; was = 0.4; }
  assert.deepEqual(at, [5, 10, 15]);
});

test('gaps: going from ahead to behind shows, but not right after the last one', () => {
  assert.equal(M.gapShows(5, 20, 0.3, 4, -0.4), false);
  assert.equal(M.gapShows(7, 20, 0.3, 4, -0.4), true);
  assert.equal(M.gapShows(7, 20, 0.3, 4, 0.5), false);     // same side: wait for the next mark
  assert.equal(M.gapShows(7, 20, 0.05, 4, -0.4), false);   // level: nothing to say
});

test('gaps: a short course shows only its last gate', () => {
  assert.deepEqual([0, 1, 2].map(i => M.gapShows(i, 3, 0.2, -1, null)), [false, false, true]);
});

test('home tip: plain words, and the course once called Pennant Run is Flag Alley', () => {
  assert.match(M.HOME_TIP, /Home Screen/);
  assert.equal(M.courseName(7), 'Flag Alley');
});
