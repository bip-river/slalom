// Which track plays where (js/games/slalommusic.js), and the player's pure parts (js/core/music.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackFor, RUN_TRACKS } from '../js/games/slalommusic.js';
import { posIn, cutoffOf, MUFFLE } from '../js/core/music.js';
import { SETS, TRACKS } from '../js/core/musicsets.js';

test('music: every run track is a track of every set', () => {
  for (const t of RUN_TRACKS) assert.ok(TRACKS.includes(t));
  for (const S of Object.values(SETS)) for (const t of TRACKS) assert.ok(S.loops[t], t);
});

test('music: the Open hill keeps its own track the whole run, whatever the day or the climb', () => {
  for (const made of [0, 30, 120, 170, 240, 400, 1600]) assert.equal(trackFor({ mode: 'open', from: 0, made, missed: 0 }), 'open');
  assert.equal(trackFor({ mode: 'open', from: 160, made: 10, missed: 1 }), 'open');
});

test('music: a course plays its run\'s track', () => {
  assert.equal(trackFor({ course: 1 }), 'green');
  assert.equal(trackFor({ course: 7 }), 'blue');
  // a course with its own light plays its run's track (no remixes)
  assert.equal(trackFor({ course: 12, light: 'dawn' }), trackFor({ course: 12 }));
  assert.equal(trackFor({ course: 24, light: 'night' }), trackFor({ course: 24 }));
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

test('sound effects: every recording is here, and the old note names play them', async () => {
  const fs = await import('node:fs');
  const { SFX, LEVEL, NAMES } = await import('../js/core/sfx.js');
  for (const n of SFX) {
    assert.ok(fs.existsSync(new URL('../assets/sounds/sfx/' + n + '.mp3', import.meta.url)), n + '.mp3');
    assert.ok(LEVEL[n] > 0 && LEVEL[n] <= 1, n + ' level');
  }
  for (const [from, to] of Object.entries(NAMES)) assert.ok(SFX.includes(to), from + ' -> ' + to);
});

test('music: rests come after a couple of loop passes, last a minute, and come back on a GO', async () => {
  const { REST } = await import('../js/core/music.js');
  assert.ok(REST.after >= 2 && REST.min >= 120 && REST.for >= 45 && REST.open > REST.out);
});
