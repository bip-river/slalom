// Slalom's trail map: the whole mountain as one panorama you scroll, drawn as layered cut paper
// in race-morning light (Jack's picks, 2026-12-14: panorama, cut paper, race morning, enamel
// trail signs, locked runs under cloud, the map glides to where you are).
//
// The runs fan down the mountain the way a real ski area's do. From the summit (the Open hill)
// Double black runs down the middle; below it Black goes left and Blue right; Backcountry
// wanders down the left shoulder; Green leaves Blue near the bottom; Spring is the meadow by
// the lodge (Today's course). Each course is an enamel sign on its trail: the run's mark on a
// white plate, a ring in its medal's metal, tiny pips for goals met, and its name on a white
// flag placed so no flag touches another sign or flag. A run that isn't open yet sits under
// cloud, its signs faint, with a chip saying how to open it.
//
// List shows the same signs run by run, on paper sheets. The map knows nothing of the rules:
// the game hands it a list of signs.
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

export const VW = 400, VH = 1520;
// Each run's trail from its foot (its first course) up to its top, in map units. Signs sit at
// even heights along it. These were tuned so every flag fits at 13 and 14 px names on phones
// 320 to 520 px wide (tests/slalommap.test.mjs).
const X = [[326, 352, 318, 350, 322, 348], [286, 258, 294, 262, 292, 266], [136, 104, 146, 108, 140, 112], [214, 196, 222, 194, 218, 204], [52, 34, 62, 36, 56], [62, 104, 70, 98]];
const SPAN = [[1386, 1150], [1114, 686], [1034, 671], [620, 226], [642, 302], [1375, 1152]];
export const TRAILS = X.map((xs, i) => xs.map((x, j) => [x, SPAN[i][0] - (SPAN[i][0] - SPAN[i][1]) * j / (xs.length - 1)]));
export const LODGE = { x: 200, y: 1472 }, SUMMIT = { x: 206, y: 172 }, BOWL = SUMMIT;
const PEAK = [206, 108], HUT = [200, 1440];
// where each run's top meets the mountain above it, and where its foot goes
const TOP = [[286, 1114], [214, 620], [214, 620], [206, 150], [140, 246], [136, 1034]];

export const RUN_LOOK = [
  { color: '#2f8a4a', mark: 'circle' },
  { color: '#2459a8', mark: 'square' },
  { color: '#1d2027', mark: 'diamond' },
  { color: '#1d2027', mark: 'double' },
  { color: '#a5542c', mark: 'triangle' },
  { color: '#3d9a9c', mark: 'wave' },
];
const MEDAL_COL = ['', '#c9874f', '#aeb8c1', '#e6b94a', '#7fcbe3'];

// the point on trail t at height y (trails run up the page, foot first)
export function atY(t, y) {
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1], b = t[i];
    if (y <= a[1] && y >= b[1]) { const g = (a[1] - y) / (a[1] - b[1] || 1); return { x: a[0] + (b[0] - a[0]) * g, y }; }
  }
  return { x: t[t.length - 1][0], y };
}
// Where sign k of run r's n signs sits, the first lowest.
export function spot(r, k, n) {
  const t = TRAILS[r], y0 = t[0][1], y1 = t[t.length - 1][1], f = n < 2 ? 0.5 : 0.04 + 0.92 * k / (n - 1);
  return atY(t, y0 - f * (y0 - y1));
}
const posOf = s => (s.run === 'daily' ? LODGE : s.run === 'open' ? SUMMIT : spot(s.run, s.k, s.n));

