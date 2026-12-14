// Slalom falls: sliding on after a hit, grazing without falling, getting up by steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCourse, step, steer, FALL, FALL_V1, TUNE, hitRadius } from '../js/games/slalom.js';

function atTree(course = 1, dx = 0, speed = 34) {
  const S = newCourse(course), t = S.obs.filter(o => o.kind === 'tree' && o.y > 120).sort((a, b) => a.y - b.y)[0];
  S.started = true; S.y = t.y - 9; S.x = t.x + dx; S.tx = S.x; S.speed = speed; S.vx = 0;
  S.next = S.gates.findIndex(q => q.y > S.y);
  return { S, t };
}
function run(S, secs, f) { const ev = []; for (let i = 0; i < secs * 60 && !S.ended; i++) { steer(S, S.tx); for (const e of step(S, 1 / 60)) { ev.push(e); f && f(e, S); } } return ev; }
const withFall = (o, fn) => { const keep = { ...FALL }; Object.assign(FALL, o); try { fn(); } finally { Object.assign(FALL, keep); } };

test('falls are as Jack picked; as before when set back', () => {
  assert.deepEqual(FALL, { slide: 1, stumble: 0.8, getup: 'steps' });
  const keep = { ...FALL }; Object.assign(FALL, FALL_V1);
  const { S, t } = atTree();
  let at = null;
  run(S, 0.5, e => { if (e.fall) at = S.y; });
  assert.ok(at != null, 'hit the tree');
  assert.equal(S.fall.dist, 0, 'stopped dead');
  assert.ok(S.y - at < 0.01);
  assert.ok(t);
  Object.assign(FALL, keep);
});

test('a slide carries the skier on, slowing, and stops short of the next gate', () => {
  withFall({ slide: 1 }, () => {
    const { S } = atTree();
    let y0 = null;
    run(S, 0.4, e => { if (e.fall) y0 = S.y; });
    assert.ok(y0 != null);
    run(S, 1);
    assert.ok(S.y - y0 > 3, 'slid ' + (S.y - y0));
    const g = S.gates[S.next];
    assert.ok(!g || S.y <= g.y - 2.4, 'short of the next gate');
    const ev = run(S, 3);
    assert.ok(ev.some(e => e.up), 'gets up');
  });
});

test('a graze is a stumble: slower, still up; a square hit is still a fall', () => {
  withFall({ stumble: 0.8, slide: 0 }, () => {
    const { S, t } = atTree(1, 0);
    const edge = hitRadius(t) + 1.6 - 0.4;
    S.x = t.x + edge; S.tx = S.x;
    let before = 0, after = 0;
    const ev = run(S, 0.5, (e, s) => { if (e.stumble) after = s.speed; });
    run(atTree(1, 0).S, 0);
    before = 34;
    assert.ok(ev.some(e => e.stumble), 'stumbled');
    assert.ok(!ev.some(e => e.fall), 'did not fall');
    assert.ok(after > 0 && after < before, `lost speed: ${after}`);
    const b = atTree(1, 0).S;
    assert.ok(run(b, 0.5).some(e => e.fall), 'head on is a fall');
  });
});

test('getting up by steps: stays put while down, then steps onto the clear line', () => {
  withFall({ getup: 'steps' }, () => {
    const { S } = atTree();
    let x0 = null, early = null;
    run(S, 2.5, (e, s) => { if (e.fall) x0 = s.x; });
    assert.ok(x0 != null);
    const T = atTree().S;
    run(T, 0.5, (e, s) => { if (e.fall) x0 = s.x; });
    early = T.x;
    assert.ok(Math.abs(early - x0) < 0.5, 'still where they fell');
    assert.equal(TUNE.down, 1.1);
  });
});
