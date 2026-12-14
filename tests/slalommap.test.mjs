// Slalom's trail map (element 25; Jack, 2026-12-14, "a for all"): the courses as signs on a
// paper mountain, the lists a tap away, "Next course" in the menu. Checked here without a page:
// where the signs go, what each says, and which course comes next.
import { test } from 'node:test';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
import assert from 'node:assert/strict';
const M = await import('../js/games/slalom.js');
import { spot, VW, VH, LODGE, BOWL } from '../js/games/slalommap.js';
import { stats } from '../js/core/store.js';

const win = (n, medal = 1, extra = {}) => stats.put(M.courseKey(n), { ...stats.get(M.courseKey(n)), played: 1, won: 1, bestTime: 61.2, medal, allGates: true, noFalls: true, ...extra });

test('map: Jack\'s picks are the default (all my read, then runs under cloud); the old lists stay as MAP_V1', () => {
  assert.deepEqual(M.MAP, { ...M.MAP_READ, locked: 'cloud' });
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

test('map: signs sit on the mountain, apart enough to tap', () => {
  const signs = M.mapSigns();
  const ps = signs.map(s => (s.run === 'daily' ? LODGE : s.run === 'open' ? BOWL : spot(s.run, s.k, s.n)));
  for (const p of ps) assert.ok(p.x > 20 && p.x < VW - 20 && p.y > 60 && p.y < VH - 40, JSON.stringify(p));
  // 44 px on a 390 px phone is about 45 map units down the hill
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y);
    assert.ok(d >= 45, `${signs[i].name} and ${signs[j].name} are ${d.toFixed(1)} apart`);
  }
  // Green lowest, Double black highest
  const meanY = r => { const q = signs.filter(s => s.run === r).map(s => spot(r, s.k, s.n).y); return q.reduce((a, b) => a + b, 0) / q.length; };
  assert.ok(meanY(0) > meanY(1) && meanY(1) > meanY(2) && meanY(2) > meanY(3));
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
  if (!black.open) assert.equal(black.why, 'Finish Blue to open');
  const fresh = M.mapSigns().find(q => q.id === 2);
  assert.equal(fresh.goals, null);
});

test('map: next course follows the run, stops at the summit, waits for a closed run', () => {
  assert.equal(M.nextCourse(1), 2);
  assert.equal(M.nextCourse(24), null);
  if (!M.runOpen(1)) assert.equal(M.nextCourse(6), null);
  for (let n = 1; n <= 6; n++) win(n);
  assert.ok(M.runOpen(1));
  assert.equal(M.nextCourse(6), 7);
  const bc = M.coursesOf(M.RUNS.length);
  assert.equal(M.nextCourse(bc[bc.length - 1]), null);
});

// Jack (2026-12-14): labels collided, then the map looked rushed. Every flag must sit beside its
// plate without touching another plate, flag or the chip on a clouded run, on phones from 320 to
// 520 px wide, at 13 and 14 px names (shrunk a little under 375 px, as css/slalom.css does).
// Widths are estimated a little wide (Jost semibold, 0.58 em a letter).
test('map: no flag touches another sign or flag, on any phone width', async () => {
  const { place, flagSize, VW: W0, VH: H0, spot: at, LODGE: lo, SUMMIT: su } = await import('../js/games/slalommap.js');
  const check = signs => {
    for (const fs0 of [13, 14]) for (const W of [320, 360, 375, 390, 430, 520]) {
      const H = W * H0 / W0, fs = Math.min(fs0, 8 + W * 0.013);
      const items = signs.map(s => {
        const p = s.run === 'daily' ? lo : s.run === 'open' ? su : at(s.run, s.k, s.n);
        return { x: p.x / W0 * W, y: p.y / H0 * H, ...(s.open ? flagSize(s.name, fs) : { w: 0, h: 0 }) };
      });
      const { overlaps, hits } = place(items, W, H);
      assert.equal(overlaps, 0, `${overlaps} flags collide at ${W} px, names ${fs0} px: ${hits.map(i => signs[i].name).join(', ')}`);
    }
  };
  for (let n = 1; n <= M.lastCourse(); n++) win(n, 1 + n % 4, { bestTime: 94.5 });
  check(M.mapSigns());
  check(M.mapSigns().map(s => ({ ...s, open: typeof s.run !== 'number' || s.run < 1 })));
});

test('map: the art draws every open run, and none under cloud', async () => {
  const { artSvg } = await import('../js/games/slalommap.js');
  const all = artSvg(), fresh = artSvg([true, false, false, false, false, false]);
  for (const c of ['#2f8a4a', '#2459a8', '#a5542c', '#3d9a9c']) assert.ok(all.includes(`stroke="${c}"`), c);
  assert.ok(fresh.includes('stroke="#2f8a4a"') && !fresh.includes('stroke="#2459a8"') && !fresh.includes('stroke="#3d9a9c"'));
  assert.ok(fresh.includes('filter="url(#smPuff)"') && !all.includes('filter="url(#smPuff)"'));
});
