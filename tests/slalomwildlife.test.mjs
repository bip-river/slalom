// Life-like wildlife (Jack, 2026-12-18): legs from above that look right, moose, elk and caribou
// with paces, ways and behaviors of their own, the fox an encounter and the rarest of all, every
// other animal rarer than it was, no ravens, fewer little plants.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import * as CO from '../js/games/slalomcompany.js';
import * as WL from '../js/games/slalomwildlife.js';
import { BIRDS, BEAST_LOOK } from '../js/games/slalombeast.js';

const keep = (o, f) => { const was = structuredClone(o); try { return f(); } finally { Object.assign(o, was); } };

test('wildlife: life-like is the default, as Jack asked; off is as through 0.29.0', () => {
  assert.deepEqual(WL.WILDLIFE, WL.WILDLIFE_READ);
  assert.equal(WL.WILDLIFE_V1.on, false);
  assert.equal(BEAST_LOOK.legs, 'under');
  assert.ok(!BIRDS.raven, 'no ravens');
  assert.ok(!M.FREE_RIDE.animals.includes('raven'), 'no ravens in a Free ride');
});

test('wildlife: the fox is the rarest of all, in both a Scored and a Free ride, and the rest rarer than they were', () => {
  const R = WL.RARE, V1 = WL.RARE_V1;
  for (const k of ['birds', 'moose', 'elk', 'hare', 'caribou', 'owl']) {
    assert.ok(R.fox > R[k] && R.foxFree > R[k], 'the fox rarer than ' + k);
    assert.ok(R[k] >= V1[k], k + ' no more often than before');
  }
  assert.ok(R.foxFree > V1.foxFree * 5, 'the Free ride fox far rarer');
  // the Scored ride's dials: a visit on average every gap x 1.5 gates (chance 1), about 50 a minute
  const V = M.VISITS, min = g => g * 1.5 / WL.GATES_A_MINUTE;
  const moose = min(V.moose.gap) / (1 - V.moose.herd), elk = min(V.moose.gap) / V.moose.herd;
  assert.ok(Math.abs(moose - R.moose) < 1 && Math.abs(elk - R.elk) < 1, `moose ${moose.toFixed(1)} elk ${elk.toFixed(1)}`);
  assert.ok(min(V.fox.gap) > Math.max(min(V.birds.gap), moose, elk), 'the Scored fox the rarest');
});

test('wildlife: on its own clock each kind of the Free ride company comes about as often as RARE says; the fox least', () => {
  const S = { mode: 'open', free: true, x: 50, y: 0, vx: 0, speed: 40, obs: [], time: 0, down: 0, gates: [] };
  const count = {}, dt = 0.25;
  CO.companyStep(S, dt);
  const W = CO.companyOf(S);
  for (let t = 0; t < 6 * 3600; t += dt) {
    S.y += 40 * dt; S.time += dt;
    W.view = { top: S.y - 25, bottom: S.y + 75 };
    for (const e of CO.companyStep(S, dt)) { const k = e.kind || e.tick; count[k] = (count[k] || 0) + 1; }
  }
  const hours = 6;
  for (const k of ['hare', 'caribou', 'owl']) {
    const want = hours * 60 / WL.RARE[k];
    assert.ok(count[k] > want * 0.5 && count[k] < want * 1.6, `${k}: ${count[k]} in ${hours} h (about ${want.toFixed(0)})`);
  }
  const fox = count.fox || 0;
  assert.ok(fox > 0 && fox < hours * 60 / WL.RARE.foxFree * 1.8, 'the fox: ' + fox);
  for (const k of ['hare', 'caribou', 'owl']) assert.ok(fox < count[k], 'the fox comes less than ' + k);
});

// a herd set out by hand (as slalomvisits.js places one), t seconds on
const herdIt = (seed, elk = false, calf = false) => ({ kind: 'moose', dir: seed % 2 ? 1 : -1, walk: 7 * (elk ? 1.25 : 1), n: elk ? 4 : calf ? 2 : 1, sp: elk ? 8 * 1.55 : 5.5, elk, calf, seed, T: 8, dur: 60, track: 1 });

