// Hits that depend on where, how fast and how hard (slalomimpact.js): small trees bend under her,
// glancing blows are wobbles, square ones at speed are falls of their own kind, and every hit
// carries what the sound and the haptics read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { IMPACT, IMPACT_V1, IMPACT_READ, setImpact, hitThing, bendable, feelOfHit } from '../js/games/slalomimpact.js';
import { rOf } from '../js/games/slalomhill.js';

const withRead = f => { setImpact(structuredClone(IMPACT_READ)); try { f(); } finally { setImpact(structuredClone(IMPACT_READ)); } };
// put her just uphill of o, going at v, offset `off` of the way out to grazing
function meetAt(S, o, v, off) {
  const reach = rOf(o) + M.SKIER;
  S.x = o.x + off * reach; S.y = o.y - 0.2; S.vx = 0; S.speed = v; S.started = true; S.down = 0;
}

test('impact: on by default (Jack\'s pick), and V1 is the old game', () => {
  assert.equal(IMPACT.on, true);
  assert.equal(IMPACT_V1.on, false);
});

test('impact: a small tree bends under her and she keeps going', () => withRead(() => {
  let seen = 0;
  for (const c of [5, 26, 9, 14]) {
    const S = M.newRun('course', c, 3);
    for (const o of S.obs) {
      if (!bendable(S, o)) continue;
      meetAt(S, o, 45, 0.1);
      const ev = [], st = hitThing(S, o, ev, rOf(o));
      assert.ok(!st || !st.fall, 'a sapling never puts her down');
      const b = ev.find(e => e.bend);
      assert.ok(b && b.hit && b.hit.outcome === 'bend' && b.hit.what, 'a bend event with its hit');
      assert.ok(o.bend && o.bend.size >= 0 && o.bend.size <= 1);
      assert.ok(S.speed < 45, 'going over it costs a little speed');
      seen++;
    }
  }
  assert.ok(seen > 3, `found saplings (${seen})`);
}));

test('impact: square on at speed is a fall; a graze at the same speed is not', () => withRead(() => {
  const hows = new Set();
  let falls = 0, grazes = 0, n = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const S = M.newRun('course', 20, seed);
    for (const o of S.obs.filter(o => o.kind === 'tree' && !bendable(S, o)).slice(0, 4)) {
      n++;
      meetAt(S, o, 65, 0.02); delete o.hit;
      let ev = [], st = hitThing(S, o, ev, rOf(o));
      if (st && st.fall) { falls++; hows.add(st.how); assert.ok(st.hit && st.hit.outcome === 'fall'); }
      meetAt(S, o, 65, 0.97); delete o.hit;
      ev = []; st = hitThing(S, o, ev, rOf(o));
      if (!st || !st.fall) grazes++;
    }
  }
  assert.ok(falls >= n * 0.8, `square hits fall (${falls}/${n})`);
  assert.ok(grazes >= n * 0.8, `grazes stay up (${grazes}/${n})`);
  assert.ok(hows.size >= 3, `falls vary (${[...hows]})`);
}));

test('impact: each hit has a haptic pattern that grows with it', () => {
  const soft = feelOfHit({ outcome: 'wobble', force: 0.2 }), hard = feelOfHit({ outcome: 'fall', force: 0.9, how: 'tumble' });
  assert.ok(Array.isArray(soft) && soft.length && Array.isArray(hard) && hard.length);
  const peak = p => Math.max(...p.map(s => s.i));
  assert.ok(peak(hard) > peak(soft));
});
