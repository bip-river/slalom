// Slalom's challenge round (Jack, 2026-12-14 1:22 PM): Diamond tighter on the easier courses,
// bigger ice and mogul patches with a turn to make on them, turned kickers, chutes that close in,
// real air over crests, Next on past The Summit, bronze to open a run, and the medal ladder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const ski = (T, aim = M.follow) => { const ev = []; for (let i = 0; i < 60 * 300 && !T.ended; i++) { M.steer(T, aim(T)); ev.push(...M.step(T, 1 / 60)); } return ev; };

test('challenge: my reads are the defaults, each with its old value kept', () => {
  assert.deepEqual(M.ANGLED, { most: 25, least: 12, straight: 4, from: 1, off: 0.15, turn: 0.4 });
  assert.equal(M.ANGLED_V1.most, 0);
  assert.deepEqual(M.PATCH, { size: 1.5, at: 0.5, swing: 1, from: 1 });
  assert.deepEqual(M.PATCH_V1, { size: 1, at: null, swing: null, from: 0 });
  assert.deepEqual({ exit: M.CHUTE.exit, bow: M.CHUTE.bow }, { exit: 8, bow: 6 });
  assert.deepEqual({ air: M.CRESTS.air, hop: M.CRESTS.hop, rock: M.CRESTS.rock }, { air: 'speed', hop: 0.45, rock: 'land' });
  assert.deepEqual(M.UNLOCK, { need: 1, chain: true, open: true });
  assert.equal(M.JUMPS.commit, true, 'no steering in the air');
  assert.equal(M.JUMPS_V1.commit, false);
});

test('challenge: every course and a month of daily courses stay clean on the hint line', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    if (!M.courseOn(n)) continue;
    const S = M.newCourse(n); ski(S);
    assert.ok(!S.falls && !S.missed, `course ${n} clean`);
  }
  for (let d = 1; d <= 28; d++) { const S = M.newDaily(20261200 + d); ski(S); assert.ok(!S.falls && !S.missed, `day ${d} clean`); }
});

test('challenge: from Black on, some kickers are turned, their zones lie off that way, and the hint line lands in them', () => {
  let turned = 0;
  for (let n = 1; n <= 24; n++) {
    const S = M.newCourse(n), zoned = S.ramps.filter(r => r.zone);
    if (!zoned.length) continue;
    for (const r of zoned) {
      if (!r.tan) continue;
      turned++;
      const deg = Math.atan(Math.abs(r.tan)) * 180 / Math.PI;
      assert.ok(deg >= 11.9 && deg <= 25.1, `course ${n}: turned ${deg.toFixed(1)} degrees`);
      assert.ok(Math.abs(r.zone.x - r.x - r.tan * (r.zone.y - r.y)) < 0.2, `course ${n}: zone the way the ramp points`);
    }
    const T = M.newCourse(n), lands = ski(T).filter(e => e.land && e.how);
    assert.ok(lands.every(e => e.how === 'in'), `course ${n}: the hint line lands in every zone (${lands.map(e => e.how)})`);
  }
  assert.ok(turned >= 6, `${turned} turned kickers`);
  // a straight run at a turned ramp lands wide of its zone
  const T = M.newCourse(21);
  const lands = ski(T, U => { const near = U.ramps.find(q => q.tan && !q.used && q.y > U.y && q.y - U.y < 30); return near ? near.x : M.follow(U); }).filter(e => e.land && e.how);
  assert.ok(lands.some(e => e.how !== 'in'), 'going straight off a turned ramp misses its zone');
});

test('challenge: chutes close in toward their gate, and bend from Black on', () => {
  const S = M.newCourse(20);
  assert.ok(S.chutes.length >= 3);
  for (const c of S.chutes) {
    const top = M.chuteHalf(c, c.y0 + 0.15 * (c.y1 - c.y0)), low = M.chuteHalf(c, c.y0 + 0.85 * (c.y1 - c.y0));
    assert.ok(2 * (top - 3.2) > 14, 'wide at the top');
    assert.ok(2 * (low - 3.2) < 9, `closed to ${(2 * (low - 3.2)).toFixed(1)} between trunks near the bottom`);
    assert.ok(Math.abs(c.bow) > 0, 'bends');
  }
});

test('challenge: from Black on, ice and mogul patches are half as big again', () => {
  const big = [18, 24].flatMap(n => M.newCourse(n).patches.filter(p => (p.kind === 'ice' || p.kind === 'moguls') && p.rx > 6));
  assert.ok(big.length >= 3);
  for (const p of big) assert.ok(p.kind === 'ice' ? p.rx >= 16 : p.rx >= 22, `${p.kind} ${p.rx} wide`);
  const blue = M.newCourse(12).patches.filter(p => p.kind === 'ice');
  for (const p of blue) assert.ok(p.rx <= 15, 'Blue keeps its patches');
});

test('challenge: over a crest at speed you fly two to three times as long as before', () => {
  const S = M.newCourse(15), hops = [];
  for (let i = 0; i < 60 * 300 && !S.ended; i++) { M.steer(S, M.follow(S)); const a = S.air; M.step(S, 1 / 60); if (!(a > 0) && S.air > 0 && S.flight && !S.flight.zone) hops.push(S.air); }
  assert.ok(hops.length >= 10);
  const mean = hops.reduce((a, b) => a + b, 0) / hops.length;
  assert.ok(mean > 0.28 && mean < 0.5, `hint line flies ${mean.toFixed(2)} s on average (0.15 before)`);
});

test('challenge: Spring’s last course is the end of the line (the finish card offers the Open hill)', () => {
  const sp = M.coursesOf(M.RUNS.length + 1), bc = M.coursesOf(M.RUNS.length);
  assert.ok(M.lastOfLine(sp[sp.length - 1]));
  assert.ok(!M.lastOfLine(bc[bc.length - 1]) && !M.lastOfLine(24) && !M.lastOfLine(sp[0]));
});

test('challenge: a missed gate shows plainly (chip, red line, red +3 s)', () => {
  assert.deepEqual(M.MISS, { chip: true, line: true, bar: true });
  assert.deepEqual(M.MISS_V1, { chip: false, line: false, bar: false });
  const S = M.newRun('course', 3);
  S.time = 5; S.missed = 1;
  const on = M.topItems(S, {}, 4.5);
  assert.equal(on[1][1], `+${M.PENALTY} s`);
  assert.equal(on[1][2], 'sl-miss');
  assert.equal(M.topItems(S, {}, 3)[1][2], undefined, 'only while the +3 s shows');
  M.setMiss({ bar: false });
  try { assert.equal(M.topItems(S, {}, 4.5)[1][2], undefined); } finally { M.setMiss({ bar: true }); }
});
