// Crisp, Slalom's own Score (Jack's picks, 2026-12-13), and Slalom's own sounds without a Score.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ScorePlayer } from '../js/core/score.js';
import { ENDINGS } from '../js/scores/endings.js';
import { SCORES } from '../js/scores/index.js';
import { SOUNDS, way, restFor } from '../js/core/sound.js';
import { SUGGESTED } from '../js/scores/suggested.js';
import { FITS } from '../js/scores/fits.js';

const S = SCORES.crisp;
const midi = f => Math.round(69 + 12 * Math.log2(f / 440));
// a run, as the app hears it: the band's own walk scheduled a little ahead every quarter second
function ski() {
  const book = { clock: 0, notes: [], now: () => book.clock, start: n => book.notes.push(n), release: (n, at) => { n.released = Math.min(n.released ?? Infinity, at); }, cancel: n => { n.cancelled = book.clock; } };
  const player = new ScorePlayer(S, book, { endings: ENDINGS });
  const pass = gap => { const end = book.clock + gap; while (book.clock + 0.25 < end) { book.clock += 0.25; player.ambient(book.clock + 0.9); } book.clock = end; player.ambient(book.clock + 0.9); };
  const say = (gap, name, o = {}) => { pass(gap); const from = book.notes.length; player.event(...way(name, o)); return book.notes.slice(from); };
  return { book, player, pass, say };
}

test('Crisp is Slalom\'s own and suggested there; Alpine is hidden in Slalom; Slalom rests after ten seconds', () => {
  assert.equal(S.game, 'slalom');
  assert.equal(SUGGESTED.slalom, 'crisp');
  assert.equal(FITS.slalom.keep[0], 'crisp');
  assert.ok(FITS.slalom.hidden.includes('alpine') && !FITS.slalom.keep.includes('alpine'));
  assert.equal(restFor('slalom'), 10);
});

test('a gate is one xylophone note on its side: left below the middle of the chord, right above', () => {
  const { say, player } = ski();
  say(0.4, 'deal');
  const L = player.chord.ladder, mid = Math.floor(L.length / 2);
  const left = say(1, 'gate', { side: -1, streak: 1 }).filter(n => n.part === 'tap');
  const right = say(0.6, 'gate', { side: 1, streak: 2 }).filter(n => n.part === 'tap');
  assert.equal(left.length, 1); assert.equal(right.length, 1);
  assert.equal(midi(left[0].f), player.chord.ladder[mid - 1] ?? L[mid - 1]);
  assert.ok(midi(right[0].f) > midi(left[0].f), 'the right gate is higher');
  // every fifth gate in a row adds a bell
  const fifth = say(0.6, 'gate', { side: 1, streak: 5 });
  assert.ok(fifth.some(n => n.part === 'bells'));
  assert.ok(!right.some(n => n.part === 'bells'));
});

test('the faster the run, the more of the band plays', () => {
  const count = f => { const { say, pass, player, book } = ski(); say(0.4, 'deal'); player.flow(f); pass(1); const from = book.notes.length; for (let i = 0; i < 16; i++) { player.flow(f); pass(0.5); } return book.notes.slice(from).filter(n => ['pulse', 'sleigh', 'lead'].includes(n.part)).length; };
  const slow = count(0.1), cruise = count(0.5), fast = count(0.95);
  assert.ok(slow < cruise && cruise < fast, `${slow} < ${cruise} < ${fast}`);
  const { say, pass, player, book } = ski(); say(0.4, 'deal'); player.flow(0.1); pass(4);
  assert.ok(!book.notes.some(n => n.part === 'sleigh' && n.t > 1.5), 'no sleigh bells when slow');
});

test('a miss is one soft low note; a fall is two falling notes and the pulse sits out; the last gate is a landmark', () => {
  const { say, pass, player, book } = ski();
  say(0.4, 'deal'); player.flow(0.9); pass(2);
  const miss = say(0.3, 'gatemiss');
  assert.equal(miss.length, 1); assert.ok(miss[0].vel <= 0.12);
  const fall = say(0.3, 'spill');
  assert.equal(fall.length, 2); assert.ok(fall[1].f < fall[0].f);
  const at = book.clock; player.flow(0.9); pass(2);
  assert.ok(!book.notes.some(n => n.part === 'pulse' && !n.gone && n.t > at - 0.2 && n.t < at + 2.0), 'the pulse sits out while you get up');
  const last = say(0.3, 'gate', { last: true });
  assert.ok(last.filter(n => n.part === 'run').length >= 5 && last.some(n => n.part === 'sleigh'));
});

test('without a Score, the single instrument plays the same ideas', () => {
  const l = SOUNDS.gate({ side: -1, streak: 1 }), r = SOUNDS.gate({ side: 1, streak: 2 });
  assert.equal(l.length, 1); assert.ok(l[0][1] < r[0][1] && l[0][4] < 0 && r[0][4] > 0);
  assert.equal(SOUNDS.gate({ side: 1, streak: 5 }).length, 2, 'every fifth in a row reaches higher');
  assert.equal(SOUNDS.gatemiss().length, 1);
  const f = SOUNDS.spill(); assert.ok(f.length === 2 && f[1][1] < f[0][1]);
  assert.ok(SOUNDS.brush({ side: -1 })[0][2] < 0.2 && SOUNDS.brush({ side: -1 })[0][1] <= 2, 'a flag is a soft low knock');
});
