// A Free ride with the Zen sketch's pieces in it (Jack, 2026-12-17): the day starts at the phone's
// time, little things lie off her line, an arctic fox comes now and then, a hare, caribou and an
// owl now and then, none of them ever over or under her; and the Open hill's northern lights are
// rarer, of four kinds, and never all night. (2026-12-18: no ravens, fewer little things, the fox
// the rarest, every part of it clear of her: slalomwildlife.test.mjs has the rest.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import * as CO from '../js/games/slalomcompany.js';
import { auroraOf, SKY } from '../js/games/slalomwild.js';

const keep = (o, f) => { const was = structuredClone(o); try { return f(); } finally { Object.assign(o, was); } };
const at = (h, m = 0) => new Date(2026, 11, 18, h, m);

// a canvas that draws nothing (enough to run the drawing through)
const nothing = () => { const f = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : f), apply: () => f, construct: () => f, set: () => true }); return f; };
globalThis.Path2D = globalThis.Path2D || function () { return nothing(); };

test('free ride: Jack\'s picks are the defaults', () => {
  const F = M.FREE_RIDE;
  assert.equal(F.on, true);
  assert.equal(F.decor, 'sparse');   // (Jack, 2026-12-18: "too much little plant life")
  assert.deepEqual(F.kinds, ['berries', 'grass', 'frost', 'rosehips', 'ripples', 'tracks']);
  assert.equal(F.clear, 9);
  assert.equal(F.fox, 'visits');
  assert.equal(F.company, 'some');
  assert.deepEqual(F.animals, ['hare', 'caribou', 'owl']);   // (Jack, 2026-12-18: "get rid of the ravens")
  assert.ok(F.moon > 0 && F.clock);
  assert.deepEqual(F.ticks, ['animals', 'fox']);
  assert.equal(M.FREE_RIDE_V1.on, false);
});

test('free ride: the day follows the phone\'s clock', () => {
  const D = M.OPEN_DAY;
  assert.equal(M.clockGate(at(7)), 0);
  assert.equal(M.clockGate(at(8, 30)), D.glow);
  assert.equal(M.clockGate(at(16)), D.glow + D.day);
  assert.equal(M.clockGate(at(18)), D.glow + D.day + D.dusk);
  assert.equal(M.clockGate(at(5, 30)), D.glow + D.day + D.dusk + D.night);
  const noon = M.clockGate(at(12)), eleven = M.clockGate(at(23)), six = M.clockGate(at(6, 30));
  assert.ok(noon > D.glow && noon < D.glow + D.day, 'noon is day');
  assert.ok(eleven > D.glow + D.day + D.dusk && eleven < D.glow + D.day + D.dusk + D.night, '11 pm is night');
  assert.ok(six > D.glow + D.day + D.dusk + D.night && six < 250, 'half past six is the last dark before dawn');
});

test('free ride: a ride at noon starts in daylight, one at 11 pm in the dark; a Scored ride starts at first light as before', () => {
  const noon = M.newRun('open', 0, 3, { free: true, now: at(12).getTime() });
  assert.equal(noon.dark || 0, 0);
  const late = M.newRun('open', 0, 3, { free: true, now: at(23).getTime() });
  assert.ok(late.dark > 0.5, 'dark at 11 pm: ' + late.dark);
  const scored = M.newRun('open', 0, 3, { now: at(23).getTime() });
  assert.ok(!scored.dayAt && !(scored.dark > 0), 'a Scored ride keeps its own day');
  keep(M.FREE_RIDE, () => {
    M.setFreeRide({ on: false });
    const off = M.newRun('open', 0, 3, { free: true, now: at(23).getTime() });
    assert.ok(!off.dayAt, 'as through 0.24.0 with Free ride\'s pieces off');
  });
});

