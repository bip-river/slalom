// Challenges a person can win (Jack, 2026-12-18). Powder Bowl and First Light: the hint line clipped
// every deep patch, so copying it could never win "Stay out of deep snow"; his pick "Hint goes
// round, medals held". Mogul Field: "never hit a bump head on" was mostly luck at a thumb's scale;
// his pick "Straight hits only, allow one".
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const POWDER = 8, DAWN = 12, FIELD = 16;
afterEach(() => { M.setDodge(M.DODGE_V1); M.setDodge({ on: true }); M.setMogulHit({ straight: 10, allow: 1 }); });
const ski = (S, aim = M.follow) => { for (let i = 0; i < 60 * 150 && !S.ended; i++) { M.steer(S, aim(S)); M.step(S, 1 / 60); } return S; };

test('his picks are the defaults', () => {
  assert.equal(M.DODGE.on, true);
  assert.equal(M.DODGE_V1.on, false);
  assert.deepEqual(M.MOGUL_HIT, { straight: 10, allow: 1 });
  assert.deepEqual(M.MOGUL_HIT_V1, { straight: Infinity, allow: 0 });
});

test('deep snow: the hint line goes round it, clean, and wins the challenge', () => {
  for (const n of [POWDER, DAWN]) {
    const S = ski(M.newCourse(n));
    assert.equal(S.missed + S.falls + (S.touched || 0), 0, `course ${n} clean`);
    assert.ok(S.tally.deep < 0.1, `course ${n}: ${S.tally.deep} s in deep snow`);
    assert.ok(M.challengeOf(S).ok(S, S.tally), `course ${n} challenge`);
  }
});

test('deep snow: the straight line (V1) clipped it and lost the challenge', () => {
  M.setDodge({ on: false });
  for (const n of [POWDER, DAWN]) {
    const S = ski(M.newCourse(n));
    assert.ok(S.tally.deep >= 0.5, `course ${n}: ${S.tally.deep}`);
    assert.ok(!M.challengeOf(S).ok(S, S.tally));
  }
});

test('deep snow: medal times are held where they were (worked out on the straight line)', () => {
  for (const n of [POWDER, DAWN]) {
    const T = M.newCourse(n); T.noDodge = true; ski(T);
    const B = ski(M.newCourse(n));
    assert.equal(M.par(M.newCourse(n)), M.total(T), `course ${n}: par from the straight line`);
    assert.ok(M.total(B) < M.total(T) - 0.1, `course ${n}: the bent line is quicker`);
  }
});

test('deep snow: the bent line is never worse than the straight one on any course', () => {
  for (let n = 1; n <= 32; n++) {
    const a = ski(M.newCourse(n));
    M.setDodge({ on: false });
    const b = ski(M.newCourse(n));
    M.setDodge({ on: true });
    assert.ok(a.missed + a.falls + (a.touched || 0) <= b.missed + b.falls + (b.touched || 0), `course ${n}`);
  }
});

test('moguls: only a hit with the skis nearly straight down counts, and one is allowed', () => {
  const S = ski(M.newCourse(FIELD)), c = M.challengeOf(S);
  assert.equal(c.text, 'Hit no more than one bump head on');
  assert.ok(S.tally.wobble >= 2, 'the hint line still jolts on a bump or two');
  assert.equal(S.tally.square, 1, 'but only one of them with the skis pointing straight down');
  assert.ok(c.ok(S, S.tally));
  assert.equal(M.challengeSlips(S).length, 0, 'a won challenge leaves nothing to practice');
  M.setMogulHit(M.MOGUL_HIT_V1);
  assert.equal(c.text, 'Never hit a bump head on');
  assert.ok(!c.ok(S, S.tally), 'V1: any hit fails it');
});

test('moguls: a sideways hit doesn\'t count; two straight ones fail it and are told', () => {
  const S = M.newCourse(FIELD), c = M.challengeOf(S);
  M.tally(S, [{ wobble: true, mogul: true, vx: 25 }], 0);
  assert.ok(c.ok(S, S.tally), 'a hit while turning across');
  M.tally(S, [{ wobble: true, mogul: true, vx: -4 }], 0);
  assert.ok(c.ok(S, S.tally), 'one straight hit is allowed');
  M.tally(S, [{ wobble: true, mogul: true, vx: 6 }], 0);
  assert.ok(!c.ok(S, S.tally), 'a second straight hit fails it');
  assert.equal(c.limits.said(S, S.tally), 'You hit 2 bumps head on.');
  assert.deepEqual(c.limits.slips(S, S.tally).map(q => q.k), ['bump', 'bump']);
});
