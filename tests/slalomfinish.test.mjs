// The finish card's buttons, how often the pace ghost's gap shows, and the pause button
// (Jack, 2026-12-14).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

test('finish/pause/gaps: the new ways are on, the old ones kept as V1', () => {
  assert.equal(M.FINISH.bar, true); assert.equal(M.FINISH_V1.bar, false);
  assert.equal(M.PAUSE.button, true); assert.equal(M.PAUSE_V1.button, false);
  assert.equal(M.GAPS.when, 'splits'); assert.equal(M.GAPS_V1.when, 'every');
});

test('gaps: V1 shows after every gate', () => {
  for (let i = 0; i < 20; i++) assert.equal(M.gapShows(i, 20, 0.3, i - 1, 0.3, M.GAPS_V1), true);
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
