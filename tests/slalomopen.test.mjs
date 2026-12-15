// The Open hill (Jack, 2026-12-15): it climbs to Double black and holds there; a hidden setter
// skis the hill ahead on the hint line and lays out again any stretch it can't ski clean; the day
// passes from first light to night; squalls and the courses' own ideas come in as you go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const ski = (S, sec, out = {}) => {
  for (let i = 0; i < 60 * sec && !S.ended; i++) {
    M.steer(S, M.follow(S));
    for (const e of M.step(S, 1 / 60)) if (e.pole) out.touched = (out.touched || 0) + 1;
    if (S.gen.st) (out.sigs || (out.sigs = new Set())).add(S.gen.st.sig);
  }
  return S;
};

test('open hill: climbs to Double black by about gate 230, then holds', () => {
  const S = M.newRun('open', 0, 1);
  const at = n => M.gradeOf(S, n);
  assert.equal(at(90).t, 1);
  assert.ok(at(160).t > 1.1 && at(160).t < 1.25, 'Double black starts at gate 160: ' + at(160).t);
  assert.ok(Math.abs(at(230).t - 1.35) < 1e-9 && at(400).t === at(230).t && at(400).speed === at(230).speed, 'holds');
  assert.ok(at(230).width < at(90).width && at(230).speed > at(90).speed + 10);
  const F = M.newRun('open', 0, 1); F.free = true;
  assert.equal(M.gradeOf(F, 400).speed, M.gradeOf(F, M.FREE.cap).speed, 'Free ride settles at an easy pace');
});

test('open hill: a run started deeper down goes at that pace from the start', () => {
  const S = M.newRun('open', 0, 11, { from: 160 });
  let top = 0;
  for (let i = 0; i < 60 * 12; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); top = Math.max(top, S.speed); }
  assert.ok(top > 75, 'top speed ' + top);
});

test('open hill: the day goes round, dawn, day, dusk, night and dawn again', () => {
  const l = M.lightOpen;
  assert.ok(l(0).dawn > 0.9 && l(0).dark === 0, 'first light');
  assert.ok(l(60).dawn === 0 && l(60).dark === 0, 'day');
  assert.ok(l(125).dark > 0 && l(125).dark < 0.5, 'dusk');
  assert.equal(l(200).dark, 1, 'night');
  assert.ok(l(235).dark > 0 && l(235).dark < 0.6, 'the night thins before dawn');
  assert.ok(l(250).dawn === 1 && l(250).dark === 0 && l(300).dawn === 0 && l(300).dark === 0, 'and round again: first light, then day');
  const parts = Array.from({ length: 250 }, (_, n) => l(n)), count = f => parts.filter(f).length;
  assert.ok(count(x => !x.dawn && !x.dark) > count(x => x.dark === 1), 'more day than night');
  const S = ski(M.newRun('open', 0, 5, { from: 160 }), 5);
  assert.equal(S.light, 'cycle'); assert.ok(S.dark > 0.5);
});

test('open hill: the hint line skis it clean, and the courses\' ideas come as stretches', () => {
  const sigs = new Set();
  for (const [seed, from, sec] of [[3, 0, 150], [21, 90, 120], [144, 160, 120]]) {
    const out = {};
    const S = ski(M.newRun('open', 0, seed, from ? { from } : null), sec, out);
    assert.ok(!S.missed && !S.falls && !out.touched, `${seed} from ${from}: ${S.missed} missed, ${S.falls} falls, ${out.touched || 0} touched by gate ${M.openScore(S)}`);
    for (const s of out.sigs || []) sigs.add(s);
  }
  assert.ok(sigs.size >= 6, [...sigs].join(' '));
  for (const s of sigs) assert.ok(M.STRETCHES[s], s);
});

test('open hill: a saved run (with its setter) carries on exactly', () => {
  const a = ski(M.newRun('open', 0, 4242, { from: 90 }), 30);
  const b = JSON.parse(JSON.stringify(a));
  ski(a, 20); ski(b, 20);
  assert.deepEqual(b, a);
});

test('open hill: switched off, it is as through 0.10.0', () => {
  const was = { ...M.LOOK };
  M.setLook({ on: false });
  try { const S = M.newRun('open', 0, 7); assert.ok(!S.look); ski(S, 5); assert.ok(!S.look); }
  finally { M.setLook(was); }
});
