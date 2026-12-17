// TIDY (2026-12-17): the start and finish cards' dials and the plain words. Today's ways stay the
// default until Jack picks; every dial has a value for today and for Claude's read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIDY, TIDY_V1, TIDY_READ, WORDS, say, setTidy } from '../js/games/slalomtidy.js';

test('every dial has today’s value and a read, and Jack picked every read', () => {
  assert.deepEqual(Object.keys(TIDY_READ).sort(), Object.keys(TIDY_V1).sort());
  assert.deepEqual(TIDY, TIDY_READ);
});

test('words: plain by default, today’s when asked, and every line has both', () => {
  for (const [k, w] of Object.entries(WORDS)) assert.equal(w.length, 2, k);
  assert.equal(say('paused'), 'Tap GO when you’re ready.');
  setTidy({ say: 'today' });
  assert.equal(say('paused'), 'The skier is waiting.');
  assert.equal(say('away', '0.50'), '0.50 s faster');
  setTidy({ say: 'plain' });
  assert.equal(say('away', '0.50'), '0.50 s away');
  assert.equal(say('practiceMade', 17, 17), 'You made all 17 gates!');
  assert.equal(say('firstTitle'), 'First run done!');
  setTidy({ say: 'today' });
  assert.equal(say('firstTitle'), null);
  setTidy({ nonsense: 1 });
  assert.ok(!('nonsense' in TIDY));
});
