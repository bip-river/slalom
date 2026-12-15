// "Plays the same": a fixed set of runs, skied by four made-up players, boiled down to the
// numbers a player would notice (time, gates made and missed, falls, flags touched, medal)
// plus a fingerprint of the path and of the course itself. A cleanup must leave every one of
// them exactly as it was; tests/golden.test.mjs compares them with tests/golden/runs.json.
// After a change that is MEANT to change play (a new course, a retune), record them again:
//   node tools/golden/record.mjs
// and say in the pull request which runs changed and why.
import * as M from '../../js/games/slalom.js';

const DT = 1 / 60;
const LIMIT = 150 * 60;          // frames: no run here takes longer than 150 s

// FNV-1a over a list of numbers, each rounded so a change in the last float bit is not news.
function hash(nums) {
  let h = 0x811c9dc5;
  for (const v of nums) {
    const n = Number.isFinite(v) ? Math.round(v * 1000) : 0;
    const s = String(n);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h ^= 44; h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
// Every number in the course as it is laid out (gates, trees, patches, ramps, ...), in order.
function layout(S) {
  const nums = [];
  const walk = (v, key) => {
    if (typeof v === 'number') nums.push(v);
    else if (typeof v === 'boolean') nums.push(v ? 1 : 0);
    else if (typeof v === 'string') { for (let i = 0; i < v.length; i++) nums.push(v.charCodeAt(i)); }
    else if (Array.isArray(v)) { nums.push(v.length); v.forEach(x => walk(x)); }
    else if (v && typeof v === 'object') for (const k of Object.keys(v).sort()) { nums.push(k.length); walk(v[k], k); }
  };
  for (const k of ['gates', 'obs', 'patches', 'ramps', 'crests', 'chutes', 'cornices', 'ridges', 'creeks', 'walls', 'flats', 'slush', 'ponds', 'gusts', 'finish', 'feat', 't']) walk(S[k]);
  return hash(nums);
}

// The players. Each returns where the thumb is, frame by frame.
export const DRIVERS = {
  // rides the hint line exactly
  hint: () => S => M.follow(S),
  // a good human: the hint line smoothed into round turns (the guide clips use this one)
  human: S0 => { const r = M.humanRun(S0, S0.finish || 1e9); let i = 0; return S => (i < r.thumb.length ? r.thumb[i++] : M.follow(S)); },
  // a wobbly, late thumb: looks at the line only every ninth frame, and swings past it
  sloppy: () => { let f = 0, aim = M.WIDE / 2; return S => { if (f++ % 9 === 0) aim = M.follow(S) + 7 * Math.sin(S.time * 2.1); return aim; }; },
  // never steers at all: straight down the middle
  still: () => () => M.WIDE / 2,
};

export function ski(S, driver) {
  const thumb = DRIVERS[driver](S);
  const path = [], tally = {};
  let i = 0;
  for (; i < LIMIT && !S.ended; i++) {
    M.steer(S, thumb(S));
    for (const e of M.step(S, DT)) { const k = Object.keys(e).sort().join('+'); tally[k] = (tally[k] || 0) + 1; }
    if (i % 15 === 0) path.push(S.x, S.y, S.speed);
  }
  path.push(S.x, S.y, S.speed, i);
  const time = M.timed(S) ? M.total(S) : null;
  return {
    ended: !!S.ended, frames: i,
    time: S.time == null ? null : Math.round(S.time * 1000) / 1000, total: time,
    made: S.made, missed: S.missed, falls: S.falls, touched: S.touched || 0, bonus: Math.round((S.bonus || 0) * 1000) / 1000,
    jumps: S.jumps || 0, score: M.timed(S) ? null : M.openScore(S),
    medal: time == null ? null : M.medal(S, time),
    events: Object.fromEntries(Object.entries(tally).sort()),
    path: hash(path),
  };
}

// Every set course, a week of Today's course, and the open hill from three seeds and three
// starting points. Returns { name: result }.
export function allRuns({ only } = {}) {
  const out = {};
  const add = (name, make, drivers) => {
    for (const d of drivers) {
      const key = `${name} ${d}`;
      if (only && !only.test(key)) continue;
      const S = make();
      out[key] = { layout: layout(S), ...ski(S, d) };
    }
  };
  for (let n = 1; n <= M.lastCourse(); n++) {
    if (!M.courseOn(n)) continue;
    const S0 = M.newCourse(n);
    add(`course ${n}`, () => M.newCourse(n), ['hint', 'human', 'sloppy', 'still']);
    out[`course ${n} medals`] = [1, 2, 3, 4].map(m => M.medalTime(S0, m));
  }
  for (let d = 14; d <= 20; d++) {
    const day = 20261200 + d;
    add(`daily ${day}`, () => M.newDaily(day), ['hint', 'sloppy']);
  }
  for (const seed of [11, 4242, 90001]) for (const from of [0, 30, 90]) {
    const spec = from ? { from } : null;
    add(`open ${seed} from ${from}`, () => M.newRun('open', 0, seed, spec), ['hint', 'sloppy', 'still']);
  }
  return out;
}
