// Course remixes (Jack, 2026-12-15; lessons C7): each course has one remix, the same course
// mirrored, in another light, gates a little tighter and a touch faster, with its own medals,
// best and ghost. REMIX_V1 = no remixes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { stats } from '../js/core/store.js';

test('remix: on, the old way kept as V1', () => {
  assert.equal(M.REMIX_V1.on, false);
  assert.equal(M.REMIX.on, true);
  assert.equal(M.REMIX.unlock, 'gold');
});

test('remix: the same course, mirrored, in another light, tighter and faster', () => {
  const A = M.newCourse(7), B = M.newCourse(7, true);
  assert.equal(B.remix, true); assert.equal(B.mirror, true); assert.ok(!A.remix && !A.mirror);
  assert.equal(B.gates.length, A.gates.length, 'same layout');
  assert.equal(B.light, 'night', 'a Blue day course is remixed at night');
  assert.equal(M.newCourse(2, true).light, 'dusk', 'Green at dusk');
  assert.equal(M.newCourse(13, true).light, 'dawn', 'Black at first light');
  assert.ok(B.wide < (A.wide || 1), 'gates tighter');
  assert.ok((B.fast || 0) > (A.fast || 0), 'a touch faster');
  assert.equal(M.remixLight('night'), 'dawn');
  assert.equal(M.remixLight('dawn'), 'dusk');
  assert.match(M.remixWords(7), /^Mirrored, at night/);
});

test('remix: again() keeps a remix a remix; its keys stand apart', () => {
  const B = M.newCourse(3, true), C = M.again(B);
  assert.equal(C.remix, true); assert.equal(C.mirror, true);
  assert.notEqual(M.runKey(B), M.runKey(M.newCourse(3)));
  assert.notEqual(M.keyOf('course', 3, true), M.keyOf('course', 3));
  assert.ok(Math.abs(M.par(B) - M.par(M.newCourse(3))) > 0.05, 'its own par, so its own medal times');
});

test('remix: opens with gold on its course', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), mem = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: x => (mem.has(x) ? mem.get(x) : null), setItem: (x, v) => mem.set(x, String(v)), removeItem: x => mem.delete(x) } });
  try {
    assert.equal(M.remixOpen(2), false);
    stats.put(M.keyOf('course', 2), { played: 2, won: 2, medal: 2 });
    assert.equal(M.remixOpen(2), false, 'silver is not enough');
    stats.put(M.keyOf('course', 2), { played: 3, won: 3, medal: 3 });
    assert.equal(M.remixOpen(2), true);
    assert.equal(stats.get(M.keyOf('course', 2, true)).medal || 0, 0, 'the remix has its own medals');
  } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; }
});
