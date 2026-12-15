// Today's course and the Open hill (Jack, 2026-12-15, "your read" on the review): a new day starts
// with no goals ticked, the weekday courses deal from a deck, each day shows the run it plays
// like, weekend gold is as tight as Black's and Double black's, and the Open hill can start deeper.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const M = await import('../js/games/slalom.js');
const { stats } = await import('../js/core/store.js');

const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); } return S; };

test('daily: the new ways are on, the old ones kept as V1', () => {
  assert.deepEqual(M.DAILY_V1, { deck: false, like: false, v: 1 });
  assert.equal(M.DAILY.deck, true); assert.equal(M.DAILY.like, true); assert.equal(M.DAILY.v, 2);
  assert.equal(M.OPEN_START_V1.on, false); assert.equal(M.OPEN_START.on, true);
});

test('daily: a new day starts with nothing ticked, and keeps yesterday and the days skied', () => {
  mem.clear();
  stats.put('slalom-daily', { played: 5, won: 4, day: 20261214, v: 2, allGates: true, noFalls: true, clean: 2, bestTime: 27.94, medal: 2, days: 6, medals: 3 });
  const s = M.dailyStatsOf(20261215);
  assert.equal(s.bestTime, null); assert.equal(s.medal || 0, 0);
  assert.ok(!s.allGates && !s.noFalls && !s.clean, 'no goal carried over from another day');
  assert.deepEqual(M.goalChips(M.newDaily(20261215), s).map(c => c.done), [false, false, false]);
  assert.equal(s.days, 6); assert.equal(s.medals, 3);
  assert.deepEqual(s.prev, { day: 20261214, time: 27.94, medal: 2 });
  assert.equal(M.dailyLine(s, 20261215), 'Yesterday: 0:27.9, silver. Days skied: 6.');
  assert.equal(M.dailyLine(s, 20261217), 'Days skied: 6.', 'only the day before is yesterday');
  // the same day's stats stay as they are
  assert.equal(M.dailyStatsOf(20261214).bestTime, 27.94);
});

test('daily: today from an older version of the daily courses starts again, but its day is not counted twice', () => {
  mem.clear();
  stats.put('slalom-daily', { played: 1, won: 1, day: 20261215, bestTime: 30, medal: 1, days: 3, medals: 1 });
  const s = M.dailyStatsOf(20261215);
  assert.equal(s.bestTime, null); assert.equal(s.counted, true); assert.equal(s.medaled, true);
  assert.equal(s.days, 3);
});

test('daily: Monday to Thursday deal six different things; Friday never repeats Thursday', () => {
  for (const mon of [20261214, 20261221, 20261228, 20270104]) {
    const days = [0, 1, 2, 3].map(i => mon + i), got = days.flatMap(d => M.newDaily(d).feat);
    assert.equal(new Set(got).size, 6, `${mon}: ${got}`);
    const thu = M.newDaily(mon + 3).feat, fri = M.newDaily(mon + 4).feat;
    assert.ok(fri.every(f => !thu.includes(f)), `${mon}: Friday ${fri} vs Thursday ${thu}`);
  }
});

test('daily: each weekday plays like its run, and weekend gold is as tight as that run\'s', () => {
  assert.deepEqual([20261214, 20261215, 20261216, 20261217, 20261218, 20261219, 20261220].map(M.likeOf), [0, 0, 1, 1, 1, 2, 3]);
  assert.equal(M.weekdayName(20261220), 'Sunday');
  const sat = M.newDaily(20261219), sun = M.newDaily(20261220), mon = M.newDaily(20261214);
  assert.ok(Math.abs(M.medalTime(sat, 3) - M.par(sat) - 0.8) < 0.011);
  assert.ok(Math.abs(M.medalTime(sun, 3) - M.par(sun) - 0.6) < 0.011);
  assert.ok(Math.abs(M.medalTime(mon, 3) - M.par(mon) - 1) < 0.011);
});

test('daily: the map sign shows the run the day plays like', () => {
  const sign = M.mapSigns({}).find(s => s.run === 'daily');
  assert.equal(sign.like, M.likeOf(M.dayOf()));
  assert.match(sign.runName, /: like (Green|Blue|Black|Double black)$/);
});

test('open hill: deeper starts open with your best, and the gates above count', () => {
  assert.deepEqual(M.openStarts(null).map(q => q[0]), [0]);
  assert.deepEqual(M.openStarts(45).map(q => q[0]), [0, 30]);
  assert.deepEqual(M.openStarts(200).map(q => q[1]), ['Top', 'Blue', 'Black', 'Double black']);
  const S = M.newRun('open', 0, 777, { from: 90 });
  assert.equal(S.from, 90);
  assert.equal(S.gates[0].n, 91);
  assert.ok(S.gates[0].y > 50 && S.gates[0].y < 95, `first gate near the top (${S.gates[0].y})`);
  const top = M.newRun('open', 0, 777);
  assert.ok(M.gradeOf(S, 91).speed > M.gradeOf(top, 1).speed + 20, 'that far down, the hill is fast');
  S.made = 12;
  assert.equal(M.openScore(S), 102);
  assert.deepEqual(M.topItems(S).map(q => q[0]), ['Gates', 'Chances', 'Best']);
  assert.equal(M.topItems(S)[0][1], '102');
  // skis like any other run
  for (let i = 0; i < 60 * 20 && !S.ended; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
  assert.ok(S.made > 12 && S.missed === 0, 'the hint line skis it');
});
