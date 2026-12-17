// PICK (2026-12-17): picking where to practice: every slip, joined when close, named plainly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PICK, PICK_V1, PICK_READ, setPick, pickIsV1, slipLabel, slipSpots, pickSpots, pickWords, MERGE } from '../js/games/slalompractice.js';
import { newCourse } from '../js/games/slalom.js';

test('dials: every dial has today’s way and a read, and Jack picked every read', () => {
  assert.deepEqual(Object.keys(PICK_READ).sort(), Object.keys(PICK_V1).sort());
  assert.deepEqual(PICK, PICK_READ);
  assert.ok(!pickIsV1());
});

test('slips named the way you would say them', () => {
  assert.equal(slipLabel(1, 0), 'Missed a gate');
  assert.equal(slipLabel(3, 0), 'Missed 3 gates');
  assert.equal(slipLabel(0, 1), 'Fell');
  assert.equal(slipLabel(0, 2), 'Fell twice');
  assert.equal(slipLabel(1, 1), 'Missed a gate and fell');
  assert.equal(slipLabel(2, 3), 'Missed 2 gates and fell 3 times');
});

test('every slip, close ones joined, down the course, never more than MERGE.most', () => {
  const S = newCourse(5);
  const n = S.gates.length;
  for (const i of [2, 3, 9]) S.gates[i].state = 2;
  const falls = [{ x: 50, y: S.gates[12].y - 2 }];
  const q = slipSpots(S, falls);
  assert.equal(q.length, 3);
  assert.deepEqual(q.map(s => s.label), ['Missed 2 gates', 'Missed a gate', 'Fell']);
  assert.ok(q.every((s, i) => !i || s.y > q[i - 1].y));
  assert.ok(q.every(s => s.k >= 1 && s.k <= n));
  // a messy run: every other gate missed still fits
  for (let i = 0; i < n; i += 2) S.gates[i].state = 2;
  assert.ok(slipSpots(S, falls).length <= MERGE.most);
});

test('pick spots: named (today) or each; a clean run offers the last stretch; button words', () => {
  const S = newCourse(5);
  setPick({ spots: 'named' });
  assert.equal(pickWords(S, []), null);
  setPick({ spots: 'each' });
  const clean = pickSpots(S, []);
  assert.ok(clean.some(s => s.why === 'last'));
  S.gates[4].state = 2;
  assert.equal(pickWords(S, []), 'Practice where you missed');
  assert.equal(pickWords(S, [{ x: 1, y: 30 }]), 'Practice where you slipped');
  assert.ok(!pickSpots(S, []).some(s => s.why === 'last'));
  setPick(PICK_V1);
  assert.ok(pickIsV1());
  setPick(PICK_READ);
});
