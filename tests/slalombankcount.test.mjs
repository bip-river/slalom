// The bank count (Jack, 2026-12-18: on The Gully, "it may not be possible for a human player to meet
// the challenge of skiing every bank"). It is possible; what was missing was seeing it. His pick:
// a tick as each bank counts, "You rode 21 of 22." on the finish card, missed banks in Practice.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import { slipLabel, slipSpots, pickWords } from '../js/games/slalompractice.js';

const GULLY = 13, CORNICE = 18;
afterEach(() => { M.setBankCount(M.BANK_COUNT_READ); M.BANK.ride = 6; });
const ski = (S, aim = M.follow) => { const ev = []; for (let i = 0; i < 60 * 150 && !S.ended; i++) { M.steer(S, aim(S)); ev.push(...M.step(S, 1 / 60)); } return ev; };
// a player who cuts inside every bank, never onto its wall
const inside = S => { const r = M.BANK.ride; M.BANK.ride = -3; const a = M.follow(S); M.BANK.ride = r; return a; };

test('bank count: Jack\'s pick is the default (2026-12-18)', () => {
  assert.deepEqual(M.BANK_COUNT, M.BANK_COUNT_READ);
  assert.deepEqual(M.BANK_COUNT_READ, { tick: 'banks', card: true, practice: true });
});

test('bank count: each bank says so once, as it counts', () => {
  const S = M.newCourse(GULLY), ev = ski(S).filter(e => e.bank);
  const banks = S.patches.filter(p => p.kind === 'berm');
  assert.equal(banks.length, 22);
  assert.equal(ev.length, 22);
  assert.deepEqual(ev.map(e => e.n), banks.map((_, i) => i + 1));
  assert.equal(new Set(ev.map(e => e.bank.y)).size, 22);
});

test('bank count: ticks only where banks are the challenge (or an Open hill goal)', () => {
  assert.equal(M.ticksBanks(M.newCourse(GULLY)), true);
  assert.equal(M.ticksBanks(M.newCourse(CORNICE)), true);
  assert.equal(M.ticksBanks(M.newCourse(19)), false);       // Super-G has banks, but its challenge is zones
  const O = M.newRun('open', 0, 7); assert.equal(M.ticksBanks(O), false); O.goalBanks = true; assert.equal(M.ticksBanks(O), true);
  M.setBankCount(M.BANK_COUNT_V1); assert.equal(M.ticksBanks(M.newCourse(GULLY)), false);
});

test('bank count: the finish card says how many', () => {
  const S = M.newCourse(GULLY); M.BANK.ride = -3; ski(S, inside);
  const n = S.tally.berms.length;
  assert.ok(n > 0 && n < 22, `rode ${n}`);
  assert.equal(M.nextGoal(S, { medal: 4 }, true), `Next: ride every bank. You rode ${n} of 22.`);
  M.setBankCount({ card: false });
  assert.equal(M.nextGoal(S, { medal: 4 }, true), 'Next: ride every bank.');
  // once the challenge is won, nothing more is said of it
  M.setBankCount({ card: true });
  assert.equal(M.nextGoal(S, { medal: 4, challenge: true }, true), M.say('allDone'));
});

test('bank count: missed banks are spots to practice', () => {
  const clean = M.newCourse(GULLY); ski(clean);
  assert.deepEqual(M.missedBanks(clean), []);
  assert.equal(pickWords(clean, []), null);
  const S = M.newCourse(GULLY); M.BANK.ride = -3; ski(S, inside);
  const missed = M.missedBanks(S);
  assert.equal(missed.length, 22 - S.tally.berms.length);
  assert.equal(pickWords(S, []), 'Practice the banks you missed');
  const spots = slipSpots(S, []);
  assert.ok(spots.length >= 1 && spots.length <= 5);
  assert.equal(spots.reduce((a, q) => a + q.b, 0), missed.length);
  assert.ok(spots.every(q => q.why === 'bank' && /^Missed (a bank|\d+ banks)$/.test(q.label)));
  M.setBankCount({ practice: false });
  assert.deepEqual(M.missedBanks(S), []);
  assert.deepEqual(slipSpots(S, []), []);
});

test('bank count: slip words', () => {
  assert.equal(slipLabel(1, 0), 'Missed a gate');
  assert.equal(slipLabel(1, 1), 'Missed a gate and fell');
  assert.equal(slipLabel(0, 0, 1), 'Missed a bank');
  assert.equal(slipLabel(0, 0, 3), 'Missed 3 banks');
  assert.equal(slipLabel(1, 0, 2), 'Missed a gate and 2 banks');
  assert.equal(slipLabel(0, 2, 1), 'Missed a bank and fell twice');
});
