// Lessons from the most-loved games (Jack's picks, 2026-12-15): retry without the card (QUICK),
// your last tries in the snow (TRIES), Game speed (ASSIST) and a view that eases ahead at speed
// (VIEW). The old ways stay as V1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { store } from '../js/core/store.js';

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

test('lessons round 2: gold and Diamond need every gate; misses still win bronze or silver', () => {
  assert.deepEqual({ ...M.CLEAN }, { gates: 3 });
  assert.deepEqual({ ...M.CLEAN_V1 }, { gates: 5 });
  const S = M.newCourse(5), g = M.medalTime(S, 3);
  S.missed = 0; S.falls = 0;
  assert.equal(M.medal(S, g - 0.01), 3);
  S.missed = 1;
  assert.equal(M.medal(S, g - 0.01), 2, 'a miss keeps gold out');
  assert.equal(M.medal(S, M.medalTime(S, 1)), 1, 'and still wins bronze');
  const was = { ...M.CLEAN };
  Object.assign(M.CLEAN, M.CLEAN_V1);
  try { assert.equal(M.medal(S, g - 0.01), 3, 'the old way: medals by time alone'); } finally { Object.assign(M.CLEAN, was); }
  S.ended = true; S.time = g - 3 - 0.5; S.bonus = 0;
  const L = M.ladderOf(S, { medal: 2 });
  assert.equal(L.rungs[1].need, 'Fast enough: now every gate');
  assert.match(M.nextGoal(S, { medal: 2 }), /^Next: gold\. You were fast enough/);
});

test('lessons round 2: the pace ghost menu picks Next medal, Your best or Off', () => {
  assert.deepEqual({ ...M.PACE }, { menu: true });
  assert.deepEqual({ ...M.PACE_V1 }, { menu: false });
  assert.deepEqual(M.PACE_MODES.map(m => m[0]), ['next', 'best', 'off']);
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), mem = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: x => (mem.has(x) ? mem.get(x) : null), setItem: (x, v) => mem.set(x, String(v)), removeItem: x => mem.delete(x) } });
  try {
    const k = 'opt:slalom:ghost';
    for (const [v, want] of [[undefined, 'next'], [true, 'next'], [false, 'off'], ['off', 'off'], ['best', 'best']]) {
      if (v === undefined) store.del(k); else store.set(k, v);
      assert.equal(M.paceMode(), want, `stored ${v}`);
    }
  } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; }
});

test('practice: starts past gate k-1 at the line\'s speed, and nothing counts', () => {
  assert.equal(M.PRACTICE.on, true); assert.equal(M.PRACTICE_V1.on, false);
  for (const n of [3, 12, 20]) {
    const S = M.newCourse(n), k = Math.min(7, S.gates.length);
    const P = M.practiceRun(S, k);
    assert.equal(P.practice, k);
    assert.equal(P.next, k - 1, `course ${n}: the next gate is gate ${k}`);
    assert.ok(P.y >= P.gates[k - 2].y && P.y < P.gates[k - 1].y, `course ${n}: between gate ${k - 1} and gate ${k}`);
    assert.ok(P.speed > 0, 'already moving');
    assert.equal(P.time, 0); assert.equal(P.missed, 0); assert.equal(P.falls, 0); assert.equal(P.started, false);
    assert.equal(M.passed(P), k - 1);
    assert.deepEqual(M.topItems(P)[2], ['Practice', 'no medal']);
    assert.ok(P.gates.every(g => g.at == null || g.at <= 0), 'gates passed on the way down are in the past');
  }
  const S = M.newCourse(5);
  assert.equal(M.practiceRun(S, 999).practice, S.gates.length);
});

test('practice: named spots, a gate before the trouble; on a clean run the new thing and the last stretch', () => {
  const S = M.newCourse(9), n = S.gates.length;   // Frozen Lake: the ice
  let sp = M.spotsOf(S);
  assert.deepEqual(sp.map(q => q.why), ['thing', 'last'], 'a clean run');
  assert.equal(sp[0].label, 'The ice');
  assert.equal(sp[1].k, n - M.SPOTS.last + 1 - M.SPOTS.before);
  S.gates[5].state = 2;
  sp = M.spotsOf(S, [{ x: 50, y: (S.gates[1].y + S.gates[2].y) / 2 }]);
  assert.deepEqual(sp.map(q => q.why).slice(0, 2), ['miss', 'fall']);
  assert.equal(sp[0].k, 6 - M.SPOTS.before, 'starts a gate above the missed one');
  assert.equal(sp[1].k, 3 - M.SPOTS.before);
  assert.ok(sp.length <= M.SPOTS.most);
  assert.equal(M.troubleGate(S), sp[0].k);
  assert.ok(M.spotsOf(M.newCourse(1)).every(q => q.why !== 'thing'), 'Wide Open has no new thing to name');
  assert.equal(M.practiceRun(M.newCourse(1), 1).practice, 1, 'from the top');
});

test('free ride: no chances, nothing ends it, the hill settles at an easy pace', () => {
  assert.equal(M.FREE.on, true); assert.equal(M.FREE_V1.on, false);
  const S = M.newRun('open', 0, 12345); S.free = true; S.started = true;
  S.missed = 5; S.falls = 2;
  for (let i = 0; i < 60 * 40; i++) M.step(S, 1 / 60);
  assert.equal(S.ended, false, 'misses and falls never end a free ride');
  assert.equal(M.topItems(S)[0][0], 'Free ride');
  const T = M.newRun('open', 0, 12345); T.started = true; T.missed = 3;
  M.step(T, 1 / 60);
  assert.equal(T.ended, true, 'a scored run still ends at three');
  // pace: far down the hill a free ride's gates come no faster than at the cap
  const far = M.newRun('open', 0, 7), scored = M.newRun('open', 0, 7); far.free = true;
  assert.ok(M.gradeOf(far, 300).speed < M.gradeOf(scored, 300).speed, 'far down, a free ride is slower');
  assert.equal(M.gradeOf(far, 300).speed, M.gradeOf(far, M.FREE.cap).speed, 'and stays at the cap');
  assert.equal(M.gradeOf(far, 20).speed, M.gradeOf(scored, 20).speed, 'the start is the same');
  assert.ok(M.FREE.cap < 90, 'settles before the hill is at full difficulty');
});
