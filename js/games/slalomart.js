// Slalom's drawing: the slope, seen from above, on a canvas. The skier stays a quarter of
// the way down the screen and the hill slides up past it. Nothing here knows the rules.

import * as P from './slalompaper.js';
import * as E from './slalomedges.js';
import * as C from './slalomcrest.js';
import * as N from './slalomsnow.js';
import * as T from './slalomterrain.js';
import * as TR from './slalomtrees.js';
import * as TH from './slalomthings.js';
import * as K from './slalomkit.js';
export { GROUND, GROUND_V1, setGround } from './slalomsnow.js';
import { drawSkier, skierStep, skierState } from './slalomskier.js';
// each run keeps its own skier's motion (the start card's little run is a run of its own)
const MOTION = new WeakMap();
const motionOf = S => { let m = MOTION.get(S); if (!m) MOTION.set(S, (m = skierState())); return m; };
export { SKIER, SKIER_V1, setSkier, FALLEN, FALLEN_V1, setFallen } from './slalomskier.js';
import { SKIER, FALLEN } from './slalomskier.js';
import { FALL, TUNE, hitRadius, under, ICE, MOGULS, BERM, BANKS, bankAt, FORKS, CHUTE, JUMPS, LANDED, BONUS, HINT, MISS, MISS_FOR, PENALTY, timed, creekY, WALL, onWall, FLATS, onFlat, SLUSH, onSlush, POND, pondAt, skied, GUST, gustAt } from './slalom.js';
export { MOGULS, MOGULS_V1, setMoguls } from './slalom.js';
export { EDGES, setEdges } from './slalomedges.js';
export { CREST, CREST_V1, setCrest } from './slalomcrest.js';
export { LIFE, setLife, FLAG, FLAG_V1, WOODS, WOODS_V1, LIFT, LIFT_V1 } from './slalompaper.js';
export { TUNE } from './slalom.js';
// How gates show. next: which gate is next ('dots', a faint dotted line across it, as through
// 0.50.0; 'bold', a solid brass line; 'depth', the dotted line and later gates a little paler;
// 'none'). made: a gate made ('fade', as before; 'ring', a brass ring spreads from it; 'flash',
// its line flashes green). missed: 'x' (a red cross, as before), 'limp' (its flags go slack and
// grey), 'both'. marks: the side to pass a single flag ('chevrons', as before; 'arc', a dotted
// sweep round the pole; 'none'). size: how big poles are drawn; after: how strong a gate stays
// once passed.
export const GATES_V1 = { next: 'dots', made: 'fade', missed: 'x', marks: 'chevrons', size: 1.35, after: 0.45 };
// Jack's picks (2026-12-12): a brass line on the next gate, a brass ring for a gate made, slack
// grey flags (no cross) for a gate missed; pennants, sizes and wind as before.
export const GATES = { ...GATES_V1, next: 'bold', made: 'ring', missed: 'limp' };
export const setGates = o => Object.assign(GATES, o);

const GHOST = '70,140,200', GO = '#1d6b46';     // the ghost's ice blue; ahead of it
const INK = '#1c1917', RED = '#a52a21', NAVY = '#213a5c', BRASS = '#c9a55b';
export const SKIER_AT = 0.25;      // how far down the screen the skier is drawn
// Things are drawn a little larger than the rules count them, so a near miss is a miss.

// A number from 0 to 1 that is always the same for the same n: for the marks in the snow.
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// The ghost of the best run: no skier, so it can't be taken for yours. A soft ice-blue
// light with a short fading tail of where it just was, as strong as p.show (0 to 1).
function wisp(g, u, p, sx, sy) {
  const k = 0.45 * p.show, pts = [...(p.tail || []), p];
  g.lineCap = 'butt';
  for (let i = 1; i < pts.length; i++) {
    const f = i / pts.length;
    g.strokeStyle = `rgba(${GHOST},${k * f * 0.9})`; g.lineWidth = u * (0.4 + 1.6 * f);
    g.beginPath(); g.moveTo(sx(pts[i - 1].x), sy(pts[i - 1].y)); g.lineTo(sx(pts[i].x), sy(pts[i].y)); g.stroke();
  }
  const x = sx(p.x), y = sy(p.y), r = 3.2 * u, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${GHOST},${Math.min(1, k * 1.9)})`); gr.addColorStop(0.35, `rgba(${GHOST},${k * 0.9})`); gr.addColorStop(1, `rgba(${GHOST},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}


// The three marks in the snow on the side to pass a single flag.
function singleMarks(g, u, color, dir, fade) {
  g.strokeStyle = color; g.lineWidth = 0.5 * u; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [0, 1, 2]) {
    const x = dir * (2.6 + k * 2.1) * u;
    g.globalAlpha = fade * (0.75 - k * 0.2);
    g.beginPath(); g.moveTo(x, -1.1 * u); g.lineTo(x + dir * 1.0 * u, 0); g.lineTo(x, 1.1 * u); g.stroke();
  }
  g.globalAlpha = 1;
}

// A dotted sweep round the pole on the side to pass it, ending in an arrowhead.
function arcMarks(g, u, color, dir, fade) {
  g.strokeStyle = color; g.lineWidth = 0.42 * u; g.lineCap = 'round'; g.globalAlpha = fade * 0.7;
  g.setLineDash([0.7 * u, 0.9 * u]);
  g.beginPath(); g.ellipse(0, 0, 4.2 * u, 2.6 * u, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5, dir < 0); g.stroke();
  g.setLineDash([]);
  g.beginPath(); g.moveTo(dir * 0.9 * u, 1.8 * u); g.lineTo(0, 2.6 * u); g.lineTo(dir * 0.9 * u, 3.4 * u); g.stroke();
  g.globalAlpha = 1;
}
const mixHex = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

// Deep snow (a heap of loose snow) or ice (pale blue, set a little into the slope): pieces of
// paper with ragged edges that differ from patch to patch.
// Deep snow and ice. deep: 'today' (heaped paper layers, as through 0.50.0) or 'pillow' (soft
// unbroken powder, lit on its upper-left edge, its lee in soft shade). ice: 'today' (a sunk
// cut with ice laid in it) or 'glazed' (flush with the snow, glossy, wind-scoured, with the
// scrape marks of edges). sink: skis disappear into deep snow. marks: your tracks change with
// what you're on: one trench through deep snow, faint scrapes on ice. (Spray off deep snow is
// LIFE.plume.)
export const SURF_V1 = { deep: 'today', ice: 'today', sink: false, marks: false };
export const SURF = { ...SURF_V1, deep: 'pillow', ice: 'glazed', sink: true, marks: true };   // Jack's picks, 2026-12-12
export const setSurf = o => Object.assign(SURF, o);
const inP = (p, x, y) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1;
function patch(g, u, p, n) {
  const rx = p.rx * u, ry = p.ry * u;
  const blob = (fx, fy, k) => {
    for (let i = 0; i <= 18; i++) { const a = (i / 18) * 6.283, r = 1 + (hash(n + (i % 18) * 1.7 + k) - 0.5) * 0.14, x = Math.cos(a) * rx * fx * r, y = Math.sin(a) * ry * fy * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath();
  };
  // the same outline, but drawn as one smooth curve (no corners), for powder and glare ice
  const smooth = (fx, fy, k) => {
    const pts = [];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, r = 1 + (hash(n + i * 1.7 + k) - 0.5) * 0.14; pts.push({ x: Math.cos(a) * rx * fx * r, y: Math.sin(a) * ry * fy * r }); }
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    let m = mid(pts[17], pts[0]); g.moveTo(m.x, m.y);
    for (let i = 0; i < 18; i++) { const b = pts[i], c = mid(b, pts[(i + 1) % 18]); g.quadraticCurveTo(b.x, b.y, c.x, c.y); }
    g.closePath();
  };
  if (p.kind === 'ice' && SURF.ice === 'glazed') {
    // glare ice, flush with the snow: a feathered edge, a glossy grey-blue sheet with a sheen
    // across it, and the long scrapes of edges down the fall line
    g.fillStyle = 'rgba(196,214,228,.55)'; g.beginPath(); g.save(); g.scale(1.07, 1.1); smooth(1, 1, 0); g.restore(); g.fill();
    const sheet = g.createLinearGradient(-rx, -ry, rx, ry);
    sheet.addColorStop(0, '#d6e6f0'); sheet.addColorStop(0.45, '#aac6da'); sheet.addColorStop(1, '#c6dbe8');
    g.fillStyle = sheet; g.beginPath(); smooth(1, 1, 0); g.fill();
    g.save(); g.beginPath(); smooth(1, 1, 0); g.clip();
    const sheen = g.createLinearGradient(-rx * 0.6, -ry, rx * 0.2, ry * 0.4);
    sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.55)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(-rx, -ry, rx * 2, ry * 2);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.14 * u; g.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const x = (hash(n + k * 1.3) - 0.5) * rx * 1.6, bend = (hash(n + k + 0.4) - 0.5) * 3 * u;
      g.beginPath(); g.moveTo(x, -ry); g.quadraticCurveTo(x + bend, 0, x - bend * 0.5, ry); g.stroke();
    }
    g.restore();
  } else if (p.kind === 'ice') {
    // the cut in the snow, then the ice laid in it, then slivers of light on the ice
    g.fillStyle = 'rgba(86,128,166,.5)'; g.beginPath(); blob(1, 1, 0); g.fill();
    g.save(); g.translate(0.45 * u, 0.55 * u); g.fillStyle = '#bfdbed'; g.beginPath(); blob(0.95, 0.93, 0); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.92)';
    for (let k = 0; k < 4; k++) {
      const x = (hash(n + k) - 0.5) * rx * 1.1, y = (hash(n + k + 0.3) - 0.5) * ry, len = (2 + hash(n + k + 0.6) * 3) * u;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y - len * 0.55); g.lineTo(x + len + 0.5 * u, y - len * 0.55 + 0.25 * u); g.lineTo(x + 0.5 * u, y + 0.3 * u); g.closePath(); g.fill();
    }
  } else if (SURF.deep === 'pillow') {
    // deep powder: an unbroken field of it, barely raised, white with a soft fuzzy rim, its
    // surface dimpled by the wind, a faint shade along its lower edge
    g.save(); g.translate(0.35 * u, 0.5 * u); g.fillStyle = 'rgba(130,155,184,.13)'; g.beginPath(); smooth(1, 1, 0); g.fill(); g.restore();
    g.fillStyle = '#fdfdfc'; g.beginPath(); smooth(1, 1, 0); g.fill();
    for (let i = 0; i < 26; i++) {
      // the fuzzy rim: soft tufts along the edge
      const a = (i / 26) * 6.283 + hash(n + i) * 0.2, r = 0.97 + (hash(n + i * 1.7) - 0.5) * 0.12;
      g.fillStyle = 'rgba(253,253,252,.95)'; g.beginPath(); g.arc(Math.cos(a) * rx * r, Math.sin(a) * ry * r, (0.6 + hash(n + i + 0.3) * 0.6) * u, 0, 7); g.fill();
    }
    g.save(); g.beginPath(); smooth(1, 1, 0); g.clip();
    g.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      // wind dimples: a soft shade under each, a lit lip above
      const x = (hash(n + k * 2.3) - 0.5) * rx * 1.5, y = (hash(n + k + 0.7) - 0.5) * ry * 1.5, len = (2.5 + hash(n + k + 0.2) * 3.5) * u;
      g.strokeStyle = 'rgba(140,165,192,.16)'; g.lineWidth = 0.45 * u;
      g.beginPath(); g.moveTo(x - len / 2, y + 0.2 * u); g.quadraticCurveTo(x, y - 0.6 * u, x + len / 2, y + 0.2 * u); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.3 * u;
      g.beginPath(); g.moveTo(x - len / 2, y - 0.25 * u); g.quadraticCurveTo(x, y - 1.05 * u, x + len / 2, y - 0.25 * u); g.stroke();
    }
    g.restore();
  } else {
    // loose snow in three heaped layers, with clumps lying on top
    P.layer(g, u, () => blob(1, 1, 0), 'snow', '#eef2f6', 0.5);
    P.layer(g, u, () => { g.save(); g.translate(-0.4 * u, -0.5 * u); blob(0.72, 0.68, 3); g.restore(); }, 'snow', P.SNOW, 0.5);
    for (let k = 0; k < 9; k++) {
      const a = hash(n + k) * 6.283, d = Math.sqrt(hash(n + k + 0.5)) * 0.7;
      P.layer(g, u, () => g.ellipse(Math.cos(a) * rx * d, Math.sin(a) * ry * d, 0.7 * u, 0.45 * u, 0, 0, 7), 'snow', P.SNOW, 0.35);
    }
  }
}

// An off-camber tilt: the snow falls away to one side (p.side). Paper layers stepping down
// toward the low side, each a shade deeper, lines that follow the tilt, and loose snow that
// has slid down it.
function camber(g, u, p, n) {
  const rx = p.rx * u, ry = p.ry * u, sd = p.side;
  // the shade of the tilt: soft-edged, deepest toward the low side, fading into the slope
  g.save(); g.scale(1, ry / rx);
  const sh = g.createRadialGradient(sd * rx * 0.45, 0, 0, sd * rx * 0.2, 0, rx * 1.05);
  sh.addColorStop(0, 'rgba(120,148,178,.62)'); sh.addColorStop(0.55, 'rgba(152,176,200,.4)'); sh.addColorStop(1, 'rgba(200,216,230,0)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, rx * 1.05, 0, 7); g.fill();
  g.restore();
  // steps down: thin paper edges that run down the hill, bending toward the low side, each
  // a shade deeper, fading out at their ends
  for (let k = 0; k < 3; k++) {
    const x0 = sd * rx * (-0.3 + k * 0.34), bend = sd * rx * 0.16, len = ry * (0.95 - Math.abs(k - 1) * 0.15);
    const fade = (c, a) => { const gr = g.createLinearGradient(0, -len, 0, len); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.5, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); return gr; };
    g.lineCap = 'round';
    g.strokeStyle = fade(`${104 - k * 14},${130 - k * 14},${158 - k * 12}`, 0.7 + k * 0.1); g.lineWidth = (0.34 + k * 0.08) * u;
    g.beginPath(); g.moveTo(x0 - bend, -len); g.quadraticCurveTo(x0 + bend, 0, x0 - bend, len); g.stroke();
    g.strokeStyle = fade('255,255,255', 1); g.lineWidth = 0.22 * u;
    const o = -sd * 0.4 * u;
    g.beginPath(); g.moveTo(x0 - bend + o, -len); g.quadraticCurveTo(x0 + bend + o, 0, x0 - bend + o, len); g.stroke();
  }
  // snow that has slid down the tilt: short streaks, each ending in a small clump
  for (let k = 0; k < 8; k++) {
    const a = hash(n + k * 2.1) * 6.283, d = Math.sqrt(hash(n + k + 0.6)) * 0.75, x = Math.cos(a) * rx * d, y = Math.sin(a) * ry * d, len = (1.6 + hash(n + k + 0.3) * 1.6) * u;
    g.strokeStyle = 'rgba(130,156,182,.4)'; g.lineWidth = 0.16 * u;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + sd * len, y + len * 0.35); g.stroke();
    g.fillStyle = 'rgba(253,253,250,.95)'; g.beginPath(); g.ellipse(x + sd * len, y + len * 0.35, 0.45 * u, 0.3 * u, 0, 0, 7); g.fill();
  }
}