// ---- flags: each name goes beside its plate where it touches nothing ----
export const PLATE = 12;          // a plate's radius in px; its goal pips hang 6 px under it
// a flag's size estimated from its name (a little wide for Jost semibold), for tests
export const flagSize = (name, fs) => ({ w: name.length * fs * 0.58 + 18, h: Math.round(fs * 1.25 + 8) });
// items: [{ x, y, w, h }] in page px (plate centres, flag sizes); fixed: boxes that are already
// there ({ x0, y0, x1, y1 }, e.g. the chips on clouded runs). Returns each flag's offset from its
// plate ({ dx, dy } to its top left) and how many could not be placed clear of everything.
// Greedy, top of the page down; any that collide go first next round, up to 40 rounds.
export function place(items, W, H, fixed = []) {
  const g = PLATE + 4;
  const cands = (w, h) => [[g, -h / 2], [-g - w, -h / 2], [g - 4, -h - 5], [g - 4, 5], [4 - g - w, -h - 5], [4 - g - w, 5], [-w / 2, -h - PLATE - 3], [-w / 2, PLATE + 9]];
  let order = items.map((_, i) => i).filter(i => items[i].w).sort((a, b) => items[a].y - items[b].y);
  let best = null;
  for (let round = 0; round < 40; round++) {
    const boxes = [...fixed], at = [], fails = [];
    const hit = (b, self) => {
      let n = 0;
      items.forEach((q, j) => { if (j !== self && b.x0 < q.x + PLATE + 2 && b.x1 > q.x - PLATE - 2 && b.y0 < q.y + PLATE + 7 && b.y1 > q.y - PLATE - 2) n++; });
      for (const q of boxes) if (b.x0 < q.x1 + 2 && b.x1 > q.x0 - 2 && b.y0 < q.y1 + 2 && b.y1 > q.y0 - 2) n++;
      return n;
    };
    for (const i of order) {
      const { x, y, w, h } = items[i];
      let pick = null, cost = Infinity;
      cands(w, h).forEach(([dx, dy], c) => {
        const b = { x0: x + dx, y0: y + dy, x1: x + dx + w, y1: y + dy + h };
        const k = hit(b, i) * 100 + (b.x0 < 3 || b.x1 > W - 3 || b.y0 < 2 || b.y1 > H - 2 ? 100 : 0) + c;
        if (k < cost) { cost = k; pick = { dx, dy, b }; }
      });
      at[i] = { dx: pick.dx, dy: pick.dy };
      boxes.push(pick.b);
      if (cost >= 100) fails.push(i);
    }
    if (!best || fails.length < best.fails.length) best = { at, fails };
    if (!fails.length) break;
    order = [...fails, ...order.filter(i => !fails.includes(i))];
  }
  return { at: best.at, overlaps: best.fails.length, hits: best.fails };
}

// ---- the art: one SVG, back to front ----
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const f1 = v => (Math.round(v * 10) / 10).toString();
function smooth(ps) {
  if (ps.length < 2) return '';
  let d = `M${f1(ps[0][0])},${f1(ps[0][1])}`;
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[i - 1] || ps[i], p1 = ps[i], p2 = ps[i + 1], p3 = ps[i + 2] || p2;
    d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d;
}
// a run's whole line: from where it leaves the mountain above, through its signs, to where it
// ends (the lodge, or the run it joins)
const END = [HUT, HUT, HUT, null, [118, 724], HUT];
const lineOf = r => [TOP[r], ...[...TRAILS[r]].reverse(), END[r]].filter(Boolean);
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const LINES = RUN_LOOK.map((_, r) => lineOf(r));
const nearTrail = (p, d) => LINES.some(t => t.some((q, i) => i && segD(p, t[i - 1], q) < d));

// Race morning: clear blue sky, low sun from the right, blue shade on the left faces.
const C = { sky0: '#8fc2ea', sky1: '#e6f2fb', snow: '#ffffff', snow2: '#f3f7fb', shade: '#cfdcea', deep: '#9fb6cf', rock: '#6f7f90', forest: '#24563f', forest2: '#3b7356', meadow: '#dbe8c8', valley: '#e9f0e4' };

function pine(x, y, s) {
  const h = 10 * s, w = 4.4 * s;
  return `<g transform="translate(${f1(x)},${f1(y)})"><path d="M1.2,${f1(1.2 - h)} L${f1(w + 1.2)},1.2 L${f1(1.2 - w)},1.2Z" fill="#0b1d33" opacity=".13"/><path d="M0,${f1(-h)} L${f1(w)},0 L${f1(-w)},0Z" fill="${C.forest}"/><path d="M0,${f1(-h)} L${f1(w)},0 L0,0Z" fill="${C.forest2}" opacity=".6"/><path d="M0,${f1(-h)} L${f1(w * .32)},${f1(-h * .68)} L${f1(-w * .32)},${f1(-h * .68)}Z" fill="#fff" opacity=".8"/></g>`;
}

