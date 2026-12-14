// Slalom's trail map (element 25; Jack, 2026-12-14, "a for all"): the courses as a tall paper
// mountain you scroll. The runs climb it from the lodge, Green at the bottom to Double black near
// the top, Backcountry on a ridge to the left and Spring in a meadow to the right, the Open hill
// in the bowl under the summit and Today's course at the lodge. Each course is a sign on its
// trail with its medal and how many of its goals are met; a run that isn't open yet is roped off.
// Tapping a sign asks the game what to do (a card with Go). List shows the same signs on the same
// paper, run by run (Jack, 2026-12-14: one look for both). The map knows nothing of the rules:
// the game hands it a list of signs.
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };

export const VW = 400, VH = 2600;
// Each run has a band of the mountain to itself, so no two runs' labels share a row (Jack,
// 2026-12-14: labels collided where Backcountry and Spring sat beside other runs). From the
// top: the summit bowl, Double black, Black, the Backcountry ridge (left), Blue, the Spring
// meadow (right), Green, the lodge. A trail between runs keeps to the other side of a side
// area's band.
const BAND = [[2100, 2460], [1440, 1800], [700, 1060], [300, 660], [1110, 1390], [1850, 2050]];
export { subOf };
export const RUN_LOOK = [
  { color: '#2f8a4a', mark: 'circle' },
  { color: '#2459a8', mark: 'square' },
  { color: '#1d2027', mark: 'diamond' },
  { color: '#1d2027', mark: 'double' },
  { color: '#a5542c', mark: 'triangle' },
  { color: '#3d9a9c', mark: 'wave' },
];
const MEDAL_COL = ['', '#c9874f', '#c4ccd3', '#e6b94a', '#bfe9f7'];

// Where sign k of run r sits on the mountain (viewBox units), the first sign lowest.
export function spot(r, k, n) {
  const [top, bot] = BAND[r], y = bot - 20 - k * ((bot - top - 40) / Math.max(1, n - 1));
  if (r < 4) return { x: 200 + 64 * Math.sin(k * 1.25 + r * 0.9), y };
  if (r === 4) return { x: 92 + 16 * Math.sin(k * 1.7), y };
  return { x: 300 + 14 * Math.sin(k * 1.9), y };
}
export const LODGE = { x: 200, y: 2530 }, BOWL = { x: 200, y: 168 };
// the trail into run r: from where the run below ends (or the lodge), round any side area
function approach(r, first, n) {
  if (r === 0) return [{ x: LODGE.x, y: LODGE.y - 40 }];
  if (r === 4 || r === 5) { const from = spot(r === 4 ? 1 : 0, 5, 6); return [from, { x: (from.x + first.x) / 2, y: from.y - 30 }]; }
  const from = spot(r - 1, 5, 6), mid = (from.y + first.y) / 2;
  if (r === 1) return [from, { x: 112, y: mid }];          // past the Spring meadow on the left
  if (r === 2) return [from, { x: 290, y: mid }];          // past the Backcountry ridge on the right
  return [from];
}

