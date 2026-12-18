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
//
// What's kept on the phone (all under slalom:):
//   season           { n, from }: this season's number and when it began (none: season 1)
//   seasons          the past seasons, oldest first, as summaries (summary() below)
//   season:runs      the runs that stay open this season (runs 'open')
//   season:ghost:…   last season's kept runs, by the same names as the course ghosts
// The functions that read or change saves take the storage (localStorage in the app), so the
// tests can run them in Node.

import { el } from '../core/util.js';
import { courseKey, goalsMet, runOpen, MEDALS, fmtRun, courseName, listOf } from './slalomscore.js';
import { lastCourse, allRuns, RUNS, runOf } from './slalomhill.js';

export const SEASON_READ = { runs: 'lock', open: 'season', daily: 'career', ghost: 'last', look: 'ticket', where: 'stats', lifetime: true, name: 'number' };
export const SEASON = { ...SEASON_READ };
export const setSeason = o => Object.assign(SEASON, o);

const NS = 'slalom:';
const read = (st, k, fb = null) => { try { const raw = st.getItem(NS + k); return raw == null ? fb : JSON.parse(raw); } catch { return fb; } };
const write = (st, k, v) => st.setItem(NS + k, JSON.stringify(v));
const keys = st => { const out = []; try { for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k && k.startsWith(NS)) out.push(k.slice(NS.length)); } } catch { /* locked */ } return out; };
const obj = v => (v && typeof v === 'object' ? v : {});
const dayIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// the courses the map shows (the side areas' extra courses past 24 only where they belong)
const shown = () => Array.from({ length: lastCourse() }, (_, i) => i + 1).filter(n => n <= 24 || runOf(n) >= RUNS.length);

export const current = st => { const c = obj(read(st, 'season')); return { n: Math.max(1, c.n | 0 || 1), from: typeof c.from === 'string' ? c.from : null }; };
export const past = st => { const p = read(st, 'seasons', []); return Array.isArray(p) ? p.filter(s => s && typeof s === 'object') : []; };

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
  return { n: s.n, next: s.n + 1, medals: total(s), times: s.times, shut };
}

// Starts the next season: this one goes on the shelf, every course starts fresh. Settings stay.
// Returns the new season's number.
export function startSeason(st, now = new Date()) {
  const s = summary(st, now), stayOpen = SEASON.runs === 'open' ? openRuns(st) : [];
  write(st, 'seasons', [...past(st), s]);
  const gone = k => { try { st.removeItem(NS + k); } catch { /* already gone */ } };
  for (const k of keys(st)) {
    if (k.startsWith('stats:slalom-c') || k === 'save:slalom' || k.startsWith('season:ghost:')) gone(k);
    else if (k === 'stats:slalom-open' || k === 'opt:slalom:openFrom') { if (SEASON.open === 'season') gone(k); }
    else if (k === 'opt:slalom:course') { if (SEASON.runs === 'lock') gone(k); }
  }
  if (SEASON.daily === 'season') gone('stats:slalom-daily');
  else { const d = obj(read(st, 'stats:slalom-daily')); write(st, 'stats:slalom-daily', { days: d.days | 0, medals: d.medals | 0 }); }
  // this season's kept runs become last season's ghosts (the day's course ghost just goes)
  for (const k of keys(st)) {
    if (!k.startsWith('slalom:ghost:')) continue;
    const g = read(st, k);
    gone(k);
    if (SEASON.ghost === 'last' && k !== 'slalom:ghost:daily' && g && Array.isArray(g.x)) write(st, 'season:ghost:' + k.slice('slalom:ghost:'.length), g);
  }
  if (stayOpen.length) write(st, 'season:runs', stayOpen); else gone('season:runs');
  write(st, 'season', { n: s.n + 1, from: dayIso(now) });
  return s.n + 1;
}

// Last season's run on a course, to race until you beat it, or null.
export function lastGhost(st, ghostKey) {
  if (SEASON.ghost !== 'last' || !ghostKey) return null;
  const g = read(st, 'season:ghost:' + ghostKey.replace(/^slalom:ghost:/, ''));
  return g && Array.isArray(g.x) && Array.isArray(g.y) && g.x.length === g.y.length ? g : null;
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
  const lines = [`Season ${p.n} goes on your shelf${kept.length ? ' with its ' + listOf(kept) : ''}. Every course starts fresh.`];
  if (p.shut.length) lines.push(`${listOf(p.shut)} lock${p.shut.length === 1 ? 's' : ''} again until you earn ${p.shut.length === 1 ? 'it' : 'them'}.`);
  if (SEASON.ghost === 'last' && p.times) lines.push('On each course you race last season’s you until you beat it.');
  lines.push('Your settings stay.');
  return [`Start Season ${p.next}?`, lines.join(' '), `Start Season ${p.next}`];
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
  const list = past(st).slice().reverse();
  if (SEASON.lifetime && list.length) {
    const L = lifetime(st);
    box.append(el('p', { class: 'ss-life' }, el('b', { text: `All ${L.seasons} seasons: ` }), `${many(L.medals, 'medal')}` + (L.diamonds ? `, ${L.diamonds} Diamond` : '') + (L.open ? ` · Open hill best ${L.open.toLocaleString('en-US')} gates` : '')));
  }
  box.append(seasonCard(summary(st), { now: true }));
  if (list.length) box.append(el('h3', { class: 'ss-h', text: list.length === 1 ? 'Last season' : 'Past seasons' }), ...list.map(s => seasonCard(s, { onOpen })));
  if (onStart && SEASON.where !== 'settings') {
    const b = el('button', { class: 'btn ss-start', type: 'button', text: `Start Season ${current(st).n + 1}` });
    b.addEventListener('click', onStart);
    box.append(b, el('p', { class: 'ss-note', text: 'A fresh start: this season goes on your shelf, and every course starts again.' }));
  }
  return box;
}