export function artSvg(open = [true, true, true, true, true, true]) {
  const W = VW, H = VH, r = rng(11), s = [];
  const sh = 'filter="url(#smPaper)"';
  s.push(`<defs>
<linearGradient id="smSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky0}"/><stop offset=".2" stop-color="${C.sky1}"/></linearGradient>
<linearGradient id="smFace" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.snow}"/><stop offset=".55" stop-color="${C.shade}"/><stop offset="1" stop-color="${C.snow2}"/></linearGradient>
<linearGradient id="smVal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.snow}"/><stop offset="1" stop-color="${C.valley}"/></linearGradient>
<radialGradient id="smSun" cx=".86" cy=".03" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
<filter id="smPaper" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#0b1d33" flood-opacity=".2"/></filter>
<filter id="smBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="smPuff" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="smPuffS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<pattern id="smGrain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".4" fill="#0b1d33" opacity=".05"/><circle cx="4.5" cy="5.5" r=".35" fill="#0b1d33" opacity=".04"/><circle cx="5.5" cy="1.5" r=".3" fill="#fff" opacity=".5"/></pattern>
</defs>`);
  // sky, the low sun's glow, a few soft clouds
  s.push(`<rect width="${W}" height="${H}" fill="url(#smSky)"/><rect width="${W}" height="420" fill="url(#smSun)"/>`);
  s.push(`<g opacity=".85">${[[70, 54, 56], [262, 34, 44], [356, 74, 38]].map(([x, y, rx]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="8" fill="#fff" filter="url(#smBlur)"/>`).join('')}</g>`);
  // the far range, pale and blue
  s.push(`<path d="${smooth([[-10, 300], [44, 214], [104, 246], [156, 186], [214, 168], [270, 150], [318, 118], [362, 170], [410, 146]])} L410,${H} L-10,${H}Z" fill="#d5e2ef" ${sh}/>`);
  // the mountain
  const sil = [[-10, 470], [30, 402], [70, 300], [104, 330], [140, 244], [176, 176], [PEAK[0], PEAK[1]], [238, 164], [266, 206], [300, 244], [336, 196], [372, 262], [410, 330]];
  s.push(`<path d="${smooth(sil)} L410,${H} L-10,${H}Z" fill="url(#smFace)" ${sh}/>`);
  // shade down the left of each peak (the sun is on the right)
  for (const [px, py, len] of [[70, 300, 300], [PEAK[0], PEAK[1], 420], [336, 196, 280]]) {
    s.push(`<path d="M${px},${py} C${px - 8},${py + len * .25} ${px - 26},${py + len * .55} ${px - 18},${py + len} L${px - 84},${py + len} C${px - 66},${py + len * .5} ${px - 48},${py + len * .2} ${px - 34},${py + 34}Z" fill="${C.deep}" opacity=".3"/>`);
    s.push(`<path d="M${px},${py} C${px - 4},${py + 30} ${px - 10},${py + 60} ${px - 8},${py + 96}" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7"/>`);
  }
  // rock ribs fanning down from each crest, tapering, clear of the trails
  for (const [px, py, n, len0] of [[70, 300, 3, 60], [PEAK[0], PEAK[1], 6, 110], [336, 196, 4, 80], [140, 244, 2, 44]]) {
    for (let k = 0; k < n; k++) {
      const a = (-0.62 + 1.24 * (k + .5) / n) + (r() - .5) * .12, start = 8 + r() * 10, len = len0 * (.55 + r() * .45);
      const x0 = px + Math.sin(a) * start, y0 = py + Math.cos(a) * start, x1 = px + Math.sin(a) * (start + len), y1 = py + Math.cos(a) * (start + len);
      if (nearTrail([(x0 + x1) / 2, (y0 + y1) / 2], 14) || nearTrail([x1, y1], 12) || nearTrail([x0, y0], 10)) continue;
      const w = 1.6 + r() * 1.2, nx = Math.cos(a) * w, ny = -Math.sin(a) * w, mx = (x0 + x1) / 2 + (r() - .5) * 6, my = (y0 + y1) / 2;
      s.push(`<path d="M${f1(x0 - nx * .4)},${f1(y0 - ny * .4)} Q${f1(mx - nx)},${f1(my - ny)} ${f1(x1)},${f1(y1)} Q${f1(mx + nx)},${f1(my + ny)} ${f1(x0 + nx * .4)},${f1(y0 + ny * .4)}Z" fill="${C.rock}" opacity=".3"/>`);
    }
  }
  // a little flag on the summit
  s.push(`<path d="M${PEAK[0]},${PEAK[1]} l0,-18" stroke="#16263a" stroke-width="1.4"/><path d="M${PEAK[0]},${PEAK[1] - 18} l12,4 l-12,4Z" fill="#c8322a"/>`);
  // the foothills, two layers of paper, and the valley
  s.push(`<path d="M-10,780 C70,736 150,800 214,764 S340,718 410,776 L410,${H} L-10,${H}Z" fill="${C.snow}" ${sh}/>`);
  s.push(`<path d="M-10,1068 C90,1030 160,1092 236,1056 S350,1020 410,1062 L410,${H} L-10,${H}Z" fill="${C.snow2}" ${sh}/>`);
  s.push(`<path d="M-10,1330 C${W * .3},1300 ${W * .7},1350 ${W + 10},1316 L${W + 10},${H} L-10,${H}Z" fill="url(#smVal)" ${sh}/>`);
  s.push(`<ellipse cx="90" cy="1262" rx="84" ry="40" fill="${C.meadow}" opacity=".85"/>`);
  // Frozen Lake beside its sign on Blue, and the pond in the Spring meadow
  const lake = spot(1, 2, 6), pond = spot(5, 2, 3);
  s.push(`<ellipse cx="${f1(lake.x - 34)}" cy="${f1(lake.y + 22)}" rx="22" ry="7.5" fill="#d8ecf8" stroke="#9fc7e0" stroke-width=".9"/><path d="M${f1(lake.x - 48)},${f1(lake.y + 21)} l12,-1.5 M${f1(lake.x - 30)},${f1(lake.y + 25)} l14,-2" stroke="#fff" stroke-width="1.2" opacity=".9"/>`);
  s.push(`<ellipse cx="${f1(pond.x + 40)}" cy="${f1(pond.y + 26)}" rx="18" ry="6.5" fill="#a9d1e6" stroke="#86b6d0" stroke-width=".8"/>`);
  // forests in groves below the treeline, off the trails and away from every sign
  const signsAt = TRAILS.flatMap(t => t).concat([[LODGE.x, LODGE.y], [HUT[0], HUT[1]]]);
  const trees = [];
  for (let gi = 0; gi < 46; gi++) {
    const gx = 6 + r() * (W - 12), gy = 770 + r() * 640, n = 5 + Math.floor(r() * 9);
    for (let i = 0; i < n; i++) {
      const p = [gx + (r() - .5) * 40, gy + (r() - .5) * 22];
      if (p[1] > 1420 || nearTrail(p, 13) || signsAt.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 18)) continue;
      trees.push([p[0], p[1], .8 + r() * .45 + (p[1] - 770) / 640 * .4]);
    }
  }
  // a few lone trees higher up
  for (let i = 0; i < 18; i++) { const p = [10 + r() * 380, 640 + r() * 130]; if (!nearTrail(p, 14)) trees.push([p[0], p[1], .55 + r() * .3]); }
  trees.sort((a, b) => a[1] - b[1]);
  s.push(trees.map(t => pine(t[0], t[1], t[2])).join(''));
  // the trails: a white groomed band and the run's colour down its middle
  LINES.forEach((t, i) => {
    const d = smooth(t), on = open[i] !== false;
    if (!on) return;              // a run not open yet is under cloud: no line
    s.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`);
    const col = RUN_LOOK[i].color, dash = i === 4 ? 'stroke-dasharray="3 4"' : '';
    s.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" ${dash} opacity=".9"/>`);
    if (i === 3) s.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="5 4" opacity=".9"/>`);
  });
  // the lodge, its windows lit
  const [hx, hy] = HUT;
  s.push(`<g transform="translate(${hx},${hy})" ${sh}><rect x="-24" y="-10" width="48" height="17" rx="1.5" fill="#8a5a3a"/><path d="M-30,-9 L0,-28 L30,-9Z" fill="#f7f9fb" stroke="#8a5a3a" stroke-width="1.6" stroke-linejoin="round"/><rect x="-15" y="-5" width="7" height="7" fill="#ffd98a"/><rect x="8" y="-5" width="7" height="7" fill="#ffd98a"/><rect x="-3" y="-3" width="6" height="10" fill="#5e3a22"/><path d="M14,-20 l0,-10 l5,0 l0,6" fill="#6f4a30"/></g>`);
  // runs not open yet, under cloud
  LINES.forEach((t, i) => {
    if (open[i] !== false) return;
    const pts = TRAILS[i], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2;
    const puffs = [];
    for (let y = y0 - 10; y <= y1 + 10; y += 30) {
      const w = (x1 - x0) / 2 + 28 + r() * 12;
      for (const dx of [-w * .55, 0, w * .55]) puffs.push([cx + dx + (r() - .5) * 16, y + (r() - .5) * 10, w * (.55 + r() * .2), 22 + r() * 8]);
    }
    const ell = (q, dy) => `<ellipse cx="${f1(q[0])}" cy="${f1(q[1] + dy)}" rx="${f1(q[2])}" ry="${f1(q[3])}"/>`;
    s.push(`<g fill="#a9bdd2" opacity=".3" filter="url(#smPuffS)">${puffs.map(q => ell(q, 7)).join('')}</g>`);
    s.push(`<g fill="#fbfdff" opacity=".8" filter="url(#smPuff)">${puffs.map(q => ell(q, 0)).join('')}</g>`);
  });
  s.push(`<rect width="${W}" height="${H}" fill="url(#smGrain)"/>`);
  return s.join('');
}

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
const lookOf = s => (s.run === 'daily' ? { mark: 'flag' } : s.run === 'open' ? { mark: 'bowl' } : RUN_LOOK[s.run]);
const labelOf = s => [s.name, s.runName, s.open ? '' : s.why, s.medal ? ['', 'bronze', 'silver', 'gold', 'Diamond'][s.medal] + ' medal' : '', s.best, s.goals && s.goals[1] ? `${s.goals[0]} of ${s.goals[1]} goals` : ''].filter(Boolean).join(', ');
// the enamel plate: the run's mark on white, ringed in its medal's metal, goal pips under it
function plateOf(s) {
  const p = el('span', 'sm-plate' + (s.medal ? ' m' + s.medal : ''));
  p.innerHTML = markSvg(lookOf(s), 24, s.open ? null : '#9aa5b1');
  if (s.medal) p.style.setProperty('--sm-ring', MEDAL_COL[s.medal]);
  if (s.open && s.goals && s.goals[1]) {
    const pips = el('span', 'sm-pips');
    for (let j = 0; j < s.goals[1]; j++) pips.append(el('i', j < s.goals[0] ? 'on' : null));
    p.append(pips);
  }
  return p;
}
const signClass = (base, s) => base + (s.open ? '' : ' locked') + (s.here ? ' here' : '') + (s.medal === 4 ? ' diamond' : '');

// The map view: the art, then a sign per course (a button the size of its plate, centred on its
// spot), then the flags placed once their sizes are known.
function mapView(signs, look, pick) {
  const page = el('div', 'sm-page');
  page.style.aspectRatio = `${VW} / ${VH}`;
  const openRuns = RUN_LOOK.map((_, r) => signs.some(s => s.run === r && s.open) || !signs.some(s => s.run === r));
  const NS = 'http://www.w3.org/2000/svg';
  const art = document.createElementNS(NS, 'svg');
  art.setAttribute('viewBox', `0 0 ${VW} ${VH}`); art.setAttribute('class', 'sm-art'); art.setAttribute('aria-hidden', 'true'); art.setAttribute('preserveAspectRatio', 'none');
  art.innerHTML = artSvg(openRuns);
  page.append(art);
  // the chip on each clouded run: how to open it
  RUN_LOOK.forEach((_, r) => {
    if (openRuns[r]) return;
    const first = signs.find(s => s.run === r);
    if (!first) return;
    // between the run's top two signs, so it covers neither
    const a = spot(r, first.n - 1, first.n), b = spot(r, first.n - 2, first.n);
    const chip = el('span', 'sm-lock', first.why);
    chip.style.left = ((a.x + b.x) / 2 / VW * 100).toFixed(2) + '%';
    chip.style.top = ((a.y + b.y) / 2 / VH * 100).toFixed(3) + '%';
    page.append(chip);
  });
  for (const s of signs) {
    if (!s.open && look.locked === 'hide') continue;
    const p = posOf(s);
    const b = el('button', signClass('sm-sign', s));
    b.type = 'button';
    b.style.left = (p.x / VW * 100).toFixed(2) + '%';
    b.style.top = (p.y / VH * 100).toFixed(3) + '%';
    b.append(plateOf(s));
    if (s.open) b.append(el('span', 'sm-flag', s.name));
    b.setAttribute('aria-label', labelOf(s));
    b.addEventListener('click', () => pick(s));
    page.append(b);
  }
  return page;
}
// Puts every flag beside its plate, clear of the others (needs the page laid out).
export function placeFlags(page) {
  const W = page.clientWidth, H = page.clientHeight;
  if (!W) return;
  const pr = page.getBoundingClientRect();
  for (const c of page.querySelectorAll('.sm-lock')) {     // keep each chip on the page
    c.style.marginLeft = '0px';
    const q = c.getBoundingClientRect(), over = Math.max(0, pr.left + 6 - q.left) - Math.max(0, q.right - (pr.right - 6));
    c.style.marginLeft = over + 'px';
  }
  const fixed = [...page.querySelectorAll('.sm-lock')].map(c => { const q = c.getBoundingClientRect(); return { x0: q.left - pr.left, y0: q.top - pr.top, x1: q.right - pr.left, y1: q.bottom - pr.top }; });
  const signs = [...page.querySelectorAll('.sm-sign')];
  const items = signs.map(b => { const f = b.querySelector('.sm-flag'); return { x: b.offsetLeft + 12, y: b.offsetTop + 12, w: f ? f.offsetWidth : 0, h: f ? f.offsetHeight : 0 }; });
  const { at } = place(items, W, H, fixed);
  signs.forEach((b, i) => { const f = b.querySelector('.sm-flag'); if (f && at[i]) { f.style.left = (at[i].dx + 12).toFixed(1) + 'px'; f.style.top = (at[i].dy + 12).toFixed(1) + 'px'; } });
}

// The list view: the same signs and plates, run by run, top to bottom.
function listView(signs, look, pick, runNames) {
  const page = el('div', 'sm-list');
  const tag = s => {
    const t = el('span', 'sm-tag');
    t.append(el('b', null, s.name));
    const sub = subOf(s, look.marks, true);
    if (sub) t.append(el('small', null, sub));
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
    if (line) h.append(el('small', null, line));
    sec.append(h, ...rows);
    return sec;
  };
  const daily = signs.find(s => s.run === 'daily'), open = signs.find(s => s.run === 'open');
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

// Glide: the map opens at the lodge and glides up to where you are (or opens there at once
// with Reduce Motion). A touch stops the glide.
function glide(scroll, to) {
  const from = scroll.scrollTop, reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || Math.abs(to - from) < 40) { scroll.scrollTop = to; return; }
  let t0 = 0, stop = false;
  const halt = () => { stop = true; };
  for (const e of ['pointerdown', 'wheel', 'touchstart']) scroll.addEventListener(e, halt, { once: true, passive: true });
  const dur = Math.min(1400, 600 + Math.abs(to - from) * 0.6);
  const step = ts => {
    if (stop) return;
    if (!t0) t0 = ts;
    const u = Math.min(1, (ts - t0) / dur), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    scroll.scrollTop = from + (to - from) * e;
    if (u < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// signs: [{ id, run (0-5, 'daily', 'open'), k, n, name, runName, open, why, medal, goals: [met, of], best, here }]
// opts: { look: { locked: 'rope'|'hide'|'fog', marks: 'full'|'medal'|'name', open: 'here'|'lodge'|'top', text: px },
//         view: 'map'|'list', runs: run names in order, onPick(sign), onView(view), onClose, title }
export function trailMap(signs, opts = {}) {
  const look = { locked: 'cloud', marks: 'full', open: 'here', text: 13, ...(opts.look || {}) };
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
  const show = (view, arrive) => {
    bMap.setAttribute('aria-pressed', String(view === 'map')); bList.setAttribute('aria-pressed', String(view === 'list'));
    const page = view === 'list' ? listView(signs, look, pick, opts.runs || []) : mapView(signs, look, pick);
    scroll.replaceChildren(page);
    requestAnimationFrame(() => {
      const here = page.querySelector('.here');
      if (view === 'list') { scroll.scrollTop = here && look.open === 'here' ? Math.max(0, here.offsetTop - scroll.clientHeight * 0.4) : 0; return; }
      placeFlags(page);
      const bottom = page.scrollHeight - scroll.clientHeight;
      const to = look.open === 'top' ? 0 : look.open === 'here' && here ? Math.max(0, Math.min(bottom, here.offsetTop - scroll.clientHeight * 0.5)) : bottom;
      if (arrive) { scroll.scrollTop = bottom; glide(scroll, to); } else scroll.scrollTop = to;
    });
  };
  bMap.addEventListener('click', () => { show('map', false); opts.onView && opts.onView('map'); });
  bList.addEventListener('click', () => { show('list'); opts.onView && opts.onView('list'); });
  show(opts.view === 'list' ? 'list' : 'map', true);
  // names change size with the page (a turned phone): place the flags again
  if (typeof ResizeObserver === 'function') {
    let w = 0;
    new ResizeObserver(() => { const p = scroll.querySelector('.sm-page'); if (p && p.clientWidth !== w) { w = p.clientWidth; placeFlags(p); } }).observe(scroll);
  }
  return root;
}