// The wall: a steep pitch across the whole slope from y0 to y1 (screen pixels). At its top
// the snow rolls over (a bright lip with shade under it, as the slope drops away); down it,
// long sluff lines run straight down the fall line, and the pitch is a shade deeper than
// the snow above; at its foot it eases out.
function steepPitch(g, u, w, y0, y1, n) {
  if (WALL.look === 'face') return steepFace(g, u, w, y0, y1, n);
  const h = y1 - y0;
  const body = g.createLinearGradient(0, y0, 0, y1);
  body.addColorStop(0, 'rgba(120,146,172,.3)'); body.addColorStop(0.12, 'rgba(150,172,195,.2)'); body.addColorStop(0.85, 'rgba(165,186,206,.14)'); body.addColorStop(1, 'rgba(180,198,216,0)');
  g.fillStyle = body; g.fillRect(0, y0, w, h);
  // sluff lines down the fall line
  g.lineCap = 'round';
  const k = Math.round(w / (4.5 * u));
  for (let i = 0; i < k; i++) {
    const x = (i + 0.2 + hash(n + i) * 0.6) * w / k, len = h * (0.35 + hash(n + i + 0.5) * 0.55), top = y0 + 1.5 * u + hash(n + i + 0.2) * (h - len - 2 * u);
    const gr = g.createLinearGradient(0, top, 0, top + len);
    gr.addColorStop(0, 'rgba(126,152,178,0)'); gr.addColorStop(0.3, 'rgba(126,152,178,.35)'); gr.addColorStop(1, 'rgba(126,152,178,0)');
    g.strokeStyle = gr; g.lineWidth = (0.18 + hash(n + i + 0.7) * 0.14) * u;
    g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + (hash(n + i + 0.9) - 0.5) * 1.2 * u, top + len / 2, x, top + len); g.stroke();
    // a little pile of sluff at its foot
    g.fillStyle = 'rgba(253,253,250,.9)'; g.beginPath(); g.ellipse(x, top + len, 0.55 * u, 0.32 * u, 0, 0, 7); g.fill();
  }
  // the lip: snow rolling over, bright, with the shade of the drop just under it
  const lip = g.createLinearGradient(0, y0 - 1.2 * u, 0, y0 + 2.4 * u);
  lip.addColorStop(0, 'rgba(255,255,255,0)'); lip.addColorStop(0.35, 'rgba(255,255,255,.95)'); lip.addColorStop(0.5, 'rgba(120,146,172,.45)'); lip.addColorStop(1, 'rgba(120,146,172,0)');
  g.fillStyle = lip; g.fillRect(0, y0 - 1.2 * u, w, 3.6 * u);
  g.strokeStyle = 'rgba(96,122,148,.55)'; g.lineWidth = 0.2 * u;
  g.beginPath(); for (let x = 0; x <= w; x += 2 * u) { const y = y0 + 0.35 * u + Math.sin(x / (7 * u) + n) * 0.25 * u; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
}

// The wall drawn as a face: the hill drops a paper layer here. The lip is the upper sheet's
// torn edge, bright, throwing a hard shadow down the face; the face itself lies in shade
// (it turns away from the sun), hachured down the fall line as maps draw a steep slope; at its
// foot the runout flattens out bright again.
function steepFace(g, u, w, y0, y1, n) {
  const h = y1 - y0;
  // the face in shade, deepest just under the lip, easing out over the runout
  const body = g.createLinearGradient(0, y0, 0, y1);
  body.addColorStop(0, 'rgba(84,110,142,.46)'); body.addColorStop(0.18, 'rgba(98,124,156,.36)');
  body.addColorStop(0.75, 'rgba(120,144,172,.24)'); body.addColorStop(1, 'rgba(150,172,196,0)');
  g.fillStyle = body; g.fillRect(0, y0, w, h);
  // hachures: slim wedges down the fall line, broad end up, thick and close near the lip,
  // thinning and fading down the face
  const cols = Math.round(w / (3.2 * u)), rows = Math.max(2, Math.round(h / (5.5 * u)));
  for (let r = 0; r < rows; r++) {
    const f = r / rows, yy = y0 + 1.4 * u + r * (h - 2 * u) / rows;
    g.fillStyle = `rgba(58,84,118,${(0.42 - 0.3 * f).toFixed(3)})`;
    g.beginPath();
    for (let i = 0; i < cols; i++) {
      const q = hash(n + r * 31 + i * 7);
      if (q < 0.18) continue;                      // gaps, so it reads as texture, not a grid
      const x = (i + (r % 2) * 0.5 + (hash(n + r * 13 + i) - 0.5) * 0.6) * w / cols, y = yy + (hash(n + r * 17 + i * 3) - 0.5) * 1.4 * u;
      const len = (2.2 + 2.4 * q) * (1 - 0.45 * f) * u, half = (0.32 - 0.12 * f) * u * (0.7 + 0.6 * hash(n + i + r * 5));
      g.moveTo(x - half, y); g.lineTo(x + half, y); g.lineTo(x + (hash(n + i * 3 + r) - 0.5) * 0.4 * u, y + len); g.closePath();
    }
    g.fill();
  }
  // the runout: the slope flattening, lit again
  const run = g.createLinearGradient(0, y1 - 4 * u, 0, y1 + 3 * u);
  run.addColorStop(0, 'rgba(255,255,255,0)'); run.addColorStop(0.6, 'rgba(255,255,252,.5)'); run.addColorStop(1, 'rgba(255,255,252,0)');
  g.fillStyle = run; g.fillRect(0, y1 - 4 * u, w, 7 * u);
  // the lip: the upper sheet's scalloped edge with its hard shadow cast down the face
  const edge = x => y0 + 0.25 * u + Math.sin(x / (5.5 * u) + n) * 0.45 * u + Math.sin(x / (2.1 * u) + n * 3) * 0.18 * u;
  const shade = g.createLinearGradient(0, y0, 0, y0 + 3.2 * u);
  shade.addColorStop(0, 'rgba(40,62,92,.6)'); shade.addColorStop(1, 'rgba(40,62,92,0)');
  g.fillStyle = shade; g.beginPath(); g.moveTo(0, edge(0));
  for (let x = 0; x <= w + u; x += u) g.lineTo(x, edge(x) + 0.5 * u);
  g.lineTo(w, y0 + 3.2 * u); g.lineTo(0, y0 + 3.2 * u); g.closePath(); g.fill();
  // the upper sheet itself, bright snow right up to its edge
  const top = g.createLinearGradient(0, y0 - 3 * u, 0, y0);
  top.addColorStop(0, 'rgba(255,255,255,0)'); top.addColorStop(1, 'rgba(255,255,255,.95)');
  g.fillStyle = top; g.beginPath(); g.moveTo(0, y0 - 3 * u); g.lineTo(w, y0 - 3 * u);
  for (let x = w + u; x >= 0; x -= u) g.lineTo(x, edge(x));
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(70,96,126,.8)'; g.lineWidth = 0.22 * u;
  g.beginPath(); for (let x = 0; x <= w + u; x += u) x ? g.lineTo(x, edge(x)) : g.moveTo(x, edge(x)); g.stroke();
}

