// Seasons: a new season puts this one on the shelf and starts every course fresh, with nothing
// deleted that the shelf needs and the settings untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEASON, SEASON_READ, setSeason, summary, startSeason, past, current, lifetime, lastGhost, question, seasonName, seasonDates, everPlayed, preview } from '../js/games/slalomseason.js';
import { courseKey } from '../js/games/slalomscore.js';
import { lastCourse } from '../js/games/slalomhill.js';

function storage(entries = {}) {
  const m = new Map(Object.entries(entries));
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, keys: () => [...m.keys()].sort(), m };
}
const J = v => JSON.stringify(v);
// bronze or better on all six Green courses and two Blue: Blue is open, Black isn't
function played() {
  const e = {};
  [3, 3, 2, 4, 1, 2, 3, 1].forEach((m, i) => { e['slalom:stats:' + courseKey(i + 1)] = J({ played: 4, won: 2, bestTime: 30 + i, medal: m, allGates: true }); });
  e['slalom:stats:slalom-open'] = J({ played: 3, bestScore: 412, goalLevel: 2 });
  e['slalom:stats:slalom-daily'] = J({ day: 20261218, v: 1, days: 12, medals: 5, bestTime: 40 });
  e['slalom:slalom:ghost:c1lq'] = J({ time: 30, x: [0, 1], y: [0, 1] });
  e['slalom:slalom:ghost:daily'] = J({ time: 40, x: [0], y: [0] });
  e['slalom:save:slalom'] = J({ y: 3 });
  e['slalom:opt:slalom:course'] = '8';
  e['slalom:opt:slalom:openFrom'] = '230';
  e['slalom:opt:slalom:speed'] = '0.8';
  e['slalom:opt:musicset'] = J('jetset');
  return storage(e);
}
const reset = () => setSeason({ ...SEASON_READ });

test('the summary counts this season', () => {
  reset();
  const s = summary(played(), new Date(2026, 11, 18));
  assert.equal(s.n, 1);
  assert.deepEqual(s.medals, [0, 2, 2, 3, 1]);
  assert.equal(s.times, 8);
  assert.equal(s.open, 412);
  assert.equal(s.days, 12);
  assert.equal(s.to, '2026-12-18');
  assert.deepEqual(s.courses[4], [33, 4, 4]);
});

test('a new season shelves this one, starts every course fresh and keeps settings (my read)', () => {
  reset();
  const st = played();
  const n = startSeason(st, new Date(2026, 11, 18));
  assert.equal(n, 2);
  assert.deepEqual(current(st), { n: 2, from: '2026-12-18' });
  assert.equal(past(st).length, 1);
  assert.equal(past(st)[0].times, 8);
  const ks = st.keys();
  assert.ok(!ks.some(k => k.startsWith('slalom:stats:slalom-c')), 'course records gone');
  assert.ok(!ks.includes('slalom:stats:slalom-open') && !ks.includes('slalom:opt:slalom:openFrom'), 'Open hill starts again');
  assert.deepEqual(JSON.parse(st.getItem('slalom:stats:slalom-daily')), { days: 12, medals: 5 }, 'Days skied carries on, today is fresh');
  assert.ok(!ks.includes('slalom:save:slalom') && !ks.includes('slalom:opt:slalom:course'));
  assert.equal(st.getItem('slalom:opt:slalom:speed'), '0.8');
  assert.equal(st.getItem('slalom:opt:musicset'), J('jetset'));
  // last season's ghost is kept to race; the day's course ghost just goes
  assert.ok(lastGhost(st, 'slalom:ghost:c1lq'));
  assert.ok(!ks.includes('slalom:slalom:ghost:c1lq') && !ks.includes('slalom:slalom:ghost:daily') && !ks.includes('slalom:season:ghost:daily'));
  assert.equal(st.getItem('slalom:season:runs'), null, 'runs lock again');
  assert.ok(everPlayed(st, 3) && !everPlayed(st, 20));
});

test('the other dials: runs stay open, Open hill and Days skied carry on, fresh ghosts', () => {
  setSeason({ runs: 'open', open: 'career', daily: 'season', ghost: 'fresh' });
  const st = played();
  startSeason(st);
  assert.deepEqual(JSON.parse(st.getItem('slalom:season:runs')), [1]);
  assert.ok(st.getItem('slalom:stats:slalom-open') && st.getItem('slalom:opt:slalom:openFrom'));
  assert.equal(st.getItem('slalom:stats:slalom-daily'), null);
  assert.ok(!st.keys().some(k => k.includes('ghost')));
  reset();
});

test('seasons stack, and the lifetime line adds them up', () => {
  reset();
  const st = played();
  startSeason(st, new Date(2026, 11, 18));
  st.setItem('slalom:stats:' + courseKey(1), J({ played: 1, won: 1, bestTime: 29, medal: 4 }));
  startSeason(st, new Date(2027, 1, 3));
  assert.equal(current(st).n, 3);
  assert.deepEqual(past(st).map(s => s.n), [1, 2]);
  const L = lifetime(st);
  assert.equal(L.seasons, 3);
  assert.equal(L.medals, 9);
  assert.equal(L.diamonds, 2);
  assert.equal(L.open, 412);
});

test('names, dates and the question', () => {
  reset();
  const s = { n: 2, from: '2026-12-18', to: '2027-02-03' };
  assert.equal(seasonName(s), 'Season 2');
  assert.equal(seasonName(s, 'winter'), 'Winter 2026–27');
  assert.equal(seasonName(s, 'both'), 'Season 2 · Winter 2026–27');
  assert.equal(seasonDates(s), 'Dec 18, 2026 – Feb 3, 2027');
  assert.equal(seasonDates({ n: 1, from: null }, true), 'Your first season');
  const st = played();
  assert.deepEqual(preview(st).shut, ['Blue']);
  const [title, text, go] = question(st);
  assert.equal(title, 'Start Season 2?');
  assert.equal(go, 'Start Season 2');
  assert.equal(text, 'Season 1 goes on your shelf with its 8 medals and 8 best times. Every course starts fresh. Blue locks again until you earn it. On each course you race last season’s you until you beat it. Your settings stay.');
  assert.ok(lastCourse() >= 24);
});