// a smooth line through points (Catmull-Rom as cubic Béziers)
function smooth(ps) {
  if (ps.length < 2) return '';
  let d = `M${ps[0].x.toFixed(1)},${ps[0].y.toFixed(1)}`;
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[i - 1] || ps[i], p1 = ps[i], p2 = ps[i + 1], p3 = ps[i + 2] || p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

// The mountain itself: sky, far peaks, the snowfield, the ridge and meadow, trees at the edges.
function scenery(g) {
  const defs = svg('defs');
  defs.innerHTML = `<linearGradient id="smSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc0da"/><stop offset=".09" stop-color="#c3d8e8"/><stop offset=".15" stop-color="#e9eff3"/></linearGradient>
<filter id="smShade" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#0b1d33" flood-opacity=".22"/></filter>
<filter id="smSoft"><feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-color="#0b1d33" flood-opacity=".3"/></filter>`;
  g.append(defs);
  g.append(svg('rect', { x: 0, y: 0, width: VW, height: VH, fill: 'url(#smSky)' }));
  // far peaks, two layers of torn paper
  const peaks = (y0, amp, col, seed) => {
    let d = `M0,${y0 + 60}`;
    for (let x = 0; x <= VW; x += 20) d += ` L${x},${(y0 - amp * Math.abs(Math.sin((x + seed) / 61)) - amp * 0.4 * Math.abs(Math.sin((x + seed * 3) / 23))).toFixed(1)}`;
    d += ` L${VW},${VH} L0,${VH} Z`;
    g.append(svg('path', { d, fill: col, filter: 'url(#smShade)' }));
  };
  peaks(150, 90, '#d7e3ec', 17);
  peaks(205, 70, '#eef3f6', 71);
  // the summit and the bowl under it
  g.append(svg('path', { d: 'M120,250 L200,46 L282,250 Z', fill: '#f8fafb', filter: 'url(#smShade)' }));
  g.append(svg('path', { d: 'M200,46 L224,108 L208,100 L196,124 L184,98 L172,112 Z', fill: '#dfe8ee' }));
  g.append(svg('path', { d: 'M110,240 Q200,120 290,240 Q200,212 110,240 Z', fill: '#e3ecf2', opacity: '.9' }));
  // the main snowfield
  g.append(svg('path', { d: `M14,${VH} L30,560 Q120,260 200,236 Q280,260 370,560 L386,${VH} Z`, fill: '#fbfcfd', filter: 'url(#smShade)' }));
  // the Backcountry ridge (left) and the Spring meadow (right), each in its own band
  const [bt, bb] = BAND[4], [st, sb] = BAND[5];
  g.append(svg('path', { d: `M6,${bb + 40} L14,${bt - 10} Q70,${bt - 50} 150,${bt - 6} L160,${bb + 40} Z`, fill: '#f1f4f6', filter: 'url(#smShade)' }));
  g.append(svg('path', { d: `M236,${sb + 40} Q250,${st - 20} 320,${st - 40} Q392,${st - 30} 396,${st + 30} L396,${sb + 40} Z`, fill: '#eef4e7', filter: 'url(#smShade)' }));
  g.append(svg('ellipse', { cx: 352, cy: (st + sb) / 2 + 10, rx: 26, ry: 9, fill: '#7fb6d3', opacity: '.7' }));
  // trees: dark paper triangles along the edges, clear of every sign
  const tree = (x, y, s = 1) => {
    g.append(svg('path', { d: `M${x},${y - 16 * s} L${x + 7 * s},${y} L${x - 7 * s},${y} Z`, fill: '#1f5a43', filter: 'url(#smSoft)' }));
    g.append(svg('path', { d: `M${x},${y - 16 * s} L${x + 3 * s},${y - 9 * s} L${x - 3 * s},${y - 9 * s} Z`, fill: '#f8fafb', opacity: '.85' }));
  };
  for (let i = 0; i < 64; i++) {
    const y = 300 + ((i * 97) % (VH - 420)), x = i % 2 ? 26 + (i * 7) % 14 : 360 + (i * 11) % 18;
    if (y > BAND[4][0] - 30 && y < BAND[4][1] + 30 && x < 200) continue;
    if (y > BAND[5][0] - 30 && y < BAND[5][1] + 30 && x > 200) continue;
    tree(x, y, 0.8 + ((i * 13) % 5) / 10);
  }
  // the lodge
  const L = LODGE;
  g.append(svg('path', { d: `M${L.x - 46},${L.y + 8} L${L.x - 46},${L.y - 18} L${L.x},${L.y - 44} L${L.x + 46},${L.y - 18} L${L.x + 46},${L.y + 8} Z`, fill: '#8a4b2a', filter: 'url(#smShade)' }));
  g.append(svg('path', { d: `M${L.x - 54},${L.y - 14} L${L.x},${L.y - 50} L${L.x + 54},${L.y - 14} L${L.x + 48},${L.y - 12} L${L.x},${L.y - 42} L${L.x - 48},${L.y - 12} Z`, fill: '#f8fafb' }));
}

// A run's sign: its mark in its colour on a paper disc.
function markSvg(look, size = 26) {
  const c = look.color, s = size;
  const inner = {
    circle: `<circle cx="13" cy="13" r="6.5" fill="${c}"/>`,
    square: `<rect x="7" y="7" width="12" height="12" fill="${c}"/>`,
    diamond: `<path d="M13,5 L21,13 L13,21 L5,13 Z" fill="${c}"/>`,
    double: `<path d="M8.5,7 L13,13 L8.5,19 L4,13 Z M17.5,7 L22,13 L17.5,19 L13,13 Z" fill="${c}"/>`,
    triangle: `<path d="M13,5.5 L21,19.5 L5,19.5 Z" fill="${c}"/>`,
    wave: `<path d="M5,15 q4,-6 8,0 t8,0 M5,10 q4,-6 8,0 t8,0" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    flag: `<path d="M9,5 L9,21 M9,6 L20,9.5 L9,13" stroke="#a52a21" stroke-width="2.2" fill="#a52a21" stroke-linejoin="round"/>`,
    bowl: `<path d="M5,10 Q13,24 21,10" stroke="#2459a8" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M13,4 l1.6,3.4 3.6,.4 -2.7,2.4 .8,3.5 -3.3,-1.9 -3.3,1.9 .8,-3.5 -2.7,-2.4 3.6,-.4 Z" fill="#e6b94a"/>`,
  }[look.mark];
  return `<svg viewBox="0 0 26 26" width="${s}" height="${s}" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#fbfaf5" stroke="#16263a" stroke-opacity=".25"/>${inner}</svg>`;
}

// Each sign's label goes right of its marker, or left where that runs off the page or over
// another sign or label (signs from the top of the page down). items: [{ x, y, tw, th }] in
// page pixels; returns 'left' or 'right' for each, and how many overlaps were left.
export function sides(items, W) {
  const order = items.map((q, i) => i).sort((a, b) => items[a].y - items[b].y);
  const placed = items.map(({ x, y }) => ({ x0: x - 13, x1: x + 13, y0: y - 13, y1: y + 13 }));
  const over = r => placed.filter(q => r.x0 < q.x1 + 3 && r.x1 > q.x0 - 3 && r.y0 < q.y1 + 2 && r.y1 > q.y0 - 2).length;
  const out = [];
  let left = 0;
  for (const i of order) {
    const { x, y, tw, th } = items[i];
    const R = { x0: x + 18, x1: x + 18 + tw, y0: y - th / 2, y1: y + th / 2 }, L = { x0: x - 18 - tw, x1: x - 18, y0: y - th / 2, y1: y + th / 2 };
    const cost = r => over(r) * 10 + (r.x0 < 4 || r.x1 > W - 4 ? 5 : 0);
    const pick = cost(R) <= cost(L) ? R : L;
    left += Math.min(cost(R), cost(L)) >= 10 ? 1 : 0;
    out[i] = pick === L ? 'left' : 'right';
    placed.push(pick);
  }
  return { side: out, overlaps: left };
}
export function placeTags(page) {
  const W = page.clientWidth, H = page.clientHeight;
  if (!W) return;
  const signs = [...page.querySelectorAll('.sm-sign')];
  const { side } = sides(signs.map(b => { const t = b.querySelector('.sm-tag'); return { x: b.dataset.x / VW * W, y: b.dataset.y / VH * H, tw: t.offsetWidth, th: t.offsetHeight }; }), W);
  signs.forEach((b, i) => b.classList.toggle('left', side[i] === 'left'));
}

const lookOf = s => (s.run === 'daily' ? { mark: 'flag' } : s.run === 'open' ? { mark: 'bowl' } : RUN_LOOK[s.run]);
const subOf = (s, marks, long) => (!s.open ? s.why : marks === 'full' ? [s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]}${long ? ' goals' : ''}` : ''].filter(Boolean).join(' · ') : marks === 'medal' ? s.best || '' : '');
const labelOf = s => [s.name, s.runName, s.open ? '' : s.why, s.medal ? ['', 'bronze', 'silver', 'gold', 'Diamond'][s.medal] + ' medal' : '', s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]} goals` : ''].filter(Boolean).join(', ');
// a sign's marker: the run's mark on a paper disc, its medal at the corner
function dotOf(s, marks) {
  const dot = el('span', 'sm-dot'); dot.innerHTML = markSvg(lookOf(s));
  if (s.medal && marks !== 'name') { const m = el('i', 'sm-medal'); m.style.background = MEDAL_COL[s.medal]; dot.append(m); }
  return dot;
}
function tagOf(s, marks, long = false) {
  const tag = el('span', 'sm-tag');
  tag.append(el('b', null, s.name));
  const sub = subOf(s, marks, long);
  if (sub) tag.append(el('small', null, sub));
  return tag;
}
const signClass = (base, s) => base + (s.open ? '' : ' locked') + (s.here ? ' here' : '') + (s.medal === 4 ? ' diamond' : '');