// A flat: the hill levels out. Warm low spring sun lies across it, wide level lines run
// across it (the opposite of a wall's hachures), soft sun cups dimple it, and the bend
// where the slope eases into it shows as a cool band fading down onto the flat.
function flatStretch(g, u, w, y0, y1, n) {
  const h = y1 - y0;
  const warm = g.createLinearGradient(0, y0, 0, y1);
  warm.addColorStop(0, 'rgba(255,236,196,0)'); warm.addColorStop(0.12, 'rgba(255,236,196,.42)');
  warm.addColorStop(0.88, 'rgba(255,236,196,.42)'); warm.addColorStop(1, 'rgba(255,236,196,0)');
  g.fillStyle = warm; g.fillRect(0, y0, w, h);
  if (FLATS.look !== 'level') return;
  // the bend into the flat: a cool band, fading down
  const bend = g.createLinearGradient(0, y0 - 2 * u, 0, y0 + 4 * u);
  bend.addColorStop(0, 'rgba(150,172,198,0)'); bend.addColorStop(0.35, 'rgba(150,172,198,.32)'); bend.addColorStop(1, 'rgba(150,172,198,0)');
  g.fillStyle = bend; g.fillRect(0, y0 - 2 * u, w, 6 * u);
  // level lines across, gently wavy, far apart
  g.lineCap = 'round';
  for (let y = y0 + 6 * u, i = 0; y < y1 - 3 * u; y += 7 * u, i++) {
    g.strokeStyle = 'rgba(176,150,110,.28)'; g.lineWidth = 0.22 * u;
    g.beginPath();
    for (let x = -u; x <= w + u; x += 2 * u) { const yy = y + Math.sin(x / (9 * u) + n + i * 1.7) * 0.6 * u; x > -u ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
  // sun cups: shallow dimples, lit on their far (lower) rim
  const cups = Math.round(w * h / (60 * u * u));
  for (let i = 0; i < cups; i++) {
    const x = hash(n + i * 3.1) * w, y = y0 + 2 * u + hash(n + i * 5.7) * (h - 4 * u), r = (0.6 + hash(n + i) * 0.6) * u;
    g.fillStyle = 'rgba(196,176,140,.22)'; g.beginPath(); g.ellipse(x, y - 0.15 * r, r, r * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,252,240,.7)'; g.beginPath(); g.ellipse(x, y + 0.35 * r, r * 0.8, r * 0.25, 0, 0, Math.PI); g.fill();
  }
  // where the slope picks up again below: a bright rollover line
  const roll = g.createLinearGradient(0, y1 - 1.5 * u, 0, y1 + 2 * u);
  roll.addColorStop(0, 'rgba(255,255,255,0)'); roll.addColorStop(0.45, 'rgba(255,255,255,.75)'); roll.addColorStop(1, 'rgba(170,190,212,0)');
  g.fillStyle = roll; g.fillRect(0, y1 - 1.5 * u, w, 3.5 * u);
}

// Slush: heavy wet spring snow, darker than the snow round it and soaked grey, heaped into
// rounded piles, with water lying in the hollows. (Old ski grooves drawn in it were
// distracting: Jack, 2026-12-13.)
function slushStretch(g, u, w, y0, y1, n) {
  const h = y1 - y0;
  const edge = (x, y, k) => y + (Math.sin(x / (4 * u) + n * k) * 1.1 + Math.sin(x / (1.7 * u) + n * 2 * k) * 0.5) * u;
  g.save();
  g.beginPath(); g.moveTo(0, edge(0, y0, 1));
  for (let x = 0; x <= w + u; x += u) g.lineTo(x, edge(x, y0, 1));
  for (let x = w + u; x >= 0; x -= u) g.lineTo(x, edge(x, y1, 3));
  g.closePath();
  g.fillStyle = 'rgba(168,164,146,.5)'; g.fill();
  g.strokeStyle = 'rgba(126,120,100,.5)'; g.lineWidth = 0.3 * u; g.stroke();
  if (SLUSH.look !== 'mash') { g.restore(); return; }
  g.clip();
  // rounded piles, shaded low right, lit high left
  const cl = Math.round(w * h / (34 * u * u));
  for (let i = 0; i < cl; i++) {
    const x = hash(n + i * 2.3) * w, y = y0 + hash(n + i * 4.1) * h, r = (0.9 + hash(n + i * 1.7) * 1.4) * u;
    // soft heaps, flattened and blurred at the edge, so they read as mush and never as rocks
    g.fillStyle = 'rgba(110,104,86,.22)'; g.beginPath(); g.ellipse(x + 0.25 * r, y + 0.3 * r, r * 1.3, r * 0.62, 0, 0, 7); g.fill();
    const pg = g.createRadialGradient(x - 0.3 * r, y - 0.2 * r, 0, x, y, r * 1.2);
    pg.addColorStop(0, 'rgba(250,248,240,.9)'); pg.addColorStop(0.7, 'rgba(214,208,190,.75)'); pg.addColorStop(1, 'rgba(200,194,176,0)');
    g.fillStyle = pg; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.6, 0, 0, 7); g.fill();
  }
  // water lying in the hollows: blue-grey pools with a bright glint
  for (let i = 0; i < Math.round(w * h / (220 * u * u)); i++) {
    const x = hash(n + i * 7.7) * w, y = y0 + hash(n + i * 3.9) * h, r = (1.6 + hash(n + i * 6.1) * 1.8) * u;
    g.fillStyle = 'rgba(120,150,176,.55)'; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.6, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x - 0.4 * r, y - 0.15 * r, r * 0.6, r * 0.12, -0.1, 0, 7); g.fill();
  }
  g.restore();
}
// In slush the skis are down in it: slush over the tips and tails. As a yank nears a grab, slush
// heaps up in front of the skis (warn), and turning throws clumps off the outside ski.
function inSlush(g, u, S, L, head) {
  g.save(); g.rotate(head);
  const strain = SLUSH.warn ? Math.max(0, Math.min(1, ((S.lat || 0) / SLUSH.grab - 0.45) / 0.55)) : 0;
  // just the tips and tails go under (small, so the skier stays clear: Jack's screenshot, 2026-12-13)
  for (const [y, r] of [[3.9, 0.9 + 1.4 * strain], [-3.6, 0.8]]) {
    const gr = g.createRadialGradient(0, y * L, 0, 0, y * L, r * 1.2 * L);
    gr.addColorStop(0, 'rgba(206,200,182,.95)'); gr.addColorStop(0.7, 'rgba(196,190,170,.8)'); gr.addColorStop(1, 'rgba(196,190,170,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, y * L, r * 1.2 * L, r * 0.8 * L, 0, 0, 7); g.fill();
  }
  if (strain > 0) {
    // the heap building at the tips, with a dark rim: the slush is about to grab
    g.strokeStyle = `rgba(150,70,40,${(0.25 + 0.6 * strain).toFixed(2)})`; g.lineWidth = (0.25 + 0.35 * strain) * L;
    g.beginPath(); g.ellipse(0, 4.1 * L, (1.4 + 1.8 * strain) * L, (0.8 + 1.1 * strain) * L, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
  }
  g.restore();
  // clumps off the outside ski while turning
  const k = Math.min(1, Math.abs(S.vx) / 45);
  if (k > 0.15) for (let i = 0; i < 6; i++) {
    const ph = (S.time * 3 + hash(i)) % 1, side = -Math.sign(S.vx);
    g.globalAlpha = k * (1 - ph) * 0.9;
    g.fillStyle = i % 2 ? 'rgba(214,208,190,1)' : 'rgba(160,152,128,1)';
    g.beginPath(); g.ellipse(side * (2 + 5 * ph) * u + (hash(i + 3) - 0.5) * 2 * u, (0.5 + 3 * ph * ph) * u - 2 * ph * u, (0.4 + 0.3 * hash(i + 1)) * u, 0.3 * u, 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
// Slush thrown up when it grabs the skis: heavy clumps, flung out and falling back.
function slushSplat(g, u, S) {
  const e = S.time - S.grabAt;
  if (!(e >= 0 && e < 0.5)) return;
  const q = e / 0.5;
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (hash(i * 3 + Math.floor(S.grabAt * 10)) - 0.5) * 2.6, d = (2 + 6 * q) * (0.7 + 0.5 * hash(i)) * u;
    g.globalAlpha = 1 - q;
    g.fillStyle = i % 3 ? 'rgba(220,212,190,1)' : 'rgba(170,158,130,1)';
    g.beginPath(); g.ellipse(Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.6 + 1.5 * u + 4 * q * q * u, (0.5 + 0.4 * hash(i + 2)) * u, (0.35 + 0.3 * hash(i + 4)) * u, 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}

// A meltwater pond across the hill: a ragged shore of soaked grey snow, then water, pale at the
// edge and deep blue in the middle, with the sky's light lying across it in bands, ripples
// drifting, and a few floating chunks of old snow. 'plain': just the water.
function pondWater(g, u, w, y0, y1, n, t) {
  const edge = (x, y, k, d) => y + d * (Math.sin(x / (5 * u) + n * k) * 1.2 + Math.sin(x / (2.1 * u) + n * 2.3 * k) * 0.5) * u;
  const shape = (pad) => {
    g.beginPath(); g.moveTo(-u, edge(-u, y0 - pad, 1, 1));
    for (let x = 0; x <= w + 2 * u; x += u) g.lineTo(x, edge(x, y0 - pad, 1, 1));
    for (let x = w + 2 * u; x >= -u; x -= u) g.lineTo(x, edge(x, y1 + pad, 3, -1));
    g.closePath();
  };
  g.save();
  // the shore: wet, grey, sunk snow round the water
  shape(1.8 * u); g.fillStyle = 'rgba(150,164,174,.55)'; g.fill();
  shape(0.7 * u); g.fillStyle = 'rgba(126,150,168,.7)'; g.fill();
  shape(0);
  const h = y1 - y0, wg = g.createLinearGradient(0, y0, 0, y1);
  wg.addColorStop(0, '#9cc6dc'); wg.addColorStop(0.18, '#5f9dc2'); wg.addColorStop(0.55, '#3f7fab'); wg.addColorStop(0.85, '#5c9cc2'); wg.addColorStop(1, '#a4cde0');
  g.fillStyle = POND.look === 'plain' ? '#5a98c0' : wg; g.fill();
  if (POND.look === 'plain') { g.restore(); return; }
  g.clip();
  // the sky lying on the water: long pale bands, a little brighter to the upper left
  for (let i = 0; i < 4; i++) {
    const y = y0 + h * (0.2 + 0.2 * i) + Math.sin(t * 0.6 + i + n) * 0.4 * u;
    g.fillStyle = `rgba(255,255,255,${(0.16 - i * 0.03).toFixed(2)})`;
    g.beginPath(); g.ellipse(w * (0.3 + 0.15 * Math.sin(i * 2.1 + n)), y, w * (0.35 + 0.1 * i), 0.9 * u, 0, 0, 7); g.fill();
  }
  // ripples drifting across: thin bright arcs
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.22 * u; g.lineCap = 'round';
  const nr = Math.round(w * h / (60 * u * u));
  for (let i = 0; i < nr; i++) {
    const x = (hash(n + i * 1.9) * w + t * 2.2 * u * (0.6 + hash(n + i))) % (w + 4 * u) - 2 * u, y = y0 + 1.5 * u + hash(n + i * 3.3) * (h - 3 * u), r = (1 + hash(n + i * 2.7) * 1.4) * u;
    g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
  // a few floating chunks of old snow
  for (let i = 0; i < Math.max(1, Math.round(w * h / (700 * u * u))); i++) {
    const x = hash(n + i * 5.3) * w, y = y0 + 2 * u + hash(n + i * 7.1) * (h - 4 * u), r = (0.7 + hash(n + i * 4.4) * 0.8) * u;
    g.fillStyle = 'rgba(40,80,110,.25)'; g.beginPath(); g.ellipse(x + 0.3 * r, y + 0.35 * r, r * 1.2, r * 0.55, 0.2, 0, 7); g.fill();
    g.fillStyle = 'rgba(246,250,252,.95)'; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.55, 0.2, 0, 7); g.fill();
  }
  // the near shore under the water: a pale shelf along each edge
  g.strokeStyle = 'rgba(220,238,246,.6)'; g.lineWidth = 0.5 * u;
  g.beginPath(); for (let x = -u; x <= w + 2 * u; x += u) g[x < 0 ? 'moveTo' : 'lineTo'](x, edge(x, y0, 1, 1) + 0.5 * u); g.stroke();
  g.beginPath(); for (let x = -u; x <= w + 2 * u; x += u) g[x < 0 ? 'moveTo' : 'lineTo'](x, edge(x, y1, 3, -1) - 0.5 * u); g.stroke();
  g.restore();
}
// Help after a sink: a lane of floats across the pond on the hint line's way over it (the thumb
// held still from the water's edge), so it's plain where to set your skis. Worked out once a pond,
// from before you reach it.
const LANES = new WeakMap();
function pondLane(g, u, S, w, sx, sy) {
  let path = LANES.get(w);
  if (!path) {
    if (S.y > w.y0 - 2 || S.down > 0) return;
    path = skied(S, 6).filter(p => p.y >= w.y0 - 3 && p.y <= w.y1 + 3);
    if (path.length < 2) return;
    LANES.set(w, path);
  }
  const xAt = y => { let i = 1; while (i < path.length - 1 && path[i].y < y) i++; const p = path[i - 1], q = path[i]; return p.x + (q.x - p.x) * Math.max(0, Math.min(1, (y - p.y) / ((q.y - p.y) || 1))); };
  const t = S.time || 0;
  for (const side of [-1, 1]) for (let y = w.y0 + 1.5; y < w.y1 - 0.5; y += 3.2) {
    const x = sx(xAt(y) + side * 2.6), py = sy(y) + Math.sin(t * 2.4 + y) * 0.15 * u;
    g.fillStyle = 'rgba(20,60,90,.3)'; g.beginPath(); g.ellipse(x + 0.2 * u, py + 0.35 * u, 0.75 * u, 0.4 * u, 0, 0, 7); g.fill();
    g.fillStyle = Math.round(y / 3.2) % 2 ? '#e2553b' : '#fff7ea'; g.beginPath(); g.arc(x, py, 0.6 * u, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,40,30,.6)'; g.lineWidth = 0.12 * u; g.stroke();
  }
}
// The wake behind a skier skimming a pond: a V of ripples spreading back from the skis.
function pondWake(g, u, S, trail, sx, sy, w) {
  const pts = (trail || []).filter(p => !p.gap && w.y0 <= p.y && p.y < w.y1);
  if (S.down === 0 && pondAt(S)) pts.push({ x: S.x, y: S.y });
  if (pts.length < 2) return;
  const head = pts[pts.length - 1];
  g.save();
  g.beginPath(); g.rect(0, sy(w.y0) - u, 4000, sy(w.y1) - sy(w.y0) + 2 * u); g.clip();
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.35 * u;
    g.beginPath();
    pts.forEach((p, i) => { const back = Math.max(0, head.y - p.y), x = sx(p.x) + side * (0.6 + back * 0.32) * u; i ? g.lineTo(x, sy(p.y)) : g.moveTo(x, sy(p.y)); });
    g.stroke();
  }
  // the furrow the skis cut, dark, closing up behind
  g.strokeStyle = 'rgba(30,70,100,.35)'; g.lineWidth = 0.9 * u;
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(sx(p.x), sy(p.y)) : g.moveTo(sx(p.x), sy(p.y)))); g.stroke();
  g.restore();
}
// Skimming: a fan of spray thrown back off the skis, big at speed, dwindling as you slow; near
// sinking the tips dip under and the water rides up over them.
function skimSpray(g, u, S, L, head, k) {
  // k: 1 at full skim, 0 at the point of sinking
  g.save(); g.rotate(head);
  if (POND.spray) for (let i = 0; i < 16; i++) {
    const ph = (S.time * 4 + hash(i * 1.7)) % 1, side = i % 2 ? 1 : -1;
    const a = side * (0.25 + 0.55 * hash(i + 5)), d = (1.5 + 7 * ph) * (0.4 + 0.6 * k) * L;
    g.globalAlpha = (1 - ph) * (0.35 + 0.6 * k);
    g.fillStyle = i % 3 ? '#ffffff' : '#d6ecf6';
    g.beginPath(); g.arc(Math.sin(a) * d, -3 * L - Math.cos(a) * d * 0.9, (0.25 + 0.3 * hash(i + 2)) * L * (0.6 + 0.6 * k), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // the bow: water piling at the tips, higher the slower
  const dip = 1 - k;
  g.fillStyle = `rgba(90,150,190,${(0.35 + 0.5 * dip).toFixed(2)})`;
  g.beginPath(); g.ellipse(0, 3.8 * L, (1.2 + 1.2 * dip) * L, (0.6 + 1.3 * dip) * L, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.25 * L;
  g.beginPath(); g.ellipse(0, 3.8 * L, (1.4 + 1.4 * dip) * L, (0.8 + 1.4 * dip) * L, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
  g.restore();
}
// Sunk: water up round the skier, rings spreading, and at first a big splash.
function inPond(g, u, S, L) {
  const f = S.fall, e = f ? S.time - f.at : 0;
  g.fillStyle = 'rgba(70,128,170,.82)';
  g.beginPath(); g.ellipse(0, 1.2 * L, 3.2 * L, 2 * L, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.25 * L;
  g.beginPath(); g.ellipse(0, 1.2 * L, 3.2 * L, 2 * L, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  for (let i = 0; i < 3; i++) {
    const q = ((e * 0.8 + i / 3) % 1);
    g.globalAlpha = 1 - q; g.lineWidth = 0.2 * L;
    g.beginPath(); g.ellipse(0, 1.2 * L, (3.4 + 5 * q) * L, (2.1 + 3 * q) * L, 0, 0, 7); g.stroke();
  }
  g.globalAlpha = 1;
  if (e < 0.7) {
    const q = e / 0.7;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283 + hash(i) * 0.4, d = (2 + 9 * q) * (0.7 + 0.5 * hash(i * 3 + 1)) * L;
      g.globalAlpha = 1 - q; g.fillStyle = i % 3 ? '#ffffff' : '#cfe6f2';
      g.beginPath(); g.arc(Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.7 - 5 * q * (1 - q) * L, (0.35 + 0.35 * hash(i + 7)) * L, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
}

// Skate tracks: each stroke leaves the pushing ski's mark, angled out behind the skier.
function skateTracks(g, u, S, sx, sy) {
  g.lineCap = 'round'; g.strokeStyle = 'rgba(150,132,104,.5)'; g.lineWidth = 0.35 * u;
  g.beginPath();
  for (const k of S.skates || []) {
    const x = sx(k.x), y = sy(k.y);
    g.moveTo(x - k.dir * 0.4 * u, y + 0.6 * u); g.lineTo(x - k.dir * 2.4 * u, y - 3.4 * u);
  }
  g.stroke();
}
// The skating cue: slowing on a flat, a chevron each side of the skier pulses in turn, left
// then right, the flick to make.
function skateCue(g, u, S) {
  const k = Math.max(0, Math.min(1, (30 - S.speed) / 18));
  if (k <= 0) return;
  const ph = (S.time / 0.7) % 1;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const on = side < 0 ? ph < 0.5 : ph >= 0.5, x = side * (8 + (on ? 0.8 * Math.sin(Math.PI * ((ph * 2) % 1)) : 0)) * u;
    g.globalAlpha = k * (on ? 1 : 0.35);
    for (const [col, lw] of [['rgba(255,255,255,.9)', 1.5], ['#2f4f78', 0.75]]) {
      g.strokeStyle = col; g.lineWidth = lw * u;
      for (const d of [0, 1.7]) {
        const cx = x + side * d * u;
        g.beginPath(); g.moveTo(cx - side * 1.2 * u, -2.1 * u); g.lineTo(cx + side * 0.6 * u, 0); g.lineTo(cx - side * 1.2 * u, 2.1 * u); g.stroke();
      }
    }
  }
  g.globalAlpha = 1;
}

// TRIES: earlier tries at this course, newest first. Each is a thin grey line (the newest the
// strongest, older ones fainter) with a soft scuff where it fell.
function pastTries(g, u, tries, alpha, sx, sy, top, bottom) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  tries.forEach((t, i) => {
    const a = alpha * Math.pow(0.6, i);
    if (a < 0.02 || !t.y || t.y.length < 2) return;
    g.globalAlpha = a;
    g.strokeStyle = '#5f7e98';
    g.lineWidth = Math.max(1, 0.45 * u);
    g.beginPath();
    let on = false;
    for (let j = 0; j < t.y.length; j++) {
      const y = t.y[j];
      if (y < top - 4 || y > bottom + 4) { on = false; continue; }
      if (on) g.lineTo(sx(t.x[j]), sy(y)); else { g.moveTo(sx(t.x[j]), sy(y)); on = true; }
    }
    g.stroke();
    for (const f of t.falls || []) {
      if (f.y < top - 4 || f.y > bottom + 4) continue;
      g.fillStyle = '#5f7e98';
      g.globalAlpha = a * 0.9;
      g.beginPath(); g.ellipse(sx(f.x), sy(f.y) + 1.2 * u, 2.4 * u, 1.3 * u, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5f7e98'; g.lineWidth = Math.max(1, 0.35 * u); g.globalAlpha = a * 1.2;
      const c = sx(f.x), d = sy(f.y) + 1.2 * u, r = 1.1 * u;
      g.beginPath(); g.moveTo(c - r, d - r * 0.6); g.lineTo(c + r, d + r * 0.6); g.moveTo(c + r, d - r * 0.6); g.lineTo(c - r, d + r * 0.6); g.stroke();
    }
  });
  g.restore();
}

// Wind on a wall: thin streaks rushing up past the skier, more and longer the faster.
function windStreaks(g, u, S, rush = 0) {
  const k = rush || Math.max(0, Math.min(1, (S.speed - 66) / 26)) * WALL.wind;
  if (k <= 0) return;
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const ph = (S.time * (1.6 + 0.5 * hash(i + 3)) + hash(i)) % 1;
    const x = (hash(i * 7 + 1) - 0.5) * 20 * u, y = (1 - ph * 2) * 16 * u, len = (4 + 6 * k) * u * (0.7 + 0.6 * hash(i + 9));
    g.globalAlpha = k * 0.8 * Math.sin(Math.PI * ph);
    g.strokeStyle = '#ffffff'; g.lineWidth = (0.28 + 0.16 * hash(i + 5)) * u;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - S.vx / 80 * len * 0.4, y - len); g.stroke();
  }
  g.globalAlpha = 1;
}

// A squall's band of wind: low blowing snow streaming across the hill, thickest where the gust
// peaks. Grey-blue under each white streak, so it reads on white snow (GUST.look 'drift').
function gustDrift(g, u, w, S, b, sy) {
  const y0 = sy(b.y0), y1 = sy(b.y1), n = Math.round(14 + (y1 - y0) / u * 0.9), t = S.time || 0;
  // the squall's haze: blowing snow thickening the air, a soft veil heaviest where it peaks
  const pk = Math.abs(gustAt(S, (b.y0 + b.y1) / 2)) / (GUST.push || 1);
  if (pk > 0.05) {
    const hz = g.createLinearGradient(0, y0, 0, y1);
    hz.addColorStop(0, 'rgba(232,240,248,0)'); hz.addColorStop(0.5, `rgba(232,240,248,${(0.4 * Math.min(1, pk)).toFixed(3)})`); hz.addColorStop(1, 'rgba(232,240,248,0)');
    g.fillStyle = hz; g.fillRect(0, y0, w, y1 - y0);
  }
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const hy = b.y0 + (b.y1 - b.y0) * hash(i * 5 + b.y0), k = Math.abs(gustAt(S, hy)) / (GUST.push || 1);
    if (k < 0.08) continue;
    const sp = 0.35 + 0.35 * hash(i + 11), ph = ((hash(i * 3 + 1) + t * sp) % 1);
    const x = b.dir > 0 ? -0.1 * w + ph * 1.2 * w : 1.1 * w - ph * 1.2 * w, y = sy(hy);
    const len = (5 + 11 * k) * u * (0.7 + 0.6 * hash(i + 7)), a = k * Math.sin(Math.PI * ph);
    const wob = (q) => Math.sin(q * 6 + t * 5 + i) * 0.5 * u;
    // a ribbon of blown snow: a faint grey-blue shadow under it, bright at its head, thinning
    // and fading toward its tail, with loose flakes tumbling ahead of it
    for (let j = 0; j < 2; j++) {
      const q0 = j / 2, q1 = (j + 1) / 2, f = 1 - q0 * 0.8;
      for (const [col, dy, lw, al] of [['96,124,152', 0.45, 0.5, 0.32], ['255,255,255', 0, 0.42, 0.95]]) {
        g.strokeStyle = `rgba(${col},${(a * al * f).toFixed(3)})`; g.lineWidth = lw * u * (0.45 + 0.55 * f);
        g.beginPath(); g.moveTo(x - b.dir * len * q0, y + dy * u + wob(q0)); g.lineTo(x - b.dir * len * q1, y + dy * u + wob(q1)); g.stroke();
      }
    }
    g.fillStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
    for (let j = 0; j < 3; j++) { const d = (0.6 + 1.6 * hash(i * 7 + j)) * u, fy = y + Math.sin(t * 7 + i + j * 2) * 0.7 * u; g.beginPath(); g.arc(x + b.dir * d * (j + 1), fy, (0.14 + 0.1 * hash(i + j)) * u, 0, 7); g.fill(); }
  }
}

const WIDE_ = 100;   // the hill's width in hill units (WIDE in the rules)
// A smooth line through points given in screen pixels.
function curve(g, p) {
  g.moveTo(p[0].x, p[0].y);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    g.bezierCurveTo(b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6, c.x - (d.x - b.x) / 6, c.y - (d.y - b.y) / 6, c.x, c.y);
  }
}

// Moguls: an oval of bumps, in rows BUMP apart where the rules put their tops. Each bump is
// a piece of snow-white paper, lifted.
function moguls(g, u, p) {
  if (MOGULS.layout === 'field') return mogulField(g, u, p);
  const rx = p.rx * u, ry = p.ry * u;
  g.save();
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
  g.fillStyle = 'rgba(206,218,229,.55)'; g.fillRect(-rx, -ry, 2 * rx, 2 * ry);
  const first = Math.ceil((p.y - p.ry - 3) / 6), last = Math.floor((p.y + p.ry - 3) / 6);
  for (let k = first; k <= last; k++) {
    const y = (k * 6 + 3 - p.y) * u;
    for (let i = -3; i <= 3; i++) {
      const x = (i * 6 + (k % 2 ? 3 : 0)) * u, s = 0.9 + hash(k * 7 + i) * 0.2;
      P.layer(g, u, () => g.ellipse(x - 0.2 * u, y - 0.2 * u, 2.4 * u * s, 1.2 * u * s, 0, 0, 7), 'snow', P.SNOW, 0.7);
    }
  }
  g.restore();
}

// A field of single mounds, where the rules put them (MOGULS.size apart, every other row half
// a mound across). look: 'paper' (each mound a lifted piece of paper, as the rows were) or
// 'shaded' (soft mounds lit from the upper left, troughs in blue shade). zipper: the trough
// line skiers have worn through the field, zig-zagging between the mounds.
function mogulField(g, u, p) {
  const B = MOGULS.size, R = 0.62 * B, rx = p.rx * u, ry = p.ry * u;
  g.save();
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip();
  const shaded = MOGULS.look === 'shaded';
  g.fillStyle = shaded ? 'rgba(188,205,222,.34)' : 'rgba(206,218,229,.55)'; g.fillRect(-rx, -ry, 2 * rx, 2 * ry);
  const k0 = Math.floor((p.y - p.ry) / B) - 1, k1 = Math.ceil((p.y + p.ry) / B) + 1;
  if (MOGULS.zipper) {
    // the worn line: through the gap in each row, down the middle of the patch
    g.strokeStyle = shaded ? 'rgba(150,172,196,.5)' : 'rgba(170,190,208,.6)'; g.lineWidth = 0.32 * B * u; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let k = k0; k <= k1; k++) {
      const off = ((k % 2) + 2) % 2 ? B / 2 : 0, gx = WIDE_ / 2 + off + B / 2 + Math.round((p.x - WIDE_ / 2 - off - B / 2) / B) * B;
      const X = (gx - p.x) * u, Y = (k * B + B / 2 - p.y) * u;
      k === k0 ? g.moveTo(X, Y) : g.lineTo(X, Y);
    }
    g.stroke();
  }
  for (let k = k0; k <= k1; k++) {
    const off = ((k % 2) + 2) % 2 ? B / 2 : 0, y = (k * B + B / 2 - p.y) * u;
    // a field that builds: mounds smaller near its top (as the rules have them)
    const big = 1 - (MOGULS.build || 0) * (1 - Math.max(0, Math.min(1, (k * B + B / 2 - (p.y - p.ry)) / (2 * p.ry))));
    const i0 = Math.floor((p.x - p.rx - WIDE_ / 2 - off) / B) - 1, i1 = Math.ceil((p.x + p.rx - WIDE_ / 2 - off) / B) + 1;
    for (let i = i0; i <= i1; i++) {
      const x = (WIDE_ / 2 + off + i * B - p.x) * u, s = 0.9 + hash(k * 7 + i) * 0.2, r = R * 0.7 * s * u * (0.5 + 0.5 * big);
      // turns carve mounds into lozenges, wider across the hill and slanted, alternately each row
      const rot = (off ? 0.32 : -0.32) + (hash(k * 3 + i * 5) - 0.5) * 0.25, w = r * 1.18, hgt = r * 0.72;
      if (shaded) {
        // a crisp shade on the downhill side (the trough cut by turns), then the mound, lit softly from the upper left
        g.fillStyle = `rgba(120,146,178,${0.2 * big})`; g.beginPath(); g.ellipse(x + r * 0.12, y + r * 0.3, w, hgt, rot, 0, 7); g.fill();
        const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, w);
        gr.addColorStop(0, '#fdfefe'); gr.addColorStop(0.7, '#f3f6f9'); gr.addColorStop(1, '#e3eaf1');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, w, hgt, rot, 0, 7); g.fill();
      } else {
        P.layer(g, u, () => g.ellipse(x - 0.2 * u, y - 0.2 * u, r, r * 0.55, 0, 0, 7), 'snow', P.SNOW, 0.7);
      }
    }
  }
  g.restore();
}

// A banked turn: snow heaped round the outside of a gate in three paper terraces, the
// highest at its outer edge.
function berm(g, u, p) {
  const rx = p.rx * u, ry = p.ry * u, side = p.side;
  g.save();
  g.beginPath(); g.rect(side > 0 ? -2 * u : -rx - u, -ry - u, rx + 3 * u, 2 * ry + 2 * u); g.clip();
  const band = (f, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(side * (1 - f) * rx * 0.5, 0, rx * f, ry * f, 0, 0, 7); g.fill(); };
  band(1, '#9fb4c8'); band(0.78, '#c3d1de'); band(0.55, '#e3eaf0');
  g.restore();
}

// A banked turn as a curved wall of snow, shaped as the rules have it (bankAt): it rises from
// nothing on the inside of the turn to a bright lip round the outside, lit from the upper left
// (the face toward the light bright, the other in blue shade), with the back of the lip falling
// away in shadow. marks: the grooming running round the curve, and two old ride lines high up.
// Worked out pixel by pixel once per size, then kept.
const walls = new WeakMap();
function bermWall(g, u, p) {
  if (typeof OffscreenCanvas === 'undefined' && typeof document === 'undefined') return;
  const T = g.getTransform && g.getTransform(), k = (T && Math.hypot(T.a, T.b)) || 1, side = p.side, pad = 3;
  const W = Math.ceil((p.rx + pad) * 2 * u * k), H = Math.ceil((p.ry + pad) * 2 * u * k);
  let c = walls.get(p);
  const look = (BANKS.look === 'band' ? `band${BANKS.band},${BANKS.lip}` : 'today') + BANKS.shape + BANKS.bend;
  if (!c || c.W !== W || c.H !== H || c.marks !== BERM.marks || c.look !== look) {
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const cg = cv.getContext('2d'), img = cg.createImageData(W, H), d = img.data, s = (p.rx + pad) * 2 / W;
    const Lx = -0.55, Ly = -0.83;                        // the light, from the upper left
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = i * s - p.rx - pad, y = j * s - p.ry - pad, e = (x / p.rx) ** 2 + (y / p.ry) ** 2, out = x * side;
      let r = 0, gg = 0, b = 0, a = 0;
      if (e <= 1 && out >= -2) {
        const q0 = { x: 0, y: 0, rx: p.rx, ry: p.ry, side }, h = bankAt(q0, x, y);
        const dx = (bankAt(q0, x + 0.05, y) - bankAt(q0, x - 0.05, y)) / 0.1, dy = (bankAt(q0, x, y + 0.05) - bankAt(q0, x, y - 0.05)) / 0.1;
        const lit = Math.max(-1, Math.min(1, (dx * Lx + dy * Ly) * -16));   // + facing the light
        const sh = lit < 0 ? -lit : 0, br = lit > 0 ? lit : 0;
        r = 240 - 110 * sh + 15 * br; gg = 244 - 84 * sh + 11 * br; b = 249 - 52 * sh + 6 * br;
        const crease = Math.max(0, 1 - Math.abs(h - 0.07) / 0.06);                                   // the fold where the wall leaves the slope
        r -= 34 * crease; gg -= 24 * crease; b -= 12 * crease;
        a = Math.min(1, h * 9) * (0.55 + 0.45 * Math.min(1, h * 2.2));
        if (BERM.marks && h > 0.12 && (h * 6) % 1 < 0.07) { r -= 14; gg -= 10; b -= 6; }              // grooming round the curve
        if (BANKS.look === 'band') {
          // the band to ride: packed smooth and grey-blue between two old ride lines; above it a soft overhang
          const lo = BANKS.band, hi = BANKS.lip || 1;
          if (h >= lo && h < hi) { r -= 22; gg -= 12; b -= 2; a = Math.max(a, 0.85); }
          if (BERM.marks && (Math.abs(h - lo) < 0.014 || Math.abs(h - hi) < 0.014)) { r -= 46; gg -= 34; b -= 18; a = Math.max(a, 0.9); }
          if (h >= hi && out > 0) { r += (255 - r) * 0.6; gg += (255 - gg) * 0.6; b += (255 - b) * 0.6; }
        } else if (BERM.marks && (Math.abs(h - 0.5) < 0.012 || Math.abs(h - 0.58) < 0.012)) { r -= 40; gg -= 30; b -= 18; a = Math.max(a, 0.8); }   // old ride lines
        if (e > 0.86 && out > p.rx * 0.45) { const q = (e - 0.86) / 0.14; r = r + (255 - r) * q; gg = gg + (255 - gg) * q; b = b + (255 - b) * q; a = Math.max(a, 0.95); }   // the lip
      } else if (out > 0 && e > 1 && e < 1.3) {
        // the back of the lip falls away: shade fading out
        const q = 1 - (e - 1) / 0.3; r = 112; gg = 138; b = 172; a = 0.55 * q * q * Math.min(1, out / (p.rx * 0.4));
      }
      // the inside edge melts into the slope (no hard line), and the snow has a fine grain
      if (out < 1.5) a *= Math.max(0, Math.min(1, (out + 2) / 3.5));
      const gn = (hash(i * 0.731 + j * 1.913) - 0.5) * 7; r += gn; gg += gn; b += gn * 0.6;
      const o = (j * W + i) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = Math.round(a * 255);
    }
    cg.putImageData(img, 0, 0);
    walls.set(p, c = { W, H, cv, marks: BERM.marks, look });
  }
  g.drawImage(c.cv, -(p.rx + pad) * u, -(p.ry + pad) * u, (p.rx + pad) * 2 * u, (p.ry + pad) * 2 * u);
}

// Trail signs at a fork: one at the top of each island, showing the ways either side of it:
// black diamond the narrow way, blue square the middle, green circle the wide (as on real trail
// maps: harder to easier), each with an arrow its way.
function forkSigns(q) {
  const ways = [{ x: q.x, w: q.w, k: 'narrow' }, { ...q.alt, k: 'wide' }, q.alt2 && { ...q.alt2, k: 'mid' }].filter(Boolean).sort((a, b) => a.x - b.x);
  const out = [];
  for (let i = 0; i + 1 < ways.length; i++) out.push({ x: (ways[i].x + ways[i].w / 2 + ways[i + 1].x - ways[i + 1].w / 2) / 2, y: q.y - (FORKS.split === 'grove' ? 23 : 12.5), left: ways[i].k, right: ways[i + 1].k });
  return out;
}
const SIGN_COLOR = { narrow: INK, mid: '#2b5ea8', wide: '#2f7d4a' };
// A lift tower's number on its line, counted from the bottom of the course up (as a lift's are).
function towerNo(S, t) { let n = 1; for (const o of S.obs) if (o.kind === 'tower' && o.y > t.y) n++; return n; }
function trailSign(g, u, sg) {
  g.fillStyle = 'rgba(126,150,172,.42)'; g.beginPath(); g.ellipse(0.9 * u, 0.5 * u, 3.6 * u, 0.9 * u, 0, 0, 7); g.fill();
  P.layer(g, u, () => g.rect(-0.25 * u, -4.4 * u, 0.5 * u, 4.6 * u), 'base', '#675d4f', 0.5);
  P.layer(g, u, () => g.roundRect(-4.2 * u, -7.4 * u, 8.4 * u, 3.4 * u, 0.6 * u), 'base', '#fbf8f0', 0.6);
  for (const [side, k] of [[-1, sg.left], [1, sg.right]]) {
    const cx = side * 1.55 * u, cy = -5.7 * u, r = 0.9 * u, c = SIGN_COLOR[k];
    g.fillStyle = c; g.beginPath();
    if (k === 'narrow') { g.moveTo(cx, cy - r * 1.15); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 1.15); g.lineTo(cx - r, cy); g.closePath(); }
    else if (k === 'mid') g.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7);
    else g.arc(cx, cy, r, 0, 7);
    g.fill();
    // the arrow, out to its side
    g.strokeStyle = c; g.lineWidth = 0.28 * u; g.lineCap = 'round';
    const ax = side * 3.55 * u; g.beginPath(); g.moveTo(ax - side * 0.55 * u, cy - 0.6 * u); g.lineTo(ax, cy); g.lineTo(ax - side * 0.55 * u, cy + 0.6 * u); g.stroke();
  }
}

