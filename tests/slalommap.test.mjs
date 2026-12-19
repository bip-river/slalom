// Slalom's Courses list (the trail map went: Jack, 2026-12-19), "Next course" in the menu.
// Checked here without a page: what each course's row says, and which course comes next.
import { test } from 'node:test';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
import assert from 'node:assert/strict';
const M = await import('../js/games/slalom.js');
import { stats } from '../js/core/store.js';

const win = (n, medal = 1, extra = {}) => stats.put(M.courseKey(n), { ...stats.get(M.courseKey(n)), played: 1, won: 1, bestTime: 61.2, medal, allGates: true, noFalls: true, ...extra });

test('map: the signs\' names are 13 px', () => {
  assert.deepEqual(M.MAP, { text: 13 });
});

test('map: every course has a sign, on its own run, with Today\'s and the Open hill', () => {
  const signs = M.mapSigns();
  const courses = signs.filter(s => typeof s.run === 'number').map(s => s.id).sort((a, b) => a - b);
  const all = M.allRuns().flatMap((_, r) => M.coursesOf(r)).sort((a, b) => a - b);
  assert.deepEqual(courses, all);
  assert.ok(signs.some(s => s.run === 'daily') && signs.some(s => s.run === 'open'));
  for (const s of signs) if (typeof s.run === 'number') assert.equal(s.name, M.courseName(s.id));
});

test('map: a sign shows its medal, best and goals once finished; a closed run says why', () => {
  win(1, 4, { challenge: true });
  const s = M.mapSigns({ mode: 'course', course: 1 }).find(q => q.id === 1);
  assert.equal(s.medal, 4);
  const met = M.goalsMet(stats.get(M.courseKey(1)));
  assert.deepEqual(s.goals, [met.filter(Boolean).length, met.length]);
  assert.ok(s.goals[0] >= 3);
  assert.ok(s.best && s.here);
  const black = M.mapSigns().find(q => q.id === 13);
  assert.equal(black.open, M.runOpen(2));
  if (!black.open) assert.match(black.why, /^Bronze on (every|\d+ more) Blue course/);
  const fresh = M.mapSigns().find(q => q.id === 2);
  assert.equal(fresh.goals, null);
});

test('map: next course follows the run, goes on past the summit, waits for a closed run', () => {
  assert.equal(M.nextCourse(1), 2);
  if (!M.runOpen(1)) assert.equal(M.nextCourse(6), null);
  for (let n = 1; n <= 6; n++) win(n);
  assert.ok(M.runOpen(1));
  assert.equal(M.nextCourse(6), 7);
  const bc = M.coursesOf(M.RUNS.length), sp = M.coursesOf(M.RUNS.length + 1);
  // Jack (2026-12-14): Next after The Summit goes on to Backcountry, then Spring, then the map
  for (let n = 7; n <= 12; n++) win(n);
  assert.equal(M.nextCourse(24), bc[0]);
  assert.equal(M.nextCourse(bc[bc.length - 1]), sp[0]);
  assert.equal(M.nextCourse(sp[sp.length - 1]), null);
});

// Jack (2026-12-14): "require player to obtain at least bronze on every course in a run before
// the next run will unlock". Finishing without a medal no longer opens it; the lock says how many
// bronzes are left.
test('map: a run opens with bronze on every course of the run before', () => {
  const get = m => n => (n <= 6 ? { won: 1, played: 1, medal: m[n] || 0 } : {});
  const none = () => ({});
  const all = { 1: 1, 2: 2, 3: 3, 4: 1, 5: 1, 6: 4 };
  assert.ok(M.runOpen(1, get(all), none));
  assert.ok(!M.runOpen(1, get({ ...all, 4: 0 }), none), 'finished without a medal');
  assert.equal(M.lockWhy(1, get({ ...all, 4: 0, 5: 0 }), none), 'Bronze on 2 more Green courses to open');
  assert.equal(M.lockWhy(1, get({ ...all, 4: 0 }), none), 'Bronze on 1 more Green course to open');
  assert.equal(M.lockWhy(1, none, none), 'Bronze on every Green course to open');
  assert.ok(M.runOpen(1, n => (n === 7 ? { played: 1 } : {}), none), 'a run already skied stays open');
});
