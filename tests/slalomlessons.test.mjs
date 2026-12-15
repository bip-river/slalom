// Lessons from the most-loved games (Jack's picks, 2026-12-15): retry without the card (QUICK),
// your last tries in the snow (TRIES), Game speed (ASSIST) and a view that eases ahead at speed
// (VIEW). The old ways stay as V1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

test('lessons: the new ways are on, the old ones kept as V1', () => {
  assert.equal(M.QUICK.on, true); assert.equal(M.QUICK_V1.on, false); assert.equal(M.QUICK.count, 0.9);
  assert.equal(M.TRIES.count, 3); assert.equal(M.TRIES_V1.count, 0);
  assert.equal(M.VIEW_V1.ahead, 0); assert.equal(M.VIEW_V1.streaks, 0);
  assert.ok(M.VIEW.ahead > 0 && M.VIEW.ahead <= 0.08, 'the view eases a little, not a lot');
  assert.deepEqual(M.ASSIST.speeds, [1, 0.9, 0.8, 0.7]);
});

test('assist: a slower game wins up to gold, never Diamond', () => {
  const S = M.newCourse(3);
  const d = M.medalTime(S, 4);
  assert.equal(M.medal(S, d - 0.01), 4);
  S.assist = 0.8;
  assert.equal(M.slowed(S), true);
  assert.equal(M.medal(S, d - 0.01), 3);
  assert.equal(M.medal(S, M.medalTime(S, 2)), 2);
  S.assist = 1;
  assert.equal(M.slowed(S), false);
  assert.equal(M.medal(S, d - 0.01), 4);
});

test('assist: the ladder says what Diamond still needs', () => {
  const S = M.newCourse(3);
  S.assist = 0.7; S.ended = true;
  S.time = M.medalTime(S, 4) - 0.2;
  const L = M.ladderOf(S, { medal: 3 });
  const dia = L.rungs.find(r => r.m === 4);
  assert.equal(dia.next, true);
  assert.match(dia.need, /full game speed/);
});

test('view: how near top speed, 0 at a standstill and about 1 flat out', () => {
  const S = M.newCourse(1);
  assert.equal(M.speedShare(S), 0);
  for (let i = 0; i < 400; i++) M.step(S, 1 / 60);
  const k = M.speedShare(S);
  assert.ok(k > 0.5 && k <= 1.2, 'share ' + k);
});

test('runKey: one key per course, and one per day for Today’s course', () => {
  assert.equal(M.runKey({ mode: 'course', course: 7 }), 'course:7');
  assert.equal(M.runKey({ mode: 'daily', day: 20000, course: 0 }), 'daily:20000');
});