// A tree chute's lane, flat on the snow: firmer, paler snow between the inside rows of trees,
// shaded along its edges, with two old tracks down the middle.
function chuteFloor(g, u, S, sx, sy, top, bottom) {
  const rows = new Map();
  for (const t of S.obs) if (t.lane === 1 && t.y > top - 10 && t.y < bottom + 10) { const k = Math.round(t.y * 10); (rows.get(k) || rows.set(k, []).get(k)).push(t); }
  const pts = [...rows.values()].filter(r => r.length === 2).map(r => { const [a, b] = r[0].x < r[1].x ? r : [r[1], r[0]]; return { y: a.y, l: a.x + 1.5, r: b.x - 1.5 }; }).sort((p, q) => p.y - q.y);
  if (pts.length < 2) return;
  g.save();
  let run = [pts[0]];
  const flush = () => {
    if (run.length < 2) return;
    const first = run[0], last = run[run.length - 1];
    const lane = () => { g.beginPath(); g.moveTo(sx(first.l), sy(first.y - 4)); for (const p of run) g.lineTo(sx(p.l), sy(p.y)); g.lineTo(sx(last.l), sy(last.y + 4)); g.lineTo(sx(last.r), sy(last.y + 4)); for (const p of [...run].reverse()) g.lineTo(sx(p.r), sy(p.y)); g.lineTo(sx(first.r), sy(first.y - 4)); g.closePath(); };
    g.fillStyle = 'rgba(126,150,172,.16)'; lane(); g.fill();                         // the wood's shade over the lane's edges
    g.save(); lane(); g.clip();
    g.fillStyle = 'rgba(252,253,254,.55)';
    g.beginPath(); g.moveTo(sx((first.l + first.r) / 2 - 1), sy(first.y - 4));
    for (const p of run) g.lineTo(sx(p.l + 2.2), sy(p.y)); for (const p of [...run].reverse()) g.lineTo(sx(p.r - 2.2), sy(p.y)); g.closePath(); g.fill();
    // dappled shade: each tree on the lane's left throws its shadow across the lane, down and
    // to the right (the sun is upper left); fallen needles lie scattered on the packed snow
    g.fillStyle = 'rgba(96,124,160,.13)'; g.beginPath();
    for (const p of run) { const n = p.y * 3.1, x = sx(p.l - 0.5), y = sy(p.y), r = (2.2 + 1.2 * hash(n)) * u; g.moveTo(x + r * 0.9 + r * 1.3, y + r * 0.45); g.ellipse(x + r * 0.9, y + r * 0.45, r * 1.3, r * 0.42, 0.42, 0, 7); }
    g.fill();
    g.strokeStyle = 'rgba(110,92,66,.35)'; g.lineWidth = 0.09 * u; g.beginPath();
    for (const p of run) for (let j = 0; j < 3; j++) {
      const n = p.y * 3.1, fx = sx(p.l + (p.r - p.l) * hash(n + j * 1.7)), fy = sy(p.y) + (hash(n + j * 2.9) - 0.5) * 4 * u, a = hash(n + j) * 3;
      g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * 0.5 * u, fy + Math.sin(a) * 0.5 * u);
    }
    g.stroke();
    // two old tracks down the middle, smooth, each a groove with a lit edge
    for (const off of [-1.3, 1.3]) for (const [dx, col, lw] of [[0, 'rgba(140,164,188,.38)', 0.32], [-0.15, 'rgba(255,255,255,.8)', 0.12]]) {
      g.strokeStyle = col; g.lineWidth = lw * u; g.beginPath();
      const P0 = [[sx((first.l + first.r) / 2 + off + dx), sy(first.y - 4)], ...run.map(p => [sx((p.l + p.r) / 2 + off + dx), sy(p.y)]), [sx((last.l + last.r) / 2 + off + dx), sy(last.y + 4)]];
      g.moveTo(P0[0][0], P0[0][1]);
      for (let i = 1; i < P0.length - 1; i++) g.quadraticCurveTo(P0[i][0], P0[i][1], (P0[i][0] + P0[i + 1][0]) / 2, (P0[i][1] + P0[i + 1][1]) / 2);
      g.lineTo(P0[P0.length - 1][0], P0[P0.length - 1][1]); g.stroke();
    }
    g.restore();
  };
  for (let i = 1; i < pts.length; i++) { if (pts[i].y - pts[i - 1].y > 8) { flush(); run = []; } run.push(pts[i]); }
  flush();
  g.restore();
}

