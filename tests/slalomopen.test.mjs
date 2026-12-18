// The Open hill (Jack, 2026-12-15): it climbs to Double black and holds there; a hidden setter
// skis the hill ahead on the hint line and lays out again any stretch it can't ski clean; the day
// passes from first light to night; squalls and the courses' own ideas come in as you go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/games/slalom.js';
import * as CO from '../js/games/slalomcompany.js';

// set some dials for one test, then put them back as they were
const keep = (o, f) => { const was = structuredClone(o); try { return f(); } finally { Object.assign(o, was); } };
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
  assert.ok(Math.abs(at(350).t - M.OPEN_CLIMB.top) < 1e-9 && at(500).t === at(350).t, 'the climb holds its t');
  assert.ok(at(350).width < at(230).width && at(350).speed > at(230).speed && at(230).speed > at(90).speed + 10);
  // past the climb (EXPERT, Jack Dec 15 8:08 PM MT): faster and narrower to gate 1500, the gates no further apart, then held
  const E = M.EXPERT, top = at(E.to);
  assert.ok(Math.abs(top.speed - at(350).speed - E.fast) < 1e-9 && Math.abs(top.width / at(350).width - E.wide) < 1e-9 && top.dy === at(350).dy, 'expert top: ' + JSON.stringify(top));
  assert.ok(at(900).speed > at(350).speed && at(900).speed < top.speed && at(3000).speed === top.speed, 'climbs, then holds');
  M.setExpert({ on: false });
  try { assert.ok(at(500).speed === at(350).speed, 'off: as 0.12.0'); } finally { M.setExpert({ on: true }); }
  const F = M.newRun('open', 0, 1); F.free = true;
  assert.equal(M.gradeOf(F, 400).speed, M.gradeOf(F, M.FREE.cap).speed, 'Free ride settles at an easy pace');
});

