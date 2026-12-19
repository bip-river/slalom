// Seasons (Jack, 2026-12-18): a fresh start that keeps what you did. "Start a new season" puts
// this season on your shelf, a keepsake with its medals, best times and Open hill best, and every
// course starts fresh. Nothing is deleted, and settings always stay.
//
// The dials (SEASON) are what the picks page tunes; SEASON_READ is my read.
//   runs      'lock': runs lock again and open by medals, as the first time; 'open': every run
//             open when the season starts stays open
//   open      'season': the Open hill best and its goals start again; 'career': they carry on
//   daily     'season': Today's course days start again; 'career': Days skied carries on
//   ghost     'last': on each course, the pace ghost is last season's you until you beat it;
//             'fresh': the usual medal pace ghosts
//   look      the season card on the shelf: 'ticket' (a lift ticket), 'bib' (a race bib), 'plain'
//   where     where you start one: 'stats' (at the foot of Statistics), 'settings' (Settings >
//             Your data), 'both'
//   lifetime  a line of all-season totals over the shelf
//   name      'number' ("Season 2"), 'winter' ("Winter 2026–27"), 'both'
//   back      'keep': past seasons are keepsakes you only look at; 'switch': pick an old season
//             on the shelf and carry on there, where you left it (Jack's pick)
//
// What's kept on the phone (all under slalom:):
//   season           { n, from, ghostFrom }: the season you're in, when it began (none: season 1),
//                    and the season whose runs it races (back 'switch')
//   seasons          every other season, by number, as summaries (summary() below)
//   season:data:N    back 'switch': everything season N had when you left it, to carry on there
//                    (its courses, ghosts, Open hill), as the strings that were stored
//   season:runs      the runs that stay open this season (runs 'open')
//   season:ghost:…   back 'keep': last season's kept runs, by the same names as the course ghosts
// The functions that read or change saves take the storage (localStorage in the app), so the
// tests can run them in Node.

import { el } from '../core/util.js';
import { courseKey, goalsMet, runOpen, MEDALS, fmtRun, courseName, listOf } from './slalomscore.js';
import { lastCourse, allRuns, RUNS, runOf } from './slalomhill.js';

export const SEASON_READ = { runs: 'lock', open: 'season', daily: 'career', ghost: 'last', look: 'ticket', where: 'stats', lifetime: true, name: 'number', back: 'keep' };
// Jack's picks (round 1, 2026-12-18): my read, but you can switch back to any season
export const SEASON_PICK = { ...SEASON_READ, back: 'switch' };
export const SEASON = { ...SEASON_PICK };
export const setSeason = o => Object.assign(SEASON, o);

const NS = 'slalom:';
const read = (st, k, fb = null) => { try { const raw = st.getItem(NS + k); return raw == null ? fb : JSON.parse(raw); } catch { return fb; } };
const write = (st, k, v) => st.setItem(NS + k, JSON.stringify(v));
const keys = st => { const out = []; try { for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k && k.startsWith(NS)) out.push(k.slice(NS.length)); } } catch { /* locked */ } return out; };
const obj = v => (v && typeof v === 'object' ? v : {});
const dayIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// the courses the map shows (the side areas' extra courses past 24 only where they belong)
const shown = () => Array.from({ length: lastCourse() }, (_, i) => i + 1).filter(n => n <= 24 || runOf(n) >= RUNS.length);

export const current = st => { const c = obj(read(st, 'season')); return { n: Math.max(1, c.n | 0 || 1), from: typeof c.from === 'string' ? c.from : null, ghostFrom: c.ghostFrom | 0 || null }; };
export const past = st => { const p = read(st, 'seasons', []); return Array.isArray(p) ? p.filter(s => s && typeof s === 'object') : []; };
// the highest season number so far (a new one is the next)
export const top = st => Math.max(current(st).n, ...past(st).map(s => s.n | 0));
const dataKey = n => 'season:data:' + n;
// Whether you can go back to season n and carry on there.
export const canPlay = (st, n) => SEASON.back === 'switch' && n !== current(st).n && !!obj(read(st, dataKey(n))).data;
const gone = (st, k) => { try { st.removeItem(NS + k); } catch { /* already gone */ } };
// What belongs to a season, not to you: its courses, saved run, ghosts, kept-open runs, and (by
// the dials) its Open hill, last course and Today's course; best points go with their course. Settings never do.
const owned = (k, swap) => k.startsWith('stats:slalom-c') || k.startsWith('points:best:slalom-c') || k === 'save:slalom' || k.startsWith('season:ghost:') || k === 'season:runs'
  || (k.startsWith('slalom:ghost:') && k !== 'slalom:ghost:daily')
  || ((k === 'stats:slalom-open' || k === 'opt:slalom:openFrom' || k === 'points:best:slalom-open') && SEASON.open === 'season')
  || (k === 'opt:slalom:course' && (swap || SEASON.runs === 'lock'))
  || ((k === 'stats:slalom-daily' || k === 'slalom:ghost:daily') && swap && SEASON.daily === 'season');

