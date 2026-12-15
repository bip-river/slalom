// Slalom's course setter (2026-12-13, Jack: lined-up gates let a still thumb win Diamond):
// gates that never line up, hairpins as sideways gates, a late turn into each pond, and
// Diamond against the fastest line the game finds. Checked here with my read switched on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const withRead = fn => { const was = { ...M.SETTER }; M.setSetter(M.SETTER_READ); try { fn(); } finally { M.setSetter(was); } };
const ski = (T, aim = M.follow) => { for (let i = 0; i < 60 * 300 && !T.ended; i++) { M.steer(T, aim(T)); M.step(T, 1 / 60); } return T; };

test('setter: Jack\'s picks are the default (all my read; Diamond halfway and clean, then tighter, 2026-12-14)', () => {
  assert.deepEqual(M.SETTER, { ...M.SETTER_READ, diamond: 'half', dpos: 0.5, dclean: true, dshare: 0.015, dunder: 0.3, dfloor: 0.15 });
});

// Jack (2026-12-14 1:22 PM): Diamond "a little too easy to obtain on the less technical courses".
// Now every course leaves about the same room over the fastest line: at most 1.5% of it, at
// least 0.3 s under gold, never closer than 0.15 s to the line itself.
test('setter: Diamond leaves about the same small room over the fastest line on every course', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    if (!M.courseOn(n)) continue;
    const S = M.newCourse(n), gold = M.medalTime(S, 3), d = M.medalTime(S, 4), f = M.fastest(S);
    assert.ok(d - f >= 0.149 && d - f <= f * 0.015 + 0.011, `course ${n}: Diamond ${d} vs fastest ${f}`);
    assert.ok(d <= gold - 0.29, `course ${n}: Diamond ${d} not well under gold ${gold}`);
    assert.equal(M.medal(S, d), 4);
    assert.equal(M.medal({ ...S, falls: 1 }, d), 3, 'a fall rules Diamond out');
  }
});

// Jack (2026-12-14): Diamond was "darn near impossible"; it must stay harder than gold but be
// within reach. Halfway from gold to the fastest line found, and a clean run.
test('setter: Diamond sits halfway between gold and the fastest line, and asks for a clean run', () => {
  const was = { ...M.SETTER };
  M.setSetter({ diamond: 'half', dpos: 0.5, dclean: true, dshare: null });
  try {
    let sum = 0;
    for (let n = 1; n <= M.lastCourse(); n++) {
      const S = M.newCourse(n), gold = M.medalTime(S, 3), d = M.medalTime(S, 4), f = M.fastest(S);
      // (0.2: chutes that close in, 2026-12-14, leave the fastest line little to cut on the Narrows)
      assert.ok(d < gold - 0.2, `course ${n}: Diamond ${d} is not well under gold ${gold}`);
      assert.ok(Math.abs(d - (gold + f) / 2) < 0.011, `course ${n}: Diamond ${d} is not halfway`);
      sum += gold - d;
      assert.equal(M.medal(S, d), 4);
      assert.equal(M.medal({ ...S, falls: 1 }, d), 3, 'a fall rules Diamond out');
      assert.equal(M.medal({ ...S, missed: 1 }, d), M.CLEAN.gates <= 3 ? 2 : 3, 'a missed gate rules Diamond out (and gold: CLEAN)');
    }
    assert.ok(sum / M.lastCourse() > 0.5 && sum / M.lastCourse() < 0.9, `on average ${(sum / M.lastCourse()).toFixed(2)} s under gold`);
  } finally { M.setSetter(was); }
});

test('setter: the hint line runs every course clean', () => withRead(() => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const T = ski(M.newCourse(n));
    assert.ok(T.ended && !T.missed && !T.falls, `course ${n}: missed ${T.missed}, falls ${T.falls}`);
  }
}));

test('setter: no two open gates in a row overlap across the hill', () => withRead(() => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const T = M.newCourse(n);
    for (let i = 1; i < T.gates.length; i++) {
      const a = T.gates[i - 1], b = T.gates[i];
      if (a.kind || b.kind || b.pond || a.setup || b.y - a.y < 25) continue;   // closed, single, ponds and tight pairs have their own rules
      if ((T.ramps || []).some(r => r.y > a.y && r.y < b.y)) continue;          // a jump between: you fly straight, the gate below its landing
      if (T.obs.some(o => o.lane && o.y > a.y && o.y < b.y)) continue;           // a tree chute runs nearly straight: its lane is the test
      if (a.y > 0 && Math.abs(b.x - a.x) < (a.w + b.w) / 2 - 0.01) assert.fail(`course ${n}: gates ${a.n} and ${b.n} overlap`);
    }
  }
}));

test('setter: hairpin alley is sideways gates, crossed side to side', () => withRead(() => {
  const T = M.newCourse(14);
  const closed = T.gates.filter(g => g.kind === 'closed');
  assert.ok(closed.length >= 10);
  for (const g of closed) assert.ok(g.h > 0 && g.in && g.out && Math.sign(g.in.x - g.x) === -Math.sign(g.out.x - g.x), `gate ${g.n}`);
  // a run straight down the middle of a flush misses its gates
  const S = M.newCourse(14), first = S.gates.find(g => g.kind === 'closed');
  ski(S, s => (s.y > first.y - 40 && s.y < first.y + 60 ? first.x + 0.5 : M.follow(s)));
  assert.ok(S.missed > 0);
}));

test('setter: the gate before a pond sits across, close above the water', () => withRead(() => {
  const T = M.newCourse(31), setups = T.gates.filter(g => g.setup);
  assert.ok(setups.length >= 3);
  for (const g of setups) {
    const prev = T.gates[g.n - 2];
    if (prev) assert.ok(Math.abs(g.x - prev.x) > 20, `gate ${g.n} is far across from the one before`);
  }
}));

test('setter: Diamond is the fastest line found, gold stays at the hint line', () => withRead(() => {
  let under = 0;
  for (let n = 1; n <= M.lastCourse(); n++) {
    const S = M.newCourse(n);
    assert.ok(M.fastest(S) <= M.par(S) + 1e-9, `course ${n}`);
    const gold = M.medalTime(S, 3); M.setSetter({ diamond: 'line' }); assert.equal(M.medalTime(S, 3), gold); M.setSetter({ diamond: 'fastest' });
    if (M.medalTime(S, 4) < M.par(S) - 0.05) under++;
  }
  assert.ok(under >= 20, `Diamond under the hint line on ${under} courses`);
}));
