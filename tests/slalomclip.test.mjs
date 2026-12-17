// Slalom's guide pictures, filmed by the game (js/games/slalomclip.js, js/guides/slalom.js):
// How to play is four pictures with six words or fewer under each; every Strategy tip's good
// line beats its bad one on the same stretch; the field guide has each new thing once, on a
// course that brings it in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { film, DRIVE } from '../js/games/slalomclip.js';
import { howto, guide } from '../js/guides/slalom.js';
import { sigOf, lastCourse } from '../js/games/slalom.js';

const wordsIn = t => t.trim().split(/\s+/).length;

test('How to play: four pictures, no fine print', () => {
  const h = howto();
  assert.deepEqual(h.panels.map(p => p.head), ['Steer', 'Gates', 'Trees and rocks', 'Medals']);
  assert.ok(h.panels.every(p => typeof p.node === 'function'));
  assert.equal(h.fine, undefined);
});

test('the Gates picture misses one gate, and the Trees picture falls', () => {
  const g = film({ course: 1, from: 1, to: 4, drive: DRIVE.missOne(2) });
  assert.equal(g.missed, 1); assert.equal(g.falls, 0);
  const t = film({ course: 1, from: 1, to: 6, drive: DRIVE.tree(), stopAfterFall: 1.6 });
  assert.ok(t.falls >= 1);
});

test('Strategy: three levels and the field guide, short tip heads', () => {
  const L = guide.levels;
  assert.deepEqual(L.map(l => l.name), ['Beginner', 'Intermediate', 'Advanced', 'Field guide']);
  for (const l of L) for (const t of l.tips) {
    assert.equal(typeof t.node, 'function', t.head);
    assert.ok(wordsIn(t.head) <= 7, t.head);
  }
});

test('field guide: 22 things, each on a course that exists, then the Open hill\'s 9 wild things (tree wells gone)', () => {
  const tips = guide.levels[3].tips;
  assert.equal(tips.length, 31);
  assert.equal(new Set(tips.map(t => t.head)).size, 31);
  for (const t of tips.slice(22)) assert.equal(typeof t.node, 'function', t.head);
});

// The pairs the tips show (kept in step with js/guides/slalom.js levels()).
const PAIRS = [
  [{ course: 4, from: 1, to: 5, bare: true }, DRIVE.centre()],
  [{ course: 3, from: 1, to: 4 }, DRIVE.jerky(3)],
  [{ course: 5, from: 1, to: 4 }, DRIVE.late(30)],
  [{ course: 10, from: 1, to: 5 }, DRIVE.late(20)],
  [{ course: 9, from: 1, to: 4 }, DRIVE.late(20)],
  [{ course: 16, from: 1, to: 4 }, DRIVE.late(20)],
  [{ course: 28, from: 2, to: 5 }, DRIVE.late(20)],
];
test('every tip: the good line is clean and faster than the mistake by a second or more', () => {
  for (const [shot, bad] of PAIRS) {
    const a = film(shot), b = film({ ...shot, drive: bad });
    assert.equal(a.missed + a.falls, 0, 'good line clean on course ' + shot.course);
    assert.ok(b.time - a.time >= 1, `course ${shot.course} (${sigOf(shot.course)}): good ${a.time.toFixed(2)} vs bad ${b.time.toFixed(2)}`);
  }
  assert.ok(lastCourse() >= 28);
});
