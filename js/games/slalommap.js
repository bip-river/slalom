// Slalom's Courses: every course, run by run, as a list over the blurred slope (Jack, 2026-12-19:
// "let's get rid of course map"; the painted trail map and its code went with his round 3 picks).
// Each course is a row with its enamel plate (the run's mark, ringed in its medal's metal, goal
// pips under it, a remix badge) and its name, best time and goals. A run that isn't open yet says
// what opens it. The list knows nothing of the rules: the game hands it a list of signs.

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

export const RUN_LOOK = [
  { color: '#2f8a4a', mark: 'circle' },
  { color: '#2459a8', mark: 'square' },
  { color: '#1d2027', mark: 'diamond' },
  { color: '#1d2027', mark: 'double' },
  { color: '#a5542c', mark: 'triangle' },
  { color: '#3d9a9c', mark: 'wave' },
];
const MEDAL_COL = ['', '#c9874f', '#aeb8c1', '#e6b94a', '#7fcbe3'];

// A run's plate mark: its shape in its colour (grey while it's under cloud).
function markSvg(look, size = 24, col) {
  const c = col || look.color;
  const inner = {
    circle: `<circle cx="12" cy="12" r="5.4" fill="${c}"/>`,
    square: `<rect x="7.2" y="7.2" width="9.6" height="9.6" fill="${c}"/>`,
    diamond: `<path d="M12,5.6 L18.4,12 L12,18.4 L5.6,12 Z" fill="${c}"/>`,
    double: `<path d="M8,7 L11.6,12 L8,17 L4.4,12 Z M16,7 L19.6,12 L16,17 L12.4,12 Z" fill="${c}"/>`,
    triangle: `<path d="M12,6 L18,17 L6,17 Z" fill="${c}"/>`,
    wave: `<path d="M5.5,14 q3.25,-5 6.5,0 t6.5,0 M5.5,9.6 q3.25,-5 6.5,0 t6.5,0" stroke="${c}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`,
    flag: `<path d="M8.5,5 L8.5,19 M8.5,5.6 L17.5,8.8 L8.5,12" stroke="#c8322a" stroke-width="1.9" fill="#c8322a" stroke-linejoin="round"/>`,
    bowl: `<path d="M5,10 Q12,22 19,10" stroke="#2459a8" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M12,3.6 l1.4,3 3.2,.35 -2.4,2.1 .7,3.1 -2.9,-1.7 -2.9,1.7 .7,-3.1 -2.4,-2.1 3.2,-.35 Z" fill="#e6b94a"/>`,
  }[look.mark];
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;
}

export const subOf = (s, marks, long) => (!s.open ? s.why : marks === 'full' ? [s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]}${long ? ' goals' : ''}` : ''].filter(Boolean).join(' · ') : marks === 'medal' ? s.best || '' : '');
// (Today's course shows the mark of the run it plays like that day, when it's given: s.like)
const lookOf = s => (s.run === 'daily' ? (s.like != null && RUN_LOOK[s.like] ? RUN_LOOK[s.like] : { mark: 'flag' }) : s.run === 'open' ? { mark: 'bowl' } : RUN_LOOK[s.run]);
// A run's mark on its own (the top bar shows it by the course's name): run is 0-5, 'daily' or 'open'.
export const runMark = (run, size = 20) => markSvg(lookOf({ run }), size);
const labelOf = s => [s.name, s.runName, s.open ? '' : s.why, s.medal ? ['', 'bronze', 'silver', 'gold', 'Diamond'][s.medal] + ' medal' : '', s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]} goals` : '',
  s.open && s.rx ? 'remix open' + (s.rx.medal ? ', remix ' + ['', 'bronze', 'silver', 'gold', 'Diamond'][s.rx.medal] : '') + (s.rx.best ? ' ' + s.rx.best : '') : ''].filter(Boolean).join(', ');
const RX_SVG = '<svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true"><path d="M2 4h7.2M7.4 2.2 9.2 4 7.4 5.8M10 8H2.8M4.6 6.2 2.8 8l1.8 1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// the enamel plate: the run's mark on white, ringed in its medal's metal, goal pips under it
function plateOf(s) {
  const p = el('span', 'sm-plate' + (s.medal ? ' m' + s.medal : ''));
  p.innerHTML = markSvg(lookOf(s), 24, s.open ? null : '#9aa5b1');
  if (s.medal) p.style.setProperty('--sm-ring', MEDAL_COL[s.medal]);
  // REMIX: a small mirrored-arrows badge on the plate's shoulder once the course's remix is open,
  // ringed in the remix's own medal
  if (s.open && s.rx) {
    const b = el('span', 'sm-rx' + (s.rx.medal ? ' m' + s.rx.medal : ''));
    b.innerHTML = RX_SVG;
    if (s.rx.medal) b.style.setProperty('--sm-ring', MEDAL_COL[s.rx.medal]);
    p.append(b);
  }
  if (s.open && s.goals && s.goals[1]) {
    const pips = el('span', 'sm-pips');
    for (let j = 0; j < s.goals[1]; j++) pips.append(el('i', j < s.goals[0] ? 'on' : null));
    p.append(pips);
  }
  return p;
}
const signClass = (base, s) => base + (s.open ? '' : ' locked') + (s.here ? ' here' : '') + (s.medal === 4 ? ' diamond' : '');