test('free ride: the company comes, the fox comes (brought), and no part of any of them is ever over or under her', () => {
  const g = nothing();
  let chase = 0, near = Infinity;
  const ticks = new Set(), kinds = new Set(), modes = new Set();
  for (const seed of [1, 2, 5]) {
    const S = M.newRun('open', 0, seed, { free: true, from: 40, now: at(12).getTime() });
    assert.ok(CO.companyOn(S));
    S.started = true;
    for (let i = 0; i < 60 * 150 && !S.ended; i++) {
      M.steer(S, M.follow(S) + 18 * Math.sin(S.time * 0.9 + seed));
      M.step(S, 1 / 60);
      const u = 8, top = S.y - 25, bottom = S.y + 75, sx = x => x * u, sy = y => (y - top) * u;
      CO.drawGround(g, S, sx, sy, u, top, bottom, false);
      // (brought now and then: the fox about once in half an hour by itself, the rest every ten minutes or so)
      if (i % (60 * 25) === 60) CO.bring(S, 'fox');
      if (i % (60 * 20) === 300) CO.bring(S, ['caribou', 'hare', 'owl'][(i / (60 * 20) | 0) % 3]);
      for (const e of CO.companyStep(S, 1 / 60)) { ticks.add(e.tick); if (e.kind) kinds.add(e.kind); }
      if (i % 30 === 0) { for (const t of CO.things(S, sx, sy, u, top, bottom)) t.visit.draw(g); CO.drawAir(g, S, sx, sy, u, top, bottom); CO.drawMoon(g, S, sx, sy, u, top, bottom); }
      const W = CO.companyOf(S);
      for (const a of [W.fox, ...W.list]) {
        if (!a || a.bird || a.dive) continue;
        near = Math.min(near, CO.bodyGap(a, S).gap);
      }
      if (W.fox) { modes.add(W.fox.mode); if (W.fox.mode === 'chase') chase++; }
      // the game's own fox stays away while the company's runs with her
      assert.ok(!(S.visits?.items || []).some(v => v.kind === 'fox'), 'no game fox in a Free ride');
    }
  }
  assert.ok(chase > 60 * 10, 'the fox ran with her a while: ' + chase);
  assert.ok(modes.has('spot') && modes.has('chase'), 'the fox about its business, then with her: ' + [...modes]);
  assert.ok(ticks.has('fox') && ticks.has('animals'), 'ticks: ' + [...ticks]);
  assert.ok(kinds.size >= 2, 'company: ' + [...kinds]);
  assert.ok(near >= CO.COMPANY.room - 1e-6, 'nearest any part of any body came to her skis: ' + near.toFixed(2));
});

test('free ride: no company in a Scored ride, or with the pieces off', () => {
  const S = M.newRun('open', 0, 1, {});
  assert.equal(CO.companyOn(S), false);
  keep(M.FREE_RIDE, () => { M.setFreeRide({ on: false }); assert.equal(CO.companyOn(M.newRun('open', 0, 1, { free: true })), false); });
});

test('free ride: little things lie well off her line, and out of any snow that matters', () => {
  const S = M.newRun('open', 0, 7, { free: true, from: 40 });
  for (let i = 0; i < 60 * 40; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
  const g = nothing(), u = 8, top = S.y - 25, bottom = S.y + 75;
  CO.drawGround(g, S, x => x * u, y => (y - top) * u, u, top, bottom, false);
  const shown = CO.companyOf(S).shown;
  assert.ok(shown.length > 3, 'some little things: ' + shown.length);
  const c = q => (q.kind === 'single' ? q.pole : q.x);
  for (const it of shown) {
    for (const p of S.patches || []) assert.ok(!M.inPatch(p, it.x, it.y), it.kind + ' in a patch');
    if (it.kind === 'ripples' || it.kind === 'tracks') continue;
    for (let i = 0; i + 1 < S.gates.length; i++) {
      const a = S.gates[i], b = S.gates[i + 1];
      if (it.y < a.y - 3 || it.y > b.y + 3) continue;
      const t = Math.max(0, Math.min(1, (it.y - a.y) / Math.max(1, b.y - a.y)));
      assert.ok(Math.abs(it.x - (c(a) + (c(b) - c(a)) * t)) >= M.FREE_RIDE.clear, it.kind + ' on her line');
    }
  }
});

test('northern lights: about one night in four, four kinds, never the whole night', () => {
  let nights = 0, lit = 0;
  const kinds = new Set();
  for (let seed = 1; seed <= 60; seed++) for (let night = 0; night < 6; night++) {
    const S = { seed };
    nights++;
    let on = 0, any = null;
    for (let p = 0; p < 250; p++) { const D = auroraOf(S, night * 250 + p); if (D) { on++; any = D; assert.ok(D.k >= 0 && D.k <= 1.4); } }
    if (any) { lit++; kinds.add(any.kind); assert.ok(on < 90, 'not all night: ' + on + ' gates'); }
  }
  const share = lit / nights;
  assert.ok(share > 0.17 && share < 0.33, 'nights with lights: ' + share.toFixed(2));
  assert.deepEqual([...kinds].sort(), Object.keys(SKY.kinds).sort());
});

test('northern lights: as through 0.24.0 with SKY_V1', async () => {
  const W = await import('../js/games/slalomwild.js');
  keep(W.SKY, () => {
    W.setSky(W.SKY_V1);
    let lit = 0;
    for (let seed = 1; seed <= 40; seed++) if (auroraOf({ seed }, 180)) lit++;
    assert.ok(lit / 40 > 0.4, 'more often, as before: ' + lit);
  });
});
