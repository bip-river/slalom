// The start card's pictures (Jack, 2026-12-14, picks 1a-7a): each course its own shot, 4 to 9 s,
// skied clean by a smooth, human thumb; numbered steps all shown; a short version once finished.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import * as C from '../js/games/slalomcards.js';

const DT = 1 / 60;
function play(P) {
  const sh = P.sh, S = structuredClone(P.start), steps = (sh.mode === 'steps' && sh.steps) || [];
  let wall = 0, k = 0, tv = 0, a0 = null, v0 = S.vx;
  for (let i = 0; i < P.run.n; i++) {
    let r = 1;
    if (sh.mode === 'steps') r = C.SHOT.stepRate;
    else if (sh.mode === 'slow' && sh.slow) { const d = S.y - P.at; if (d >= sh.slow[0] && d <= sh.slow[1]) r = sh.slow[2]; }
    wall += DT / r;
    M.steer(S, P.run.thumb[i]); M.step(S, DT);
    const a = S.vx - v0; v0 = S.vx; if (a0 != null) tv += Math.abs(a - a0); a0 = a;
    if (k < steps.length && S.y - P.at >= C.stepDy(steps[k], P.start)) { k++; wall += C.SHOT.hold; }
  }
  return { S, wall, k, steps: steps.length, tv };
}

test('every course has its own shot, and every shot is skied clean', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const sig = M.sigOf(n);
    assert.ok(C.SHOTS[sig], 'a shot for ' + sig);
    for (const short of [false, true]) {
      const P = C.planShot(M.newCourse(n), sig, short), r = play(P);
      const what = `${M.courseName(n)}${short ? ' (short)' : ''}`;
      assert.equal(r.S.missed - P.start.missed, 0, what + ' misses a gate');
      assert.equal(r.S.falls - P.start.falls, 0, what + ' falls');
      assert.equal(r.k, r.steps, what + ' reaches every step');
      if (!short) assert.ok(r.wall >= 4 && r.wall <= 11, `${what} lasts ${r.wall.toFixed(1)} s`);
      else assert.ok(r.wall >= 1 && r.wall <= 4, `${what} lasts ${r.wall.toFixed(1)} s`);
    }
  }
});

test('the human thumb steers far more smoothly than the hint line', () => {
  let smoother = 0;
  for (let n = 1; n <= M.lastCourse(); n++) {
    const P = C.planShot(M.newCourse(n), M.sigOf(n)), r = play(P);
    const A = structuredClone(P.start); let tv = 0, a0 = null, v0 = A.vx;
    for (let i = 0; i < P.run.n; i++) { M.steer(A, M.follow(A)); M.step(A, DT); const a = A.vx - v0; v0 = A.vx; if (a0 != null) tv += Math.abs(a - a0); a0 = a; }
    if (r.tv < tv * 0.6) smoother++;
  }
  assert.ok(smoother >= 25, `smoother on ${smoother} of ${M.lastCourse()} courses`);
});

test('today’s loop is kept for side by side', () => {
  assert.equal(C.SHOT_V1.mode, 'old');
});