// This season so far, as it goes on the shelf.
export function summary(st, now = new Date()) {
  const c = current(st), medals = [0, 0, 0, 0, 0], courses = {};
  let times = 0, goals = 0, goalsOf = 0;
  for (const n of shown()) {
    const s = obj(read(st, 'stats:' + courseKey(n)));
    const m = Math.min(4, Math.max(0, Number(s.medal) || 0));
    if (m) medals[m]++;
    if (s.bestTime != null) times++;
    const g = goalsMet(s); goals += g.filter(Boolean).length; goalsOf += g.length;
    if (s.bestTime != null || m || s.played) courses[n] = [s.bestTime ?? null, m, s.played | 0];
  }
  const o = obj(read(st, 'stats:slalom-open')), d = obj(read(st, 'stats:slalom-daily'));
  return { n: c.n, from: c.from, to: dayIso(now), medals, times, goals, goalsOf,
    open: Number(o.bestScore) || 0, openPlayed: (o.played | 0) > 0, level: o.goalLevel | 0, days: d.days | 0, courses };
}

const total = s => s.medals.slice(1).reduce((a, b) => a + b, 0);
export const medalCount = total;

// Every season together, this one too: for the line over the shelf.
export function lifetime(st) {
  const all = [...past(st), summary(st)];
  return { seasons: all.length, medals: all.reduce((n, s) => n + total(s), 0), diamonds: all.reduce((n, s) => n + (s.medals[4] || 0), 0),
    open: Math.max(0, ...all.map(s => s.open || 0)) };
}

// Whether a course has been skied in any season (the Field guide stays open across seasons).
export const everPlayed = (st, n) => past(st).some(s => s.courses && s.courses[n]);
export const everOpen = st => past(st).some(s => s.openPlayed || s.open > 0);

// The runs open now, read from this storage.
const openRuns = st => {
  const get = n => obj(read(st, 'stats:' + courseKey(n)));
  const was = n => (courseKey(n) === 'slalom-c' + n ? {} : obj(read(st, 'stats:slalom-c' + n)));
  const kept = read(st, 'season:runs', []);
  return allRuns().map((_, r) => r).filter(r => r > 0 && (runOpen(r, get, was) || (Array.isArray(kept) && kept.includes(r))));
};

// What a new season would do, in words and numbers, for the question before it starts.
export function preview(st) {
  const s = summary(st), shut = SEASON.runs === 'lock' ? openRuns(st).map(r => allRuns()[r]) : [];
  return { n: s.n, next: top(st) + 1, medals: total(s), times: s.times, shut };
}

// Puts the season you're in on the shelf: its summary, and (back 'switch') all it has, to come
// back to. Returns the summary, or null if the phone has no room to keep it (nothing changed).
function leave(st, now) {
  const c = current(st), s = summary(st, now);
  if (SEASON.back === 'switch') {
    const data = {};
    for (const k of keys(st)) if (owned(k, true)) data[k] = st.getItem(NS + k);
    try { st.setItem(NS + dataKey(c.n), JSON.stringify({ season: c, data })); } catch { return null; }
  }
  write(st, 'seasons', [...past(st).filter(p => p.n !== c.n), s].sort((a, b) => a.n - b.n));
  return s;
}

// Starts the next season: this one goes on the shelf, every course starts fresh. Settings stay.
// Returns the new season's number.
// Returns the new season's number, or null if there's no room on the phone to keep this one.
export function startSeason(st, now = new Date()) {
  const stayOpen = SEASON.runs === 'open' ? openRuns(st) : [], was = current(st).n, next = top(st) + 1, swap = SEASON.back === 'switch';
  const s = leave(st, now);
  if (!s) return null;
  const gone = k => { try { st.removeItem(NS + k); } catch { /* already gone */ } };
  for (const k of keys(st)) {
    if (k.startsWith('stats:slalom-c') || k === 'save:slalom' || k.startsWith('season:ghost:')) gone(k);
    else if (k === 'stats:slalom-open' || k === 'opt:slalom:openFrom') { if (SEASON.open === 'season') gone(k); }
    else if (k === 'opt:slalom:course') { if (SEASON.runs === 'lock') gone(k); }
  }
  if (SEASON.daily === 'season') gone('stats:slalom-daily');
  else { const d = obj(read(st, 'stats:slalom-daily')); write(st, 'stats:slalom-daily', { days: d.days | 0, medals: d.medals | 0 }); }
  // this season's kept runs become last season's ghosts (the day's course ghost just goes);
  // with switching they're already kept with the season, and are raced from there
  for (const k of keys(st)) {
    if (!k.startsWith('slalom:ghost:')) continue;
    const g = swap ? null : read(st, k);
    gone(k);
    if (SEASON.ghost === 'last' && k !== 'slalom:ghost:daily' && g && Array.isArray(g.x)) write(st, 'season:ghost:' + k.slice('slalom:ghost:'.length), g);
  }
  if (stayOpen.length) write(st, 'season:runs', stayOpen); else gone('season:runs');
  write(st, 'season', { n: next, from: dayIso(now), ...(swap && SEASON.ghost === 'last' ? { ghostFrom: was } : {}) });
  return next;
}

