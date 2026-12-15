// Plays the same: every set course, a week of Today's course and the open hill, skied by four
// made-up players, must come out exactly as recorded in tests/golden/runs.json (times, gates,
// falls, touches, medals, the path taken and the course's layout). A cleanup changes none of
// them. A change meant to alter play records them again with `node tools/golden/record.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allRuns } from '../tools/golden/runs.mjs';

const want = JSON.parse(readFileSync(new URL('./golden/runs.json', import.meta.url), 'utf8'));
const got = allRuns();

test('the same runs exist', () => {
  assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort());
});

test('every run plays exactly as recorded', () => {
  const diff = Object.keys(want).filter(k => JSON.stringify(got[k]) !== JSON.stringify(want[k]));
  const say = diff.slice(0, 12).map(k => `${k}\n   was ${JSON.stringify(want[k]).slice(0, 220)}\n   now ${JSON.stringify(got[k]).slice(0, 220)}`).join('\n');
  assert.equal(diff.length, 0, `${diff.length} runs changed:\n${say}`);
});
