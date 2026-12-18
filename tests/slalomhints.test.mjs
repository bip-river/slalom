// Hints without lifting your thumb (Jack, 2026-12-18: "too difficult for player to click the hint
// button and maintain control during active play"). Hint line in Settings (off / after a slip /
// always), Hint holds the run, the line at each start, and a switch for whether help costs Diamond.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { store } from '../js/core/store.js';

test('hints: my read is the default, the old way kept as V1', () => {
  assert.deepEqual(M.HINTS, { line: 'slip', button: 'hold', card: true, diamond: false });
  assert.deepEqual(M.HINTS_V1, { line: 'off', button: 'line', card: false, diamond: false });
});

test('hints: the Settings pick, with anything unknown falling back to the default', () => {
  const had = globalThis.localStorage, m = new Map();
  globalThis.localStorage = had || { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  store.del('opt:slalom:hint');
  assert.equal(M.hintLine(), 'slip');
  for (const v of ['off', 'slip', 'always']) { store.set('opt:slalom:hint', v); assert.equal(M.hintLine(), v); }
  store.set('opt:slalom:hint', 'sometimes');
  assert.equal(M.hintLine(), 'slip');
  store.del('opt:slalom:hint');
  if (!had) delete globalThis.localStorage;
});

test('hints: help costs Diamond only when the switch says so', () => {
  const S = M.newCourse(3), d = M.medalTime(S, 4);
  S.helped = true;
  assert.equal(M.medal(S, d - 0.01), 4, 'by default help costs nothing');
  M.setHints({ diamond: true });
  try {
    assert.equal(M.helped(S), true);
    assert.equal(M.medal(S, d - 0.01), 3, 'Diamond out, gold still won');
    S.helped = false;
    assert.equal(M.medal(S, d - 0.01), 4);
  } finally { M.setHints({ diamond: false }); }
});

test('hints: the line looks further ahead than the gate it starts from', () => {
  const S = M.newCourse(13);
  const pts = M.skied(S, M.HINT.reach + 2);
  assert.ok(pts.length > 20);
  const lastY = pts[pts.length - 1].y;
  assert.ok(lastY > S.gates[M.HINT.reach + 1 - 1].y, 'reaches past the sixth gate');
});
