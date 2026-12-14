// Slalom's trail map (element 25; Jack, 2026-12-14, "a for all"): the courses as signs on a
// paper mountain, the lists a tap away, "Next course" in the menu. Checked here without a page:
// where the signs go, what each says, and which course comes next.
import { test } from 'node:test';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
import assert from 'node:assert/strict';
const M = await import('../js/games/slalom.js');
import { spot, TRAILS, VW, VH, LODGE, BOWL } from '../js/games/slalommap.js';
import { stats } from '../js/core/store.js';

const win = (n, medal = 1, extra = {}) => stats.put(M.courseKey(n), { ...stats.get(M.courseKey(n)), played: 1, won: 1, bestTime: 61.2, medal, allGates: true, noFalls: true, ...extra });

test('map: Jack\'s picks are the default (all my read, then runs under cloud); the old lists stay as MAP_V1', () => {
  assert.deepEqual(M.MAP, { ...M.MAP_READ, locked: 'cloud', tidy: true });
  assert.equal(M.MAP.on, true);
  assert.equal(M.MAP.first, 'map');
  assert.equal(M.MAP_V1.on, false);
});

test('map: every course has a sign, on its own run, with Today\'s and the Open hill', () => {
  const signs = M.mapSigns();
  const courses = signs.filter(s => typeof s.run === 'number').map(s => s.id).sort((a, b) => a - b);
  const all = M.allRuns().flatMap((_, r) => M.coursesOf(r)).sort((a, b) => a - b);
  assert.deepEqual(courses, all);
  assert.ok(signs.some(s => s.run === 'daily') && signs.some(s => s.run === 'open'));
  for (const s of signs) if (typeof s.run === 'number') assert.equal(s.name, M.courseName(s.id));
});

test('map: signs sit on the mountain, apart enough to tap close in', () => {
  const signs = M.mapSigns();
  const ps = signs.map(s => (s.run === 'daily' ? LODGE : s.run === 'open' ? BOWL : spot(s.run, s.k, s.n)));
  for (const p of ps) assert.ok(p.x > 20 && p.x < VW - 20 && p.y > 60 && p.y < VH - 20, JSON.stringify(p));
  // close in, a 390 px phone shows the map 780 px wide: 44 px is about 23 map units
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y);
    assert.ok(d >= 23, `${signs[i].name} and ${signs[j].name} are ${d.toFixed(1)} apart`);
  }
});

// Jack (2026-12-14): "the runs appear to go straight up an unrealistically steep mountain. Green
// should be on gentle slopes." Each run's pitch (drop over the ground it covers) follows its
// difficulty, and the runs stack up the mountain: Green at the foot, Double black off the summit.
test('map: the terrain tells the difficulty', () => {
  const pitch = r => { const t = TRAILS[r]; let len = 0; for (let i = 1; i < t.length; i++) len += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return (t[t.length - 1][1] - t[0][1]) / len; };
  assert.ok(pitch(0) < 0.45, `Green wanders across the hill (${pitch(0).toFixed(2)})`);
  assert.ok(pitch(0) < pitch(1) && pitch(1) < pitch(3), [0, 1, 2, 3].map(r => pitch(r).toFixed(2)).join(' '));
  assert.ok(pitch(0) < pitch(2) && pitch(2) < pitch(3) + 0.05);
  const top = r => TRAILS[r][0][1], foot = r => TRAILS[r][TRAILS[r].length - 1][1];
  assert.ok(top(3) < top(1) && top(3) < top(2) && top(1) < top(0) && top(2) < top(0), 'Double black starts highest, Green lowest');
  assert.ok(foot(0) > foot(1) && foot(0) > foot(2) && foot(0) > foot(3), 'Green runs out to the lodge');
  assert.ok(Math.abs(foot(0) - LODGE.y) < 60);
  for (const t of TRAILS) for (let i = 1; i < t.length; i++) assert.ok(t[i][1] > t[i - 1][1], 'a run only goes downhill');
});

test('map: a sign shows its medal, best and goals once finished; a closed run says why', () => {
  win(1, 4, { challenge: true });
  const s = M.mapSigns({ mode: 'course', course: 1 }).find(q => q.id === 1);
  assert.equal(s.medal, 4);
  const met = M.goalsMet(stats.get(M.courseKey(1)));
  assert.deepEqual(s.goals, [met.filter(Boolean).length, met.length]);
  assert.ok(s.goals[0] >= 3);
  assert.ok(s.best && s.here);
  const black = M.mapSigns().find(q => q.id === 13);
  assert.equal(black.open, M.runOpen(2));
  if (!black.open) assert.match(black.why, /^Bronze on (every|\d+ more) Blue course/);
  const fresh = M.mapSigns().find(q => q.id === 2);
  assert.equal(fresh.goals, null);
});

