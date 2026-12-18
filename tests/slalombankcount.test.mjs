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
  assert.deepEqual(M.BANK_COUNT_READ, { tick: 'banks', until: 'won', card: true, practice: true, which: 'all', cue: ['bar', 'spray'] });
});

test('bank count: in the run, banks only, as marks under the strip and spray, no badge (Jack, 9:12 AM)', () => {
  assert.ok(!M.BANK_COUNT.cue.includes('badge'));
  for (const [sig, k] of [['fork3', 'fork'], ['rollers', 'crest'], ['kickers', 'zone'], ['bridge', 'bridge'], ['pond', 'pond']]) assert.equal(M.ticksOn(M.newCourse(sigN(sig)), k), false, sig);
  // the strip: a dot for each bank, filled as ridden, hollow once passed without it
  const S = M.newCourse(GULLY);
  assert.deepEqual(M.stripOf(S).banks.map(b => b[1]), Array(22).fill(0));
  ski(S, inside);
  const marks = M.stripOf(S).banks.map(b => b[1]);
  assert.equal(marks.filter(k => k === 1).length, S.tally.berms.length);
  assert.equal(marks.filter(k => k === 2).length, 22 - S.tally.berms.length);
  assert.ok(marks.includes(2));
  // none on a course whose challenge isn't banks, nor once it's won
  assert.equal(M.stripOf(M.newCourse(19)).banks, undefined);
  const W = M.newCourse(GULLY); W.chalWon = true; assert.equal(M.stripOf(W).banks, undefined);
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
  M.setBankCount(M.BANK_COUNT_READ);
  // once the course's challenge is won, its ticks stop (until 'won'), and Practice offers no more of it
  const W = M.newCourse(GULLY); W.chalWon = true; assert.equal(M.ticksBanks(W), false);
  M.setBankCount({ until: 'always' }); assert.equal(M.ticksBanks(W), true);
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
  assert.equal(slipLabel(0, 0, { touch: 2 }), 'Touched 2 flags');
  assert.equal(slipLabel(0, 1, { fork: 1, touch: 1 }), 'Missed a narrow way, touched a flag and fell');
  assert.equal(slipLabel(2, 0, { zone: 1 }), 'Missed 2 gates and a zone');
  assert.equal(slipLabel(0, 0, { deep: 3 }), 'Went into deep snow 3 times');
});

// Every challenge (Jack's card, 2026-12-18 5:13 AM MT: "Every-X and don't-do-Y").
const wob = S => M.follow(S) + 7 * Math.sin(S.time * 2.3);     // a skier who weaves off the line
const run = (n, aim) => { const S = M.newCourse(n), ticks = {}; for (const e of ski(S, aim)) if (e.tick) ticks[e.tick] = (ticks[e.tick] || 0) + 1; return { S, ticks }; };
const sigN = sig => { for (let n = 1; n <= 40; n++) { try { if (M.newCourse(n).sig === sig) return n; } catch { /* none */ } } return null; };

test('count: each "every one of" challenge ticks what it counts, and only its own (with tick every)', () => {
  M.setBankCount(M.BANK_COUNT_EVERY);
  for (const [sig, k] of [['fork3', 'fork'], ['rollers', 'crest'], ['kickers', 'zone'], ['bridge', 'bridge'], ['pond', 'pond']]) {
    const n = sigN(sig), { S, ticks } = run(n, M.follow), c = M.challengeOf(S);
    const [got, of] = c.every.count(S, S.tally);
    assert.ok(of > 0 && got === of, `${sig}: the hint line gets all ${of} (${got})`);
    assert.equal(ticks[k], of, `${sig}: a tick for each`);
    assert.equal(M.ticksOn(S, k), true); assert.equal(M.ticksOn(S, 'bank'), false);
  }
});

test('count: a run that misses some says how many, and offers them in Practice', () => {
  const S = run(sigN('kickers'), wob).S, [got, of] = M.challengeOf(S).every.count(S, S.tally);
  assert.ok(got < of);
  assert.equal(M.nextGoal(S, { medal: 4 }, true), `Next: land in every zone. You landed in ${got} of ${of}.`);
  const slips = M.challengeSlips(S);
  assert.equal(slips.length, of - got);
  assert.ok(slips.every(q => q.k === 'zone'));
  assert.equal(pickWords(S, []), 'Practice the zones you missed');
  S.chalWon = true; assert.deepEqual(M.challengeSlips(S), []);
});

test('count: the "don\'t do" challenges say how many on the card and where, with no ticks', () => {
  const S = run(sigN('lift'), wob).S;
  assert.ok(S.tally.touch > 0);
  assert.match(M.nextGoal(S, { medal: 4 }, true), new RegExp(`^Next: touch no flag\\. You touched ${S.tally.touch} flags?\\.$`));
  assert.equal(M.challengeSlips(S).length, S.tally.touch);
  assert.ok(slipSpots(S, []).every(q => /^Touched (a flag|\d+ flags)$/.test(q.label)));
  assert.equal(M.ticksOn(S, 'touch'), false);
  // nothing said once the challenge is met
  const H = run(sigN('lift'), M.follow).S;
  assert.equal(M.challengeSlips(H).length, 0);
  M.setBankCount({ which: 'banks' });
  assert.equal(M.nextGoal(S, { medal: 4 }, true), 'Next: touch no flag.');
  assert.deepEqual(M.challengeSlips(S), []);
});

test('count: every challenge that counts has a sentence and its places', () => {
  for (const [sig, c] of Object.entries(M.CHALLENGES)) {
    const part = c.every || c.limits;
    if (!part) { assert.ok(['single', 'wall'].includes(sig), sig + ' says nothing more (gates and falls show already)'); continue; }
    assert.equal(typeof part.said, 'function', sig); assert.equal(typeof part.slips, 'function', sig);
  }
});

test('count: play is unchanged (the ok of every challenge as before)', () => {
  const S = run(sigN('ridge'), wob).S, T = S.tally;
  assert.equal(M.CHALLENGES.ridge.ok(S, T), T.edge <= 3 && !S.falls);
  assert.equal(M.CHALLENGES.pond.ok(S, T), !S.missed && !T.sink);
});