const LOCK_SVG = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
// The list view: the same signs and plates, run by run, top to bottom.
function listView(signs, look, pick, runNames) {
  const page = el('div', 'sm-list');
  const tag = s => {
    const t = el('span', 'sm-tag');
    t.append(el('b', null, s.name));
    const sub = !s.open ? '' : subOf(s, 'full', true);
    if (sub) t.append(el('small', null, sub));
    if (s.open && s.rx) t.append(el('small', 'sm-rxline', 'Remix' + (s.rx.best ? ': ' + s.rx.best + (s.rx.medal ? ' · ' + ['', 'Bronze', 'Silver', 'Gold', 'Diamond'][s.rx.medal] : '') : ' open')));
    return t;
  };
  const row = s => {
    const b = el('button', signClass('sm-row', s));
    b.type = 'button';
    b.append(plateOf(s), tag(s));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', () => pick(s));
    return b;
  };
  const sheet = (head, mark, line, rows, locked) => {
    const sec = el('section', 'sm-sheet' + (locked ? ' locked' : ''));
    const h = el('h3', 'sm-sheeth');
    if (mark) { const m = el('span', 'sm-plate sm-small'); m.innerHTML = markSvg(mark, 20); h.append(m); }
    h.append(el('span', null, head));
    if (line && !locked) h.append(el('small', null, line));
    sec.append(h);
    // what opens a shut run, once, under its name in quiet ink (not red: nothing is wrong)
    if (line && locked) { const p = el('p', 'sm-shut'); p.innerHTML = LOCK_SVG; p.append(el('span', null, line.replace(/ to open$/, '') + ' opens it')); sec.append(p); }
    sec.append(...rows);
    return sec;
  };
  const daily = signs.find(s => s.run === 'daily'), open = signs.find(s => s.run === 'open');
  const single = s => { const sec = el('section', 'sm-sheet'); sec.append(row(s)); return sec; };
  if (daily) page.append(single(daily));
  runNames.forEach((name, r) => {
    const list = signs.filter(s => s.run === r);
    if (!list.length) return;
    const done = list.filter(s => s.best).length;
    page.append(sheet(name, RUN_LOOK[r], !list[0].open ? list[0].why : done ? `${done} of ${list.length} finished` : `${list.length} courses`, list.map(row), !list[0].open));
  });
  if (open) page.append(single(open));
  return page;
}


// signs: [{ id, run (0-5, 'daily', 'open'), k, n, name, runName, open, why, medal, goals: [met, of], best, here, rx }]
// opts: { look: { text: px (the names' size) }, runs: run names in order, onPick(sign), onClose, title,
//         season (whose medals these are), onBack (when the menu opened it: a ‹ Menu button, and
//         the left-edge swipe goes there) }
export function trailMap(signs, opts = {}) {
  const look = { text: 13, ...(opts.look || {}) };
  const root = el('div', 'sm-map');
  root.style.setProperty('--sm-fs', look.text + 'px');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', opts.title || 'Courses');
  const bar = el('div', 'sm-bar');
  const close = el('button', 'sm-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => opts.onClose && opts.onClose());
  if (opts.onBack) {
    const back = el('button', 'sm-back', '‹ Menu'); back.type = 'button';
    back.addEventListener('click', () => opts.onBack());
    bar.append(back);
  }
  const title = el('h2', 'sm-title', opts.title || 'Courses');
  if (opts.season) title.append(el('small', 'sm-season', opts.season));
  bar.append(title, close);
  root._back = opts.onBack || opts.onClose || null;      // a swipe in from the left edge (js/main.js)
  const scroll = el('div', 'sm-scroll');
  const list = listView(signs, look, s => opts.onPick && opts.onPick(s), opts.runs || []);
  scroll.append(list);
  root.append(bar, scroll);
  // where you are, a little above the middle
  requestAnimationFrame(() => { const here = list.querySelector('.here'); scroll.scrollTop = here ? Math.max(0, here.offsetTop - scroll.clientHeight * 0.4) : 0; });
  return root;
}