test('map: next course follows the run, goes on past the summit, waits for a closed run', () => {
  assert.equal(M.nextCourse(1), 2);
  if (!M.runOpen(1)) assert.equal(M.nextCourse(6), null);
  for (let n = 1; n <= 6; n++) win(n);
  assert.ok(M.runOpen(1));
  assert.equal(M.nextCourse(6), 7);
  const bc = M.coursesOf(M.RUNS.length), sp = M.coursesOf(M.RUNS.length + 1);
  // Jack (2026-12-14): Next after The Summit goes on to Backcountry, then Spring, then the map
  for (let n = 7; n <= 12; n++) win(n);
  assert.equal(M.nextCourse(24), bc[0]);
  assert.equal(M.nextCourse(bc[bc.length - 1]), sp[0]);
  assert.equal(M.nextCourse(sp[sp.length - 1]), null);
  M.UNLOCK.chain = false;
  try { assert.equal(M.nextCourse(24), null); } finally { M.UNLOCK.chain = true; }
});

// Jack (2026-12-14): "require player to obtain at least bronze on every course in a run before
// the next run will unlock". Finishing without a medal no longer opens it; the lock says how many
// bronzes are left.
test('map: a run opens with bronze on every course of the run before', () => {
  const get = m => n => (n <= 6 ? { won: 1, played: 1, medal: m[n] || 0 } : {});
  const none = () => ({});
  const all = { 1: 1, 2: 2, 3: 3, 4: 1, 5: 1, 6: 4 };
  assert.ok(M.runOpen(1, get(all), none));
  assert.ok(!M.runOpen(1, get({ ...all, 4: 0 }), none), 'finished without a medal');
  assert.equal(M.lockWhy(1, get({ ...all, 4: 0, 5: 0 }), none), 'Bronze on 2 more Green courses to open');
  assert.equal(M.lockWhy(1, get({ ...all, 4: 0 }), none), 'Bronze on 1 more Green course to open');
  assert.equal(M.lockWhy(1, none, none), 'Bronze on every Green course to open');
  assert.ok(M.runOpen(1, n => (n === 7 ? { played: 1 } : {}), none), 'a run already skied stays open');
  M.UNLOCK.need = 0;
  try { assert.ok(M.runOpen(1, get({}), none)); assert.equal(M.lockWhy(1, none, none), 'Finish Green to open'); } finally { M.UNLOCK.need = 1; }
});

// Jack (2026-12-14): labels collided, then the map looked rushed. Close in (the map twice the
// phone's width), every flag must sit beside its plate without touching another plate, flag or
// the chip on a clouded run, on phones from 320 to 520 px wide, at 13 and 14 px names.
// Widths are estimated a little wide (Jost semibold, 0.58 em a letter).
test('map: close in, no flag touches another sign or flag, on any phone width', async () => {
  const { place, flagSize, ZOOM, VW: W0, VH: H0, spot: at, LODGE: lo, SUMMIT: su } = await import('../js/games/slalommap.js');
  assert.equal(ZOOM, 2);
  const check = signs => {
    for (const fs of [13, 14]) for (const w of [320, 360, 375, 390, 430, 520]) {
      const W = w * ZOOM, H = W * H0 / W0;
      const items = signs.map(s => {
        const p = s.run === 'daily' ? lo : s.run === 'open' ? su : at(s.run, s.k, s.n);
        return { x: p.x / W0 * W, y: p.y / H0 * H, ...(s.open ? flagSize(s.name, fs) : { w: 0, h: 0 }) };
      });
      const { overlaps, hits } = place(items, W, H);
      assert.equal(overlaps, 0, `${overlaps} flags collide on a ${w} px phone, names ${fs} px: ${hits.map(i => signs[i].name).join(', ')}`);
    }
  };
  for (let n = 1; n <= M.lastCourse(); n++) win(n, 1 + n % 4, { bestTime: 94.5 });
  check(M.mapSigns());
  check(M.mapSigns().map(s => ({ ...s, open: typeof s.run !== 'number' || s.run < 1 })));
});

