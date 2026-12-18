// The skill ceiling (slalomline.js, 2026-12-18): the fastest line above Diamond, where the time
// went, how close you came.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { LINES } from '../js/games/slalomlines.js';

test('line: every course has a fastest line that still skis clean (else run tools/line/find.mjs)', () => {
  for (let c = 1; c <= M.lastCourse(); c++) {
    const p = LINES[c];
    assert.ok(p, `course ${c} has a line`);
    const r = M.lineRun({ mode: 'course', course: c }, p, false, false);   // (as found: not riding the quick lines)
    assert.ok(r.clean, `course ${c}: the line misses or falls now`);
    assert.ok(Math.abs(r.time - p.t) < 0.05, `course ${c}: the line takes ${r.time}, was ${p.t}: the hill changed, find it again`);
  }
});

test('line: it is quicker than Diamond on every course, by a real margin', () => {
  for (let c = 1; c <= M.lastCourse(); c++) {
    const S = M.newCourse(c), d = M.medalTime(S, 4), L = M.lineTime(S);
    assert.ok(L <= d - 0.15, `course ${c}: line ${L} vs Diamond ${d}`);
    assert.ok(L <= M.fastest(S) + 1e-9, `course ${c}: never slower than the game's own fastest`);
  }
});

test('line: its ghost is a tape like a kept run, finishing at the bottom', () => {
  const S = M.newCourse(13), g = M.lineOf(S);
  assert.ok(g && g.line && g.x.length === g.y.length && g.x.length > 100);
  assert.ok(g.y[g.y.length - 1] >= S.finish - 1);
  assert.ok(Math.abs(M.ghostTimeAt(g, S.finish) - g.time) < 0.3);
});

test('line: shows only past Diamond by default; beating it needs a clean run at full speed', () => {
  const S = M.newCourse(13);
  assert.equal(M.lineShows(S, 3), false);
  assert.equal(M.lineShows(S, 4), true);
  const L = M.lineTime(S);
  assert.equal(M.beatsLine(S, L - 0.01), true);
  assert.equal(M.beatsLine(S, L + 0.01), false);
  S.falls = 1; assert.equal(M.beatsLine(S, L - 0.5), false); S.falls = 0;
  S.assist = 0.8; assert.equal(M.beatsLine(S, L - 0.5), false); S.assist = 1;
});

test('splits: the stretches add up to the run, and the worst is the one that lost most', () => {
  const S = M.newCourse(5), g = M.lineOf(S);
  const t = M.stretchTimes(S, g);
  assert.equal(t.length, M.SPLITS.count);
  assert.ok(Math.abs(t.reduce((a, b) => a + b, 0) - M.ghostTimeAt(g, S.finish)) < 0.05);
  // a slower copy of the run: the same tape played at 90% speed over its third stretch
  const e = M.stretchEdges(S), slow = { x: [], y: [] };
  for (let i = 0; i < g.y.length; i++) { const reps = g.y[i] > e[2] && g.y[i] <= e[3] ? 2 : 1; for (let r = 0; r < reps; r++) { slow.x.push(g.x[i]); slow.y.push(g.y[i]); } }
  const sp = M.splitsOf(S, M.stretchTimes(S, slow), t, t);
  assert.equal(sp.parts.findIndex(q => q.worst), 2);
  assert.ok(sp.parts[0].d === 0 && sp.parts[2].d > 0.5);
  assert.ok(Math.abs(sp.sum - t.reduce((a, b) => a + b, 0)) < 0.02);
});

test('splits: a missed gate\'s seconds go on its own stretch', () => {
  const S = M.newCourse(5), g = M.lineOf(S), t = M.stretchTimes(S, g);
  S.gates[S.gates.length - 1].state = 2;
  const r = M.runStretches(S, g);
  assert.equal(Math.round((r[3] - t[3]) * 100) / 100, M.PENALTY);
  assert.deepEqual(r.slice(0, 3), t.slice(0, 3));
});

test('close: words only past Diamond, in % by default', () => {
  const S = M.newCourse(13), L = M.lineTime(S);
  assert.equal(M.closeWords(S, L + 1, 3), '');
  assert.match(M.closeWords(S, L * 1.01, 4), /^1\.0% off the fastest line$/);
  assert.match(M.closeWords(S, L - 0.2, 4), /under the fastest line!$/);
});

test('ceiling: V1 switches it all off', () => {
  const keep = { line: { ...M.LINE }, splits: { ...M.SPLITS }, close: { ...M.CLOSE } };
  M.setCeiling(M.CEILING_V1);
  const S = M.newCourse(13);
  assert.equal(M.lineShows(S, 4), false);
  assert.equal(M.closeWords(S, 30, 4), '');
  M.setCeiling(keep);
  assert.equal(M.lineShows(S, 4), true);
});
