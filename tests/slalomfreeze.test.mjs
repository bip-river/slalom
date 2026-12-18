// The Open hill froze for good (Jack, Free ride, 2026-12-18): she bent a sapling, the hidden
// setter laid that stretch out again and took the bend off the tree while the snow it sheds still
// pointed at it, and the next drawing threw. One error stopped the loop, and the saved run brought
// it back after a reload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { lifeStep } from '../js/games/slalompaper.js';

test('a sapling she bends keeps its bend while the setter lays the hill out again', () => {
  // (seed 1 at Double black lost a bend near gate 166 through 0.30.0)
  const S = M.newRun('open', 0, 1, { free: true, cap: 160, now: new Date(2026, 11, 18, 9).getTime() });
  S.started = true;
  let bends = 0;
  for (let i = 0; i < 60 * 260; i++) {
    M.steer(S, M.follow(S) + 25 * Math.sin(S.time * 0.7 + 1) * Math.sin(S.time * 0.13));
    if (M.step(S, 1 / 60).some(e => e.bend)) bends++;
    assert.ok(!(S.bent || []).some(t => !t.bend), `a bent tree lost its bend at gate ${S.gates[S.next] && S.gates[S.next].n}`);
    if (S.bent) S.bent = S.bent.filter(t => S.time - t.bend.at < 1);
  }
  assert.ok(bends >= 2, 'bent some saplings: ' + bends);
});

test('a run saved with a tree that lost its bend draws again', () => {
  const S = M.newRun('open', 0, 3, { free: true });
  S.started = true; S.time = 5;
  S.bent = [{ kind: 'tree', x: 40, y: 20, r: 1 }];
  assert.doesNotThrow(() => lifeStep(S, []));
  assert.equal(S.bent.length, 0);
});

test('a step or a drawing that throws doesn\'t stop the loop', async () => {
  const frames = [];
  const was = { ...globalThis };
  Object.assign(globalThis, {
    document: { hidden: false, querySelector: () => null, addEventListener() {}, removeEventListener() {} },
    window: { addEventListener() {}, removeEventListener() {} },
    requestAnimationFrame: f => { frames.push(f); return frames.length; },
    cancelAnimationFrame() {},
  });
  const quiet = console.error; console.error = () => {};
  try {
    const { realtime } = await import('../js/core/realtime.js?freeze');
    let ticks = 0, draws = 0, errors = 0;
    const loop = realtime({ tick: () => { ticks++; if (ticks === 3) throw new Error('tick'); }, draw: () => { draws++; if (draws === 2) throw new Error('draw'); }, onError: () => errors++ });
    loop.go();
    for (let i = 0, t = 0; i < 10; i++, t += 1000 / 60) frames.shift()(t);
    assert.equal(errors, 2);
    assert.equal(draws, 10, 'drew every frame');
    assert.ok(ticks >= 8, 'kept stepping: ' + ticks);
    assert.equal(frames.length, 1, 'still asking for the next frame');
    loop.stop();
  } finally {
    console.error = quiet;
    for (const k of ['document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame']) if (k in was) globalThis[k] = was[k]; else delete globalThis[k];
  }
});