// The whole mountain: each run's name sits clear of every plate and of the other names, inside
// the page, from a small phone's fitted map (about 270 px) to the widest (520 px).
test('map: on the whole mountain, no run name covers a sign or another name', async () => {
  const { placeRuns, runChipSize, VW: W0, VH: H0, spot: at, LODGE: lo, SUMMIT: su } = await import('../js/games/slalommap.js');
  const signs = M.mapSigns(), names = M.allRuns().map(r => String(r.name || r).replace(/ run$/, ''));
  const plates = signs.map(s => { const p = s.run === 'daily' ? lo : s.run === 'open' ? su : at(s.run, s.k, s.n); return { x: p.x, y: p.y, r: 7 }; });
  for (const W of [270, 300, 320, 355, 390, 430, 520]) {
    const k = W / W0, H = W * H0 / W0, spots = placeRuns(names, W, plates, 40), boxes = [];
    names.forEach((name, r) => {
      const { w, h } = runChipSize(name), q = spots[r];
      assert.ok(q, name);
      const b = [q.x * k - w / 2, q.y * k - h / 2, q.x * k + w / 2, q.y * k + h / 2];
      assert.ok(b[0] >= 0 && b[2] <= W && b[1] >= 40 && b[3] <= H, `${name} is inside a ${W} px map`);
      for (const p of plates) assert.ok(!(b[0] < p.x * k + p.r && b[2] > p.x * k - p.r && b[1] < p.y * k + p.r && b[3] > p.y * k - p.r), `${name} covers a sign at ${W} px`);
      for (const c of boxes) assert.ok(!(b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]), `${name} covers another name at ${W} px`);
      boxes.push(b);
    });
  }
});

test('map: the art draws every open run, and none under cloud', async () => {
  const { artSvg } = await import('../js/games/slalommap.js');
  const all = artSvg(), fresh = artSvg([true, false, false, false, false, false]);
  for (const c of ['#2f8a4a', '#2459a8', '#a5542c', '#3d9a9c']) assert.ok(all.includes(`stroke="${c}"`), c);
  assert.ok(fresh.includes('stroke="#2f8a4a"') && !fresh.includes('stroke="#2459a8"') && !fresh.includes('stroke="#3d9a9c"'));
  // a clouded run lies under strips of mist; an open mountain has none
  assert.ok(fresh.includes('class="sm-mist"') && !all.includes('class="sm-mist"'));
  // the lifts, the village and a landmark for the courses are part of the picture
  for (const part of ['sm-lift', 'sm-village', 'sm-marks']) assert.ok(all.includes(`class="${part}"`), part);
});

// Jack (2026-12-14): the pinch must zoom gradually, not jump between two sizes. Part of the way
// in, the names that fit show and the rest wait: the ones shown never touch each other or a sign.
test('map: part of the way in, the names shown never touch', async () => {
  const { place, flagSize, VW: W0, VH: H0, spot: at, LODGE: lo, SUMMIT: su, PLATE } = await import('../js/games/slalommap.js');
  const signs = M.mapSigns();
  for (const W of [420, 480, 560, 640]) {
    const H = W * H0 / W0;
    const items = signs.map(s => { const p = s.run === 'daily' ? lo : s.run === 'open' ? su : at(s.run, s.k, s.n); return { x: p.x / W0 * W, y: p.y / H0 * H, ...flagSize(s.name, 13) }; });
    const { at: pos, hits } = place(items, W, H);
    const shown = items.map((q, i) => ({ ...q, i })).filter(q => !hits.includes(q.i)).map(q => ({ x0: q.x + pos[q.i].dx, y0: q.y + pos[q.i].dy, x1: q.x + pos[q.i].dx + q.w, y1: q.y + pos[q.i].dy + q.h, i: q.i }));
    for (const a of shown) {
      for (const b of shown) if (a.i < b.i) assert.ok(!(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0), `${signs[a.i].name} touches ${signs[b.i].name} at ${W} px`);
      for (const q of items) assert.ok(q === items[a.i] || !(a.x0 < q.x + PLATE && a.x1 > q.x - PLATE && a.y0 < q.y + PLATE && a.y1 > q.y - PLATE), `${signs[a.i].name} covers a sign at ${W} px`);
    }
    assert.ok(shown.length >= signs.length / 2, `${shown.length} of ${signs.length} names at ${W} px`);
  }
});
