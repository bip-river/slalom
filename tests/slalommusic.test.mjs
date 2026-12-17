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

test('music: rests come after a couple of loop passes, fade out slowly anywhere, last a minute, fade back in anywhere (Jack, 2026-12-17)', async () => {
  const { REST, FADES } = await import('../js/core/music.js');
  assert.ok(REST.after >= 2 && REST.min >= 120 && REST.for >= 45);
  assert.equal(FADES.restOut, 25);
  assert.equal(FADES.restIn, 20);
});

test('music: fades are even to the ear, long where nothing waits, short after a tap (Jack, 2026-12-17)', async () => {
  const { FADES, evenAt, fadeFor } = await import('../js/core/music.js');
  assert.deepEqual([FADES.open, FADES.go, FADES.card, FADES.duckDown, FADES.duckUp, FADES.back, FADES.idle], [20, 8, 4, 2, 6, 10, 30]);
  assert.equal(fadeFor('full', 'duck'), 'duckDown');
  assert.equal(fadeFor('duck', 'full'), 'duckUp');
  assert.equal(fadeFor('quiet', 'full'), 'go');
  assert.equal(fadeFor('full', 'card'), 'card');
  // ends where it should, moves one way, and starts gently (an exponential fade does two thirds
  // of its change in the first third; this one far less)
  assert.equal(evenAt(1, 0, 10, 0), 1);
  assert.equal(evenAt(1, 0, 10, 10), 0);
  let last = 1;
  for (let x = 0.5; x <= 10; x += 0.5) { const v = evenAt(1, 0, 10, x); assert.ok(v <= last + 1e-12); last = v; }
  assert.ok(evenAt(1, 0, 10, 10 / 3) > 0.5, 'a third of the way in, still more than half the gain');
  assert.ok(evenAt(0, 1, 20, 1) > 0, 'from silence, it rises at once');
});

test('music: a new track glides from a tempo within 10%, over 1.25 s a BPM, 30 to 60 s; bigger jumps echo out', async () => {
  const { changeOf, SETS } = await import('../js/core/music.js');
  const L = SETS.snowpop.loops;
  const g = changeOf(L.green[2], L.blue[2]);
  assert.equal(g.kind, 'glide');
  assert.equal(g.secs, 30, 'a 10 BPM gap is under the shortest glide');
  assert.equal(changeOf(100, 109).kind, 'glide');
  assert.equal(changeOf(100, 112).kind, 'echo');
  assert.equal(changeOf(L.back[2], L.spring[2]).kind, 'echo', 'Backcountry to Spring (Snow Pop: 101 to 113)');
  assert.equal(changeOf(L.lodge[2], L.green[2]).kind, 'echo', 'the Lodge to Green');
  assert.equal(changeOf(100, 110).secs, 30);
  assert.equal(changeOf(200, 180).secs, 30);
  assert.ok(changeOf(500, 455).secs === 56.25, '45 BPM within 10%: 56.25 s');
  assert.equal(changeOf(600, 545).secs, 60, 'no longer than a minute');
});

test('music: tempos in 2:1 or 3:2 share a beat and glide (Jack, 2026-12-17: Backcountry 72, Spring 108)', async () => {
  const { changeOf } = await import('../js/core/music.js');
  let c = changeOf(144, 72);
  assert.equal(c.kind, 'glide'); assert.equal(c.m, 2); assert.equal(c.secs, 30);
  c = changeOf(72, 108);
  assert.equal(c.kind, 'glide'); assert.ok(Math.abs(c.m - 2 / 3) < 1e-9);
  c = changeOf(108, 72);
  assert.equal(c.kind, 'glide'); assert.equal(c.m, 3 / 2);
  assert.equal(changeOf(116, 124).m, 1, 'close tempos meet as they are');
  assert.equal(changeOf(96.83, 116.46).kind, 'echo', 'the Lodge to Green still echoes out');
  assert.equal(changeOf(144.88, 100.53).kind, 'echo', 'near 3:2 by chance is not a shared beat');
});

test('music: a glide lands on bar lines', async () => {
  const { gridAfter } = await import('../js/core/music.js');
  assert.equal(gridAfter(10, 2, 2), 10);
  assert.ok(Math.abs(gridAfter(10.1, 2, 2) - 12) < 1e-9);
  assert.ok(Math.abs(gridAfter(0, 3.5, 2) - 1.5) < 1e-9, 'the grid runs back into the intro');
});
