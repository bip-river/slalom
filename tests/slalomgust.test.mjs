// Slalom squalls (course 32, Backcountry; Jack 2026-12-13: gusts that push you, one course only,
// the same every run).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const ski = (T, aim = M.follow) => { for (let i = 0; i < 60 * 300 && !T.ended; i++) { M.steer(T, aim(T)); M.step(T, 1 / 60); } return T; };
const withGust = (o, fn) => { const was = { ...M.GUST }; M.setGust({ ...M.GUST_V1, on: true, ...o }); try { fn(); } finally { M.setGust(was); } };

test('squalls: off keeps course 32 out', () => {
  const was = { ...M.GUST }; M.setGust({ on: false });
  try { assert.ok(!M.AREAS[0].courses.includes(32)); } finally { M.setGust(was); }
});

test('squalls: course 32 is in Backcountry, the same every run, and the hint line skis it clean', () => withGust({}, () => {
  assert.ok(M.AREAS[0].courses.includes(32));
  const a = M.newCourse(32), b = M.newCourse(32);
  assert.ok(a.gusts.length >= 8, `${a.gusts.length} gusts`);
  assert.deepEqual(a.gusts, b.gusts);
  const T = ski(M.newCourse(32));
  assert.ok(T.ended && !T.missed && !T.falls, `missed ${T.missed}, falls ${T.falls}`);
}));

test('squalls: a thumb held still is blown off its line; steering into the wind makes the gates', () => withGust({}, () => {
  const still = ski(M.newCourse(32), S => { S.stillHow = [1.5, 0.5, 0.22]; return M.stillAim(S); });
  assert.ok(still.missed >= 5, `still thumb missed ${still.missed}`);
  const calm = (() => { M.setGust({ push: 0 }); const S = ski(M.newCourse(32), s => { s.stillHow = [1.5, 0.5, 0.22]; return M.stillAim(s); }); M.setGust({ push: M.GUST_V1.push }); return S; })();
  assert.equal(calm.missed, 0, 'without the wind the same thumb makes them all');
}));

test('squalls: only on their own course, never on the Open hill or Today\'s course', () => withGust({}, () => {
  for (let n = 1; n <= 31; n++) assert.equal(M.newCourse(n).gusts.length, 0, `course ${n}`);
  for (let d = 1; d <= 30; d++) assert.equal(M.newDaily(d * 13).gusts.length, 0, `day ${d}`);
  assert.ok(!M.openFeatures(1000).includes('gust'));
}));

test('squalls: Jack\'s picks are the default (all my read)', () => {
  assert.deepEqual(M.GUST, { ...M.GUST_V1, on: true });
});
