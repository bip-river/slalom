// Points (slalompoints.js, Jack's picks 2026-12-19): gate points by how tight, chains that bank
// at a multiplier, style moves, Open hill points, season points. Time stays a course's result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import * as P from '../js/games/slalompoints.js';

const ski = (S, aim = M.follow) => {
  S.started = true;
  for (let i = 0; i < 200 * 60 && !S.ended; i++) { M.steer(S, aim(S)); P.pointsStep(S, M.step(S, 1 / 60)); }
  return S;
};

test('points: defaults are Jack\'s picks', () => {
  assert.equal(P.POINTS.gate, 'tight'); assert.equal(P.POINTS.chain, true); assert.equal(P.POINTS.streak, 'off');
  assert.equal(P.POINTS.course, 'beside'); assert.equal(P.POINTS.speed, 'off'); assert.equal(P.POINTS.show, 'stack'); assert.equal(P.POINTS.season, true);
  assert.deepEqual([...P.POINTS.style].sort(), ['air', 'bank', 'narrow', 'quick', 'skim', 'zone']);
});

test('points: a gate passed near a flag scores more than through the middle; a touch 40; narrow gates 75', () => {
  const S = M.newCourse(1), g = S.gates.find(q => !q.kind || q.kind === 'gate' || (q.kind !== 'single' && q.kind !== 'closed' && !q.alt));
  const p = M.TUNE.pole;
  S.x = g.x + g.w / 2 - p - 0.5; const tight = P.gateWorth(S, g, false);
  S.x = g.x; const mid = P.gateWorth(S, g, false);
  assert.equal(tight, 100); assert.equal(mid, P.TIGHT.low);
  assert.equal(P.gateWorth(S, g, true), P.TIGHT.touched);
  assert.equal(P.gateWorth(S, { ...g, w: 2 * (p + P.TIGHT.band + 1) }, false), P.TIGHT.closed);
});

test('points: the hint line scores on every course, a gate-middle skier scores less, and time is untouched', () => {
  for (const c of [1, 8, 13, 22]) {
    const a = ski(M.newCourse(c)), b = ski(M.newCourse(c), S => { const g = S.gates[S.next]; return g ? (g.kind === 'single' ? g.pole + g.pass * 6 : g.x) : S.x; });
    const A = P.pointsEnd(a, M.total(a), M.par(a)), B = P.pointsEnd(b, M.total(b), M.par(b));
    assert.ok(A.final > 0, `course ${c}`); assert.ok(A.final > B.final, `course ${c}: hint ${A.final} vs middle ${B.final}`);
    assert.equal(M.total(a), M.total(ski(M.newCourse(c)))); // points never change the run
  }
});

test('points: a chain banks at its points times its multiplier; a break keeps the points without it', () => {
  const S = { mode: 'course', time: 0, made: 0, x: 0, gates: [] };
  P.pointsStep(S, [{ bank: { x: 0, y: 0 } }]); S.time = 0.5;
  P.pointsStep(S, [{ quick: { i: 0 } }]); S.time = 1;
  P.pointsStep(S, [{ tick: 'pond' }]);
  assert.deepEqual(P.stackOf(S).lines, ['Bank', '+ Quick line', '+ Pond skim']);
  assert.equal(P.stackOf(S).foot, '150 × 2');
  S.time = 1 + P.CHAIN.gap + 0.1; P.pointsStep(S, []);
  assert.equal(S.pts.total, 300); assert.equal(P.stackOf(S).kind, 'bank'); assert.equal(P.stackOf(S).foot, '+300');
  S.time = 10; P.pointsStep(S, [{ bank: {} }]); S.time = 10.5; P.pointsStep(S, [{ bank: {} }]);
  S.time = 11; P.pointsStep(S, [{ fall: {} }]);
  assert.equal(S.pts.total, 400); assert.equal(P.stackOf(S).kind, 'broken');
  assert.equal(P.chainX(1), 1); assert.equal(P.chainX(3), 2); assert.equal(P.chainX(20), P.CHAIN.cap);
});

test('points: off in practice and Free ride, and with POINTS_V1 a course has none', () => {
  assert.equal(P.pointsOn({ mode: 'course', practice: true }), false);
  assert.equal(P.pointsOn({ mode: 'open', free: true }), false);
  const keep = { ...P.POINTS };
  try { P.setPoints(P.POINTS_V1); assert.equal(P.pointsOn({ mode: 'course' }), false); assert.equal(P.pointsOn({ mode: 'open' }), false); }
  finally { P.setPoints(keep); }
});

test('points: the score screen\'s rows add up to the total', () => {
  const S = ski(M.newCourse(13)), E = P.pointsEnd(S, M.total(S), M.par(S)), R = P.pointsRows(S);
  assert.equal(R.total, E.final);
  assert.equal(R.rows.reduce((a, r) => a + r.value, 0), E.final);
  assert.equal(R.rows[0].id, 'gates'); assert.equal(R.rows[0].count, S.made);
});

test('points: season points sum each course\'s best medal and the fastest line', () => {
  const s = P.seasonPoints([1, 2, 3], c => [0, 4, 2, 0][c], c => c === 1);
  assert.equal(s.n, 100 + 20 + 60); assert.equal(s.of, 3 * 120);
});

test('points: season points are your best points on each run, added up (one number by that name)', () => {
  // (a stand-in for the phone's storage, put back after)
  const was = globalThis.localStorage, mem = new Map();
  globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  const ks = ['t-season-a', 't-season-a-remix', 't-season-open', 't-season-b'];
  P.keepPoints('t-season-a', 1200); P.keepPoints('t-season-a', 900); P.keepPoints('t-season-open', 300);
  const s = P.seasonTotal(ks);
  globalThis.localStorage = was;
  assert.equal(s.n, 1500); assert.equal(s.text, '1,500 season points');
});