// Where a long jump should land: a pale brass oval with red paper marks round its edge.
function zone(g, u, z) {
  g.fillStyle = 'rgba(201,165,91,.2)';
  g.beginPath(); g.ellipse(0, 0, z.rx * u, z.ry * u, 0, 0, 7); g.fill();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 6.283, x = Math.cos(a) * z.rx * u, y = Math.sin(a) * z.ry * u;
    P.layer(g, u, () => g.ellipse(x, y, 0.75 * u, 0.4 * u, a + Math.PI / 2, 0, 7), 'accent', RED, 0.3);
  }
}

// A landing zone as a real one is marked: blue dye lines across the landing slope where it
// starts and ends, the sweet spot between in red, small pennants at the ends of the red line.
function zoneLines(g, u, z, flash = 0) {
  const w = z.rx * 1.15 * u;
  // LANDED.flash: gold once landed in (bright for a moment), faded once missed
  const got = LANDED.flash ? z.got : undefined;
  g.save();
  if (got === false) g.globalAlpha *= 0.35;
  if (got === true) {
    g.fillStyle = `rgba(222,178,72,${0.22 + 0.4 * flash})`; g.fillRect(-w, -z.ry * u, 2 * w, 2 * z.ry * u);
  } else {
    // the landing slope, groomed smooth: a soft lighter patch with fine corduroy down it
    g.save(); g.scale(1, (z.ry + 1.5) / (z.rx * 1.2));
    const sm = g.createRadialGradient(0, 0, 0, 0, 0, w * 1.05);
    sm.addColorStop(0, 'rgba(255,255,255,.75)'); sm.addColorStop(0.7, 'rgba(255,255,255,.5)'); sm.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sm; g.beginPath(); g.arc(0, 0, w * 1.05, 0, 7); g.fill(); g.restore();
    g.save(); g.beginPath(); g.ellipse(0, 0, w, (z.ry + 1.2) * u, 0, 0, 7); g.clip();
    g.lineWidth = 0.1 * u;
    for (let x = -w; x <= w; x += 0.7 * u) { g.strokeStyle = (Math.round(x / (0.7 * u)) % 2) ? 'rgba(190,206,222,.35)' : 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(x, -(z.ry + 1.5) * u); g.lineTo(x, (z.ry + 1.5) * u); g.stroke(); }
    g.restore();
  }
  g.lineCap = 'round';
  const blue = got === true ? 'rgba(176,128,30,.85)' : 'rgba(40,90,170,.55)', mid = got === true ? 'rgba(176,128,30,.95)' : 'rgba(165,42,33,.6)';
  for (const [y, c, lw] of [[-z.ry, blue, 0.45], [z.ry, blue, 0.45], [0, mid, 0.55]]) {
    g.strokeStyle = c; g.lineWidth = lw * u; g.setLineDash([2.2 * u, 0.9 * u]);
    g.beginPath(); g.moveTo(-w, y * u); g.quadraticCurveTo(0, (y + 0.6) * u, w, y * u); g.stroke();
  }
  g.setLineDash([]);
  for (const side of [-1, 1]) {
    const x = side * (w + 0.8 * u);
    g.strokeStyle = '#675d4f'; g.lineWidth = 0.22 * u; g.beginPath(); g.moveTo(x, 0.3 * u); g.lineTo(x, -3 * u); g.stroke();
    P.layer(g, u, () => { g.moveTo(x, -3 * u); g.lineTo(x - side * 2 * u, -2.4 * u); g.lineTo(x, -1.8 * u); g.closePath(); }, 'accent', got === true ? '#d9a63a' : RED, 0.2);
  }
  g.restore();
}
// A landing that missed its zone (LANDED.marks): the skis slapping down hard, two short gouges
// and a scuff of thrown snow, short of the zone or past it.
function landGouge(g, u, l) {
  g.save();
  g.strokeStyle = 'rgba(96,112,130,.55)'; g.lineCap = 'round'; g.lineWidth = 0.55 * u;
  for (const x of [-0.9, 0.9]) { g.beginPath(); g.moveTo(x * u, -1.6 * u); g.lineTo(x * u, 1.4 * u); g.stroke(); }
  g.fillStyle = 'rgba(120,138,156,.28)';
  g.beginPath(); g.ellipse(0, 1.8 * u, 3.2 * u, 1.3 * u, 0, 0, 7); g.fill();
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; g.beginPath(); g.arc(Math.cos(a) * 3.4 * u, 1.8 * u + Math.sin(a) * 1.6 * u, 0.32 * u, 0, 7); g.fill(); }
  g.restore();
}

// Skid marks on ice: each slide leaves a pale smear the width of the skis, broader the harder it
// slid, with the scratches of the two edges down it.
function iceSmears(g, u, list, sx, sy, top, bottom) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // a broad band through each run of scrapes, then the scratch lines of the two edges in it
  for (const pass of [0, 1]) {
    let prev = null;
    for (const q of list) {
      const near = prev && Math.hypot(q.x - prev.x, q.y - prev.y) < 2.2;
      if (q.y < top - 4 || q.y > bottom + 4) { prev = null; continue; }
      if (near) {
        const k = (q.k + prev.k) / 2;
        if (pass === 0) { g.strokeStyle = `rgba(255,255,255,${0.22 + 0.3 * k})`; g.lineWidth = (1 + 1.6 * k) * u; g.beginPath(); g.moveTo(sx(prev.x), sy(prev.y)); g.lineTo(sx(q.x), sy(q.y)); g.stroke(); }
        else { g.strokeStyle = 'rgba(120,150,180,.35)'; g.lineWidth = 0.14 * u; for (const o of [-0.7, 0.7]) { g.beginPath(); g.moveTo(sx(prev.x + o), sy(prev.y)); g.lineTo(sx(q.x + o), sy(q.y)); g.stroke(); } }
      }
      prev = q;
    }
  }
  g.restore();
}

// Ice chips flung off the edges while the skis slide: white flecks thrown out the way of the
// slide, more and further the harder it slides.
function iceSpray(g, u, S) {
  const s = Math.sign(S.slip), k = Math.min(1, Math.abs(S.slip) / 10), t = S.time || 0;
  g.save(); g.fillStyle = 'rgba(255,255,255,.9)'; g.strokeStyle = 'rgba(120,150,180,.45)'; g.lineWidth = 0.12 * u;
  for (let i = 0; i < 4 + 6 * k; i++) {
    const a = (t * 7 + i * 0.37) % 1, h = hash(i * 3.1 + Math.floor(t * 7 + i * 0.37));
    const x = s * (1.4 + a * (1.5 + 2.5 * k) * (0.6 + h)) * u, y = (1.4 + a * 2 * h) * u, r = (0.35 - 0.2 * a) * u;
    g.globalAlpha = 1 - a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
}

// A ramp as a built kicker: a packed face rising to a curved lip marked in blue dye, packed
// walls down its sides, grooming lines up the face, and the shadow thrown below the lip
// (longer than a flat ramp's: the lip stands up off the slope).
function kicker(g, u, r) {
  const w = r.half * u, long = !!r.zone, L = (long ? 8 : 7) * u;
  const sh = g.createLinearGradient(0, 0, 0, 4 * u);
  sh.addColorStop(0, 'rgba(110,135,165,.5)'); sh.addColorStop(1, 'rgba(110,135,165,0)');
  g.fillStyle = sh; g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.lineTo(w * 0.9, 4 * u); g.lineTo(-w * 0.9, 4 * u); g.closePath(); g.fill();
  const face = () => { g.moveTo(-w * 0.78, -L); g.lineTo(w * 0.78, -L); g.lineTo(w, 0); g.quadraticCurveTo(0, 0.9 * u, -w, 0); g.closePath(); };
  const gr = g.createLinearGradient(0, -L, 0, 0);
  gr.addColorStop(0, '#e9eef3'); gr.addColorStop(0.7, '#f7f9fb'); gr.addColorStop(1, '#ffffff');
  P.layer(g, u, face, 'base', gr);
  for (const side of [-1, 1]) {
    // packed walls down the sides, shaded on the right (away from the light)
    g.fillStyle = side > 0 ? 'rgba(110,135,165,.38)' : 'rgba(150,170,190,.22)';
    g.beginPath(); g.moveTo(side * w * 0.78, -L); g.lineTo(side * w, 0); g.lineTo(side * (w + 1.1 * u), 0.2 * u); g.lineTo(side * (w * 0.78 + 0.9 * u), -L); g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(150,172,193,.4)'; g.lineWidth = 0.18 * u;
  for (const f of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(f * w * 0.78, -L + 0.5 * u); g.lineTo(f * w * 0.95, -0.4 * u); g.stroke(); }
  g.strokeStyle = r.used ? 'rgba(40,90,170,.25)' : 'rgba(40,90,170,.7)'; g.lineWidth = 0.55 * u; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-w * 0.96, -0.15 * u); g.quadraticCurveTo(0, 0.75 * u, w * 0.96, -0.15 * u); g.stroke();
  // the light along the lip, and snow spilled off the sides where it was shovelled up
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.2 * u;
  g.beginPath(); g.moveTo(-w * 0.9, -0.75 * u); g.quadraticCurveTo(0, 0.05 * u, w * 0.9, -0.75 * u); g.stroke();
  const n = r.x * 3.3 + r.y;
  if (K.KIT.kickers === 'paint') K.kickerKit(g, u, w, L, n);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = 0.35 + 0.65 * hash(n + i * 1.7 + side), x = side * (w * (0.78 + 0.22 * f) + (0.8 + 2 * hash(n + i * 2.9 + side)) * u), y = -L + L * f + (hash(n + i * 4.1) - 0.5) * u, rr = (0.25 + 0.3 * hash(n + i + side * 3)) * u;
    g.fillStyle = 'rgba(100,128,162,.3)'; g.beginPath(); g.ellipse(x + rr * 0.4, y + rr * 0.5, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(x, y, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
  }
}

// How the light falls. lamp: 'round' (a round pool just ahead, as through 0.50.0) or 'beam'
// (a head-torch beam thrown ahead the way you're going, with a small pool round you);
// reach: how far the beam throws (1 as today's pool). lantern: how wide each lantern's
// pool of light is (1 as before). dark: how dark night is (1 as before). moon: a faint moon
// at night, so the lie of the hill shows. shadows: 'fixed' (always the day sun's, as before)
// or 'true' (cast by whatever light there is: a low sun at dawn and dusk, the lamp at night).
// dawn: 'today' (pink, sun at the top right) or 'golden' (warmer, the sun where the shadows
// say it is).
export const LIGHT_V1 = { lamp: 'round', reach: 1, lantern: 1, dark: 1, moon: false, shadows: 'fixed', dawn: 'today' };
export const LIGHT = { ...LIGHT_V1, lamp: 'beam', lantern: 1.2, shadows: 'true', dawn: 'golden' };   // Jack's picks, 2026-12-12
export const setLight = o => Object.assign(LIGHT, o);
// How dark it is here, 0 (day) to 1 (night). Dusk is 0 in the shading but counts as half dark.
const darkOf = (S, o) => S.light === 'nightfall' ? Math.max(0, Math.min(1, (o.y / (S.finish || 1) - 0.2) / 0.5)) : S.light === 'night' ? 1 : 0;
// Where the shadow of a thing at (x, y) falls: a list, one per light that reaches it.
function shadowsAt(S, o, x, y) {
  if (LIGHT.shadows !== 'true' || !S.light) return P.SUN_V1;
  if (S.light === 'dawn') return LIGHT.dawn === 'golden' ? { a: 0.95, k: 1.9, alpha: 0.9 } : { a: -0.95, k: 1.9, alpha: 0.9 };
  if (S.light === 'dusk') return { a: 1.05, k: 2.1, alpha: 0.75 };
  const k = darkOf(S, o), out = [];
  if (k < 1) out.push({ a: 1.05, k: 2.1, alpha: 0.75 * (1 - k) });
  // the lamp: shadows thrown away from the skier, longer the further off, gone past its reach
  const lx = o.x, ly = o.y + 4, dx = x - lx, dy = y - ly, dist = Math.hypot(dx, dy), reach = 34 * LIGHT.reach;
  if (dist < reach && dist > 1) out.push({ a: Math.atan2(dx, dy), k: 0.6 + dist / 14, alpha: k * 1.6 * (1 - dist / reach) });
  if (LIGHT.moon && k > 0) out.push({ a: 0.35, k: 0.7, alpha: 0.35 * k });
  return out;
}

// The skier's own shadow: the low sun's at dawn and dusk; by dark their own lamp casts none.
function skierShade(S, o) {
  const sh = shadowsAt(S, o, o.x, o.y);
  if (!Array.isArray(sh)) return { ...sh, k: Math.min(1.6, sh.k * 0.7) };
  const sun = sh.find(d => d.a === 1.05);           // the last of the low sun, as night falls
  return sun ? { ...sun, k: Math.min(1.6, sun.k * 0.7) } : { a: 0, k: 1, alpha: 0 };
}

// Dusk and night: the slope goes dark but for lanterns at the gates and the skier's lamp.
let shade = null;
function lights(g, view, S, o, sx, sy, u, top, bottom) {
  const { w, h, dpr } = view;
  // k: how dark, 0 at dusk to 1 at night. Nightfall goes from one to the other on the way down.
  const k = darkOf(S, o);
  const night = k > 0.5, mix = (a, b) => a + (b - a) * k;
  if (S.light === 'dawn') {
    // first light: a pink wash (or a golden one), brighter where the sun comes over the hill
    const gold = LIGHT.dawn === 'golden', sx0 = gold ? 0.12 : 0.85;
    const sky = g.createLinearGradient(gold ? w : 0, 0, gold ? w * 0.6 : w * 0.4, h);
    if (gold) { sky.addColorStop(0, 'rgba(255,196,120,.3)'); sky.addColorStop(0.5, 'rgba(255,214,170,.14)'); sky.addColorStop(1, 'rgba(140,150,205,.14)'); }
    else { sky.addColorStop(0, 'rgba(255,176,150,.32)'); sky.addColorStop(0.5, 'rgba(255,200,190,.16)'); sky.addColorStop(1, 'rgba(150,140,200,.14)'); }
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * sx0, 0, 0, w * sx0, 0, w * 0.7);
    sun.addColorStop(0, 'rgba(255,232,190,.55)'); sun.addColorStop(1, 'rgba(255,232,190,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    return;
  }
  const lampOnly = S.sig === 'lamp';
  if (!shade && typeof document !== 'undefined') shade = document.createElement('canvas');
  if (!shade) return;
  if (shade.width !== Math.round(w * dpr) || shade.height !== Math.round(h * dpr)) { shade.width = Math.round(w * dpr); shade.height = Math.round(h * dpr); }
  const d = shade.getContext('2d');
  d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, shade.width, shade.height);
  d.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = d.createLinearGradient(0, 0, 0, h);
  const c = (a, b) => a.map((v, i) => i < 3 ? Math.round(mix(v, b[i])) : mix(v, b[i]).toFixed(3)).join(',');
  const moon = LIGHT.moon ? 0.8 : 1, dk = a => Math.min(0.96, a * LIGHT.dark * (k > 0 ? moon + (1 - moon) * (1 - k) : 1));
  sky.addColorStop(0, `rgba(${c([58, 44, 92, dk(0.42)], [10, 18, 38, dk(0.86)])})`); sky.addColorStop(1, `rgba(${c([120, 70, 80, dk(0.3)], [14, 24, 48, dk(0.8)])})`);
  d.fillStyle = sky; d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); };
  if (LIGHT.lamp === 'beam') {
    // a head torch: a beam thrown ahead the way the skier is heading, and a small pool round them
    const ang = Math.atan2(S.vx || 0, Math.max(1, S.speed || 1)), R = (lampOnly ? 52 : mix(46, 36)) * LIGHT.reach * u;   // lamp only: a little further, so it stays about as hard as the round pool
    d.save(); d.translate(sx(o.x), sy(o.y)); d.rotate(-ang); d.scale(0.5, 1);
    hole(0, R * 0.55, R * 0.75, mix(0.85, 0.97));
    d.restore();
    hole(sx(o.x), sy(o.y), (lampOnly ? 12 : 9) * u, mix(0.6, 0.8));
  } else hole(sx(o.x), sy(o.y + mix(8, 12) + (lampOnly ? 8 : 0)), (lampOnly ? 38 : mix(40, 30)) * LIGHT.reach * u, mix(0.8, 0.95));
  const lamps = [];
  for (const q of S.gates) {
    if (q.y < top - 10 || q.y > bottom + 10) continue;
    if (lampOnly) break;
    const xs = q.kind === 'single' ? [[q.pole, q.y]] : q.kind === 'closed' ? [[q.x, q.y - q.h / 2], [q.x, q.y + q.h / 2]] : [q, q.alt, q.alt2].filter(Boolean).flatMap(a => [[a.x - a.w / 2, q.y], [a.x + a.w / 2, q.y]]);
    for (const [x, py] of xs) { lamps.push([sx(x), sy(py) - 6 * u]); hole(sx(x), sy(py) - 3 * u, 11 * LIGHT.lantern * u, mix(0.6, 0.85)); }
  }
  d.globalCompositeOperation = 'source-over';
  g.save(); if (S.mirror) g.setTransform(-1, 0, 0, 1, shade.width, 0); else g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(shade, 0, 0); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x, y] of lamps) {
    const gr = g.createRadialGradient(x, y, 0, x, y, 3 * u);
    gr.addColorStop(0, 'rgba(255,214,140,.9)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 3 * u, 0, 7); g.fill();
  }
  g.restore();
  // the lanterns themselves: small paper lanterns hung at the top of each pole
  for (const [x, y] of lamps) {
    P.layer(g, u, () => g.roundRect(x - 0.7 * u, y - 0.3 * u, 1.4 * u, 1.8 * u, 0.5 * u), 'accent', '#ffd98a', 0.4);
    P.layer(g, u, () => g.rect(x - 0.8 * u, y - 0.55 * u, 1.6 * u, 0.4 * u), 'accent', INK, 0.2);
  }
}