// Goes back to season n, just as you left it; the season you're in goes on the shelf the same
// way. Returns n, or null if it can't (no such season kept, or no room on the phone).
export function switchSeason(st, n, now = new Date()) {
  if (!canPlay(st, n)) return null;
  const snap = obj(read(st, dataKey(n)));
  if (!leave(st, now)) return null;
  gone(st, dataKey(n));
  for (const k of keys(st)) if (owned(k, true)) gone(st, k);
  for (const [k, v] of Object.entries(obj(snap.data))) if (typeof v === 'string' && owned(k, true)) { try { st.setItem(NS + k, v); } catch { /* no room: that course starts fresh */ } }
  write(st, 'seasons', past(st).filter(p => p.n !== n));
  const c = obj(snap.season);
  write(st, 'season', { n, from: typeof c.from === 'string' ? c.from : null, ...(c.ghostFrom ? { ghostFrom: c.ghostFrom } : {}) });
  return n;
}

// Last season's run on a course, to race until you beat it, or null. Its vs says whose it is:
// 'last season', or the season's name when you've gone back and the runs are from another.
export function lastGhost(st, ghostKey) {
  if (SEASON.ghost !== 'last' || !ghostKey) return null;
  const k = ghostKey.replace(/^slalom:ghost:/, ''), c = current(st);
  let g = read(st, 'season:ghost:' + k), vs = 'last season';
  if (!g && c.ghostFrom) {
    const raw = obj(obj(read(st, dataKey(c.ghostFrom))).data)['slalom:ghost:' + k];
    try { g = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { g = null; }
    if (c.ghostFrom !== c.n - 1) vs = seasonName({ n: c.ghostFrom, from: (past(st).find(p => p.n === c.ghostFrom) || {}).from });
  }
  return g && Array.isArray(g.x) && Array.isArray(g.y) && g.x.length === g.y.length ? { ...g, vs } : null;
}

// ---------- words ----------

const dateOf = iso => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
const short = iso => dateOf(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const winterOf = iso => { const d = dateOf(iso), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `Winter ${y}–${String((y + 1) % 100).padStart(2, '0')}`; };
export function seasonName(s, name = SEASON.name) {
  const num = `Season ${s.n}`, win = winterOf(s.from || s.to || dayIso(new Date()));
  return name === 'winter' ? win : name === 'both' ? `${num} · ${win}` : num;
}
export const seasonDates = (s, now = false) => (now ? (s.from ? `Since ${short(s.from)}` : 'Your first season') : `${s.from ? short(s.from) : 'The start'} – ${short(s.to)}`);
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;

// The question before a new season starts: [title, text, button].
export function question(st) {
  const p = preview(st);
  const kept = [p.medals ? many(p.medals, 'medal') : '', p.times ? many(p.times, 'best time') : ''].filter(Boolean);
  const lines = [`Season ${p.n} goes on your shelf${kept.length ? ' with its ' + listOf(kept) : ''}${SEASON.back === 'switch' ? ', and you can go back to it any time' : ''}. Every course starts fresh.`];
  if (p.shut.length) lines.push(`${listOf(p.shut)} lock${p.shut.length === 1 ? 's' : ''} again until you earn ${p.shut.length === 1 ? 'it' : 'them'}.`);
  if (SEASON.ghost === 'last' && p.times) lines.push('On each course you race last season’s you until you beat it.');
  lines.push('Your settings stay.');
  return [`Start Season ${p.next}?`, lines.join(' '), `Start Season ${p.next}`];
}

// The question before going back to a season: [title, text, button].
export function switchQuestion(st, s) {
  const name = seasonName(s), now = seasonName(summary(st));
  return [`Go back to ${name}?`, `You carry on in ${name} where you left it, with its medals, best times and open runs. ${now} waits on your shelf, just as it is. Your settings stay.`, `Play ${name}`];
}

// ---------- the shelf ----------

const MEDAL_ART = ['', '#b9784b', '#aab3bd', '#d8a93a', '#7fd0e6'];
const pips = s => el('div', { class: 'ss-pips' }, [4, 3, 2, 1].filter(m => s.medals[m]).map(m =>
  el('span', { class: 'ss-pip m' + m, title: MEDALS[m] }, el('i', { style: `background:${MEDAL_ART[m]}` }), el('b', { text: String(s.medals[m]) }), el('small', { text: MEDALS[m] }))));
const facts = s => [
  [s.goals ? `${s.goals}` : '–', 'goals met'],
  [s.times ? `${s.times}` : '–', 'best times'],
  [s.open ? s.open.toLocaleString('en-US') : '–', 'Open hill gates'],
];

// One season's card. now: this season (still going). onOpen: tap for its best times.
export function seasonCard(s, { now = false, onOpen = null, look = SEASON.look } = {}) {
  const card = el(onOpen ? 'button' : 'div', { class: `ss-card ss-${look}${now ? ' now' : ''}`, ...(onOpen ? { type: 'button' } : {}) });
  const name = el('b', { class: 'ss-name', text: seasonName(s) }), dates = el('span', { class: 'ss-dates', text: seasonDates(s, now) });
  const nums = el('div', { class: 'ss-nums' }, facts(s).map(([v, k]) => el('span', {}, el('b', { text: v.split(' ')[0] }), el('small', { text: k }))));
  if (look === 'ticket') {
    card.append(el('div', { class: 'ss-band' }, el('span', { text: 'SLALOM' }), el('span', { text: now ? 'THIS SEASON' : 'SEASON PASS' })),
      el('div', { class: 'ss-body' }, name, dates, pips(s), nums),
      el('div', { class: 'ss-stub' }, el('span', { text: `No. ${String(s.n).padStart(3, '0')}` }), el('span', { class: 'ss-wicket', 'aria-hidden': 'true' })));
  } else if (look === 'bib') {
    card.append(el('span', { class: 'ss-pin a' }), el('span', { class: 'ss-pin b' }), el('span', { class: 'ss-pin c' }), el('span', { class: 'ss-pin d' }),
      el('div', { class: 'ss-strip', text: 'SLALOM' }), el('div', { class: 'ss-big', text: String(s.n) }), name, dates, pips(s), nums);
  } else card.append(el('div', { class: 'ss-head' }, name, dates), pips(s), nums);
  if (now) card.append(el('span', { class: 'ss-now', text: 'Now' }));
  if (onOpen) card.addEventListener('click', () => onOpen(s));
  return card;
}

// A past season's best times, course by course: rows for a dialog.
export function seasonRows(s) {
  return shown().filter(n => s.courses && s.courses[n]).map(n => { const [t, m] = s.courses[n]; return [courseName(n), fmtRun(t) + (m ? ' · ' + MEDALS[m] : '')]; });
}

// The shelf for Statistics: this season's card, the lifetime line, past seasons newest first,
// and the button that starts the next one (where it lives there).
export function shelf(st, { onOpen, onStart } = {}) {
  const box = el('div', { class: 'ss-shelf' });
  const list = past(st).slice().sort((a, b) => b.n - a.n), cur = current(st).n;
  if (SEASON.lifetime && list.length) {
    const L = lifetime(st);
    box.append(el('p', { class: 'ss-life' }, el('b', { text: `All ${L.seasons} seasons: ` }), `${many(L.medals, 'medal')}` + (L.diamonds ? `, ${L.diamonds} Diamond` : '') + (L.open ? ` · Open hill best ${L.open.toLocaleString('en-US')} gates` : '')));
  }
  box.append(seasonCard(summary(st), { now: true }));
  const head = list.some(s => s.n > cur) ? (list.length === 1 ? 'Your other season' : 'Your other seasons') : list.length === 1 ? 'Last season' : 'Past seasons';
  if (list.length) box.append(el('h3', { class: 'ss-h', text: head }), ...list.map(s => seasonCard(s, { onOpen })));
  if (list.length && SEASON.back === 'switch' && list.some(s => canPlay(st, s.n))) box.append(el('p', { class: 'ss-note', text: 'Tap a season to see its best times or go back to it.' }));
  if (onStart && SEASON.where !== 'settings') {
    const b = el('button', { class: 'btn ss-start', type: 'button', text: `Start Season ${top(st) + 1}` });
    b.addEventListener('click', onStart);
    box.append(b, el('p', { class: 'ss-note', text: `A fresh start: this season goes on your shelf${SEASON.back === 'switch' ? ' to come back to' : ''}, and every course starts again.` }));
  }
  return box;
}