test('open hill: Free ride climbs from the top to the pace you pick and holds it (Jack, Dec 15 and 17)', () => {
  for (const [cap] of M.FREE.paces) {
    const F = M.newRun('open', 0, 3, { free: true, cap });
    // (FREE_CLIMB, Jack 2026-12-17: from the top, climbing like a Scored run to the pace picked)
    assert.ok(F.free && F.cap === cap && !F.from, 'starts at the top: ' + cap + ' from ' + F.from);
    assert.equal(M.gradeOf(F, cap + 900).speed, M.gradeOf(F, cap).speed, 'holds at ' + cap);
    const O = M.newRun('open', 0, 3);
    for (const n of [0, 20, Math.floor(cap / 2), cap]) assert.equal(M.gradeOf(F, n).speed, M.gradeOf(O, n).speed, `climbs as a Scored run does (${cap} at gate ${n})`);
  }
  M.setFreeClimb(M.FREE_CLIMB_V1);
  try {
    for (const [cap] of M.FREE.paces) { const F = M.newRun('open', 0, 3, { free: true, cap }); assert.equal(F.from || 0, cap > M.FREE.cap ? cap : 0, 'off: past Blue it starts there, as 0.15.0'); }
  } finally { M.setFreeClimb({ on: true, pick: 160, rate: 1 }); }
  assert.equal(M.FREE_CLIMB.pick, 160, 'Double black unless you pick another');
  const X = M.newRun('open', 0, 3, { free: true, cap: 1500 }), D = M.newRun('open', 0, 3, { free: true, cap: 160 });
  assert.ok(M.gradeOf(X, 2000).speed > M.gradeOf(D, 2000).speed + 15, 'Extreme is far faster than Double black');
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
  try {
  for (const [seed, from, sec] of [[3, 0, 150], [21, 90, 120], [144, 160, 120]]) {
    const out = {};
    const S = ski(M.newRun('open', 0, seed, from ? { from } : null), sec, out);
    assert.ok(!S.missed && !S.falls && !out.touched, `${seed} from ${from}: ${S.missed} missed, ${S.falls} falls, ${out.touched || 0} touched by gate ${M.openScore(S)}`);
    for (const s of out.sigs || []) sigs.add(s);
  }
  } finally { M.setWild({ on: was }); }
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

test('open hill: a den lies on the hint line; she wakes, chases and goes', () => keep(M.WILD, () => {
  M.setWild({ from: 0, force: true });
  {
    // (Jack's round 2: a little kinder. The hint line never looks back: she leaps at it every time,
    // and catches it now and then, not always)
    let caught = 0;
    for (const seed of [5, 7, 9, 11, 13]) {
      const S = M.newRun('open', 0, seed, { from: 160 }), seen = [];
      for (let i = 0; i < 60 * 45; i++) { M.steer(S, M.follow(S)); for (const e of M.step(S, 1 / 60)) { if (e.den) seen.push('den'); if (e.bear) seen.push(e.bear); } }
      assert.ok(seen.includes('den') && seen.includes('run') && seen.includes('gather') && seen.includes('lunge') && (seen.includes('leave') || seen.includes('knock')), seed + ': ' + seen.join(' '));
      if (S.falls) caught++;
    }
    assert.ok(caught >= 1 && caught <= 3, 'caught ' + caught + ' of 5');
    // the setter's skier (and a copy skiing ahead) never meets her
    const T = M.newRun('open', 0, 5, { from: 160 }); T.planner = true;
    for (let i = 0; i < 60 * 20; i++) { M.steer(T, M.follow(T)); M.step(T, 1 / 60); }
    assert.ok(!T.bear && !(T.dens || []).length);
  }
}));

test('open hill: a skier who carves away as she lunges can shake her', () => keep(M.WILD, () => {
  M.setWild({ from: 20, gap: 25, chance: 1 });
  {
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
  }
}));

test('open hill: a run saved mid-chase carries on exactly', () => keep(M.WILD, () => {
  M.setWild({ from: 0, force: true });
  {
    const a = M.newRun('open', 0, 5, { from: 160 });
    let i = 0;
    for (; i < 60 * 40 && !(a.bear && a.bear.phase === 'run'); i++) { M.steer(a, M.follow(a)); M.step(a, 1 / 60); }
    assert.ok(a.bear, 'she is after you');
    const b = JSON.parse(JSON.stringify(a));
    for (let k = 0; k < 60 * 6; k++) for (const S of [a, b]) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
    assert.equal(JSON.stringify([a.x, a.y, a.falls, a.bear]), JSON.stringify([b.x, b.y, b.falls, b.bear]));
  }
}));

test('open hill: no whiteouts (Jack, Dec 15: removed); switched back on, one comes down for a few gates', () => keep(M.FOG, () => {
  assert.equal(M.FOG.on, false);
  M.setFog({ on: true, force: true, from: 0 });
  {
    const S = M.newRun('open', 0, 7);
    let thick = 0;
    for (let i = 0; i < 60 * 20; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); thick = Math.max(thick, M.fogAt(S, S.y)); }
    assert.ok(thick > 0.9 * M.FOG.thick, 'thick ' + thick);
  }
}));

// The hill's other wild things (Jack's picks, round 2): each one, brought on soon and often, is
// placed so the hint line skis clean past it.
test('open hill: every visitor comes, and the hint line skis clean past it', () => keep(M.WILD, () => keep(M.VISITS, () => {
  M.setWild({ on: false });
  for (const [kind, from, seed] of [['birds', 60, 5], ['fox', 60, 5], ['moose', 60, 5], ['hut', 165, 5], ['stash', 60, 5], ['cat', 165, 5]]) {
    M.setVisits({ force: kind });
    const S = M.newRun('open', 0, seed, { from }), seen = new Set(), slips = [];
    for (let i = 0; i < 60 * 45; i++) {
      M.steer(S, M.follow(S));
      for (const e of M.step(S, 1 / 60)) if (e.fall || (e.gate && !e.made)) slips.push(e.fall ? e.fall.kind : 'miss');
      for (const it of (S.visits && S.visits.items) || []) seen.add(it.kind);
    }
    assert.ok(seen.has(kind), kind + ' never came');
    assert.deepEqual(slips, [], kind);
  }
  // the warming hut and the groomer only at night (Jack, round 2: the hut's lit yard is a night thing)
  for (const kind of ['hut', 'cat']) {
    M.setVisits({ force: kind });
    const S = M.newRun('open', 0, 5, { from: 40 });
    for (let i = 0; i < 60 * 30; i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
    assert.ok(!((S.visits && S.visits.items) || []).some(it => it.kind === kind), kind + ' by day');
  }
})));

test('open hill: a warming hut\'s yard gives back a chance lost, once', () => keep(M.VISITS, () => {
  for (const k of M.KINDS) M.setVisits({ [k]: { on: false } });   // (just this hut)
  const S = M.newRun('open', 0, 5, { from: 60 });
  S.missed = 1;
  const before = M.chancesLeft(S);
  const it = { kind: 'hut', x: 18, y: S.y + 2, hx: 7.5, hy: S.y - 5.5, side: -1, y0: S.y - 30, y1: S.y + 30, used: false, seed: 1 };
  S.visits = { items: [it], next: {}, want: [] };
  S.x = 18; S.y = it.y; S.started = true;
  const ev = [];
  M.visitStep(S, 1 / 60, ev, {});
  assert.equal(M.chancesLeft(S), before + 1);
  assert.ok(ev.some(e => e.visit === 'warm'));
  M.visitStep(S, 1 / 60, ev, {});
  assert.equal(M.chancesLeft(S), before + 1, 'once only');
}));

test('open hill: a powder stash\'s gold gates add to the score', () => keep(M.VISITS, () => {
  for (const k of M.KINDS) M.setVisits({ [k]: { on: false } });   // (just this stash)
  const S = M.newRun('open', 0, 5, { from: 60 });
  const was = M.openScore(S);
  const it = { kind: 'stash', x: 14, rx: 10, edge: 27, side: -1, y0: S.y - 5, y1: S.y + 60, trees: [], gates: [{ x: 14, y: S.y + 1, w: 10, got: false }], seed: 1 };
  S.visits = { items: [it], next: {}, want: [] };
  S.x = 14; S.started = true;
  const ev = [];
  S.y += 2; M.visitStep(S, 1 / 60, ev, {});
  assert.ok(ev.some(e => e.visit === 'bonus'));
  assert.equal(M.openScore(S), was + 1);
}));

test('open hill: no tree wells (Jack, Dec 17: removed); switched on, a fir\'s well still grabs your skis', () => {
  const S0 = M.newRun('open', 0, 5, { from: 200 }), f0 = S0.obs.find(o => o.kind === 'tree' && o.y > S0.y + 20 && M.wellOf(o));
  S0.x = f0.x + f0.r + 1; S0.y = f0.y;
  assert.notEqual(M.under(S0), 'well', 'off by default');
  M.setWells({ on: true });
  try {
  const S = M.newRun('open', 0, 5, { from: 200 });
  const firs = S.obs.filter(o => o.kind === 'tree' && o.y > S.y + 20), t = firs.find(M.wellOf);
  assert.ok(t);
  // (only some firs have one: Jack, round 3, "rarer still")
  const plain = firs.find(o => !M.wellOf(o));
  assert.ok(plain, 'a fir with no well');
  S.x = plain.x + plain.r + 1; S.y = plain.y;
  assert.notEqual(M.under(S), 'well');
  S.x = t.x + t.r + 1; S.y = t.y;
  assert.equal(M.under(S), 'well');
  const T = M.newRun('open', 0, 5, { from: 60 });
  const t2 = T.obs.find(o => M.wellOf(o) && o.y > T.y + 20);
  T.x = t2.x + t2.r + 1; T.y = t2.y;
  assert.notEqual(M.under(T), 'well', 'not lower down');
  } finally { M.setWells({ on: false }); }
});

test('a ramp met just up from a fall throws her at the hill\'s pace (Jack, Dec 15: RISE_JUMP); off, from a standstill', () => {
  const run = on => {
    M.setRiseJump({ on });
    const S = M.newRun('open', 0, 4242, { free: true, cap: 700, from: 700 });
    for (let i = 0; i < 60 * 120 && !(S.ramps || []).some(r => r.y > S.y + 30); i++) { M.steer(S, M.follow(S)); M.step(S, 1 / 60); }
    const r = S.ramps.find(q => q.y > S.y + 30);
    // as if just up from a fall a little above the ramp, standing still
    S.y = r.y - 8; S.x = r.x; S.tx = r.x; S.speed = 0; S.vx = 0; S.risen = true;
    while (S.gates[S.next] && S.gates[S.next].y < S.y) S.next++;
    let jumped = null;
    for (let i = 0; i < 60 * 3 && !jumped; i++) { M.steer(S, r.x); for (const e of M.step(S, 1 / 60)) if (e.jump) jumped = { speed: S.speed, air: S.air, pace: M.grade(S, (S.from || 0) + M.passed(S)).speed }; }
    M.setRiseJump({ on: true });
    return jumped;
  };
  const a = run(true), b = run(false);
  assert.ok(a && b, 'met the ramp both ways');
  assert.ok(a.speed >= a.pace - 1e-6, `on: at pace (${a.speed.toFixed(1)} vs ${a.pace.toFixed(1)})`);
  assert.ok(b.speed < 0.5 * b.pace, `off: slow (${b.speed.toFixed(1)})`);
  assert.ok(a.air > b.air * 1.5, 'on: a full flight');
});

// The fox is company, never in her way (Jack, 2026-12-17: "should not have any collision or
// unrealistic overlap with the skier"). Through 0.18.0 it overlapped her in about one frame in
// eleven while it ran with her, more when she swerved its way.
// (In a Free ride the company's arctic fox takes its place, slalomcompany.js: here it is off, so the
// game's own fox comes as it would in a Scored ride.)
test('open hill: the fox never touches or overlaps the skier, however she steers', () => keep(M.WILD, () => keep(M.VISITS, () => keep(M.FREE_RIDE, () => {
  M.setWild({ on: false });
  M.setVisits({ force: 'fox' });
  M.setFreeRide({ fox: 'none' });
  const drive = {
    hint: S => M.follow(S),
    wander: (S, t, r) => M.follow(S) + 22 * Math.sin(t * 1.7 + r) + 10 * Math.sin(t * 4.1 + r * 2),
    toward: S => { const f = (S.visits?.items || []).find(i => i.kind === 'fox'); return f ? f.x : M.follow(S); },
    zig: (S, t) => (Math.floor(t / 0.8) % 2 ? 15 : 85),
  };
  let frames = 0;
  for (const [name, d] of Object.entries(drive)) for (const seed of [1, 4]) {
    const S = M.newRun('open', 0, seed, { from: 60 }); S.free = true;
    for (let i = 0; i < 60 * 40 && !S.ended; i++) {
      M.steer(S, d(S, S.time, seed));
      M.step(S, 1 / 60);
      for (const f of (S.visits?.items || []).filter(it => it.kind === 'fox')) {
        frames++;
        // (life-like, its body nose to tail tip against her skis: slalomcompany.js)
        const gap = f.body ? CO.bodyGap(f.body, S).gap : M.foxGap(S, f), room = f.body ? CO.COMPANY.room : M.FOX_ROOM.room;
        assert.ok(gap >= room - 1e-6, `${name} seed ${seed} at ${S.time.toFixed(2)}: gap ${gap.toFixed(2)}`);
      }
    }
  }
  assert.ok(frames > 1500, 'the fox came: ' + frames);
}))));
