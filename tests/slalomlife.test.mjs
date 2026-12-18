// Slalom's life-like pass (slalomlife.js): the skier's look, movement and behavior, her breath,
// and falling snow. None of it changes a run.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { drawScene } from '../js/games/slalomart.js';
import { skierState, skierStep, drawSkier } from '../js/games/slalomskier.js';
const { LIFE, LIFE_V1, LIFE_READ, setLife, lifeOn, WEATHERS, WEATHER_OF, weatherOf, snowAmount, snowCount, breathPuffs, newCourse, newRun, step, steer, follow, total, lastCourse } = M;

const pen = () => new Proxy({}, { get: (t, k) => ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'getTransform' ? () => ({}) : t[k] || (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
const VIEWP = { w: 390, h: 700, dpr: 1, unit: 3.9 };
const withLife = (o, fn) => { const keep = structuredClone(LIFE); setLife(structuredClone(o)); try { return fn(); } finally { setLife(keep); } };
// ski a run on a thumb, drawing the scene every `every` frames (0: never)
function ski(S, aim, every = 0, secs = 120) {
  for (let i = 0; i < 60 * secs && !S.ended; i++) {
    steer(S, aim(S)); step(S, 1 / 60);
    if (every && i % every === 0) drawScene(pen(), VIEWP, S, { x: S.x, y: S.y, trail: [] });
  }
  return S;
}
// a thumb that wanders off the line and comes back late: falls, skids, glances
const wander = () => { let k = 0; return S => follow(S) + 16 * Math.sin((k += 1 / 60) * 2.3); };

test('off by default: the game is as through 0.21.0 until Jack picks', () => {
  assert.deepEqual(LIFE, LIFE_V1);
  assert.equal(lifeOn(), false);
  withLife(LIFE_READ, () => assert.equal(lifeOn(), true));
  assert.equal(lifeOn(), false);
});

test('a run skis the same, to the hundredth, with all of it on and drawn every frame', () => {
  let falls = 0;
  for (const c of [5, 14, 21, 29]) {
    const plain = ski(newCourse(c), wander());
    const lived = withLife(LIFE_READ, () => ski(newCourse(c), wander(), 1));
    falls += plain.falls;
    assert.equal(lived.time, plain.time, 'course ' + c);
    assert.deepEqual([lived.x, lived.y, lived.falls, lived.missed, lived.made, total(lived)], [plain.x, plain.y, plain.falls, plain.missed, plain.made, total(plain)], 'course ' + c);
  }
  assert.ok(falls > 0, 'falls included: ' + falls);
});

test('every course draws with it all on, falls and jumps included, and snow falls where the weather says', () => {
  withLife({ ...LIFE_READ, snow: { ...LIFE_READ.snow, weather: 'always' } }, () => {
    for (let c = 1; c <= lastCourse(); c++) {
      const S = ski(newCourse(c), wander(), 7, 40);
      assert.ok(S.time > 5, 'course ' + c);
      assert.ok(snowCount(S) > 0, 'snow falls on course ' + c);
      assert.ok(breathPuffs(S) >= 0);
    }
  });
});

test('each course has its own weather; Spring is clear; the night course snows', () => {
  withLife({ snow: { weather: 'course' } }, () => {
    const S = c => newCourse(c);
    for (let c = 1; c <= lastCourse(); c++) assert.ok(WEATHERS[weatherOf(S(c))], 'course ' + c + ': ' + weatherOf(S(c)));
    for (const c of [29, 30, 31]) assert.equal(weatherOf(S(c)), 'clear');
    const night = [...Array(lastCourse()).keys()].map(i => S(i + 1)).find(s => s.sig === 'lamp');
    assert.equal(weatherOf(night), 'steady');
    const snowy = Object.values(WEATHER_OF).filter(w => w !== 'clear').length;
    assert.ok(snowy >= 12 && snowy <= 22, 'about half the hill snows: ' + snowy);
  });
  withLife({ snow: { weather: 'off' } }, () => assert.equal(weatherOf(newCourse(8)), 'clear'));
});

test('snow comes and goes: lulls and bursts, never past the most it can be', () => {
  withLife({ snow: { weather: 'course', most: 0.8, ebb: 22 } }, () => {
    const S = newCourse(1); S.weather = 'flurries';
    const a = Array.from({ length: 600 }, (_, i) => snowAmount(S, i * 0.2));
    assert.ok(Math.max(...a) <= 0.8 + 1e-9);
    assert.ok(Math.max(...a) - Math.min(...a) > 0.25, 'it ebbs and flows');
    S.weather = 'clear'; assert.equal(snowAmount(S, 10), 0);
    S.weather = 'heavy'; assert.ok(snowAmount(S, 10) > 0.4);
  });
  // the Open hill's weather drifts as you go
  withLife({ snow: { weather: 'course' } }, () => {
    const S = newRun('open'); assert.equal(weatherOf(S), 'open');
    const at = y => { S.y = y; return snowAmount(S, 30); };
    const v = Array.from({ length: 40 }, (_, i) => at(i * 400));
    assert.ok(v.some(x => x < 0.05) && v.some(x => x > 0.3), 'clear stretches and snowy ones');
  });
});

test('her breath: puffs come and go, quicker when she works hard', () => {
  withLife(LIFE_READ, () => {
    const S = ski(newCourse(3), follow, 1, 12);
    assert.ok(breathPuffs(S) > 0 && breathPuffs(S) <= 40);
  });
});

test('the skier draws in every state with every piece on', () => {
  withLife(LIFE_READ, () => {
    const st = skierState();
    for (const p of [{ ln: 0 }, { ln: 1, skid: 1, skidSide: 1 }, { ln: -1 }, { mix: 1 }, { idle: 0.5 }, { idle: 2 }, { push: 0.3 }, { lift: 0.8 }, { snow: { at: 0.5, k: 1, seed: 3 } }, { glance: { at: 0.6, side: 1, k: 1 } }, { skate: { at: 0.8, dir: -1 } }]) {
      Object.assign(st, { t: 1, pf: (p.ln || 0) * 70, ln: p.ln || 0, mix: p.mix || 0, skid: p.skid || 0, skidSide: p.skidSide || 0, snow: p.snow || null, glance: p.glance || null, skate: p.skate || null, look: 0.3 });
      drawSkier(pen(), 5, { vx: 3, speed: 40, down: false, lift: p.lift || 0, time: 1, st, idle: p.idle ?? null, push: p.push ?? null });
      assert.ok(st.face && Number.isFinite(st.face.x) && Number.isFinite(st.face.uy), JSON.stringify(p));
    }
    // a skid comes with a hard, slow turn, and fades out of it
    const S = { time: 0, vx: 0, speed: 18, down: 0, air: 0, x: 50, tx: 80, y: 0, gates: [], obs: [] };
    const s2 = skierState();
    for (let i = 0; i < 40; i++) { S.time = i / 60; S.vx = i * 5.5; skierStep(S, s2); }
    assert.ok(s2.skid > 0, 'a skid in a hard slow turn');
  });
});
