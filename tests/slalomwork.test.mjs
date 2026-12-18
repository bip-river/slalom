// Work done a little at a time between frames (slalomwork.js), and the medal times it finds
// ahead: the same answers as working them out at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { job, need, work, pending, count, drop } from '../js/games/slalomwork.js';
import { newCourse, par, fastest, warmMedals } from '../js/games/slalom.js';

test('jobs run soonest-needed first, a piece at a time, and need() finishes one at once', () => {
  const log = [];
  const pieces = (name, n) => function* () { for (let i = 0; i < n; i++) { log.push(`${name}${i}`); yield; } };
  job('far', pieces('far', 3), 500);
  job('near', pieces('near', 2), 100);
  job('near', pieces('again', 9), 50);         // a second ask only raises the priority
  assert.equal(count(), 2);
  need('far');
  assert.deepEqual(log, ['far0', 'far1', 'far2']);
  assert.ok(!pending('far') && pending('near'));
  work(1e3);
  assert.deepEqual(log.slice(3), ['near0', 'near1']);
  assert.equal(count(), 0);
  job('x:1', () => log.push('plain'), 1); job('x:2', () => log.push('plain2'), 2); job('y', () => {}, 3);
  drop('x:');
  assert.equal(count(), 1);
  work(1e3);
  assert.equal(count(), 0);
});

test('medal times found between frames are the ones found at once', () => {
  for (const n of [3, 13]) {
    const S = newCourse(n);
    warmMedals(S);
    work(1e5);                                   // (all of it, between "frames")
    const ahead = [par(S), fastest(S)];
    assert.ok(ahead.every(v => v > 0));
    // a fresh ask for the same course gives the same answers
    assert.deepEqual([par(newCourse(n)), fastest(newCourse(n))], ahead);
  }
});
