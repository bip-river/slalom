// Saves on start: one saves version, with each upgrade step run once (upgradeSaves); old ghosts
// are cleared every launch (a course relaid keeps its ghost under a new key, so the old one is
// swept); the ghosts courses still use, and everything else saved, stay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sweepGhosts, upgradeSaves, SAVES_V, lastCourse } from '../js/games/slalom.js';

const storage = init => {
  const m = new Map(Object.entries(init));
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k), setItem: (k, v) => m.set(k, String(v)), keys: () => [...m.keys()].sort() };
};

test('old ghosts go, current ones and other saves stay', async () => {
  // what today's courses use: found by skiing nothing, just asking which keys sweepGhosts keeps
  const probe = {};
  for (let n = 1; n <= lastCourse(); n++) probe[`slalom:slalom:ghost:c${n}zz-old`] = '{}';
  const all = storage(probe);
  assert.equal(sweepGhosts(all).length, lastCourse(), 'keys no course uses are all cleared');
  const s = storage({
    'slalom:slalom:ghost:daily': '{}',
    'slalom:slalom:ghost:c18v5': '{}',          // course 18 before its last relay
    'slalom:slalom:ghost:c1': '{}',             // course 1 before layout tags
    'slalom:stats:slalom-c1': '{}',
    'slalom:opt:volume': '80',
    'other-site:slalom:ghost:c1': '{}',
  });
  const gone = sweepGhosts(s);
  assert.deepEqual(gone.sort(), ['slalom:slalom:ghost:c18v5', 'slalom:slalom:ghost:c1'].sort());
  assert.deepEqual(s.keys(), ['other-site:slalom:ghost:c1', 'slalom:opt:volume', 'slalom:slalom:ghost:daily', 'slalom:stats:slalom-c1']);
});

test('a ghost the game keeps now is never swept', async () => {
  const M = await import('../js/games/slalom.js');
  // the key a finished run is kept under, for every course, read back through the sweep
  const keys = {};
  for (let n = 1; n <= lastCourse(); n++) {
    const S = M.newCourse(n);
    keys[n] = M.ghostKeyOf(S);
  }
  const s = storage(Object.fromEntries(Object.values(keys).map(k => ['slalom:' + k, '{}'])));
  assert.deepEqual(sweepGhosts(s), []);
});

test('saves are upgraded once, from whatever version they were kept at', () => {
  assert.equal(SAVES_V, 1);
  const s = storage({ 'slalom:opt:slalom:skier': '"man"', 'slalom:slalom:ghost:c1': '{}', 'slalom:stats:slalom-c1': '{"won":1}' });
  assert.equal(upgradeSaves(s), 0, 'kept before there was a version');
  assert.deepEqual(s.keys(), ['slalom:saves', 'slalom:stats:slalom-c1'], 'the old skier pick and the old ghost go; the stats stay');
  assert.equal(s.getItem('slalom:saves'), String(SAVES_V));
  s.setItem('slalom:opt:slalom:skier', '"man"');
  assert.equal(upgradeSaves(s), SAVES_V, 'already up to date');
  assert.ok(s.keys().includes('slalom:opt:slalom:skier'), 'a step runs only once');
  assert.equal(upgradeSaves(null), 0, 'no storage: nothing to do');
});
