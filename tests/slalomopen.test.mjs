// The Open hill (Jack, 2026-12-15): it climbs to Double black and holds there; a hidden setter
// skis the hill ahead on the hint line and lays out again any stretch it can't ski clean; the day
// passes from first light to night; squalls and the courses' own ideas come in as you go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';

const ski = (S, sec, out = {}) => {
  for (let i = 0; i < 60 * sec && !S.ended; i++) {
    M.steer(S, M.follow(S));
    for (const e of M.step(S, 1 / 60)) if (e.pole) out.touched = (out.touched || 0) + 1;
    if (S.gen.st) (out.sigs || (out.sigs = new Set())).add(S.gen.st.sig);
  }
  return S;
};

test('open hill: climbs past Double black to gate 350, then holds (Jack, Dec 15: too easy past 230)', () => {
  const S = M.newRun('open', 0, 1);
  const at = n => M.gradeOf(S, n);
  assert.equal(at(90).t, 1);
  assert.ok(at(160).t > 1.1 && at(160).t < 1.25, 'Double black starts at gate 160: ' + at(160).t);
  assert.ok(at(230).t > at(160).t && at(230).t < at(300).t && at(300).t < M.OPEN_CLIMB.top, 'still climbing at 230 and 300: ' + at(230).t);
  assert.ok(Math.abs(at(350).t - M.OPEN_CLIMB.top) < 1e-9 && at(500).t === at(350).t && at(500).speed === at(350).speed, 'holds');
  assert.ok(at(350).width < at(230).width && at(350).speed > at(230).speed && at(230).speed > at(90).speed + 10);
  const F = M.newRun('open', 0, 1); F.free = true;
  assert.equal(M.gradeOf(F, 400).speed, M.gradeOf(F, M.FREE.cap).speed, 'Free ride settles at an easy pace');
});

test('open hill: a run started deeper down goes at that pace from the start', () => {
  const S = M.newRun('open', 0, 11, { from: 160 });
  let top = 0;
  for (let i = 0; i < 60 * 12; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); top = Math.max(top, S.speed); }
  assert.ok(top > 70 && top > M.gradeOf(S, 90).speed, 'top speed ' + top);
});

test('open hill: the day goes round, dawn, day, dusk, night and dawn again', () => {
  const l = M.lightOpen;
  assert.ok(l(0).dawn > 0.9 && l(0).dark === 0, 'first light');
  assert.ok(l(60).dawn === 0 && l(60).dark === 0, 'day');
  assert.ok(l(125).dark > 0 && l(125).dark < 0.5, 'dusk');
  assert.equal(l(200).dark, 1, 'night');
  assert.ok(l(235).dark > 0 && l(235).dark < 0.6, 'the night thins before dawn');
  assert.ok(l(250).dawn === 1 && l(250).dark === 0 && l(300).dawn === 0 && l(300).dark === 0, 'and round again: first light, then day');
  const parts = Array.from({ length: 250 }, (_, n) => l(n)), count = f => parts.filter(f).length;
  assert.ok(count(x => !x.dawn && !x.dark) > count(x => x.dark === 1), 'more day than night');
  const S = ski(M.newRun('open', 0, 5, { from: 160 }), 5);
  assert.equal(S.light, 'cycle'); assert.ok(S.dark > 0.5);
});

test('open hill: the hint line skis it clean, and the courses\' ideas come as stretches', () => {
  // (but for the grizzly: her den is on the hint line on purpose, and the hint line never looks back)
  const was = M.WILD.on; M.setWild({ on: false });
  const sigs = new Set();
  for (const [seed, from, sec] of [[3, 0, 150], [21, 90, 120], [144, 160, 120]]) {
    const out = {};
    const S = ski(M.newRun('open', 0, seed, from ? { from } : null), sec, out);
    assert.ok(!S.missed && !S.falls && !out.touched, `${seed} from ${from}: ${S.missed} missed, ${S.falls} falls, ${out.touched || 0} touched by gate ${M.openScore(S)}`);
    for (const s of out.sigs || []) sigs.add(s);
  }
  M.setWild({ on: was });
  assert.ok(sigs.size >= 6, [...sigs].join(' '));
  for (const s of sigs) assert.ok(M.STRETCHES[s], s);
});

test('open hill: a saved run (with its setter) carries on exactly', () => {
  const a = ski(M.newRun('open', 0, 4242, { from: 90 }), 30);
  const b = JSON.parse(JSON.stringify(a));
  ski(a, 20); ski(b, 20);
  assert.deepEqual(b, a);
});

test('open hill: switched off, it is as through 0.10.0', () => {
  const was = { ...M.LOOK };
  M.setLook({ on: false });
  try { const S = M.newRun('open', 0, 7); assert.ok(!S.look); ski(S, 5); assert.ok(!S.look); }
  finally { M.setLook(was); }
});

