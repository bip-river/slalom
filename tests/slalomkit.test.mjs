import test from 'node:test';
import assert from 'node:assert/strict';

test('painting the kit draws on a plain context without throwing', async () => {
  const { paintSample } = await import('../js/games/slalomkit.js');
  const grad = { addColorStop() {} };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  for (const w of ['tower', 'sign', 'crest']) paintSample(g, 4, w);
});

test('the skier draws in every pose on a plain context', async () => {
  const { drawSkier, skierState } = await import('../js/games/slalomskier.js');
  const grad = { addColorStop() {} };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : k === 'getTransform' ? () => ({ a: 1, b: 0 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const st = () => Object.assign(skierState(), { tips: [[-3.1, -2.6], [3.1, -2.6]] });
  for (const info of [{ vx: 0, speed: 30 }, { vx: -18, speed: 30 }, { vx: 0, speed: 50, st: Object.assign(st(), { mix: 1 }) }, { vx: 0, speed: 40, lift: 0.6 },
    { down: 1, fall: { dx: 1 }, p: 0 }, { down: 1, fall: { dx: 1, hard: true }, p: 0, back: { x: -2, y: -9 } }]) drawSkier(g, 4, { time: 0, st: st(), ...info });
});

test('the skier is the woman Jack picked: plum jacket, brass helmet, a braid (no scarf, no man option)', async () => {
  const { SKIER, GRACE } = await import('../js/games/slalomskier.js');
  assert.equal(SKIER.jacket, '#5e3557');
  assert.equal(SKIER.helmet, '#c9a55b');
  assert.deepEqual(GRACE, { swift: 0.12, rise: 0.5, len: 1 });
});
