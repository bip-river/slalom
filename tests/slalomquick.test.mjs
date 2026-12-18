// Hidden quick lines (slalomquick.js, 2026-12-18): strips of faster snow off the hint line.
// The medals never count them, following the hint line never touches them, and the fastest
// line still skis clean riding them. If a change to the hill breaks one of these, place them
// again: for c in $(seq 1 32); do node tools/quick/place.mjs $c; done | node tools/quick/merge.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { QUICKS } from '../js/games/slalomquicks.js';
import { LINES } from '../js/games/slalomlines.js';

// the hint line's x at every whole unit down, skied with the strips laid (they must change nothing)
function hint(c, quick) {
  const T = M.newCourse(c); T.noDodge = true; if (quick) T.quick = M.stripsOf(c);
  const xs = [];
  for (let i = 0; i < 60 * 300 && !T.ended; i++) { const y = Math.round(T.y); if (xs[y] == null) xs[y] = T.x; M.steer(T, M.follow(T)); M.step(T, 1 / 60); }
  return { time: M.total(T), xs };
}

test('quick: the medals never see them (a course is laid without them)', () => {
  for (let c = 1; c <= M.lastCourse(); c++) assert.equal(M.newCourse(c).quick, undefined, `course ${c}`);
});

test('quick: the hint line never rides one, so par is the same with them laid', () => {
  for (const c of Object.keys(QUICKS).map(Number)) {
    const a = hint(c, false), b = hint(c, true);
    assert.equal(b.time, a.time, `course ${c}: the hint line is quicker with strips laid`);
    for (const q of M.stripsOf(c)) for (let y = q.y0; y < q.y1; y++) {
      if (a.xs[y] == null) continue;
      assert.ok(Math.abs(a.xs[y] - M.stripX(q, y)) > q.half, `course ${c}: the hint line is on strip ${q.i} at ${y}`);
    }
  }
});

test('quick: every strip lies on open snow, inside the slope and clear of trees and rocks', () => {
  for (const c of Object.keys(QUICKS).map(Number)) {
    const S = M.newCourse(c);
    for (const q of M.stripsOf(c)) for (let y = q.y0; y <= q.y1; y++) {
      const x = M.stripX(q, Math.min(y, q.y1 - 0.01));
      assert.ok(x > M.EDGE && x < M.WIDE - M.EDGE, `course ${c}: strip ${q.i} runs off the slope`);
      for (const o of S.obs) if (Math.abs(o.y - y) < 6) assert.ok(Math.hypot(o.x - x, o.y - y) >= M.hitRadius(o) + M.SKIER, `course ${c}: strip ${q.i} runs into a ${o.kind} at ${y}`);
    }
  }
});

test('quick: the fastest line still skis clean, and riding them is never slower', () => {
  for (let c = 1; c <= M.lastCourse(); c++) {
    const S = { mode: 'course', course: c }, g = M.lineOf(S);
    assert.ok(g, `course ${c} has a fastest line`);
    const plain = M.lineRun(S, LINES[c], false, false);
    if (plain.clean) assert.ok(g.time <= plain.time + 1e-9, `course ${c}: ${g.time} vs ${plain.time}`);
  }
});

test('quick: on a strip the snow is faster; off it, in the air, or with them off it is not', () => {
  const S = M.attachQuick(M.newCourse(8)), q = S.quick[0];
  S.y = q.y0 + 10; S.x = M.stripX(q, S.y);
  assert.equal(M.quickTop(S), M.QLINE.top);
  S.x += q.half + 0.1; assert.equal(M.quickTop(S), 1);
  S.x = M.stripX(q, S.y); S.air = 0.3; assert.equal(M.quickTop(S), 1);
  const saved = { ...M.QLINE };
  M.setQline(M.QLINE_V1);
  assert.equal(M.attachQuick(M.newCourse(8)).quick, undefined, 'off: no strips');
  M.setQline(saved);
});

test('quick: holding most of one says so, once a run', () => {
  const S = M.attachQuick(M.newCourse(8)), q = S.quick[0], ev = [];
  for (let y = q.y0; y <= q.y1 + 1; y += 0.5) { S.y = y; S.x = M.stripX(q, Math.min(y, q.y1 - 0.01)) ?? S.x; M.quickStep(S, ev); }
  assert.equal(ev.filter(e => e.quick === q).length, 1);
  // (and not again for the same strip in the same run)
  for (let y = q.y0; y <= q.y1 + 1; y += 0.5) { S.y = y; M.quickStep(S, ev); }
  assert.equal(ev.filter(e => e.quick === q).length, 1);
});

test('quick: a run in the game has them; Today’s course, the Open hill and a remix do not', () => {
  assert.ok(M.attachQuick(M.newCourse(8)).quick.length > 0);
  assert.equal(M.attachQuick(M.newDaily(M.dayOf())).quick, undefined);
  assert.equal(M.attachQuick(M.newCourse(8, true)).quick, undefined, 'not on a remix');
});
