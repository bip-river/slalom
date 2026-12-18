// Jack's three fixes (2026-12-18): the start card's goal readable in the phone's dark mode, the
// rock off Hairpin Alley's gate 35, and practice starts you can turn out of in time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newCourse, newRun, CLEARED } from '../js/games/slalomhill.js';
import { practiceRun, setPracticeStart, PRACTICE_START, PRACTICE_START_V1 } from '../js/games/slalomscore.js';
import { follow, steer, step } from '../js/games/slalomski.js';

test('dark mode: no rule turns the start card’s goal light (the card stays light; dark only at night)', () => {
  const css = readFileSync(new URL('../css/theme.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const dark = /@media \(prefers-color-scheme: dark\)\s*\{/g;
  let m, blocks = 0;
  while ((m = dark.exec(css))) {
    // the block's body, by counting braces
    let i = dark.lastIndex, depth = 1;
    while (depth && i < css.length) { if (css[i] === '{') depth++; else if (css[i] === '}') depth--; i++; }
    const body = css.slice(dark.lastIndex, i - 1);
    blocks++;
    for (const sel of body.split('}').map(r => r.split('{')[0])) assert.ok(!/\.sl-goal-v\b/.test(sel) || /\.(dialog|sheet)\b/.test(sel), 'a dark-mode rule colours the start card’s goal: ' + sel.trim());
  }
  assert.ok(blocks > 3);
});

test('Hairpin Alley: the rock right of gate 35’s top flag is gone, and nothing else moved', () => {
  const was = newRun('course', 14, 7919 * 14 + 101), now = newCourse(14);
  const [c] = CLEARED[14];
  assert.ok(was.obs.some(o => o.kind === 'rock' && Math.abs(o.x - c.x) < 0.5 && Math.abs(o.y - c.y) < 0.5), 'the rock was there as laid');
  assert.equal(now.obs.length, was.obs.length - 1);
  assert.ok(!now.obs.some(o => o.kind === 'rock' && Math.abs(o.x - c.x) < 3 && Math.abs(o.y - c.y) < 3));
  assert.deepEqual(now.gates, was.gates);
  const g = now.gates[34];
  assert.ok(Math.abs(c.y - (g.y - g.h / 2)) < 10 && c.x > g.x, 'it stood by gate 35');
});

// a thumb that starts steering `late` seconds after GO: the first gate missed how often?
function firstMisses(late, courses = [1, 5, 9, 13, 14, 17, 19, 22]) {
  let n = 0, missed = 0;
  for (const c of courses) {
    const len = newCourse(c).gates.length;
    for (let k = 2; k < len - 1; k += 3) {
      const T = practiceRun({ mode: 'course', course: c }, k), i0 = T.next;
      for (let i = 0; i < 60 * 8 && T.next <= i0 && !T.ended; i++) { if (T.time >= late) steer(T, follow(T)); step(T, 1 / 60); }
      n++; if (T.gates[i0].state === 2) missed++;
    }
  }
  return missed / n;
}

test('practice: she holds the line for her first moment after GO, so a late thumb still makes the first gate', () => {
  assert.deepEqual(PRACTICE_START, { lead: 1.2, roll: 1 });
  const T = practiceRun({ mode: 'course', course: 14 }, 20);
  assert.equal(T.lead, 1.2);
  steer(T, T.x);
  assert.equal(T.lead, 0, 'the thumb moving takes over at once');
  assert.equal(firstMisses(0.8), 0);
  assert.equal(firstMisses(1.1), 0);
  setPracticeStart(PRACTICE_START_V1);
  try { assert.ok(firstMisses(0.8) > 0.25, 'as through 0.21.0, a thumb 0.8 s late missed it often'); } finally { setPracticeStart({ lead: 1.2, roll: 1 }); }
});

test('practice: the hold is only a moment, so not steering never skis the course for you', () => {
  const T = practiceRun({ mode: 'course', course: 3 }, 6), i0 = T.next;
  for (let i = 0; i < 60 * 10 && !T.ended; i++) step(T, 1 / 60);
  assert.equal(T.lead, 0);
  assert.ok(T.gates.slice(i0 + 1).some(g => g.state === 2), 'hands off, she misses later gates');
});