// view: { w, h, dpr, unit }. S: the run. o: { x, y } where to draw the skier (between two
// steps of the rules), trail: where it has been, line: the hint line or null, ghost: where
// the kept best run is now ({ x, y, lean, tail, show }) or null, gap: the last gate's gap to
// the ghost ({ v: seconds, fade }) or null.
// The painted water of a course is painted once, ahead of time, between frames (see slalomterrain).
const WARMED = new WeakMap();
function warmWater(S, view, sr) {
  const { w, dpr, unit: u } = view, sig = `${w}|${u}|${dpr}`;
  if (WARMED.get(S) === sig) return;
  WARMED.set(S, sig);
  const jobs = [];
  for (const p of S.patches || []) if (p.kind === 'ice' && T.TERRAIN.ice === 'paint') jobs.push(() => T.prep.ice(u, p, dpr));
  for (const p of S.patches || []) if (p.kind === 'moguls' && T.TERRAIN.moguls === 'paint' && MOGULS.layout === 'field') jobs.push(() => T.prep.moguls(u, p, dpr, MOGULS, WIDE_));
  for (const p of S.patches || []) if (p.kind === 'camber' && T.TERRAIN.camber === 'paint') jobs.push(() => T.prep.camber(u, p, dpr));
  for (const p of S.patches || []) if (p.kind === 'deep' && T.TERRAIN.deep === 'paint') jobs.push(() => T.prep.deep(u, p, dpr));
  if (T.TERRAIN.ridge === 'paint') for (const r of S.ridges || []) jobs.push(() => T.prep.ridge(u, r, w, dpr));
  if (T.TERRAIN.cornice === 'paint') for (const c of S.cornices || []) jobs.push(() => T.prep.cornice(u, c, w, 5 * E.EDGES.wall * (c.size || 1) * u, dpr));
  if (T.TERRAIN.slush === 'paint') for (const r of sr) jobs.push(() => T.prep.slush(u, w, (r.y1 - r.y0) * u, r, dpr));
  if (T.TERRAIN.creek === 'paint') for (const c of S.creeks || []) jobs.push(() => T.prep.creek(u, c, w, x => creekY(c, x), dpr));
  if (T.TERRAIN.pond === 'paint' && POND.look !== 'plain') for (const q of S.ponds || []) jobs.push(() => T.prep.pond(u, w, (q.y1 - q.y0) * u, q, dpr));
  T.warm(jobs);
}
// A mirrored remix (REMIX.mirror in slalom.js) is the same hill seen in a mirror: the world is
// drawn flipped, words on it are flipped back so they read, and the strip and chips across the
// top stay as they are.
function mirrorText(t, x, y, mw) {
  this.save(); this.translate(x, y); this.scale(-1, 1);
  const a = this.textAlign;
  this.textAlign = a === 'left' || a === 'start' ? 'right' : a === 'right' || a === 'end' ? 'left' : a;
  if (mw == null) this._fillText(t, 0, 0); else this._fillText(t, 0, 0, mw);
  this.restore();
}
function mirrorOn(g, w) {
  g.save(); g.translate(w, 0); g.scale(-1, 1);
  if (!g._fillText) g._fillText = g.fillText;
  g.fillText = mirrorText;
}
function mirrorOff(g) { g.restore(); if (g._fillText) g.fillText = g._fillText; }