// The map view: the mountain, trails, and signs.
function mapView(signs, look, pick) {
  const page = el('div', 'sm-page');
  page.style.aspectRatio = `${VW} / ${VH}`;
  const art = svg('svg', { viewBox: `0 0 ${VW} ${VH}`, class: 'sm-art', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMin meet' });
  const g = svg('g'); art.append(g);
  scenery(g);
  const runs = new Map();
  for (const s of signs) if (typeof s.run === 'number') { if (!runs.has(s.run)) runs.set(s.run, []); runs.get(s.run).push(s); }
  for (const [r, list] of runs) {
    const pts = list.map(s => spot(r, s.k, s.n)), open = list.some(s => s.open);
    if (!open && look.locked === 'hide') continue;
    const d = smooth([...approach(r, pts[0], list.length), ...pts]), lk = RUN_LOOK[r];
    g.append(svg('path', { d, stroke: '#ffffff', 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round', opacity: open ? 1 : 0.6 }));
    g.append(svg('path', { d, stroke: lk.color, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': r === 4 ? '2 7' : r === 3 ? '14 5' : 'none', opacity: open ? 0.85 : 0.25 }));
    if (!open && look.locked === 'rope') {
      const q = { x: pts[0].x, y: pts[0].y + 22 };
      g.append(svg('path', { d: `M${q.x - 26},${q.y} Q${q.x},${q.y + 7} ${q.x + 26},${q.y}`, stroke: '#a52a21', 'stroke-width': 2.4, 'stroke-dasharray': '5 4', fill: 'none' }));
      g.append(svg('path', { d: `M${q.x - 26},${q.y - 9} l0,13 M${q.x + 26},${q.y - 9} l0,13`, stroke: '#4a5868', 'stroke-width': 2 }));
    }
    if (!open && look.locked === 'fog') {
      const [top, bot] = BAND[r], x0 = Math.min(...pts.map(p => p.x)) - 60, x1 = Math.max(...pts.map(p => p.x)) + 60;
      g.append(svg('rect', { x: x0, y: top - 10, width: x1 - x0, height: bot - top + 20, rx: 40, fill: '#f4f7f9', opacity: '.86', filter: 'url(#smShade)' }));
    }
  }
  page.append(art);
  for (const s of signs) {
    if (!s.open && look.locked === 'hide') continue;
    const p = s.run === 'daily' ? LODGE : s.run === 'open' ? BOWL : spot(s.run, s.k, s.n);
    const b = el('button', signClass('sm-sign', s));
    b.type = 'button';
    b.style.left = (p.x / VW * 100).toFixed(2) + '%';
    b.style.top = (p.y / VH * 100).toFixed(3) + '%';
    b.dataset.x = p.x; b.dataset.y = p.y;
    b.append(dotOf(s, look.marks), tagOf(s, look.marks));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', () => pick(s));
    page.append(b);
  }
  return page;
}

// The list view: the same signs and paper, run by run, top to bottom.
function listView(signs, look, pick, runNames) {
  const page = el('div', 'sm-list');
  const row = s => {
    const b = el('button', signClass('sm-row', s));
    b.type = 'button';
    b.append(dotOf(s, look.marks), tagOf(s, look.marks, true));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', () => pick(s));
    return b;
  };
  const sheet = (head, mark, line, rows, locked) => {
    const sec = el('section', 'sm-sheet' + (locked ? ' locked' : ''));
    const h = el('h3', 'sm-sheeth');
    if (mark) { const m = el('span', 'sm-dot'); m.innerHTML = markSvg(mark, 22); h.append(m); }
    h.append(el('span', null, head));
    if (line) h.append(el('small', null, line));
    sec.append(h, ...rows);
    return sec;
  };
  const daily = signs.find(s => s.run === 'daily'), open = signs.find(s => s.run === 'open');
  // Today's course and the Open hill are one course each: a sheet with just its row
  const single = s => { const sec = el('section', 'sm-sheet'); sec.append(row(s)); return sec; };
  if (daily) page.append(single(daily));
  runNames.forEach((name, r) => {
    const list = signs.filter(s => s.run === r);
    if (!list.length || (!list[0].open && look.locked === 'hide')) return;
    const done = list.filter(s => s.best).length;
    page.append(sheet(name, RUN_LOOK[r], !list[0].open ? list[0].why : done ? `${done} of ${list.length} finished` : `${list.length} courses`, list.map(row), !list[0].open));
  });
  if (open) page.append(single(open));
  return page;
}

// signs: [{ id, run (0-5, 'daily', 'open'), k, n, name, runName, open, why, medal, goals: [met, of], best, here }]
// opts: { look: { locked: 'rope'|'hide'|'fog', marks: 'full'|'medal'|'name', open: 'here'|'lodge'|'top', text: px },
//         view: 'map'|'list', runs: run names in order, onPick(sign), onView(view), onClose, title }
export function trailMap(signs, opts = {}) {
  const look = { locked: 'rope', marks: 'full', open: 'here', text: 13, ...(opts.look || {}) };
  const root = el('div', 'sm-map');
  root.style.setProperty('--sm-fs', look.text + 'px');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', opts.title || 'Courses');
  const bar = el('div', 'sm-bar');
  const seg = el('div', 'sm-seg');
  const bMap = el('button', null, 'Map'), bList = el('button', null, 'List');
  bMap.type = bList.type = 'button';
  seg.append(bMap, bList);
  const close = el('button', 'sm-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => opts.onClose && opts.onClose());
  bar.append(el('h2', 'sm-title', opts.title || 'Courses'), seg, close);
  const scroll = el('div', 'sm-scroll');
  root.append(bar, scroll);
  const pick = s => opts.onPick && opts.onPick(s);
  const show = view => {
    bMap.setAttribute('aria-pressed', String(view === 'map')); bList.setAttribute('aria-pressed', String(view === 'list'));
    const page = view === 'list' ? listView(signs, look, pick, opts.runs || []) : mapView(signs, look, pick);
    scroll.replaceChildren(page);
    // open on where you last skied, or at the lodge (the map's foot; the list's top)
    requestAnimationFrame(() => {
      if (view === 'map') placeTags(page);
      const here = page.querySelector('.here');
      const t = view === 'list' ? (here && look.open === 'here' ? here.offsetTop - scroll.clientHeight * 0.4 : 0)
        : look.open === 'top' ? 0 : look.open === 'here' && here ? here.offsetTop - scroll.clientHeight * 0.45 : page.scrollHeight;
      scroll.scrollTop = Math.max(0, t);
    });
  };
  bMap.addEventListener('click', () => { show('map'); opts.onView && opts.onView('map'); });
  bList.addEventListener('click', () => { show('list'); opts.onView && opts.onView('list'); });
  show(opts.view === 'list' ? 'list' : 'map');
  return root;
}
