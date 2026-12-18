// A longer Today's course (Jack, 2026-12-18, "1abc 2b 3a"): it was over too fast, had too little in
// it and wasn't worth coming back for, and the weekend was even shorter than a set course. Each day
// is fitted to seconds on the hint line, rising from Monday to a long Sunday, deals more things
// that come in turn as legs, and gives its medals room in step with its length.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const M = await import('../js/games/slalom.js');

const ski = S => { for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); } return S; };
const days = (from, n) => Array.from({ length: n }, (_, i) => { const d = new Date(Math.floor(from / 10000), Math.floor(from / 100) % 100 - 1, from % 100 + i); return M.dayOf(d); });
const TWO_WEEKS = days(20261214, 14);       // Monday 14 December to Sunday 27 December

test('his picks are the defaults, and the daily courses are at version 3', () => {
  assert.deepEqual(M.DLEN, M.DLEN_READ);
  assert.equal(M.DLEN.on, true);
  assert.deepEqual(M.DLEN.secs, [60, 35, 38, 41, 44, 48, 53]);
  assert.equal(M.DAILY.v, 3);
  M.setDlen(M.DLEN_V1); assert.equal(M.DAILY.v, 2, 'as through 0.32.0');
  M.setDlen(M.DLEN_READ); assert.equal(M.DAILY.v, 3);
});

test('every day of two weeks skis clean on the hint line, about as long as its weekday asks', () => {
  const by = {};
  for (const d of TWO_WEEKS) {
    const S = M.newDaily(d), wd = M.weekdayOf(d), want = M.DLEN.secs[wd];
    assert.equal(S.feat.length, M.DLEN.things[wd], `${d}: its things`);
    ski(S);
    assert.ok(S.ended && !S.missed && !S.falls && !S.touched, `${d}: ${S.missed} missed, ${S.falls} falls, ${S.touched} touched`);
    assert.equal(S.jumps, S.ramps.length + S.cornices.length, `${d}: every ramp and cornice taken`);
    assert.ok(Math.abs(S.time - want) <= want * 0.1, `${d}: ${S.time.toFixed(1)} s, wanted about ${want}`);
    (by[wd] ||= []).push(S.time);
  }
  const avg = wd => by[wd].reduce((a, b) => a + b, 0) / by[wd].length;
  for (let wd = 1; wd < 6; wd++) assert.ok(avg(wd) < avg(wd + 1), `each day longer than the one before (${wd})`);
  assert.ok(avg(6) < avg(0), 'Sunday is the longest');
  assert.ok(avg(6) > 45 && avg(0) > 50, 'the weekend is longer than a set Black or Double black course');
});

test('Monday to Thursday never bring the same thing two days running, nor Friday Thursday’s', () => {
  for (const mon of [20261214, 20261221, 20261228]) {
    const week = days(mon, 5).map(d => M.newDaily(d).feat);
    for (let i = 1; i < 5; i++) assert.ok(!week[i].some(f => week[i - 1].includes(f)), `${mon} +${i}: ${week[i - 1]} then ${week[i]}`);
  }
});

test('the things come in legs, one at a time, then all of them together', () => {
  for (const d of TWO_WEEKS) {
    const S = M.newDaily(d);
    if (!S.legs || !S.legs.includes('single')) continue;
    const L = S.legs.length, parts = L + (L >= 3 ? 1 : 0), mine = S.legs.indexOf('single');
    for (const g of S.gates) {
      const n = g.n - 1;                    // (the gates laid before it)
      if (g.kind !== 'single' || n < 2) continue;
      const leg = Math.min(parts - 1, Math.floor((n - 2) * parts / (S.count - 2)));
      assert.ok(leg === mine || leg === L, `${d}: a single flag at gate ${g.n} is in leg ${leg}, not its own (${mine})`);
    }
  }
});

test('medals give room in step with the length; as through 0.32.0 they did not', () => {
  const mon = M.newDaily(20261221), sun = M.newDaily(20261227);
  const room = S => M.medalTime(S, 3) - M.par(S);
  assert.ok(room(mon) > 1.2 && room(sun) > 1.2, `Sunday ${room(sun).toFixed(2)} s, Monday ${room(mon).toFixed(2)} s: more than a set course's`);
  assert.ok(Math.abs(room(mon) - 1 * M.par(mon) / 27) < 0.02, 'Monday: one second for 27 s of course');
  assert.ok(Math.abs(room(sun) - 0.6 * M.par(sun) / 27) < 0.02, 'Sunday: Double black’s 0.6 s for 27 s');
  for (const S of [mon, sun]) assert.ok(M.medalTime(S, 3) < M.medalTime(S, 2) && M.medalTime(S, 2) < M.medalTime(S, 1));
});

test('a day is the same every time it is asked for, and quick the second time', () => {
  const d = 20261227;
  const a = M.newDaily(d), t0 = performance.now(), b = M.newDaily(d), took = performance.now() - t0;
  assert.deepEqual(a, b);
  assert.ok(took < 100, `${took.toFixed(0)} ms`);
  assert.ok(M.valid(JSON.parse(JSON.stringify(b))));
});
