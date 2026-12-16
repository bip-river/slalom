// Which track plays where (js/games/slalommusic.js), and the player's pure parts (js/core/music.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackFor, openTrack, RUN_TRACKS } from '../js/games/slalommusic.js';
import { OPEN_DAY } from '../js/games/slalomhill.js';
import { posIn, cutoffOf, MUFFLE } from '../js/core/music.js';
import { SETS, TRACKS } from '../js/core/musicsets.js';

test('music: every run track is a track of every set', () => {
  for (const t of RUN_TRACKS) assert.ok(TRACKS.includes(t));
  for (const S of Object.values(SETS)) for (const t of TRACKS) assert.ok(S.loops[t], t);
});

test('music: the Open hill follows the day, dawn to night and back to dawn', () => {
  const len = OPEN_DAY.glow + OPEN_DAY.day + OPEN_DAY.dusk + OPEN_DAY.night + OPEN_DAY.predawn;
  const seen = [];
  for (let n = 0; n < len; n++) { const t = openTrack(n); if (seen[seen.length - 1] !== t) seen.push(t); }
  assert.deepEqual(seen, ['dawn', 'open', 'dusk', 'night', 'dawn']);
  assert.equal(openTrack(len + 3), openTrack(3), 'the next day is the same');
});

test('music: a course plays its run, its light or the Open hill', () => {
  assert.equal(trackFor({ course: 1 }), 'green');
  assert.equal(trackFor({ course: 7 }), 'blue');
  assert.equal(trackFor({ course: 12, light: 'dawn' }), 'dawn');
  assert.equal(trackFor({ course: 18, light: 'dusk' }), 'dusk');
  assert.equal(trackFor({ course: 24, light: 'night' }), 'night');
  assert.ok(TRACKS.includes(trackFor({ open: true, from: 0, made: 0, missed: 0 })));
  for (let c = 1; c <= 32; c++) assert.ok(TRACKS.includes(trackFor({ course: c })), 'course ' + c);
});

test('music: a track plays its intro once, then loops', () => {
  const L = [30, 90];
  assert.equal(posIn(10, L), 10);
  assert.equal(posIn(89.5, L), 89.5);
  assert.equal(posIn(90, L), 30);
  assert.ok(Math.abs(posIn(155, L) - 35) < 1e-9);
});

test('music: slow or down, it sounds muffled; at speed, open', () => {
  assert.equal(Math.round(cutoffOf(0)), MUFFLE.low);
  assert.equal(Math.round(cutoffOf(MUFFLE.open + 5)), 20000);
  assert.ok(cutoffOf(8) > cutoffOf(5));
});
