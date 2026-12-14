// Slalom's painted trees (Jack, 2026-12-14: trees, logs, rocks "need a lot more refinement,
// polish, and variety (though still immediately recognizable)"). Batch 1: the trees.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as TR from '../js/games/slalomtrees.js';
import * as M from '../js/games/slalom.js';

test('trees: my reads are the defaults, the old look kept', () => {
  assert.deepEqual(TR.TREES, { look: 'paint', mix: 'place', snow: 'weather', load: 3, variety: 3, shadow: 'shape' });
  assert.equal(TR.TREES_V1.look, 'today');
});

test('trees: the kinds follow the place', () => {
  const count = (p, dense = false) => { const c = {}; for (let n = 0; n < 4000; n++) { const k = TR.kindOf(n * 7.31 + 0.5, p, dense); c[k] = (c[k] || 0) + 1; } return c; };
  const lodge = count('lodge'), summit = count('summit'), spring = count('spring'), dense = count('summit', true);
  assert.ok(!lodge.ghost && !lodge.snag && !lodge.subalpine, 'no ghosts, snags or wind-bent spruce by the lodge');
  assert.ok(lodge.fir > 900 && lodge.lodgepole > 800, 'firs and lodgepoles by the lodge');
  assert.ok(summit.ghost > 300 && summit.subalpine > 900, 'snow ghosts and wind-bent spruce up top');
  assert.ok(!spring.ghost && !spring.snag, 'no ghosts or snags in spring');
  assert.ok(!dense.ghost && !dense.snag && !dense.sapling, 'thick woods keep to the dark, plain kinds');
  assert.equal(TR.kindOf(123.4, 'mid'), TR.kindOf(123.4, 'mid'), 'the same tree every time');
});

test('trees: places by course, snow by place', () => {
  const S = n => ({ mode: 'course', course: n });
  assert.deepEqual([1, 7, 13, 19, 25, 29, 32].map(n => TR.placeOf(S(n))), ['lodge', 'mid', 'high', 'summit', 'back', 'spring', 'back']);
  assert.equal(TR.placeOf({ mode: 'open' }), 'mid');
  assert.ok(TR.loadOf('spring') < TR.loadOf('lodge') && TR.loadOf('lodge') < TR.loadOf('summit'));
});

test('trees: a course plays exactly as before (drawing only)', () => {
  const S = M.newRun('course', 20), T = M.newRun('course', 20);
  for (const t of S.obs) if (t.kind === 'tree') TR.treeOf(S, t);
  assert.deepEqual(S.obs.map(t => [t.kind, t.x, t.y, t.r]), T.obs.map(t => [t.kind, t.x, t.y, t.r]));
  const t = S.obs.find(o => o.kind === 'tree'), a = TR.treeOf(S, t);
  assert.equal(TR.treeOf(S, t), a, 'kept after the first look');
  assert.equal(structuredClone(S).obs.length, S.obs.length, 'a run still copies');
});

test('rocks and logs: painted by default, kinds by place', async () => {
  const TH = await import('../js/games/slalomthings.js');
  assert.deepEqual(TH.THINGS, { rocks: 'paint', logs: 'paint' });
  assert.deepEqual(TH.THINGS_V1, { rocks: 'today', logs: 'today' });
  const count = p => { const c = {}; for (let n = 0; n < 3000; n++) { const k = TH.rockKindOf(n * 3.7 + 0.2, p); c[k] = (c[k] || 0) + 1; } return c; };
  const lodge = count('lodge'), summit = count('summit');
  assert.ok(!lodge.crag && !lodge.split, 'no jagged or split rock by the lodge');
  assert.ok(summit.crag > 700 && !summit.pair, 'crags up top');
});