export function drawScene(g, view, S, o) {
  if (!S.mirror) return sceneOf(g, view, S, o);
  try { return sceneOf(g, view, S, o); } finally { if (g._fillText) g.fillText = g._fillText; }
}
function sceneOf(g, view, S, o) {
  const { w, h, dpr, unit: u } = view;
  const top = o.y - (h * (SKIER_AT - (o.at || 0))) / u;   // the distance down the hill at the top of the screen (o.at: VIEW lifts the skier near top speed)
  const sy = y => (y - top) * u, sx = x => x * u;
  const bottom = top + h / u;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (S.mirror) mirrorOn(g, w);
  P.setDpr(dpr);
  P.lifeStep(S, S.obs.filter(t => Math.abs(t.y - S.y) < 4), under(S));
  // a gust shakes snow off the trees it crosses (TREES.look 'paint': a little motion, Jack's pick)
  if (TR.TREES.look === 'paint' && S.gusts && S.gusts.length && !S.ended && P.LIFE.shake) {
    for (const t of S.obs) {
      if (t.kind !== 'tree' || t.y < top - 4 || t.y > bottom) continue;
      const gu = gustAt(S, t.y) / (GUST.push || 1);
      if (Math.abs(gu) > 0.35 && Math.random() < 0.025 * Math.abs(gu)) P.shed(S, t.x, t.y - 6, Math.sign(gu), 2 + Math.floor(Math.random() * 3));
    }
  }

  // the snow itself: its surface, the light on it, and the marks on it
  // by dusk and night, glints show only where the lamp or a lantern lights the snow
  const dark = S.light === 'nightfall' ? Math.max(0, Math.min(1, (o.y / (S.finish || 1) - 0.2) / 0.5)) : S.light === 'night' ? 1 : S.light === 'dusk' ? 0.5 : 0;
  const lit = !dark ? null : (x, y) => {
    let best = Math.max(0, 1 - Math.hypot(x - o.x, y - o.y - 10) / (S.sig === 'lamp' ? 38 : 32));
    if (S.sig !== 'lamp') for (const q of S.gates) if (Math.abs(q.y - y) < 12) best = Math.max(best, 1 - Math.min(Math.hypot(q.x - q.w / 2 - x, q.y - 3 - y), Math.hypot(q.x + q.w / 2 - x, q.y - 3 - y)) / 11);
    return 1 - dark + dark * best;
  };
  N.ground(g, view, top, bottom, sx, sy, u, S.time || 0, lit);

  // what lies flat on the slope: deep snow, ice, ramps
  for (const p of S.patches || []) {
    if (p.y + p.ry < top || p.y - p.ry > bottom) continue;
    g.save();
    // a drift cut by a roll-in's packed track: drawn either side of it
    if (p.cut) { g.beginPath(); g.rect(-1e4, -1e4, sx(p.cut[0]) + 1e4, 2e4); g.rect(sx(p.cut[1]), -1e4, 2e4, 2e4); g.clip(); }
    if (p.kind === 'moguls' && T.TERRAIN.moguls === 'paint' && MOGULS.layout === 'field') { T.drawMoguls(g, u, p, sx, sy, dpr, MOGULS, WIDE_); g.restore(); continue; }
    if (p.kind === 'camber' && T.TERRAIN.camber === 'paint') { T.drawCamber(g, u, p, sx, sy, dpr); g.restore(); continue; }
    if (p.kind === 'deep' && T.TERRAIN.deep === 'paint') { T.drawDeep(g, u, p, sx, sy, dpr); g.restore(); continue; }
    g.translate(sx(p.x), sy(p.y));
    if (p.kind === 'ice' && T.TERRAIN.ice === 'paint') { g.restore(); T.drawIce(g, u, p, sx, sy, S.time || 0, dpr); continue; }
    if (p.kind === 'moguls') moguls(g, u, p); else if (p.kind === 'camber') camber(g, u, p, p.x * 7 + p.y); else if (p.kind === 'berm') (BERM.look === 'wall' ? bermWall : berm)(g, u, p); else patch(g, u, p, p.x * 7 + p.y);
    g.restore();
  }
  for (const r of S.ridges || []) {
    if (r.y1 < top - 2 || r.y0 > bottom + 2) continue;
    if (T.TERRAIN.ridge === 'paint') { T.drawRidge(g, u, r, sx, sy, view.w, dpr); if (E.EDGES.poles) E.ridgePoles(g, u, r, sx, sy); }
    else E.ridge(g, u, r, sx, sy, view.w);
  }
  // walls: a run of them back to back is one long pitch
  const ws = (S.walls || []).slice().sort((p, q) => p.y0 - q.y0), runs = [];
  for (const q of ws) { const l = runs[runs.length - 1]; if (l && q.y0 <= l.y1 + 0.5) l.y1 = Math.max(l.y1, q.y1); else runs.push({ ...q }); }
  for (const r of runs) if (r.y1 > top - 2 && r.y0 < bottom + 4) (T.TERRAIN.wall === 'paint' ? T.drawWall(g, u, view.w, sy(r.y0), sy(r.y1), r.y0, dpr) : steepPitch(g, u, view.w, sy(r.y0), sy(r.y1), r.y0));
  // flats: likewise, back to back they are one long one
  const fs = (S.flats || []).slice().sort((p, q) => p.y0 - q.y0), fr = [];
  for (const q of fs) { const l = fr[fr.length - 1]; if (l && q.y0 <= l.y1 + 0.5) l.y1 = Math.max(l.y1, q.y1); else fr.push({ ...q }); }
  for (const r of fr) if (r.y1 > top - 2 && r.y0 < bottom + 4) (T.TERRAIN.flat === 'paint' && FLATS.look === 'level' ? T.drawFlat(g, u, view.w, sy(r.y0), sy(r.y1), r.y0, dpr) : flatStretch(g, u, view.w, sy(r.y0), sy(r.y1), r.y0));
  const ss = (S.slush || []).slice().sort((p, q) => p.y0 - q.y0), sr = [];
  for (const q of ss) { const l = sr[sr.length - 1]; if (l && q.y0 <= l.y1 + 0.5) l.y1 = Math.max(l.y1, q.y1); else sr.push({ ...q }); }
  warmWater(S, view, sr);
  for (const r of sr) if (r.y1 > top - 2 && r.y0 < bottom + 4) (T.TERRAIN.slush === 'paint' ? T.drawSlush(g, u, view.w, sy(r.y0), sy(r.y1), r, dpr) : slushStretch(g, u, view.w, sy(r.y0), sy(r.y1), r.y0));
  if (S.skates && S.skates.length) skateTracks(g, u, S, sx, sy);
  for (const c of S.creeks || []) {
    if (c.y + c.amp * 2 + 4 < top || c.y - c.amp * 2 - 6 > bottom) continue;
    if (T.TERRAIN.creek === 'paint') T.drawCreek(g, u, c, sx, sy, view.w, x => creekY(c, x), S.time || 0, dpr);
    else E.creek(g, u, c, sx, sy, view.w, x => creekY(c, x), S.time || 0);
  }
  for (const r of S.ramps || []) {
    if (r.zone && r.zone.y + r.zone.ry > top && r.zone.y - r.zone.ry < bottom) {
      const l = LANDED.flash && (S.landings || []).find(q => q.z === r.zone && q.how === 'in'), fl = l ? Math.max(0, 1 - (S.time - l.at) / 0.7) : 0;
      g.save(); g.translate(sx(r.zone.x), sy(r.zone.y)); if (r.zone.tan) g.rotate(-Math.atan(r.zone.tan)); (JUMPS.zone === 'lines' ? zoneLines : zone)(g, u, r.zone, fl); g.restore();
    }
    if (r.y < top - 2 || r.y > bottom + 9) continue;
    g.save(); g.translate(sx(r.x), sy(r.y)); if (r.tan) g.rotate(-Math.atan(r.tan)); if (JUMPS.ramp === 'kicker') kicker(g, u, r); else P.ramp(g, u, r.half, r.used); g.restore();
  }

  if (LANDED.marks) for (const l of S.landings || []) if (l.how !== 'in' && l.y > top - 4 && l.y < bottom + 4) { g.save(); g.translate(sx(l.x), sy(l.y)); landGouge(g, u, l); g.restore(); }
  if (LANDED.spot && S.air > 0 && S.flight && S.flight.zone && S.down === 0) {
    // where you'll come down: the skier carries straight on through the air
    const z = S.flight.zone, lx = o.x + S.vx * S.air, ly = o.y + S.speed * S.air, inz = ((lx - z.x) / z.rx) ** 2 + ((ly - z.y) / z.ry) ** 2 <= 1;
    g.save(); g.translate(sx(lx), sy(ly));
    g.strokeStyle = inz ? 'rgba(206,150,40,.95)' : 'rgba(60,76,96,.6)'; g.lineWidth = 0.45 * u; g.setLineDash([1.2 * u, 0.7 * u]);
    g.beginPath(); g.ellipse(0, 0, 2.6 * u, 1.6 * u, 0, 0, 7); g.stroke(); g.setLineDash([]);
    g.restore();
  }

  // the shadows of trees and rocks, and the hollow round each one's foot
  if (P.WOODS.well || P.WOODS.shadow) for (const t of S.obs) {
    if (t.kind === 'log' || (t.kind === 'tower' && !P.LIFT.foot) || t.y < top - 6 || t.y > bottom + 12) continue;
    g.save(); g.translate(sx(t.x), sy(t.y));
    const n = t.x * 3 + t.y, tall = t.kind === 'tower' ? 11 : t.kind === 'rock' ? 1.5 : t.kind === 'birch' ? 7 : 8 * P.drawnSize('tree', n) * (t.big ? 1.35 : 1);
    if (TR.TREES.look === 'paint' && (t.kind === 'tree' || t.kind === 'birch')) {
      // painted trees (slalomtrees.js): the tree's own silhouette laid on the snow, then its hollow
      if (P.WOODS.shadow) TR.drawShadow(g, u, S, t, t.big ? 1.75 : 1.3, shadowsAt(S, o, t.x, t.y), dpr);
      P.foot(g, u, hitRadius(t), tall, []);
    } else if (TH.THINGS.rocks === 'paint' && t.kind === 'rock') {
      if (P.WOODS.shadow) TH.drawRockShadow(g, u, S, t, 1.25 * P.drawnSize('rock', n) / 1.075, shadowsAt(S, o, t.x, t.y), dpr);
      P.foot(g, u, hitRadius(t), tall, []);
    } else P.foot(g, u, hitRadius(t), tall, shadowsAt(S, o, t.x, t.y));
    g.restore();
  }

  // the tracks of the skis
  const surfAt = !SURF.marks ? null : (x, y) => { for (const p of S.patches || []) if ((p.kind === 'deep' || p.kind === 'ice') && inP(p, x, y)) return p.kind; return onSlush(S, y) ? 'deep' : null; };
  // TRIES: your last tries at this course, faint under today's tracks, a scuff where you fell
  if (o.tries && o.tries.length) pastTries(g, u, o.tries, o.triesAlpha || 0.3, sx, sy, top, bottom);
  N.tracks(g, u, o.trail, o, S.down, sx, sy, surfAt);
  // where the skis slid sideways on ice (ICE.look 'glare'): a broad scraped smear, white on the
  // grey-blue, across the way the skier was going
  if (ICE.look === 'glare' && S.scrapes) iceSmears(g, u, S.scrapes, sx, sy, top, bottom);
  // ponds over the tracks (the skis leave none on water), with the wake of a skier skimming
  for (const w of S.ponds || []) {
    if (w.y1 + 4 < top || w.y0 - 4 > bottom) continue;
    if (T.TERRAIN.pond === 'paint' && POND.look !== 'plain') T.drawPond(g, u, view.w, sy(w.y0), sy(w.y1), w, S.time || 0, dpr);
    else pondWater(g, u, view.w, sy(w.y0), sy(w.y1), w.y0 + (w.ph || 0), S.time || 0);
    pondWake(g, u, S, o.trail, sx, sy, w);
    if (S.pondHelp > 0 && w.y1 > S.y && !w.sunk) pondLane(g, u, S, w, sx, sy);
  }

  // where a fallen skier slid: a broad, shallow groove in the snow, drawn as far as they've got
  if (S.grooves && FALLEN.look !== 'today') {
    g.lineCap = 'round';
    for (const q of S.grooves) {
      const end = Math.min(q.y1, o.y), k = q.y1 > q.y0 ? (end - q.y0) / (q.y1 - q.y0) : 0;
      if (k <= 0) continue;
      const x1 = q.x0 + (q.x1 - q.x0) * k;
      g.strokeStyle = 'rgba(150,172,193,.28)'; g.lineWidth = 3.6 * u;
      g.beginPath(); g.moveTo(sx(q.x0), sy(q.y0)); g.lineTo(sx(x1), sy(end)); g.stroke();
      g.strokeStyle = 'rgba(150,172,193,.35)'; g.lineWidth = 0.35 * u;
      for (const off of [-1.4, 1.4]) { g.beginPath(); g.moveTo(sx(q.x0 + off), sy(q.y0)); g.lineTo(sx(x1 + off), sy(end)); g.stroke(); }
    }
  }

  // a tree chute's own lane: packed snow between the inside rows, and old tracks down it
  if (CHUTE.floor) chuteFloor(g, u, S, sx, sy, top, bottom);

  // the hint line
  if (o.line && o.line.length > 1) {
    g.save();
    const pts = o.line.map(p => ({ x: sx(p.x), y: sy(p.y) }));
    if (HINT.look === 'beads' && o.line[1].t != null) {
      // a bead every 0.08 s along the way, on a thin thread: bunched where the line slows,
      // spread where it runs (at full speed about five units apart)
      const L = o.line, gap = 0.08; let next = Math.ceil(L[0].t / gap) * gap + gap;
      g.strokeStyle = 'rgba(201,165,91,.5)'; g.lineWidth = 0.35 * u; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); curve(g, pts); g.stroke();
      g.fillStyle = BRASS; g.strokeStyle = 'rgba(92,70,30,.45)'; g.lineWidth = 0.22 * u;
      for (let i = 1; i < L.length; i++) {
        while (next <= L[i].t) {
          const f = (next - L[i - 1].t) / ((L[i].t - L[i - 1].t) || 1), x = L[i - 1].x + (L[i].x - L[i - 1].x) * f, y = L[i - 1].y + (L[i].y - L[i - 1].y) * f;
          g.beginPath(); g.arc(sx(x), sy(y), 0.8 * u, 0, 7); g.fill(); g.stroke();
          next += gap;
        }
      }
    } else if (HINT.look === 'band') {
      g.strokeStyle = 'rgba(201,165,91,.32)'; g.lineWidth = 3.2 * u; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); curve(g, pts); g.stroke();
      g.strokeStyle = 'rgba(201,165,91,.8)'; g.lineWidth = 0.35 * u;
      g.beginPath(); curve(g, pts); g.stroke();
    } else {
      g.strokeStyle = BRASS; g.lineWidth = 0.9 * u; g.setLineDash([1.6 * u, 2.2 * u]); g.lineCap = 'round';
      g.beginPath(); curve(g, pts); g.stroke();
    }
    g.restore();
  }

  // the finish
  if (S.finish != null && S.finish < bottom + 10) {
    const y = sy(S.finish);
    if (K.KIT.finish === 'paint') K.drawFinish(g, u, sx, y, S.time, `700 ${2.6 * u}px "Libre Caslon Text", Georgia, serif`, { red: RED, ink: INK });
    else {
    // a red paper banner with a scalloped edge between two posts, and a line across the snow
    g.fillStyle = 'rgba(126,150,172,.42)'; g.fillRect(sx(8), y + 0.3 * u, sx(84), 1.1 * u);
    for (const x of [8, 92]) P.layer(g, u, () => g.rect(sx(x) - 0.4 * u, y - 6.6 * u, 0.8 * u, 6.8 * u), 'base', INK, 0.7);
    P.layer(g, u, () => {
      g.moveTo(sx(8), y - 5.6 * u); g.lineTo(sx(92), y - 5.6 * u); g.lineTo(sx(92), y - 2.0 * u);
      for (let x = 92; x > 8; x -= 4) g.quadraticCurveTo(sx(x - 2), y - 0.9 * u, sx(x - 4), y - 2.0 * u);
      g.closePath();
    }, 'accent', RED, 1);
    P.layer(g, u, () => g.rect(sx(8), y - 5.6 * u, sx(84), 0.5 * u), 'accent', BRASS, 0.2);
    g.fillStyle = '#f8f3e4'; g.font = `700 ${2.6 * u}px "Libre Caslon Text", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('FINISH', sx(50), y - 3.4 * u);
    }
  }

  // cornices are ground: drawn under everything standing on the snow, so a skier flying
  // off one is drawn over it (Jack, 2026-12-11: the skier went under the cliff)
  for (const c of S.cornices || []) {
    if (c.y < top - 4 || c.y > bottom + 6) continue;
    if (T.TERRAIN.cornice === 'paint') { T.drawCornice(g, u, c, sx, sy, w, 5 * E.EDGES.wall * (c.size || 1) * u, dpr); E.cornice(g, u, c, sx, sy, w, 'rollin'); }
    else E.cornice(g, u, c, sx, sy, w, 'ground');
  }
  for (const c of S.crests || []) if (c.y > top - 4 && c.y < bottom + 24) C.ground(g, u, c, sx, sy, w);

  // everything standing on the snow, far to near
  const things = [];
  for (const t of S.obs) if (t.y > top - 6 && t.y < bottom + 12) things.push({ y: t.y, t });
  for (const gate of S.gates) if (gate.y > top - 4 && gate.y < bottom + 8) things.push({ y: gate.y, gate });
  if (o.ghost && o.ghost.show > 0.01 && o.ghost.y > top - 6 && o.ghost.y < bottom + 6) things.push({ y: o.ghost.y - 0.01, ghost: true });
  for (const c of S.cornices || []) if (c.y > top - 4 && c.y < bottom + 6) things.push({ y: c.y, edge: c });
  for (const c of S.crests || []) if (c.y > top - 4 && c.y < bottom + 2) things.push({ y: c.y, post: c });
  if (FORKS.signs) for (const q of S.gates) if (q.alt && q.y > top - 30 && q.y < bottom + 30) for (const sg of forkSigns(q)) things.push({ y: sg.y, sign: sg });
  things.push({ y: o.y, me: true });
  things.sort((a, b) => a.y - b.y);
  const nextGate = S.gates[S.next];
  for (const it of things) {
    g.save();
    if (it.t) {
      g.translate(sx(it.t.x), sy(it.t.y));
      const k = it.t.kind;
      const n = it.t.x * 3 + it.t.y;
      const shake = it.t.shook != null && P.LIFE.shake ? Math.max(0, 0.5 - (S.time - it.t.shook)) : 0;
      if ((k === 'tree' || k === 'birch') && TR.TREES.look === 'paint') {
        // in a gust the trees lean with it and sway (a little motion, Jack's pick)
        const gu = S.gusts && S.gusts.length ? gustAt(S, it.t.y) / (GUST.push || 1) : 0;
        const sway = gu ? gu * 0.035 + Math.sin(S.time * 3.1 + n) * 0.025 * Math.abs(gu) : 0;
        TR.drawTree(g, u, S, it.t, it.t.big ? 1.75 : 1.3, shake, dpr, sway);
      }
      else if (k === 'log') { if (it.t.tan) g.rotate(-Math.atan(it.t.tan)); if (TH.THINGS.logs === 'paint') TH.drawLog(g, u, S, it.t, dpr); else P.log(g, u, it.t.half, n); }
      else if (k === 'rock') { if (TH.THINGS.rocks === 'paint') TH.drawRock(g, u, S, it.t, 1.25 * P.drawnSize('rock', n) / 1.075, dpr); else P.rock(g, u * 1.25, n); }
      else if (k === 'birch') P.birch(g, u * 1.3, n);
      else if (k === 'tower') {
        if (K.KIT.towers === 'paint') K.drawTower(g, u * 1.3, P.LIFT.scale, hitRadius(it.t) / 1.3, P.LIFT.pad, towerNo(S, it.t), dpr);
        else P.tower(g, u * 1.3, S.time, hitRadius(it.t) / 1.3);
      }
      else P.pine(g, u * (it.t.big ? 1.75 : 1.3), n, it.t.shook != null && P.LIFE.shake ? Math.max(0, 0.5 - (S.time - it.t.shook)) : 0);
    } else if (it.gate) {
      const q = it.gate, y = sy(q.y), G = GATES, missed = q.state === 2, limp = missed && G.missed !== 'x' ? Math.min(1, (S.time - (q.at || 0)) / 0.5) : 0;
      const color = limp ? mixHex(q.n % 2 ? RED : NAVY, '#9aa3ad', limp * 0.75) : q.n % 2 ? RED : NAVY;
      const later = G.next === 'depth' && nextGate && q.n > nextGate.n ? 0.62 : 1;
      const fade = (q.state !== 1 ? 1 : Math.max(G.after, 1 - Math.max(0, S.time - Math.max(q.hit ? q.hit.at : -9, q.flap ? q.flap.at : -9) - 0.5))) * later;
      const pu = u * G.size;
      if (q === nextGate && q.kind === 'closed' && G.next !== 'none') {
        // a closed gate: the line to cross runs down the hill between its two flags
        const y0 = sy(q.y - q.h / 2), y1 = sy(q.y + q.h / 2), x = sx(q.x);
        if (G.next === 'bold') {
          g.strokeStyle = 'rgba(201,165,91,.22)'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y0 + 0.6 * u); g.lineTo(x, y1 - 0.6 * u); g.stroke();
          g.strokeStyle = 'rgba(201,165,91,.85)'; g.lineWidth = 0.35 * u;
          g.beginPath(); g.moveTo(x, y0 + 0.6 * u); g.lineTo(x, y1 - 0.6 * u); g.stroke();
        } else {
          g.strokeStyle = 'rgba(28,25,23,.28)'; g.lineWidth = 0.3 * u; g.setLineDash([0.9 * u, 1.3 * u]);
          g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
          g.setLineDash([]);
        }
      } else if (q === nextGate && q.kind !== 'single' && G.next !== 'none') {
        if (G.next === 'bold') {
          g.strokeStyle = 'rgba(201,165,91,.22)'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
          g.beginPath(); g.moveTo(sx(q.x - q.w / 2 + 0.6), y); g.lineTo(sx(q.x + q.w / 2 - 0.6), y); g.stroke();
          g.strokeStyle = 'rgba(201,165,91,.85)'; g.lineWidth = 0.35 * u;
          g.beginPath(); g.moveTo(sx(q.x - q.w / 2 + 0.6), y); g.lineTo(sx(q.x + q.w / 2 - 0.6), y); g.stroke();
        } else {
          g.strokeStyle = 'rgba(28,25,23,.28)'; g.lineWidth = 0.3 * u; g.setLineDash([0.9 * u, 1.3 * u]);
          g.beginPath(); g.moveTo(sx(q.x - q.w / 2), y); g.lineTo(sx(q.x + q.w / 2), y); g.stroke();
          g.setLineDash([]);
        }
      }
      if (missed && MISS.line && q.at != null && S.time - q.at < 1.2) {
        // the line you should have crossed, in red, fading (MISS.line)
        const a = S.time - q.at, k = Math.min(1, a / 1.2), al = (a < 0.15 ? 1 : 1 - k) * 0.95;
        g.save(); g.strokeStyle = `rgba(200,50,42,${al})`; g.lineCap = 'round'; g.lineWidth = (0.7 + 0.5 * (1 - k)) * u;
        g.beginPath();
        if (q.kind === 'closed') { g.moveTo(sx(q.x), sy(q.y - q.h / 2) + 0.6 * u); g.lineTo(sx(q.x), sy(q.y + q.h / 2) - 0.6 * u); }
        else if (q.kind === 'single') { g.moveTo(sx(q.pole + q.pass * 0.8), y); g.lineTo(sx(q.pole + q.pass * 6), y); }
        else for (const o of [q, q.alt, q.alt2].filter(Boolean)) { g.moveTo(sx(o.x - o.w / 2 + 0.6), y); g.lineTo(sx(o.x + o.w / 2 - 0.6), y); }
        g.stroke(); g.restore();
      }
      if (q.state === 1 && q.at != null && G.made !== 'fade') {
        const a = S.time - q.at, cx = sx(q.kind === 'single' ? q.pole + q.pass * 3 : q.x), half = q.kind === 'single' ? 3 : q.kind === 'closed' ? 4 : q.w / 2;
        if (G.made === 'ring' && a < 0.7) {
          const k = a / 0.7;
          g.strokeStyle = `rgba(201,165,91,${0.9 * (1 - k)})`; g.lineWidth = 0.5 * u * (1 - k * 0.6);
          g.beginPath(); g.ellipse(cx, y, (half * 0.5 + half * 0.7 * k) * u, (1.2 + 3 * k) * u, 0, 0, 7); g.stroke();
        } else if (G.made === 'flash' && a < 0.6) {
          g.strokeStyle = `rgba(29,107,70,${0.85 * (1 - a / 0.6)})`; g.lineWidth = 0.55 * u; g.lineCap = 'round';
          g.beginPath(); g.moveTo(cx - (half - 0.6) * u, y); g.lineTo(cx + (half - 0.6) * u, y); g.stroke();
        }
      }
      const lean = i => q.hit && q.hit.i === i ? P.poleTilt(q.hit, S.time) : null;
      const gust = S.gusts && S.gusts.length ? Math.abs(gustAt(S, q.y)) / (GUST.push || 1) : 0;
      const flap = i => Math.max(q.flap && q.flap.i === i ? P.flapOf(q.flap, S.time) : 0, gust * (0.55 + 0.45 * Math.sin(S.time * 17 + i * 2 + q.n)));
      if (q.kind === 'single') {
        g.save(); g.translate(sx(q.pole), y);
        if (G.marks === 'chevrons') singleMarks(g, pu, color, q.pass, fade);
        else if (G.marks === 'arc') arcMarks(g, pu, color, q.pass, fade);
        P.pole(g, pu, color, q.pass, fade, S.time, q.n, lean(0), true, flap(0), limp);
        g.restore();
      } else if (q.kind === 'closed') {
        // two flags one above the other, their panels toward the side the line comes in from
        const s = Math.sign(q.in.x - q.x) || 1;
        for (const [i, dy] of [[1, q.h / 2], [0, -q.h / 2]]) {
          g.save(); g.translate(sx(q.x), sy(q.y + dy));
          P.pole(g, pu, color, s, fade, S.time, q.n * 2 + i, lean(i), false, flap(i), limp);
          g.restore();
        }
      } else {
        let i = 0;
        for (const o of [q, q.alt, q.alt2].filter(Boolean)) for (const side of [-1, 1]) {
          g.save(); g.translate(sx(o.x + side * o.w / 2), y);
          P.pole(g, pu, color, -side, fade, S.time, q.n * 2 + i, lean(i), false, flap(i), limp);
          g.restore(); i++;
        }
      }
      if (missed && G.missed !== 'limp') {
        if (q.kind === 'single') g.translate(sx(q.pole + q.pass * 4) - sx(q.x), 0);
        g.strokeStyle = RED; g.lineWidth = 0.6 * u; g.lineCap = 'round';
        const c = sx(q.x), r = 1.5 * u;
        g.beginPath(); g.moveTo(c - r, y - r); g.lineTo(c + r, y + r); g.moveTo(c + r, y - r); g.lineTo(c - r, y + r); g.stroke();
      }
    } else if (it.me) {
      g.translate(sx(o.x), sy(o.y));
      if (WALL.wind && S.down === 0 && onWall(S, o.y)) windStreaks(g, u, S);
      else if (o.rush > 0 && S.down === 0 && S.air <= 0) windStreaks(g, u, S, o.rush);
      if (S.grabAt != null) slushSplat(g, u, S);
      if (ICE.look === 'glare' && S.down === 0 && Math.abs(S.slip || 0) > 1.5 && under(S) === 'ice') iceSpray(g, u, S);
      if (FLATS.cue && FLATS.skate && S.started && S.down === 0 && !S.ended && onFlat(S, o.y)) skateCue(g, u, S);
      const air = S.air > 0 ? Math.sin(Math.PI * Math.min(1, S.air / (S.flight ? S.flight.air : 0.6))) : Math.max((S.bump || 0) * 0.12, S.down > 0 ? 0 : C.floatAt(S.crests, o.y));
      const motion = skierStep(S, motionOf(S));
      const f = S.fall, e = f ? S.time - f.at : 0, k = 1.4 * SKIER.size;
      g.save();
      const land = JUMPS.land === 'puff' && S.landAt != null ? S.time - S.landAt : 9;
      if (land < 0.3) { const q = 1 - land / 0.3; g.scale(1 + 0.08 * q, 1 - 0.14 * q); }   // the knees take the landing
      drawSkier(g, u * 1.4, {
        rise: S.air > 0 ? JUMPS.rise : 1,
        vx: S.vx, speed: S.speed, down: S.down > 0, lift: air, time: S.time, stumble: S.stumble, st: motion,
        fall: S.down > 0 ? f : null, getup: FALL.getup, p: f ? Math.max(0, Math.min(1, (e - f.t) / TUNE.down)) : 0,
        back: f ? { x: (f.x - o.x) / k, y: (f.y - o.y) / k } : null,
        shade: LIGHT.shadows === 'true' && S.light ? skierShade(S, o) : undefined,
      });
      g.restore();
      if (land < 0.5) {
        // snow bursting out round the skis on landing, harder the harder the landing
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283 + 0.3, d = (1.5 + land * 14) * (0.8 + 0.4 * hash(i * 3 + 1)) * u;
          g.globalAlpha = Math.max(0, 1 - land / 0.5) * 0.9;
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.7 + 1.5 * u, (0.35 + 0.3 * hash(i)) * u, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
      }
      const pw = pondAt(S, o.y);
      if (pw && S.down > 0 && S.fall && S.fall.what === 'pond') inPond(g, u, S, k * u);
      else if (pw && S.down === 0 && !(S.air > 0)) {
        skimSpray(g, u, S, k * u, -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading, Math.max(0, Math.min(1, (S.speed / (S.sinkAt || POND.sink) - 1) / 0.8)));
      }
      if (S.down === 0 && onSlush(S, o.y)) inSlush(g, u, S, k * u, -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading);
      if (SURF.sink && S.down === 0 && under(S) === 'deep') {
        // in deep snow the skis are under it: snow over the tips and tails, and a bow wave
        const head = -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading;
        g.save(); g.rotate(head);
        const L = k * u;   // the skier's own units
        for (const [y, r] of [[3.3, 1.9], [-2.9, 1.7]]) {
          const gr = g.createRadialGradient(0, y * L, 0, 0, y * L, r * 1.3 * L);
          gr.addColorStop(0, 'rgba(255,255,255,.97)'); gr.addColorStop(0.6, 'rgba(250,252,253,.85)'); gr.addColorStop(1, 'rgba(250,252,253,0)');
          g.fillStyle = gr; g.beginPath(); g.ellipse(0, y * L, r * 1.3 * L, r * L, 0, 0, 7); g.fill();
        }
        g.restore();
      }
    } else if (it.sign) {
      g.translate(sx(it.sign.x), sy(it.sign.y));
      if (K.KIT.signs === 'paint') K.drawSign(g, u, it.sign, dpr); else trailSign(g, u, it.sign);
    } else if (it.post) {
      if (S.firstCrest == null) S.firstCrest = it.post.y;
      C.post(g, u, it.post, sx, sy, it.post.y === S.firstCrest);
    } else if (it.edge) {
      E.cornice(g, u, it.edge, sx, sy, w, 'poles');
    } else if (it.ghost) {
      wisp(g, u, o.ghost, sx, sy);
    }
    g.restore();
  }

  if (GUST.look === 'drift') for (const b of S.gusts || []) if (b.y1 > top - 2 && b.y0 < bottom + 2) gustDrift(g, u, w, S, b, sy);
  P.lifeDraw(g, u, sx, sy, S);
  if (S.sig === 'lift') P.chairs(g, u, sx, sy, top, bottom, S.time, [50 - 3.6 * 1.3 * P.LIFT.scale, 50 + 3.6 * 1.3 * P.LIFT.scale]);
  for (const c of S.crests || []) {
    if (c.y < top - 4 || c.y > bottom + 2) continue;
    C.veil(g, u, c, sx, sy, w, C.hideOf(c, o.y));
  }
  if (S.light) lights(g, view, S, o, sx, sy, u, top, bottom);
  if (S.mirror) mirrorOff(g);

  // the strip across the top (TOPBAR.strip): how far down, each gate made or missed, the pace
  const st = o.strip, sh = st ? Math.max(7, 1.8 * u) : 0;
  if (st) {
    g.save();
    g.fillStyle = 'rgba(30,44,58,.28)'; g.fillRect(0, 0, w, sh);
    g.fillStyle = 'rgba(201,165,91,.85)'; g.fillRect(0, 0, w * st.at, sh);
    for (const [f, k] of st.gates) {
      g.fillStyle = k === 1 ? '#6b4e1c' : k === 2 ? RED : 'rgba(255,255,255,.9)';
      g.fillRect(Math.round(w * f) - (k === 2 ? 1.5 : 1), 0, k === 2 ? 3 : 2, sh);
    }
    for (const [f, k] of st.zones || []) {
      // each landing zone: a diamond under the strip, gold landed in, red missed
      const zx = w * f, d = Math.max(3.5, sh * 0.55);
      g.fillStyle = k === 1 ? '#d9a63a' : k === 2 ? RED : 'rgba(255,255,255,.85)'; g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(zx, sh + 1); g.lineTo(zx + d, sh + 1 + d); g.lineTo(zx, sh + 1 + 2 * d); g.lineTo(zx - d, sh + 1 + d); g.closePath(); g.fill(); g.stroke();
    }
    if (st.pace != null) {
      // the pace you're racing: a white notch below the strip, pointing up at it
      const px = w * st.pace;
      g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(px, sh); g.lineTo(px - 4, sh + 6); g.lineTo(px + 4, sh + 6); g.closePath(); g.fill(); g.stroke();
    }
    // you: a dark bead on the strip
    g.fillStyle = INK; g.beginPath(); g.arc(w * st.at, sh / 2, sh * 0.75, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    g.restore();
  }
  if (S.mirror) mirrorOn(g, w);   // the chips where you landed or missed sit on the hill
  // a landing's chip (LANDED.chip): "−0.3 s" in gold where you touched down in the zone, "Short"
  // "Long" or "Wide" where you missed it, rising a little and fading; and a gold ring bursting out
  for (const l of LANDED.chip || LANDED.flash ? S.landings || [] : []) {
    const a = S.time - l.at;
    if (a < 0 || a > 1.5) continue;
    const x = sx(l.x), y = sy(l.y);
    if (LANDED.flash && l.how === 'in' && a < 0.5) {
      g.save(); g.globalAlpha = 1 - a / 0.5; g.strokeStyle = '#d9a63a'; g.lineWidth = Math.max(2, 0.7 * u);
      g.beginPath(); g.ellipse(x, y, (3 + a * 22) * u, (2 + a * 13) * u, 0, 0, 7); g.stroke(); g.restore();
    }
    if (!LANDED.chip) continue;
    const text = l.how === 'in' ? `In the zone −${BONUS} s` : l.how === 'short' ? 'Landed short' : l.how === 'wide' ? 'Landed wide' : 'Landed long';
    g.save();
    g.globalAlpha = Math.min(1, (1.5 - a) / 0.3);
    g.font = `700 ${Math.max(13, 3.4 * u)}px "Libre Caslon Text", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, ph = Math.max(22, 6 * u), cy = y - (7 + a * 4) * u;
    g.fillStyle = l.how === 'in' ? '#d9a63a' : 'rgba(255,255,255,.92)';
    g.beginPath(); g.roundRect(x - tw / 2 - ph / 2, cy - ph / 2, tw + ph, ph, ph / 2); g.fill();
    g.fillStyle = l.how === 'in' ? '#ffffff' : RED;
    g.fillText(text, x, cy + 0.5);
    g.restore();
  }
  // a gate missed (MISS.chip): a red "Missed +3 s" pill pops up just above the skier (behind them, clear of what comes next) and rises away
  if (MISS.chip) for (const q of S.gates) {
    if (q.state !== 2 || q.at == null) continue;
    const a = S.time - q.at;
    if (a < 0 || a > MISS_FOR) continue;
    const text = timed(S) ? `Missed +${PENALTY} s` : 'Missed';
    g.save();
    g.globalAlpha = Math.min(1, (MISS_FOR - a) / 0.35);
    g.font = `700 ${Math.max(14, 3.6 * u)}px "Libre Caslon Text", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, ph = Math.max(24, 6.4 * u), pop = a < 0.18 ? 1 + 0.25 * (1 - a / 0.18) : 1;
    const half = (tw + ph) / 2, x = Math.max(half + 6, Math.min(w - half - 6, sx(q.kind === 'single' ? q.pole : q.x))), cy = sy(S.y) - (9 + a * 4) * u;
    g.translate(x, cy); g.scale(pop, pop);
    g.shadowColor = 'rgba(22,38,58,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
    g.fillStyle = '#c8322a';
    g.beginPath(); g.roundRect(-half, -ph / 2, tw + ph, ph, ph / 2); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#ffffff'; g.fillText(text, 0, 0.5);
    g.restore();
  }
  if (S.mirror) mirrorOff(g);
  // how far ahead (green, "−0.4 s") or behind (red, "+0.4 s") of the ghost the last gate was
  if (o.gap) {
    // with what it's against ("0.4 s behind silver", "0.2 s ahead of your best"), so a bare number never leaves you guessing
    const v = o.gap.v, even = Math.abs(v) < 0.05, vs = o.gap.vs || 'the ghost', text = even ? `Level with ${vs}` : `${Math.abs(v).toFixed(1)} s ${v < 0 ? 'ahead of' : 'behind'} ${vs}`;
    g.save();
    g.globalAlpha = o.gap.fade;
    g.font = `700 ${Math.max(13, 3.4 * u)}px "Libre Caslon Text", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, ph = Math.max(22, 6 * u), y = sh + (st && st.pace != null ? 6 : 0) + Math.max(14, 4 * u) + ph / 2;
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.beginPath(); g.roundRect(w / 2 - tw / 2 - ph / 2, y - ph / 2, tw + ph, ph, ph / 2); g.fill();
    g.fillStyle = even ? INK : v < 0 ? GO : RED;
    g.fillText(text, w / 2, y + 0.5);
    g.restore();
  }
}