// ---------- the wild Open hill (Jack, 2026-12-15 1:10 PM MT) ----------

test('open hill: a lift has a station at each end, and the hint line skis past both', () => {
  M.setStretch({ from: 14, force: 'lift' });
  try {
    for (const [seed, from] of [[3, 0], [13, 160], [55, 300]]) {
      const S = M.newRun('open', 0, seed, { from }), seen = new Map();
      const was = M.WILD.on; M.setWild({ on: false });
      for (let i = 0; i < 60 * 100; i++) {
        M.steer(S, M.follow(S));
        for (const e of M.step(S, 1 / 60)) assert.ok(!e.fall && !e.stumble && !(e.gate && !e.made), `${seed} from ${from}: ${JSON.stringify(e).slice(0, 80)}`);
        for (const l of S.lifts) if (l.bottom != null) seen.set(l.n, l);
      }
      M.setWild({ on: was });
      assert.ok(seen.size >= 2, 'lifts ' + seen.size);
      for (const l of seen.values()) {
        assert.ok(l.top < l.bottom && M.LIFT_KINDS.includes(l.look.kind) && [-1, 1].includes(l.look.up) && [-1, 1].includes(l.work), JSON.stringify(l));
      }
    }
  } finally { M.setStretch({ force: null }); }
});

test('open hill: a den lies on the hint line; she wakes, chases and goes', () => {
  M.setWild({ from: 0, force: true });
  try {
    const S = M.newRun('open', 0, 5, { from: 160 }), seen = [];
    for (let i = 0; i < 60 * 40; i++) { M.steer(S, M.follow(S)); for (const e of M.step(S, 1 / 60)) { if (e.den) seen.push('den'); if (e.bear) seen.push(e.bear); } }
    assert.ok(seen.includes('den') && seen.includes('run') && seen.includes('lunge') && (seen.includes('leave') || seen.includes('knock')), seen.join(' '));
    assert.ok(S.falls >= 1, 'the hint line never looks back: she catches it ' + seen.join(' '));
    // the setter's skier (and a copy skiing ahead) never meets her
    const T = M.newRun('open', 0, 5, { from: 160 }); T.planner = true;
    for (let i = 0; i < 60 * 20; i++) { M.steer(T, M.follow(T)); M.step(T, 1 / 60); }
    assert.ok(!T.bear && !(T.dens || []).length);
  } finally { M.setWild({ from: 60, force: false }); }
});

test('open hill: a skier who carves away as she lunges can shake her', () => {
  M.setWild({ from: 20, gap: 25, chance: 1 });
  try {
    let lunges = 0, knocks = 0;
    for (const seed of [3, 5, 13, 21, 34, 55]) {
      const S = M.newRun('open', 0, seed, { from: 160 }); S.free = true;
      let dir = 1;
      for (let i = 0; i < 60 * 90; i++) {
        const B = S.bear;
        let x = M.follow(S);
        if (B && (B.phase === 'lunge' || (B.phase === 'run' && Math.hypot(S.x - B.x, S.y - B.y) < 13))) { if (B.phase === 'run') dir = S.x < B.x ? -1 : 1; x = S.x + dir * 30; }
        M.steer(S, x);
        for (const e of M.step(S, 1 / 60)) { if (e.bear === 'lunge') lunges++; if (e.bear === 'knock') knocks++; }
      }
    }
    assert.ok(lunges > 5 && knocks < lunges, `${knocks} of ${lunges} lunges caught her`);
  } finally { M.setWild({ from: 60, gap: 50, chance: 0.55 }); }
});

test('open hill: a run saved mid-chase carries on exactly', () => {
  M.setWild({ from: 0, force: true });
  try {
    const a = M.newRun('open', 0, 5, { from: 160 });
    let i = 0;
    for (; i < 60 * 40 && !(a.bear && a.bear.phase === 'run'); i++) { M.steer(a, M.follow(a)); M.step(a, 1 / 60); }
    assert.ok(a.bear, 'she is after you');
    const b = JSON.parse(JSON.stringify(a));
    for (let k = 0; k < 60 * 6; k++) for (const S of [a, b]) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
    assert.equal(JSON.stringify([a.x, a.y, a.falls, a.bear]), JSON.stringify([b.x, b.y, b.falls, b.bear]));
  } finally { M.setWild({ from: 60, force: false }); }
});

test('open hill: a whiteout comes down for a few gates', () => {
  M.setFog({ force: true, from: 0 });
  try {
    const S = M.newRun('open', 0, 7);
    let thick = 0;
    for (let i = 0; i < 60 * 20; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); thick = Math.max(thick, M.fogAt(S, S.y)); }
    assert.ok(thick > 0.9 * M.FOG.thick, 'thick ' + thick);
  } finally { M.setFog({ force: false, from: 90 }); }
});
