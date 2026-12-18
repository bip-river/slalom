// Course remixes (Jack's picks, 2026-12-18: all my reads): each course has one remix, the same
// gates mirrored, in other light, a little tighter and faster, with its own medals. It opens with
// gold on the course. Every remix must still ski clean on the hint line.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
const M = await import('../js/games/slalom.js');
const { stats } = await import('../js/core/store.js');

const run = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); } return S; };
const all = Array.from({ length: M.lastCourse() }, (_, i) => i + 1);

test('every remix skis clean on the hint line and keeps its landing bonus', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  const bad = [];
  for (const n of all) {
    const a = run(M.newCourse(n)), b = run(M.newCourse(n, true));
    if (!b.ended || b.missed || b.falls || (b.bonus || 0) < (a.bonus || 0)) bad.push(`${n} ${M.courseName(n)}: missed ${b.missed} falls ${b.falls} bonus ${b.bonus}/${a.bonus}`);
  }
  assert.deepEqual(bad, []);
});

test('a remix keeps every gate where it stands, narrower, faster, mirrored, in other light', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  for (const n of all) {
    const a = M.newCourse(n), b = M.newCourse(n, true);
    assert.equal(b.remix, true);
    assert.equal(b.mirror, true, 'mirrored');
    assert.equal(a.mirror, undefined, 'the course itself is not');
    assert.equal(b.gates.length, a.gates.length);
    a.gates.forEach((g, i) => {
      const h = b.gates[i];
      assert.equal(h.y, g.y, `${n} gate ${i} y`);
      assert.equal(h.x, g.x, `${n} gate ${i} x`);
      if (g.kind !== 'single' && g.kind !== 'closed' && g.w > 0) assert.ok(h.w < g.w, `${n} gate ${i} narrower`);
    });
    assert.ok((b.fast || 0) > (a.fast || 0), `${n} faster`);
    assert.notEqual(b.light || 'day', a.light || 'day', `${n} light changes`);
    assert.deepEqual(b.obs.map(o => [o.kind, o.x, o.y]), a.obs.map(o => [o.kind, o.x, o.y]), `${n} nothing on it moves`);
  }
});

test('extra speed is capped where the full amount spoils a course', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  assert.equal(M.remixHarder(9).fast, 1.5);
  assert.equal(M.remixHarder(21).fast, 1.5);
  assert.equal(M.remixHarder(24).fast, 2);
  assert.equal(M.remixHarder(1).fast, 3);
  assert.equal(M.remixHarder(1).wide, 0.9);
});

test('a remix keeps its own medals, best, ghost and run', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  for (const n of [1, 14, 27]) {
    const a = M.newCourse(n), b = M.newCourse(n, true);
    assert.equal(M.keyOf('course', n, true), M.keyOf('course', n) + 'r');
    assert.equal(M.ghostKeyOf(b), M.ghostKeyOf(a) + 'r');
    assert.notEqual(M.runKey(b), M.runKey(a));
    assert.equal(M.remixName(n), M.courseName(n) + ' remix');
  }
  // the sweep at start keeps remix ghosts
  const keys = {};
  for (const n of all) keys['slalom:' + M.ghostKeyOf(M.newCourse(n, true))] = '{}';
  const m = new Map(Object.entries(keys));
  const s = { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k), setItem: (k, v) => m.set(k, String(v)) };
  assert.deepEqual(M.sweepGhosts(s), []);
});

test('gold on the course opens its remix; remixes off means none', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  mem.clear();
  assert.equal(M.remixOpen(3), false);
  stats.put(M.courseKey(3), { played: 2, won: 1, medal: 2 });
  assert.equal(M.remixOpen(3), false, 'silver is not enough');
  stats.put(M.courseKey(3), { played: 3, won: 2, medal: 3 });
  assert.equal(M.remixOpen(3), true, 'gold opens it');
  M.setRemix({ on: false });
  assert.equal(M.remixOpen(3), false);
  assert.equal(M.newCourse(3, true).remix, undefined, 'no remix is built when they are off');
  M.setRemix({ ...M.REMIX_V1, on: true });
});

test('three goals on a remix: the course challenge stays on the course', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  const n = all.find(k => M.challengeOf(M.newCourse(k)));
  assert.ok(n, 'some course has a challenge');
  assert.equal(M.challengeOf(M.newCourse(n, true)), null);
});

test('the remix says what changed in plain words', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  assert.match(M.remixWords(1), /^Mirrored, .*tighter gates.*faster\.$/);
  assert.equal(M.again(M.newCourse(5, true)).remix, true, 'Retry builds the remix again');
});

test('a remix has no fastest line (its lines are the course\'s): no rung, no pace, no "off the line"', () => {
  M.setRemix({ ...M.REMIX_V1, on: true });
  const S = M.newCourse(14, true);
  assert.equal(M.lineOf(S), null);
  assert.equal(M.lineShows(S, 4), false);
  assert.equal(M.closeWords(S, 40, 4), '');
  assert.ok(M.lineOf(M.newCourse(14)), 'the course keeps its line');
});
