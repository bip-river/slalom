// Banks, ice and ponds that matter (Jack, 2026-12-15: "I never try to ski the banks... ice patches
// are too small... pond skims simply need me to line up straight"). Each is a switch; Jack's picks
// (same day: banks and ponds my read, ice at the gates 1.8x, fork strips 2.2x, drift 0.35) are the
// default. These check that they do what they say and stay fair, against play through 0.9.0.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const PICKS = { berm: { ...M.BERM }, more: { ...M.BANKS_MORE }, icy: { ...M.ICY }, skim: { ...M.SKIM }, drift: M.ICE.drift };
const picks = () => { M.setBerm(PICKS.berm); M.setBanksMore(PICKS.more); M.setIcy(PICKS.icy); M.setSkim(PICKS.skim); M.setIce({ drift: PICKS.drift }); };
const today = () => { M.setBerm(M.BERM_V1); M.setBanksMore(M.BANKS_MORE_V1); M.setIcy(M.ICY_V1); M.setSkim(M.SKIM_V1); M.setIce({ drift: 0.15 }); };
afterEach(picks);
const ski = (S, aim) => { for (let i = 0; i < 60 * 150 && !S.ended; i++) { M.steer(S, aim(S)); M.step(S, 1 / 60); } return S; };
const hint = S => M.follow(S);
const inside = S => { const r = M.BANK.ride; M.BANK.ride = -2; const a = M.follow(S); M.BANK.ride = r; return a; };
const late = () => { const q = []; return S => { q.push(M.follow(S)); return q.length > 9 ? q.shift() : q[0]; }; };

test('matter: Jack\'s picks are the default (2026-12-15)', () => {
  assert.deepEqual(M.SKIM, M.SKIM_READ); assert.deepEqual(M.BANKS_MORE, M.BANKS_MORE_READ); assert.deepEqual(M.BERM, M.BERM_READ);
  assert.deepEqual(M.ICY, { place: 'gate', size: 1.8, fork: 2.2, from: 0.5 });
  assert.equal(M.ICE.drift, 0.35); assert.equal(M.ICE.lake, 0.15); assert.equal(M.ICE.skid, 0);
});

test('matter: skipping The Gully\'s banks costs well over a second (0.2 s through 0.9.0)', () => {
  today();
  const t0 = M.total(ski(M.newCourse(13), inside)) - M.total(ski(M.newCourse(13), hint));
  picks();
  const R = ski(M.newCourse(13), hint), I = ski(M.newCourse(13), inside);
  assert.ok(t0 < 0.4, `today ${t0}`);
  assert.ok(M.total(I) - M.total(R) > 1.5, `now ${M.total(I) - M.total(R)}`);
  assert.equal(R.missed + R.falls, 0); assert.equal(I.missed + I.falls, 0);
  assert.ok(M.total(I) > M.medalTime(M.newCourse(13), 3), 'no gold on The Gully without the banks');
});

test('matter: the hint line skis every course clean, and every jump lands in its zone', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const S = ski(M.newCourse(n), hint);
    assert.equal(S.missed + S.falls, 0, `course ${n}`);
    assert.equal(S.touched || 0, 0, `course ${n} touched`);
    assert.ok((S.landings || []).every(l => l.how === 'in'), `course ${n} lands in every zone`);
  }
});

test('matter: ponds mix straight and angled; on the water the skis hold their line', () => {
  const S = M.newCourse(31), ang = S.ponds.filter(w => w.skew), flat = S.ponds.filter(w => !w.skew && !w.finale);
  assert.ok(ang.length >= 2 && flat.length >= 2, `${ang.length} angled, ${flat.length} straight`);
  // a thumb moved on the water does nothing
  const T = M.newCourse(31);
  let vx = null, same = true;
  for (let i = 0; i < 60 * 40 && !T.ended; i++) {
    const w = M.pondAt(T);
    M.steer(T, w ? (i % 20 < 10 ? 5 : 95) : M.follow(T));
    M.step(T, 1 / 60);
    if (M.pondAt(T) && T.down === 0) { if (vx == null) vx = T.vx; else if (Math.abs(T.vx - vx) > 1e-9) same = false; } else vx = null;
  }
  assert.ok(same, 'sideways speed held on the water');
  // a late thumb no longer sinks over and over (6 sinks through 0.9.0)
  const L = ski(M.newCourse(31), late());
  assert.ok((L.sunk || 0) <= 1, `sank ${L.sunk}`);
});

test('matter: ice sits on the turn at the gate, never sliding you into what comes next', () => {
  for (const n of [12, 17, 18, 19, 24]) {
    const S = M.newCourse(n);
    for (const p of S.patches.filter(q => q.kind === 'ice' && q.at === 'gate')) {
      const g = S.gates.find(q => Math.abs(q.y - (p.y + p.ry - 4)) < 1);
      assert.ok(g && Math.abs(g.x - p.x) < 1, `course ${n}: gate ice at ${p.x},${p.y} has its gate`);
    }
  }
});

test('matter: switches are in the medal caches (no stale par after a change)', () => {
  const a = M.medalTime(M.newCourse(13), 3);
  today();
  assert.notEqual(M.medalTime(M.newCourse(13), 3), a);
});

test('matter: the frozen lake keeps its own drift; Today\'s course never brushes a flag on the hint line', () => {
  const S = M.newCourse(9);
  assert.equal(M.driftOf(S), M.ICE.lake);
  assert.equal(M.driftOf(M.newCourse(12)), M.ICE.drift);
  for (const day of [20261206, 20261227, 20270207, 20270220, 20270228]) {
    const D = ski(M.newDaily(day), hint);
    assert.equal(D.missed + D.falls + (D.touched || 0), 0, `daily ${day}`);
  }
});
