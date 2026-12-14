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

test('the skier is painted (2026-12-14), and draws in every pose on a plain context', async () => {
  const { DRESS, DRESS_V1, drawSkier, skierState } = await import('../js/games/slalomskier.js');
  assert.equal(DRESS.look, 'paint'); assert.equal(DRESS_V1.look, 'today');
  const grad = { addColorStop() {} };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => grad : k === 'getTransform' ? () => ({ a: 1, b: 0 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const st = () => Object.assign(skierState(), { tips: [[-3.1, -2.6], [3.1, -2.6]] });
  for (const info of [{ vx: 0, speed: 30 }, { vx: -18, speed: 30 }, { vx: 0, speed: 50, st: Object.assign(st(), { mix: 1 }) }, { vx: 0, speed: 40, lift: 0.6 },
    { down: 1, fall: { dx: 1 }, p: 0 }, { down: 1, fall: { dx: 1, hard: true }, p: 0, back: { x: -2, y: -9 } }]) drawSkier(g, 4, { time: 0, st: st(), ...info });
});

test('the player picks who skis: a woman (Jack\'s plum skier, a braid) or a man (teal, broad shoulders); no scarf', async () => {
  const { WHO, setWho, SKIER, GRACE } = await import('../js/games/slalomskier.js');
  assert.equal(GRACE.flow, 'hair');
  setWho('man'); assert.equal(SKIER.who, 'man'); assert.equal(SKIER.jacket, WHO.man.jacket); assert.ok(SKIER.shoulders > WHO.woman.shoulders);
  setWho('nobody'); assert.equal(SKIER.who, 'woman', 'anything else is the woman, the skier Jack picked');
  assert.equal(SKIER.jacket, '#5e3557');
});
