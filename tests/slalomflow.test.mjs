// Slalom with no cards (FLOW, Jack, 2026-12-18): race day, cues and slow motion, his picks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { FLOW, FLOW_V1, FLOW_HUD, cueOf, readSecs } from '../js/games/slalomflow.js';

test('flow: Jack\'s picks are the default', () => {
  assert.deepEqual({ ...FLOW }, { ...FLOW_HUD });
  assert.equal(FLOW.start, 'hud'); assert.equal(FLOW.finish, 'hud');
  assert.equal(FLOW.look, 'race'); assert.equal(FLOW.after, 'none'); assert.equal(FLOW.coach, true); assert.equal(FLOW.chrome, 'full'); assert.equal(FLOW_V1.chrome, 'bars');
  assert.equal(FLOW.teach, 'slow'); assert.equal(FLOW.slowTo, 0.1);
  assert.equal(FLOW.details, 'score');   // a simple score screen (Jack, 2026-12-19, 2b 3c)
  assert.equal(FLOW.title, 'snow');   // the name on the snow as the app opens (1a)
  assert.equal(FLOW_V1.start, 'card');   // the game as it was stays one switch away
});

test('flow: tricky parts get a short sign, plain gates none', () => {
  assert.equal(cueOf('On the ice your skis slide wide after each turn. Start each turn early and steer back against the slide.'), 'Ice: start each turn early');
  assert.equal(cueOf('Pass the next flag on its left, the side its flag points to. Stay close to it.'), 'One flag: pass on the side its flag points to');
  assert.equal(cueOf('The next two gates line up. Go through the middle and keep your speed.'), null);
  assert.equal(cueOf('Two gates close together. Go through the first already heading for the second.'), null);
});

test('flow: every course\'s first words ahead are worded, and cues stay short', () => {
  for (let n = 1; n <= M.lastCourse(); n++) {
    const S = M.newCourse(n), w = M.aheadWords(S);
    assert.equal(typeof w, 'string');
    const c = cueOf(w);
    if (c) assert.ok(c.split(/\s+/).length <= 8, c);
  }
  assert.ok(readSecs('Ice: start each turn early') > 2 && readSecs('Ice: start each turn early') < 4);
});
