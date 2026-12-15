// Banks, ice and ponds that matter (Jack, 2026-12-15: "I never try to ski the banks... ice patches
// are too small... pond skims simply need me to line up straight"). Each is a switch; today's
// play is the default until Jack picks. These check that my read does what it says and stays fair.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const read = () => { M.setBerm(M.BERM_READ); M.setBanksMore(M.BANKS_MORE_READ); M.setIcy(M.ICY_READ); M.setSkim(M.SKIM_READ); };
const today = () => { M.setBerm(M.BERM_V1); M.setBanksMore(M.BANKS_MORE_V1); M.setIcy(M.ICY_V1); M.setSkim(M.SKIM_V1); };
afterEach(today);
const ski = (S, aim) => { for (let i = 0; i < 60 * 150 && !S.ended; i++) { M.steer(S, aim(S)); M.step(S, 1 / 60); } return S; };
const hint = S => M.follow(S);
const inside = S => { const r = M.BANK.ride; M.BANK.ride = -2; const a = M.follow(S); M.BANK.ride = r; return a; };
const late = () => { const q = []; return S => { q.push(M.follow(S)); return q.length > 9 ? q.shift() : q[0]; }; };

test('matter: today is the default (nothing changes until Jack picks)', () => {
  assert.deepEqual(M.SKIM, M.SKIM_V1); assert.deepEqual(M.ICY, M.ICY_V1); assert.deepEqual(M.BANKS_MORE, M.BANKS_MORE_V1); assert.deepEqual(M.BERM, M.BERM_V1);
  assert.equal(M.SKIM.grip, 1); assert.equal(M.SKIM.mix, 0); assert.equal(M.ICY.place, 'between'); assert.equal(M.BANKS_MORE.chop, 1);
});

test('matter: skipping The Gully\'s banks costs well over a second with my read (0.2 s today)', () => {
  const t0 = M.total(ski(M.newCourse(13), inside)) - M.total(ski(M.newCourse(13), hint));
  read();
  const R = ski(M.newCourse(13), hint), I = ski(M.newCourse(13), inside);
  assert.ok(t0 < 0.4, `today ${t0}`);
  assert.ok(M.total(I) - M.total(R) > 1.5, `my read ${M.total(I) - M.total(R)}`);
  assert.equal(R.missed + R.falls, 0); assert.equal(I.missed + I.falls, 0);
  assert.ok(M.total(I) > M.medalTime(M.newCourse(13), 3), 'no gold on The Gully without the banks');
});

test('matter: with my read the hint line skis every course clean', () => {
  read();
  for (let n = 1; n <= M.lastCourse(); n++) {
    const S = ski(M.newCourse(n), hint);
    assert.equal(S.missed + S.falls, 0, `course ${n}`);
    assert.equal(S.touched || 0, 0, `course ${n} touched`);
  }
});

test('matter: ponds mix straight and angled; on the water the skis hold their line', () => {
  read();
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
  // a late thumb no longer sinks over and over (6 sinks today)
  const L = ski(M.newCourse(31), late());
  assert.ok((L.sunk || 0) <= 1, `sank ${L.sunk}`);
});

test('matter: ice sits on the turn at the gate, never sliding you into what comes next', () => {
  read();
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
  read();
  assert.notEqual(M.medalTime(M.newCourse(13), 3), a);
});
