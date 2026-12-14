import test from 'node:test';
import assert from 'node:assert/strict';

test('the ski-area kit is painted (Jack, 2026-12-14), each piece can go back', async () => {
  const { KIT, KIT_V1, setKit } = await import('../js/games/slalomkit.js');
  const { LIFT, FLAG } = await import('../js/games/slalompaper.js');
  assert.deepEqual(Object.keys(KIT).sort(), Object.keys(KIT_V1).sort());
  for (const k of Object.keys(KIT)) { assert.equal(KIT[k], 'paint', k); assert.equal(KIT_V1[k], 'today', k); }
  assert.equal(LIFT.chair, 'paint');
  assert.equal(FLAG.look, 'paint');
  setKit(KIT_V1); assert.equal(KIT.towers, 'today'); setKit({ towers: 'paint', signs: 'paint', crests: 'paint', ropes: 'paint', finish: 'paint', kickers: 'paint' });
});

test('painting the kit draws on a plain context without throwing', async () => {
  const { paintSample } = await import('../js/games/slalomkit.js');
  const grad = { addColorStop() {} };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  for (const w of ['tower', 'sign', 'crest']) paintSample(g, 4, w);
});