test('wildlife: a moose or elk herd walks its own way: paces that change, stops, turns, never the same twice, the same every time', () => {
  let stops = 0, trots = 0, grazes = 0, turns = 0, paces = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const it = herdIt(seed, seed % 3 === 0), again = herdIt(seed, seed % 3 === 0);
    const v = [], h = [];
    for (let t = 0; t < 30; t += 0.5) {
      const p = WL.memberAt(it, 0, t), q = WL.memberAt(again, 0, t);
      assert.deepEqual(p, q, 'the same way every time');
      v.push(p.v); h.push(p.h);
      if (p.act === WL.ACT.look || p.act === WL.ACT.graze || p.act === WL.ACT.browse) stops++;
      if (p.act === WL.ACT.trot) trots++;
      if (p.act === WL.ACT.graze) grazes++;
    }
    const moving = v.filter(x => x > 1);
    if (Math.max(...moving) - Math.min(...moving) > it.walk * 0.25) paces++;
    if (Math.max(...h) - Math.min(...h) > 0.25) turns++;
  }
  assert.ok(stops > 20, 'they stop: ' + stops);
  assert.ok(trots > 5, 'they trot now and then: ' + trots);
  assert.ok(grazes > 5, 'elk graze: ' + grazes);
  assert.ok(paces >= 16, 'their pace changes: ' + paces + ' of 24');
  assert.ok(turns >= 16, 'their way turns: ' + turns + ' of 24');
});

test('wildlife: no one of a herd walks into another (a calf at its mother\'s flank, elk spaced out)', () => {
  for (let seed = 1; seed <= 16; seed++) for (const [elk, calf] of [[true, false], [false, true]]) {
    const it = herdIt(seed, elk, calf);
    for (let t = 0; t < 40; t += 0.25) {
      const ps = Array.from({ length: it.n }, (_, m) => WL.memberAt(it, m, t));
      for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) {
        // side by side, or one behind the other (along the way the first faces)
        const dx = ps[b].x - ps[a].x, dy = ps[b].y - ps[a].y, c = Math.cos(ps[a].h), s = Math.sin(ps[a].h);
        const along = Math.abs(dx * c + dy * s), across = Math.abs(-dx * s + dy * c);
        assert.ok(across >= 3.2 || along >= (calf ? 6.5 : 9), `seed ${seed} ${elk ? 'elk' : 'calf'} at ${t}: ${along.toFixed(2)} along, ${across.toFixed(2)} across`);
      }
    }
  }
});

test('wildlife: on the Open hill a herd comes on its own way and the hint line still skis clean past it; off, it walks the old straight line', () => keep(M.WILD, () => keep(M.VISITS, () => {
  M.setWild({ on: false });
  for (const herd of [0, 1]) for (const seed of [3, 5, 8]) {
    M.setVisits({ force: 'moose' }); M.VISITS.moose.herd = herd;
    const S = M.newRun('open', 0, seed, { from: 60 }), slips = [];
    let came = null;
    for (let i = 0; i < 60 * 40; i++) {
      M.steer(S, M.follow(S));
      for (const e of M.step(S, 1 / 60)) if (e.fall || (e.gate && !e.made)) slips.push(e.fall ? e.fall.kind : 'miss');
      came = came || (S.visits?.items || []).find(it => it.kind === 'moose');
    }
    assert.ok(came && came.track, 'a herd on its own way');
    assert.deepEqual(slips, [], `herd ${herd} seed ${seed}`);
  }
  WL.setWildlife(WL.WILDLIFE_V1);
  try {
    M.setVisits({ force: 'moose' });
    const S = M.newRun('open', 0, 5, { from: 60 });
    let came = null;
    for (let i = 0; i < 60 * 30 && !came; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); came = (S.visits?.items || []).find(it => it.kind === 'moose'); }
    assert.ok(came && !came.track && came.x0 != null, 'the old straight line');
  } finally { WL.setWildlife(WL.WILDLIFE_READ); }
})));
