// Erase progress (Settings > Your data): what each choice erases, what it never touches, and
// the question that names what goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erasable, erase, tally, question, losses, aftermath } from '../js/core/reset.js';

function storage(entries = {}) {
  const m = new Map(Object.entries(entries));
  return {
    get length() { return m.size; },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    keys: () => [...m.keys()].sort(),
  };
}
const J = v => JSON.stringify(v);
const saved = () => storage({
  'slalom:stats:slalom-c1lq': J({ played: 9, won: 4, bestTime: 27.5, medal: 3, allGates: true, noFalls: true }),
  'slalom:stats:slalom-c2lq': J({ played: 2, won: 1, bestTime: 31.2, medal: 1 }),
  'slalom:stats:slalom-c3lq': J({ played: 1, won: 0, bestTime: null }),
  'slalom:stats:slalom-c1': J({ played: 3, won: 1, bestTime: 40, medal: 1 }),     // an older layout's record
  'slalom:stats:slalom-open': J({ bestScore: 412, goalLevel: 2 }),
  'slalom:stats:slalom-daily': J({ days: 12, medals: 5 }),
  'slalom:slalom:ghost:c1lq': J({ y: [0] }),
  'slalom:slalom:ghost:daily': J({ y: [0] }),
  'slalom:save:slalom': J({ y: 40 }),
  'slalom:opt:slalom:course': '7',
  'slalom:opt:slalom:openFrom': '230',
  'slalom:opt:slalom:speed': '0.8',
  'slalom:opt:musicset': J('jetset'),
  'slalom:opt:silenced': 'true',
  'slalom:tip:slalom:home': 'true',
  'slalom:saves': '1',
  'slalom:audio:pack': J('snowpop-3'),
  'slalom:opt:slalom:sharp': J({ low: true }),
  'other-site:thing': 'x',
});
const goalsOf = s => [!!(s.allGates || s.clean), !!(s.noFalls || s.clean), (s.medal || 0) >= 3, !!s.challenge];
const opts = { courses: ['slalom-c1lq', 'slalom-c2lq', 'slalom-c3lq', 'slalom-c4lq'], goalsOf, shut: () => ['Blue'] };

test('erasing progress takes every record, ghost and the run part way down, and keeps settings', () => {
  const st = saved();
  const gone = erase(st, 'progress');
  assert.deepEqual(gone, ['opt:slalom:course', 'opt:slalom:openFrom', 'save:slalom', 'slalom:ghost:c1lq', 'slalom:ghost:daily',
    'stats:slalom-c1', 'stats:slalom-c1lq', 'stats:slalom-c2lq', 'stats:slalom-c3lq', 'stats:slalom-daily', 'stats:slalom-open']);
  assert.deepEqual(st.keys(), ['other-site:thing', 'slalom:audio:pack', 'slalom:opt:musicset', 'slalom:opt:silenced',
    'slalom:opt:slalom:sharp', 'slalom:opt:slalom:speed', 'slalom:saves', 'slalom:tip:slalom:home']);
});

test('erasing everything also resets settings, but never what is about the phone or another site', () => {
  const st = saved();
  erase(st, 'everything');
  assert.deepEqual(st.keys(), ['other-site:thing', 'slalom:audio:pack', 'slalom:opt:slalom:sharp', 'slalom:saves']);
});

test('the tally counts what the player can see now', () => {
  const t = tally(saved(), opts);
  assert.equal(t.medals, 2);
  assert.deepEqual(t.byMedal, [0, 1, 0, 1, 0]);
  assert.equal(t.times, 2);                 // the older layout's record isn't shown, so isn't counted
  assert.equal(t.goals, 3);
  assert.equal(t.goalsOf, 16);
  assert.equal(t.openBest, 412);
  assert.equal(t.days, 12);
  assert.equal(t.ghosts, 2);
  assert.equal(t.run, true);
  assert.equal(t.progress, erasable(saved(), 'progress').length);
  assert.equal(t.settings, 4);              // speed, music set, Play when silenced, the Home Screen tip
});

test('the question names what goes, with real counts', () => {
  const t = tally(saved(), opts);
  assert.equal(question(t, 'progress'), 'Erase 2 medals and 2 best times?');
  assert.equal(question(t, 'everything'), 'Erase 2 medals, 2 best times and your settings?');
  assert.equal(question({ ...t, medals: 1, times: 0 }, 'progress'), 'Erase 1 medal?');
  assert.equal(question({ ...t, medals: 0, times: 0 }, 'progress'), 'Erase your Open hill best of 412 gates?');
  const empty = tally(storage({}), { ...opts, shut: () => [] });
  assert.equal(question(empty, 'progress'), 'Nothing to erase');
  assert.deepEqual(losses(empty, 'everything'), []);
});

test('each loss is a line of its own', () => {
  const rows = Object.fromEntries(losses(tally(saved(), opts), 'everything'));
  assert.equal(rows['Medals'], '2 (1 gold, 1 bronze)');
  assert.equal(rows['Goals met'], '3 of 16');
  assert.equal(rows['Open hill best'], '412 gates');
  assert.equal(rows['Today’s course'], '12 days skied');
  assert.equal(rows['Run that locks again'], 'Blue');
  assert.equal(rows['Settings'], 'Back to how they started');
  assert.equal(Object.fromEntries(losses(tally(saved(), opts), 'progress'))['Settings'], undefined);
});

test('the rest of the question is a few short sentences', () => {
  const t = tally(saved(), opts);
  assert.equal(aftermath(t, 'progress'), 'Your 3 goals, Open hill best, Today’s course days, pace ghosts and run part way down go too. Blue locks again. Your settings stay. You can’t undo this.');
  assert.equal(aftermath({ ...t, goals: 1, openBest: 0, days: 0, ghosts: 0, run: false, shut: [] }, 'everything'), 'Your 1 goal goes too. Every setting goes back to how it started. You can’t undo this.');
});
