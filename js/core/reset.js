// Erasing what Slalom keeps on this phone (Jack, 2026-12-18): a clean slate for a new season,
// or for someone else to play. Two choices:
//   progress    every time, medal, goal and pace ghost, the Open hill best, Today's course days
//               and the run part way down. Runs lock again, since they open by medals. Settings stay.
//   everything  progress, and every setting back to how it started (music, sounds, speed,
//               hint line, falling snow, vibration), as on a fresh install.
// Kept either way, since they're about the phone and not the player: which version the saves
// are at, the music already downloaded, and how sharp this phone draws the slope.
//
// These functions take the storage as an argument (localStorage in the app), so the tests can
// run them in Node. Settings shows the tally; main.js asks the last question and erases.

const NS = 'slalom:';

const DEVICE = new Set(['saves', 'open', 'audio:pack', 'opt:slalom:sharp', 'dev:haptics']);

// What counts as progress: the records, the ghosts, the run part way down, and two choices
// that only mean something with progress behind them (the last course skied, which can be
// in a run that locks again, and where the Open hill starts, which needs a best that far).
export const isProgress = k => k.startsWith('stats:') || k.startsWith('slalom:ghost:') ||
  k === 'save:slalom' || k === 'opt:slalom:course' || k === 'opt:slalom:openFrom';

const kept = storage => {
  const keys = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(NS)) keys.push(k.slice(NS.length));
    }
  } catch { /* private browsing or a locked store: nothing kept */ }
  return keys.sort();
};

// The keys (without the slalom: prefix) that a choice erases.
export function erasable(storage, what) {
  return kept(storage).filter(k => !DEVICE.has(k) && (what === 'everything' || isProgress(k)));
}

// Erases a choice. Returns the keys erased.
export function erase(storage, what) {
  const gone = erasable(storage, what);
  for (const k of gone) { try { storage.removeItem(NS + k); } catch { /* already gone */ } }
  return gone;
}

const read = (storage, k) => { try { const v = JSON.parse(storage.getItem(NS + k)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };

// What's saved, counted, for the page and the question.
// courses: the stats keys of the courses as laid now (an older layout's record isn't shown
// anywhere, so it isn't counted, though it's erased with the rest).
// goalsOf(s): a course's goals as [true/false, ...]. shut(): the runs open now that would
// lock again, by name.
export function tally(storage, { courses = [], goalsOf = () => [], shut = () => [] } = {}) {
  const runs = courses.map(k => read(storage, 'stats:' + k));
  const byMedal = [0, 0, 0, 0, 0];
  for (const s of runs) { const m = Number(s.medal) || 0; if (m > 0 && m < 5) byMedal[m]++; }
  const open = read(storage, 'stats:slalom-open'), daily = read(storage, 'stats:slalom-daily');
  const keys = kept(storage);
  return {
    medals: byMedal.slice(1).reduce((a, b) => a + b, 0),
    byMedal,
    times: runs.filter(s => s.bestTime != null).length,
    goals: runs.reduce((n, s) => n + goalsOf(s).filter(Boolean).length, 0),
    goalsOf: runs.reduce((n, s) => n + goalsOf(s).length, 0),
    openBest: Number(open.bestScore) || 0,
    days: Number(daily.days) || 0,
    ghosts: keys.filter(k => k.startsWith('slalom:ghost:')).length,
    run: keys.includes('save:slalom'),
    shut: shut(),
    progress: erasable(storage, 'progress').length,
    settings: erasable(storage, 'everything').length - erasable(storage, 'progress').length,
  };
}

const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;
const list = parts => (parts.length <= 1 ? parts.join('') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]);

// The question, naming what goes: "Erase 18 medals and 32 best times?"
export function question(t, what) {
  const parts = [];
  if (t.medals) parts.push(many(t.medals, 'medal'));
  if (t.times) parts.push(many(t.times, 'best time'));
  if (!parts.length && t.openBest) parts.push(`your Open hill best of ${many(t.openBest, 'gate')}`);
  if (!parts.length && t.days) parts.push(`${many(t.days, 'day')} of Today’s course`);
  if (!parts.length && t.progress) parts.push('your progress');
  if (what === 'everything' && t.settings) parts.push('your settings');
  return parts.length ? `Erase ${list(parts)}?` : 'Nothing to erase';
}

// One line per thing that goes, as [label, value], for the page and the question.
export function losses(t, what) {
  const rows = [];
  if (t.medals) {
    const names = ['', 'bronze', 'silver', 'gold', 'Diamond'], by = [4, 3, 2, 1].filter(m => t.byMedal[m]).map(m => `${t.byMedal[m]} ${names[m]}`);
    rows.push(['Medals', `${t.medals}` + (by.length > 1 ? ` (${by.join(', ')})` : '')]);
  }
  if (t.times) rows.push(['Best times', `${t.times}`]);
  if (t.goals) rows.push(['Goals met', `${t.goals} of ${t.goalsOf}`]);
  if (t.openBest) rows.push(['Open hill best', many(t.openBest, 'gate')]);
  if (t.days) rows.push(['Today’s course', `${many(t.days, 'day')} skied`]);
  if (t.ghosts) rows.push(['Pace ghosts', `${t.ghosts}`]);
  if (t.run) rows.push(['Run part way down', 'Yes']);
  if (t.shut.length) rows.push([t.shut.length === 1 ? 'Run that locks again' : 'Runs that lock again', list(t.shut)]);
  if (what === 'everything' && t.settings) rows.push(['Settings', 'Back to how they started']);
  return rows;
}

// The rest of the question, in a few short sentences (the page above it has the full list):
// "Your 25 goals and Open hill best go too. Blue locks again. Your settings stay. You can’t undo this."
export function aftermath(t, what) {
  const also = [];                       // [words, plural]
  if (t.goals) also.push([many(t.goals, 'goal'), t.goals !== 1]);
  if (t.openBest && (t.medals || t.times)) also.push(['Open hill best', false]);
  if (t.days && (t.medals || t.times || t.openBest)) also.push(['Today’s course days', true]);
  if (t.ghosts) also.push(['pace ghosts', true]);
  if (t.run) also.push(['run part way down', false]);
  const lines = [];
  if (also.length) lines.push(`Your ${list(also.map(a => a[0]))} ${also.length > 1 || also[0][1] ? 'go' : 'goes'} too.`);
  if (t.shut.length) lines.push(`${list(t.shut)} lock${t.shut.length === 1 ? 's' : ''} again.`);
  lines.push(what === 'everything' ? 'Every setting goes back to how it started.' : 'Your settings stay.');
  lines.push('You can’t undo this.');
  return lines.join(' ');
}
