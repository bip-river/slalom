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
import * as LF from './slalomlift.js';
import * as BR from './slalomwildart.js';
import * as VA from './slalomvisitart.js';
import * as CO from './slalomcompany.js';
import * as RA from './slalomrealart.js';
import { drawQuick } from './slalomquickart.js';
import { REAL, pitchAt, peopleAt, sunPhase, sunShadow, windOf } from './slalomreal.js';
import { setBeastLook } from './slalombeast.js';
import { job, need, pending, nearTo } from './slalomwork.js';
const clamp01 = v => Math.max(0, Math.min(1, v));
import { WILD, FOG, wakeOf, crouchOf, leapOf, fogAt, auroraOf } from './slalomwild.js';
export { GROUND, setGround } from './slalomsnow.js';
import { drawSkier, skierStep, skierState } from './slalomskier.js';
// each run keeps its own skier's motion (the start card's little run is a run of its own)
const MOTION = new WeakMap();
const motionOf = S => { let m = MOTION.get(S); if (!m) MOTION.set(S, (m = skierState())); return m; };
export { SKIER, setSkier } from './slalomskier.js';
import { SKIER } from './slalomskier.js';
import { LIFE, drawSnow, breathStep, drawBreath } from './slalomlife.js';
import { FALL, TUNE, hitRadius, under, ICE, MOGULS, BERM, BANKS, BANKS_MORE, bankAt, FORKS, CHUTE, JUMPS, LANDED, BONUS, MISS_FOR, PENALTY, timed, creekY, corniceY, WALL, onWall, FLATS, onFlat, SLUSH, onSlush, POND, pondAt, skied, GUST, gustAt, WELLS, wellOf, wellsOn, passed, inPatch, blobReach, blobPts, groomAt, pisteMid, likeOf, NATURE, GROOM, dayN, OPEN_DAY, BANK_COUNT } from './slalom.js';
export { MOGULS, setMoguls } from './slalom.js';
export { EDGES, setEdges } from './slalomedges.js';
export { CREST, setCrest } from './slalomcrest.js';
export { LIFE, setLife, FLAG, WOODS, LIFT } from './slalompaper.js';
export { TUNE } from './slalom.js';
// How gates show (Jack's picks, 2026-12-12): a brass line across the next gate, a brass ring
// spreading from a gate made, slack grey flags on a gate missed, chevrons in the snow on the side
// to pass a single flag. size: how big poles are drawn; after: how strong a gate stays once passed.
export const GATES = { size: 1.35, after: 0.45 };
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

const mixHex = (a, b, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

// Deep snow and ice are painted (slalomterrain.js). In deep snow the skis sink out of sight, and
// tracks change with what you're on: one trench through deep snow, faint scrapes on ice (Jack's
// picks, 2026-12-12). Spray off deep snow is LIFE.plume.
const inP = (p, x, y) => inPatch(p, x, y);   // (its own outline: NATURE)

// In slush the skis are down in it: slush over the tips and tails. As a yank nears a grab, slush
// heaps up in front of the skis (warn), and turning throws clumps off the outside ski.
function inSlush(g, u, S, L, head) {
  g.save(); g.rotate(head);
  const strain = Math.max(0, Math.min(1, ((S.lat || 0) / SLUSH.grab - 0.45) / 0.55));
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
  for (let i = 0; i < 16; i++) {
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
// peaks. Grey-blue under each white streak, so it reads on white snow. By day it was faint
// (Jack, Dec 15: squalls hard to see), so: more streaks, a firmer shadow under each (GUST_LOOK).
// lit: drawn again over the night's dark (NIGHT_SEE), white snow only.
export const GUST_LOOK = { streaks: 1.35, shadow: 0.5 };
export const GUST_LOOK_V1 = { streaks: 1, shadow: 0.32 };
export const setGustLook = o => Object.assign(GUST_LOOK, o);
function gustDrift(g, u, w, S, b, sy, lit = false) {
  const y0 = sy(b.y0), y1 = sy(b.y1), n = Math.round((14 + (y1 - y0) / u * 0.9) * GUST_LOOK.streaks), t = S.time || 0;
  // the squall's haze: blowing snow thickening the air, a soft veil heaviest where it peaks
  const pk = Math.abs(gustAt(S, (b.y0 + b.y1) / 2)) / (GUST.push || 1);
  if (pk > 0.05 && NATURE.on) {
    // (NATURE) not a band but billows of blown snow, each its own size, thickest where the gust
    // peaks, rolling across with the wind and thinning out at the band's ragged edges
    const m = Math.round(7 + (y1 - y0) / u / 5), al = (lit ? 0.2 : 0.34) * Math.min(1, pk);
    for (let i = 0; i < m; i++) {
      const hy = b.y0 + (b.y1 - b.y0) * (0.08 + 0.84 * hash(i * 3.7 + b.y0 * 0.13)), k = Math.abs(gustAt(S, hy)) / (GUST.push || 1);
      if (k < 0.1) continue;
      const sp = 0.05 + 0.05 * hash(i + 4.4), ph = (hash(i * 1.9 + b.y0) + t * sp) % 1;
      const x = b.dir > 0 ? -0.25 * w + ph * 1.5 * w : 1.25 * w - ph * 1.5 * w, y = sy(hy), rx = (9 + 14 * hash(i * 2.3 + 1)) * u, ry = rx * (0.3 + 0.2 * hash(i * 5.1));
      const a = al * k * Math.sin(Math.PI * ph) * (0.6 + 0.6 * hash(i * 7.7));
      const gr = g.createRadialGradient(x, y, 0, x, y, rx);
      gr.addColorStop(0, `rgba(232,240,248,${a.toFixed(3)})`); gr.addColorStop(0.6, `rgba(232,240,248,${(a * 0.45).toFixed(3)})`); gr.addColorStop(1, 'rgba(232,240,248,0)');
      g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
    }
  } else if (pk > 0.05) {
    const hz = g.createLinearGradient(0, y0, 0, y1);
    hz.addColorStop(0, 'rgba(232,240,248,0)'); hz.addColorStop(0.5, `rgba(232,240,248,${((lit ? 0.22 : 0.4) * Math.min(1, pk)).toFixed(3)})`); hz.addColorStop(1, 'rgba(232,240,248,0)');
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
    if (NATURE.on) {
      // (Jack, round 1: "do squalls not swirl a little bit and have blowing snow and powder?"):
      // each ribbon snakes with the gusting air, and some curl up into a little eddy at the tail
      const curl = hash(i * 4.3 + b.y0) < 0.3 ? (hash(i + 2.2) < 0.5 ? 1 : -1) * (2.2 + 1.6 * hash(i * 1.7)) : 0, m = curl ? 14 : 8;
      const pts = []; let px = x, py = y, hd = 0;
      for (let j = 0; j <= m; j++) {
        const q = j / m; pts.push([px, py]);
        hd = 0.32 * Math.sin(q * 4.5 + t * 3.1 + i * 1.3) + (curl && q > 0.45 ? curl * (q - 0.45) * 2.2 : 0);
        const st = len / m * (curl && q > 0.45 ? 0.7 : 1);
        px -= b.dir * Math.cos(hd) * st; py += Math.sin(hd) * st * (curl ? 1 : 0.8);
      }
      for (const [col, dy, lw, al] of lit ? [['255,255,255', 0, 0.42, 0.95]] : [['96,124,152', 0.45, 0.5, GUST_LOOK.shadow], ['255,255,255', 0, 0.42, 0.95]]) {
        for (let j = 1; j < pts.length; j++) {
          const f = 1 - (j / pts.length) * 0.85;
          g.strokeStyle = `rgba(${col},${(a * al * f).toFixed(3)})`; g.lineWidth = lw * u * (0.4 + 0.6 * f);
          g.beginPath(); g.moveTo(pts[j - 1][0], pts[j - 1][1] + dy * u); g.lineTo(pts[j][0], pts[j][1] + dy * u); g.stroke();
        }
      }
      // powder lifted off the snow ahead of it: a soft puff and its loose grains
      if (hash(i * 9.1 + b.y0) < 0.45) {
        const pr = (1.2 + 1.8 * hash(i * 2.9)) * u, px0 = x + b.dir * pr * 0.6, py0 = y - 0.3 * u;
        const pg = g.createRadialGradient(px0, py0, 0, px0, py0, pr * 1.6);
        pg.addColorStop(0, `rgba(250,252,255,${(0.5 * a).toFixed(3)})`); pg.addColorStop(1, 'rgba(250,252,255,0)');
        g.fillStyle = pg; g.beginPath(); g.ellipse(px0, py0, pr * 1.6, pr * 0.9, 0, 0, 7); g.fill();
      }
      g.fillStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
      for (let j = 0; j < 4; j++) { const d = (0.6 + 2.2 * hash(i * 7 + j)) * u, fy = y + Math.sin(t * 7 + i + j * 2) * 1.1 * u - j * 0.25 * u; g.beginPath(); g.arc(x + b.dir * d * (j + 1) * 0.8, fy, (0.12 + 0.12 * hash(i + j)) * u, 0, 7); g.fill(); }
      continue;
    }
    // a ribbon of blown snow: a faint grey-blue shadow under it, bright at its head, thinning
    // and fading toward its tail, with loose flakes tumbling ahead of it
    for (let j = 0; j < 2; j++) {
      const q0 = j / 2, q1 = (j + 1) / 2, f = 1 - q0 * 0.8;
      for (const [col, dy, lw, al] of lit ? [['255,255,255', 0, 0.42, 0.95]] : [['96,124,152', 0.45, 0.5, GUST_LOOK.shadow], ['255,255,255', 0, 0.42, 0.95]]) {
        g.strokeStyle = `rgba(${col},${(a * al * f).toFixed(3)})`; g.lineWidth = lw * u * (0.45 + 0.55 * f);
        g.beginPath(); g.moveTo(x - b.dir * len * q0, y + dy * u + wob(q0)); g.lineTo(x - b.dir * len * q1, y + dy * u + wob(q1)); g.stroke();
      }
    }
    g.fillStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
    for (let j = 0; j < 3; j++) { const d = (0.6 + 1.6 * hash(i * 7 + j)) * u, fy = y + Math.sin(t * 7 + i + j * 2) * 0.7 * u; g.beginPath(); g.arc(x + b.dir * d * (j + 1), fy, (0.14 + 0.1 * hash(i + j)) * u, 0, 7); g.fill(); }
  }
  if (!NATURE.on || pk <= 0.05) return;
  // eddies: little whirls of snow spun off the gust, turning as they ride across with it
  const ne = Math.max(1, Math.round((b.y1 - b.y0) / 16));
  for (let e = 0; e < ne; e++) {
    const hy = b.y0 + (b.y1 - b.y0) * (0.2 + 0.6 * hash(e * 5.3 + b.y0 * 0.7)), k = Math.abs(gustAt(S, hy)) / (GUST.push || 1);
    if (k < 0.2) continue;
    const sp = 0.12 + 0.08 * hash(e + 3.3), ph = (hash(e * 2.7 + b.y0) + t * sp) % 1, ex = b.dir > 0 ? -0.1 * w + ph * 1.2 * w : 1.1 * w - ph * 1.2 * w, ey = sy(hy);
    const R = (2.6 + 2.4 * hash(e * 1.9)) * u, spin = t * (2.4 + hash(e) * 1.6) * (hash(e * 3.1) < 0.5 ? 1 : -1), fa = k * Math.sin(Math.PI * ph);
    for (let arm = 0; arm < 3; arm++) {
      const a0 = spin + arm * 2.094;
      for (const [col, dy, lw, al] of lit ? [['255,255,255', 0, 0.34, 0.8]] : [['96,124,152', 0.35, 0.4, GUST_LOOK.shadow * 0.8], ['255,255,255', 0, 0.34, 0.8]]) {
        g.strokeStyle = `rgba(${col},${(fa * al).toFixed(3)})`; g.lineWidth = lw * u;
        g.beginPath();
        for (let q = 0; q <= 10; q++) { const th = a0 + q * 0.32, r = R * (0.25 + 0.75 * q / 10); const X = ex + Math.cos(th) * r, Y = ey + dy * u + Math.sin(th) * r * 0.55; q ? g.lineTo(X, Y) : g.moveTo(X, Y); }
        g.stroke();
      }
    }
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

// A banked turn as a curved wall of snow, shaped as the rules have it (bankAt): it rises from
// nothing on the inside of the turn to a bright lip round the outside, lit from the upper left
// (the face toward the light bright, the other in blue shade), with the back of the lip falling
// away in shadow. marks: the grooming running round the curve, and two old ride lines high up.
// Worked out pixel by pixel once per size, then kept.
const walls = new WeakMap();
// (round 3, Jack 2026-12-17: "tweak the appearance of banks ... Use light and shadows"): with
// BANK_LOOK.on the wall is lit as a real shape from the one low sun of the whole hill: a height
// field (the rules' own rise round the turn, curling over at the lip and falling away behind it),
// each pixel shaded by its slope to the sun, and the shadow it casts traced across the snow. Its
// rim wanders, both ends sink into the slope, the band to ride is two soft old ride lines, and
// the chopped inside fades in without a seam. Off: as 0.15.0.
export const BANK_LOOK = { on: true, tall: 2.4, sun: 0.62, shadow: 0.42 };
export const setBankLook = o => Object.assign(BANK_LOOK, o);
function bermWall(g, u, p) {
  if (typeof OffscreenCanvas === 'undefined' && typeof document === 'undefined') return;
  if (BANK_LOOK.on) return bermLit(g, u, p);
  const T = g.getTransform && g.getTransform(), k = (T && T.a) || 1, side = p.side, pad = 3;
  const W = Math.ceil((p.rx + pad) * 2 * u * k), H = Math.ceil((p.ry + pad) * 2 * u * k);
  let c = walls.get(p);
  const chop = BANKS_MORE.chop < 1, look = `${BANKS.band},${BANKS.lip},${BANKS.bend},${chop}`;
  if (!c || c.W !== W || c.H !== H || c.look !== look) {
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
        if (h > 0.12 && (h * 6) % 1 < 0.07) { r -= 14; gg -= 10; b -= 6; }              // grooming round the curve
        // the band to ride: packed smooth and grey-blue between two old ride lines; above it a soft overhang
        const lo = BANKS.band, hi = BANKS.lip || 1;
        if (h >= lo && h < hi) { r -= 22; gg -= 12; b -= 2; a = Math.max(a, 0.85); }
        if (Math.abs(h - lo) < 0.014 || Math.abs(h - hi) < 0.014) { r -= 46; gg -= 34; b -= 18; a = Math.max(a, 0.9); }
        if (h >= hi && out > 0) { r += (255 - r) * 0.6; gg += (255 - gg) * 0.6; b += (255 - b) * 0.6; }
        if (e > 0.86 && out > p.rx * 0.45) { const q = (e - 0.86) / 0.14; r = r + (255 - r) * q; gg = gg + (255 - gg) * q; b = b + (255 - b) * q; a = Math.max(a, 0.95); }   // the lip
      } else if (chop && e <= 1 && out < -2) {
        // the low inside, chopped up (BANKS_MORE.chop): scraped grey snow in skid arcs round the
        // turn, with loose clumps (lit on top, shadow below), fading toward the middle of the turn
        const cell = 1.3, ci = Math.floor(x / cell), cj = Math.floor(y / cell), n = hash(ci * 0.37 + cj * 1.71);
        const wob = (hash(Math.floor(y / 0.7) * 3.3) - 0.5) * 0.06;
        const arc = (Math.sqrt(e) + wob) * 7, streak = Math.max(0, 1 - Math.abs((arc % 1) - 0.5) * 3);
        r = 214 - 46 * streak; gg = 222 - 38 * streak; b = 233 - 24 * streak;
        if (n > 0.82) {
          // a clump: round, bright on its upper left, shaded lower right
          const fx = x / cell - ci - 0.5, fy = y / cell - cj - 0.5, d = Math.hypot(fx, fy);
          if (d < 0.34) { const lit = -(fx + fy) * 1.6; r = 236 + 18 * lit; gg = 240 + 14 * lit; b = 246 + 8 * lit; }
          else if (d < 0.46 && fx + fy > 0) { r = 168; gg = 180; b = 200; }
        }
        a = 0.92 * Math.min(1, (-out - 2) / 2) * Math.min(1, (1 - e) * 6) * Math.min(1, (p.rx + out) / (p.rx * 0.45));
      } else if (out > 0 && e > 1 && e < 1.3) {
        // the back of the lip falls away: shade fading out
        const q = 1 - (e - 1) / 0.3; r = 112; gg = 138; b = 172; a = 0.55 * q * q * Math.min(1, out / (p.rx * 0.4));
      }
      // the inside edge melts into the slope (no hard line), and the snow has a fine grain
      if (out < 1.5 && !(chop && out < -2)) a *= Math.max(0, Math.min(1, (out + 2) / 3.5));
      const gn = (hash(i * 0.731 + j * 1.913) - 0.5) * 7; r += gn; gg += gn; b += gn * 0.6;
      const o = (j * W + i) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = Math.round(a * 255);
    }
    cg.putImageData(img, 0, 0);
    walls.set(p, c = { W, H, cv, look });
  }
  g.drawImage(c.cv, -(p.rx + pad) * u, -(p.ry + pad) * u, (p.rx + pad) * 2 * u, (p.ry + pad) * 2 * u);
}

// (performance, 2026-12-18: one wall took about a second to work out on a phone, and the Mogul
// Field has 22 of them, each stopping the run as it came into view. Now the snow's height is
// worked out once per pixel into a grid, and the slope and the shadow are read from that grid
// rather than worked out again a dozen times a pixel; the wall is kept at up to twice the
// screen's points (it is soft light, and three times cost more than twice for no difference you
// can see); it is kept by its shape, so the start card's picture, a retry and the run share one;
// and it is painted a few rows at a time between frames, ahead of the skier (slalomwork.js).)
const LIT = new Map(), LIT_KEEP = 28;
const litK = k => Math.min(2, k);
const litKey = (p, W, H, look) => `${p.side}|${p.rx}|${p.ry}|${(p.y * 0.37 + p.x * 0.11).toFixed(4)}|${W}|${H}|${look}`;
const litLook = () => `lit,${BANKS.band},${BANKS.lip},${BANKS.bend},${BANKS_MORE.chop < 1},${BANK_LOOK.tall},${BANK_LOOK.sun},${BANK_LOOK.shadow}`;
const litSize = (p, u, k) => { const pad = 6; return [Math.ceil((p.rx + pad) * 2 * u * litK(k)), Math.ceil((p.ry + pad) * 2 * u * litK(k))]; };
function* paintLit(p, W, H, look, key) {
  const side = p.side, pad = 6, chop = BANKS_MORE.chop < 1;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const cg = cv.getContext('2d'), img = cg.createImageData(W, H), d = img.data, s = (p.rx + pad) * 2 / W;
  const q0 = { x: 0, y: 0, rx: p.rx, ry: p.ry, side }, seed = p.y * 0.37 + p.x * 0.11, Ht = BANK_LOOK.tall;
  // the rim wanders a little (value noise round the outline), so it is no drawn ellipse
  const wob = (x, y) => 0.035 * Math.sin(y * 0.45 + seed) + 0.02 * Math.sin(y * 1.1 + seed * 1.7);
  // how high the snow stands at (x, y), in hill units
  const Z = (x, y) => {
    const out = x * side, v = y / p.ry, along = 1 - v * v;
    if (along <= 0 || out < -2.5) return 0;
    const e = Math.sqrt((x / p.rx) ** 2 + v * v) + wob(x, y), tq = Math.min(1, along / 0.7), taper = tq * tq * (3 - 2 * tq);
    if (e <= 1) { const E = p.rx * Math.sqrt(along), z0 = -2 + BANKS.bend * E, h = Math.max(0, Math.min(1, (out - z0) / (E - z0 || 1))); return Ht * taper * (h ** 1.25) * (1 - Math.max(0, (e - 0.9) / 0.1) * 0.12); }
    const f = Math.max(0, 1 - (e - 1) / 0.2);                  // behind the lip it rolls over and falls away
    return out > 0 ? Ht * taper * 0.88 * f * f * (3 - 2 * f) : 0;
  };
  // the height of every pixel's middle, with a border of one round the edge (for the slope)
  const GW = W + 2, GH = H + 2, Zg = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++) Zg[j * GW + i] = Z((i - 1) * s - p.rx - pad, (j - 1) * s - p.ry - pad);
    if (j % 24 === 23) yield;
  }
  // the height anywhere, from the grid (between pixels, blended); outside it the snow is flat
  const Zat = (x, y) => {
    const fi = (x + p.rx + pad) / s + 1, fj = (y + p.ry + pad) / s + 1, i = Math.floor(fi), j = Math.floor(fj);
    if (i < 0 || j < 0 || i >= GW - 1 || j >= GH - 1) return 0;
    const a = fi - i, b = fj - j, o = j * GW + i;
    return (Zg[o] * (1 - a) + Zg[o + 1] * a) * (1 - b) + (Zg[o + GW] * (1 - a) + Zg[o + GW + 1] * a) * b;
  };
  const L = [-0.55, -0.83, BANK_LOOK.sun], ln = Math.hypot(...L), lx = L[0] / ln, ly = L[1] / ln, lz = L[2] / ln, tanE = lz / Math.hypot(lx, ly);
  const ux = lx / Math.hypot(lx, ly), uy = ly / Math.hypot(lx, ly), reach = Ht / tanE + 0.5;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i * s - p.rx - pad, y = j * s - p.ry - pad, out = x * side, z = Zg[(j + 1) * GW + i + 1];
      let r = 0, gg = 0, b = 0, a = 0;
      // the shadow it throws: walk toward the sun; if the wall stands above the sun's line, shade
      let shade = 0;
      for (let t = 0.4; t < reach; t += 0.4) { const h2 = Zat(x - ux * t, y - uy * t); if (h2 > z + t * tanE) { shade = Math.min(1, (h2 - z - t * tanE) / 0.5); break; } }
      if (z > 0.005) {
        const o = (j + 1) * GW + i + 1, dx = (Zg[o + 1] - Zg[o - 1]) / (2 * s), dy = (Zg[o + GW] - Zg[o - GW]) / (2 * s), nl = Math.hypot(dx, dy, 1);
        const lit = (-dx * lx - dy * ly + lz) / nl - lz;       // + turned to the sun, - away
        if (lit >= 0) { r = 244 + 11 * Math.min(1, lit * 2.2); gg = 247 + 8 * Math.min(1, lit * 2.2); b = 250 + 3 * Math.min(1, lit * 2.2); }
        else { const q = Math.min(1, -lit * 1.6); r = 240 - 150 * q; gg = 244 - 124 * q; b = 249 - 88 * q; }
        const h = bankAt(q0, x, y), lo = BANKS.band, hi = BANKS.lip || 1;
        // grooming round the curve, faint; the band to ride packed a touch smoother and cooler,
        // between two soft old ride lines
        if (h > 0.12 && (h * 6) % 1 < 0.06) { r -= 8; gg -= 6; b -= 3; }
        if (h >= lo && h < hi) { r -= 10; gg -= 5; b -= 1; }
        const rl = Math.min(Math.abs(h - lo), Math.abs(h - hi));
        // (see-through where the wall is still low and gentle, so its foot has no edge)
        a = Math.min(1, Math.max(Math.abs(lit) * 5, (z / Ht) * 1.6) * Math.min(1, z / (Ht * 0.04)));
        if (rl < 0.02) { const q = 1 - rl / 0.02; r -= 30 * q; gg -= 22 * q; b -= 12 * q; a = Math.max(a, 0.7 * q * Math.min(1, z / (Ht * 0.1))); }
      }
      if (shade > 0) {
        // the cast shadow: blue, deepest close under the wall
        const q = BANK_LOOK.shadow * shade;
        if (a < 1) { const na = a + (1 - a) * q; r = (r * a + 104 * (na - a)) / na; gg = (gg * a + 132 * (na - a)) / na; b = (b * a + 170 * (na - a)) / na; a = na; }
        else { r -= (r - 104) * q * 0.8; gg -= (gg - 132) * q * 0.8; b -= (b - 170) * q * 0.8; }
      }
      if (chop && out < 1.5 && a < 1) {
        const v = y / p.ry, along = 1 - v * v, e = Math.sqrt((x / p.rx) ** 2 + v * v) + wob(x, y);
        if (along > 0 && e < 1) {
          // the chopped inside: skid arcs and loose clumps, fading in from the middle of the
          // turn and from the wall's foot, so there is no seam
          const cell = 1.3, ci = Math.floor(x / cell), cj = Math.floor(y / cell), n = hash(ci * 0.37 + cj * 1.71);
          const arc = (e + (hash(Math.floor(y / 0.7) * 3.3) - 0.5) * 0.06) * 7, streak = Math.max(0, 1 - Math.abs((arc % 1) - 0.5) * 3);
          let cr = 220 - 40 * streak, cgg = 227 - 33 * streak, cb = 236 - 20 * streak;
          if (n > 0.82) {
            const fx = x / cell - ci - 0.5, fy = y / cell - cj - 0.5, dd = Math.hypot(fx, fy);
            if (dd < 0.34) { const lt = -(fx + fy) * 1.6; cr = 238 + 16 * lt; cgg = 242 + 12 * lt; cb = 247 + 7 * lt; }
            else if (dd < 0.48 && fx + fy > 0) { cr = 160; cgg = 174; cb = 198; }
          }
          const ca = (1 - a) * 0.85 * Math.min(1, (1.5 - out) / 4) * Math.min(1, (1 - e) * 5) * Math.min(1, along * 3) * Math.min(1, (p.rx + out) / (p.rx * 0.5));
          if (ca > 0) { const na = a + (1 - a) * ca; r = (r * a + cr * (na - a)) / na; gg = (gg * a + cgg * (na - a)) / na; b = (b * a + cb * (na - a)) / na; a = na; }
        }
      }
      const gn = (hash(i * 0.731 + j * 1.913) - 0.5) * 6; r += gn; gg += gn; b += gn * 0.6;
      const o = (j * W + i) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
    }
    if (j % 10 === 9) yield;
  }
  cg.putImageData(img, 0, 0);
  if (LIT.size >= LIT_KEEP) LIT.delete(LIT.keys().next().value);
  LIT.set(key, { W, H, cv });
}
// Asks for a wall to be painted between frames, for a screen of this unit and scale (k: the
// screen's pixels per point). pri: how far down the hill it is needed.
export function warmBerm(p, u, k, pri = p.y) {
  if (!BANK_LOOK.on || (typeof OffscreenCanvas === 'undefined' && typeof document === 'undefined')) return;
  const [W, H] = litSize(p, u, k), look = litLook(), key = litKey(p, W, H, look);
  if (!LIT.has(key)) job('berm:' + key, () => paintLit(p, W, H, look, key), pri);
}
function bermLit(g, u, p) {
  const T = g.getTransform && g.getTransform(), k = (T && T.a) || 1, pad = 6;
  const [W, H] = litSize(p, u, k), look = litLook(), key = litKey(p, W, H, look);
  let c = LIT.get(key);
  if (!c) {
    if (pending('berm:' + key)) need('berm:' + key);
    else for (const _ of paintLit(p, W, H, look, key));   // (all at once)
    c = LIT.get(key);
    if (!c) return;
  }
  g.drawImage(c.cv, -(p.rx + pad) * u, -(p.ry + pad) * u, (p.rx + pad) * 2 * u, (p.ry + pad) * 2 * u);
}

// Trail signs at a fork: one at the top of each island, showing the ways either side of it:
// black diamond the narrow way, blue square the middle, green circle the wide (as on real trail
// maps: harder to easier), each with an arrow its way.
function forkSigns(q) {
  const ways = [{ x: q.x, w: q.w, k: 'narrow' }, { ...q.alt, k: 'wide' }, q.alt2 && { ...q.alt2, k: 'mid' }].filter(Boolean).sort((a, b) => a.x - b.x);
  const out = [];
  for (let i = 0; i + 1 < ways.length; i++) out.push({ x: (ways[i].x + ways[i].w / 2 + ways[i + 1].x - ways[i + 1].w / 2) / 2, y: q.y - 23, left: ways[i].k, right: ways[i + 1].k });
  return out;
}
// A lift tower's number on its line, counted from the bottom of the course up (as a lift's are).
function towerNo(S, t) { let n = 1; for (const o of S.obs) if (o.kind === 'tower' && o.y > t.y) n++; return n; }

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

// A landing zone as a real one is marked: blue dye lines across the landing slope where it
// starts and ends, the sweet spot between in red, small pennants at the ends of the red line.
function zoneLines(g, u, z, flash = 0) {
  const w = z.rx * 1.15 * u;
  // gold once landed in (bright for a moment), faded once missed
  const got = z.got;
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
// A landing that missed its zone: the skis slapping down hard, two short gouges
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

// Snow thrown off a bank's wall by the outside ski, toward the lip, more the higher you ride.
function bankSpray(g, u, S) {
  const p = (S.patches || []).find(q => q.kind === 'berm' && Math.abs(q.y - S.y) < q.ry);
  if (!p) return;
  const s = p.side, k = Math.min(1, (S.sling || 0) / (BERM.sling || 1)), t = S.time || 0;
  g.save(); g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = 'rgba(120,150,180,.5)'; g.lineWidth = 0.12 * u;
  for (let i = 0; i < 5 + 9 * k; i++) {
    const a = (t * 6 + i * 0.29) % 1, h = hash(i * 2.3 + Math.floor(t * 6 + i * 0.29));
    const x = s * (1.2 + a * (2 + 4 * k) * (0.5 + h)) * u, y = (0.8 - a * (1 + 2.5 * h)) * u, r = (0.42 - 0.24 * a) * u;
    g.globalAlpha = (1 - a) * (0.6 + 0.4 * k); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
}

// A bank counted (BANK_COUNT, slalomscore.js): snow bursts off the wall where she was (cue
// 'spray'), and with cue 'badge' a tick badge pops up beside her, floats up and fades. Drawn by the
// run's clock, so a replay of the run shows them at the same moments.
// (Called with the canvas at the skier, mx, my.)
// (2026-12-18, Jack on his iPhone: "I'm not seeing any of those things": the first tick was a small
// white disc left on the wall, white on white snow. The badge that replaced it rode beside her;
// then, 9:12 AM: "somewhat intrusive and distracting", and wanted for banks only. Now no badge by
// default: the spray, and the bank's dot under the strip at the top (stripOf).)
export const BANK_SPRAY = { life: 0.6, grains: 16, speed: 22, lift: 9 };
export const BANK_TICK = { life: 1.3, pop: 0.18, r: 3.4, out: 5.5, up: 7, rise: 4, ink: '#2d5f86', mark: '#ffffff' };
function bankTicks(g, u, S, mx, my) {
  const T = BANK_TICK;
  for (const t of S.ticks) {
    const e = S.time - t.at;
    if (e < 0 || e > T.life) continue;
    const x0 = (t.x - mx) * u, y0 = (t.y - my) * u;
    const spray = BANK_COUNT.cue.includes('spray'), T2 = BANK_SPRAY, life = spray ? T2.life : 0.45, n = spray ? T2.grains : 9;
    // the puff: grains thrown out toward the wall's lip and up off it (BANK_COUNT.cue 'spray': a
    // bigger burst, as real carving throws off a bank, each grain edged faintly so it reads on snow)
    if (e < life) {
      for (let i = 0; i < n; i++) {
        const h1 = hash(i * 5 + t.at), h2 = hash(i + t.at), a = (i / n - 0.5) * (spray ? 2.8 : 2.4);
        const d = (1 + e * (spray ? T2.speed : 16)) * (0.7 + 0.5 * h1) * u, lift = spray ? e * T2.lift * (0.5 + h2) * u : 0;
        g.globalAlpha = (1 - e / life) * (spray ? 0.95 : 0.9);
        const gx = x0 + (t.side || 1) * Math.cos(a) * d, gy = y0 + Math.sin(a) * d * 0.8 - lift, gr = (spray ? 0.45 + 0.45 * h2 : 0.3 + 0.25 * h2) * u;
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(gx, gy, gr, 0, 7); g.fill();
        if (spray) { g.strokeStyle = 'rgba(96,128,160,.45)'; g.lineWidth = Math.max(0.6, 0.12 * u); g.stroke(); }
      }
      g.globalAlpha = 1;
    }
    if (!BANK_COUNT.cue.includes('badge')) continue;
    // the tick: a badge beside and above her (on the bank's side; to her right otherwise)
    const pop = Math.min(1, e / T.pop), k = 0.55 + 0.45 * (1 - (1 - pop) * (1 - pop)) + 0.15 * Math.sin(Math.min(1, e / (T.pop * 2)) * Math.PI);
    const fade = e < T.life * 0.6 ? 1 : 1 - (e - T.life * 0.6) / (T.life * 0.4);
    const x = (t.side || 1) * T.out * u, y = -(T.up + T.rise * Math.min(1, e / T.life)) * u, r = T.r * u * k;
    g.save(); g.globalAlpha = Math.max(0, fade);
    g.shadowColor = 'rgba(22,38,58,.4)'; g.shadowBlur = 1.2 * u; g.shadowOffsetY = 0.35 * u;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r * 1.16, 0, 7); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = T.ink; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = T.mark; g.lineWidth = 0.6 * u * k; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - 0.95 * r * 0.55, y + 0.05 * r); g.lineTo(x - 0.15 * r, y + 0.45 * r); g.lineTo(x + 0.55 * r, y - 0.45 * r); g.stroke();
    g.restore();
  }
  g.globalAlpha = 1;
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
  K.kickerKit(g, u, w, L, n);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = 0.35 + 0.65 * hash(n + i * 1.7 + side), x = side * (w * (0.78 + 0.22 * f) + (0.8 + 2 * hash(n + i * 2.9 + side)) * u), y = -L + L * f + (hash(n + i * 4.1) - 0.5) * u, rr = (0.25 + 0.3 * hash(n + i + side * 3)) * u;
    g.fillStyle = 'rgba(100,128,162,.3)'; g.beginPath(); g.ellipse(x + rr * 0.4, y + rr * 0.5, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(x, y, rr * 1.3, rr * 0.8, 0, 0, 7); g.fill();
  }
}

// How the light falls (Jack's picks, 2026-12-12): by night a head-torch beam thrown ahead the
// way you're going, with a small pool round you; shadows cast by whatever light there is (a low
// sun at dawn and dusk, the lamp at night); a golden dawn with the sun where the shadows say it
// is. reach: how far the beam throws. lantern: how wide each lantern's pool of light is.
// dark: how dark night is.
export const LIGHT = { reach: 1, lantern: 1.2, dark: 1, res: 1 };   // res: the dark's own pixels a point (see lights())
export const setLight = o => Object.assign(LIGHT, o);
// How dark it is here, 0 (day) to 1 (night). Dusk is 0 in the shading but counts as half dark.
const darkOf = (S, o) => S.light === 'cycle' ? Math.max(0, ((S.dark || 0) - 0.5) * 2) : S.light === 'nightfall' ? Math.max(0, Math.min(1, (o.y / (S.finish || 1) - 0.2) / 0.5)) : S.light === 'night' ? 1 : 0;
// the Open hill's day (OPEN_DAY): 0 day, 0.5 dusk, 1 night
const duskOf = S => (S.light === 'cycle' ? S.dark || 0 : 0);
// Where the sun is now (REAL.sun), as a shadow's way; base: the shadow as it was (its strength kept).
// The Open hill: from first light (0) through the day to the end of dusk (1).
function sunNow(S, base) {
  if (!REAL.sun.on) return base;
  let u = null;
  if (S.mode === 'open' && S.light === 'cycle') {
    const D = OPEN_DAY, len = D.glow + D.day + D.dusk + D.night + D.predawn, p = ((dayN(S) % len) + len) % len;
    u = p < D.glow + D.day + D.dusk ? p / (D.glow + D.day + D.dusk) : 0;
  } else u = sunPhase(S);
  return sunShadow(u, base);
}
// Where the shadow of a thing at (x, y) falls: a list, one per light that reaches it.
// (REAL.sun: by day the sun moves, so the shadows turn and stretch with the hour: sunNow)
function shadowsAt(S, o, x, y) {
  if (!S.light || (S.light === 'cycle' && !S.dark && !(S.dawn > 0.3))) return sunNow(S, P.SUN);
  if (S.light === 'dawn' || (S.light === 'cycle' && !S.dark)) return sunNow(S, { a: 0.95, k: 1.9, alpha: 0.9 });
  if (S.light === 'dusk' || (S.light === 'cycle' && S.dark <= 0.5)) return sunNow(S, { a: 1.05, k: 2.1, alpha: 0.75 });
  const k = darkOf(S, o), out = [];
  if (k < 1) out.push({ a: 1.05, k: 2.1, alpha: 0.75 * (1 - k) });
  // the lamp: shadows thrown away from the skier, longer the further off, gone past its reach
  const lx = o.x, ly = o.y + 4, dx = x - lx, dy = y - ly, dist = Math.hypot(dx, dy), reach = 34 * LIGHT.reach;
  if (dist < reach && dist > 1) out.push({ a: Math.atan2(dx, dy), k: 0.6 + dist / 14, alpha: k * 1.6 * (1 - dist / reach) });
  return out;
}

// The skier's own shadow: the low sun's at dawn and dusk; by dark their own lamp casts none.
function skierShade(S, o) {
  const sh = shadowsAt(S, o, o.x, o.y);
  if (!Array.isArray(sh)) return { ...sh, k: Math.min(1.6, sh.k * 0.7) };
  const sun = sh.find(d => d.a === 1.05);           // the last of the low sun, as night falls
  return sun ? { ...sun, k: Math.min(1.6, sun.k * 0.7) } : { a: 0, k: 1, alpha: 0 };
}

// lights at the lift stations (in station units, drawn at 1.3 a hill unit about the middle) and
// the visitors' (slalomvisitart.js), in hill units
function worksLights(S, top, bottom) {
  const out = [];
  for (const l of S.lifts || []) for (const end of ['top', 'bottom']) {
    if (l[end] == null || l[end] < top - 40 || l[end] > bottom + 30 || !l.look) continue;
    for (const p of LF.lightsOf(end, l.look, end === 'top' ? l.work : l.look.up)) out.push({ ...p, x: WIDE_ / 2 + p.x * 1.3, y: l[end] + p.y * 1.3, r: p.r * 1.3 });
  }
  return out.concat(VA.lightsOf(S, top, bottom));
}
// Night shows the hill's dangers (Jack, 2026-12-15 9:02 PM MT: "Some things are too difficult to
// see at night and therefore feel unfair", picked "Hazards catch the light"): night changes how
// the hill looks, never what you can know. Each danger catches the moonlight, so the dark thins
// over it and its own day look shows through, a little dimmed: ice with a cold sheen, rocks with
// a glint, deep snow, moguls, banks and sidehills, landings, edges, creeks and ridges, and a
// squall's blowing snow, lit white. Her lamp reaches further (lamp: about two gates ahead).
// on: false is as through 0.12.0 (only what a lamp or lantern lights).
export const NIGHT_SEE = { on: true, ice: 0.62, rock: 0.8, soft: 0.5, edge: 0.6, land: 0.6, gust: 0.75, lamp: 1.45, glint: 1 };
export const NIGHT_SEE_V1 = { ...NIGHT_SEE, on: false };
export const setNightSee = o => Object.assign(NIGHT_SEE, o);
// the holes in the dark over each danger (d: the shade, drawn with destination-out)
function seeHazards(d, S, sx, sy, u, w, top, bottom) {
  const N = NIGHT_SEE, near = (y0, y1) => y1 > top - 8 && y0 < bottom + 8;
  const oval = (x, y, rx, ry, a, soft = 0.45) => {
    if (a <= 0 || rx <= 0 || ry <= 0) return;
    d.save(); d.translate(x, y); d.scale(1, ry / rx);
    const gr = d.createRadialGradient(0, 0, rx * (1 - soft), 0, 0, rx);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr; d.beginPath(); d.arc(0, 0, rx, 0, 7); d.fill(); d.restore();
  };
  const line = (pts, wid, a) => {
    if (a <= 0) return; d.lineCap = 'round'; d.lineJoin = 'round';
    for (const [k, f] of [[2.2, 0.45], [1, 1]]) {
      d.strokeStyle = `rgba(0,0,0,${a * f})`; d.lineWidth = wid * k;
      d.beginPath(); pts.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y))); d.stroke();
    }
  };
  for (const q of S.patches || []) {
    if (!near(q.y - q.ry, q.y + q.ry)) continue;
    // (a sidehill tips you sideways, so it shows as clearly as ice; the big drift under a cornice, softly)
    const a = (q.kind === 'ice' || q.kind === 'camber' ? N.ice : ['deep', 'moguls', 'berm'].includes(q.kind) ? N.soft : 0) * (q.rx > 30 ? 0.55 : 1);
    if (NATURE.on && a > 0) {
      // (round 2: the light finds the patch's own outline, softly, not an oval round it)
      for (let k = 0; k < 16; k++) {
        const B = blobPts(q, 40, 1.3 - k * 0.032);
        d.beginPath(); B.forEach(([x, y], i) => (i ? d.lineTo(sx(q.x + x), sy(q.y + y)) : d.moveTo(sx(q.x + x), sy(q.y + y)))); d.closePath();
        d.fillStyle = `rgba(0,0,0,${(a / 16).toFixed(3)})`; d.fill();
      }
    } else oval(sx(q.x), sy(q.y), (q.rx + 2) * u, (q.ry + 2) * u, a, 0.35);
  }
  for (const t of S.obs || []) if (t.kind === 'rock' || t.kind === 'log') { if (near(t.y - 4, t.y + 4)) oval(sx(t.x), sy(t.y), (t.r * 0.85 + 0.6) * u, (t.r * 0.7 + 0.5) * u, N.rock, 0.4); }
  // an awake grizzly: her crouch is the warning, so it must show in the dark too
  const B = S.bear; if (B && near(B.y - 8, B.y + 8)) oval(sx(B.x), sy(B.y), 7 * u, 7 * u, N.rock, 0.5);
  for (const r of S.ramps || []) {
    if (near(r.y - 6, r.y + 6)) oval(sx(r.x), sy(r.y), (r.half + 3) * u, 6 * u, N.land, 0.5);
    const z = r.zone; if (z && near(z.y - z.ry, z.y + z.ry)) oval(sx(z.x), sy(z.y), (z.rx + 2) * u, (z.ry + 2) * u, N.land, 0.4);
  }
  for (const c of S.cornices || []) if (near(c.y - 4, c.y + 24)) { const pts = []; for (let x = -2; x <= WIDE_ + 2; x += 3) pts.push([sx(x), sy(corniceY(c, x))]); line(pts, 3 * u, N.edge); }
  for (const c of S.crests || []) if (near(c.y - 6, c.y + 6)) oval(sx(c.x), sy(c.y), 16 * u, 4 * u, N.edge, 0.5);
  for (const r of S.ridges || []) if (near(Math.min(r.y0, r.y1) - 4, Math.max(r.y0, r.y1) + 4)) line([[sx(r.x0), sy(r.y0)], [sx(r.x1), sy(r.y1)]], (r.half * 2 + 3) * u, N.edge * 0.8);
  for (const c of S.creeks || []) if (near(c.y - 8 - (NATURE.on ? NATURE.creekLean || 0 : 0), c.y + 8 + (NATURE.on ? NATURE.creekLean || 0 : 0))) { const pts = []; for (let x = -2; x <= WIDE_ + 2; x += 3) pts.push([sx(x), sy(creekY(c, x))]); line(pts, 3.4 * u, N.edge); }
  for (const b of S.gusts || []) if (near(b.y0, b.y1)) {
    const pk = Math.min(1, Math.abs(gustAt(S, (b.y0 + b.y1) / 2)) / (GUST.push || 1)), y0 = sy(b.y0), y1 = sy(b.y1);
    if (pk <= 0.05) continue;
    const gr = d.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${0.35 * pk * N.gust})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr; d.fillRect(0, y0, w, y1 - y0);
  }
}
// and on top of the dark: the cold sheen on ice, a glint on each rock, a squall's snow lit white
function nightGlints(g, S, sx, sy, u, w, top, bottom, k) {
  const N = NIGHT_SEE, near = (y0, y1) => y1 > top - 8 && y0 < bottom + 8, t = S.time || 0;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const q of S.patches || []) if (q.kind === 'ice' && near(q.y - q.ry, q.y + q.ry)) {
    const x = sx(q.x), y = sy(q.y), rx = q.rx * u, ry = q.ry * u;
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(-rx * 0.25, -rx * 0.3, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(120,160,215,${0.22 * k * N.glint})`); gr.addColorStop(1, 'rgba(120,160,215,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
    // a few glints that come and go across it
    for (let i = 0; i < 5; i++) {
      const h1 = hash(i * 3 + q.y), h2 = hash(i * 7 + q.x), ph = (t * 0.35 + h1) % 1, a = Math.sin(Math.PI * ph) * 0.55 * k * N.glint;
      const gx = x + (h2 - 0.5) * rx * 1.3, gy = y + (h1 - 0.5) * ry * 1.3, r = (0.5 + 0.4 * h2) * u;
      g.fillStyle = `rgba(215,232,255,${a.toFixed(3)})`; g.beginPath(); g.ellipse(gx, gy, r * 2.2, r * 0.45, -0.5, 0, 7); g.fill();
    }
  }
  for (const o of S.obs || []) if (o.kind === 'rock' && near(o.y - 3, o.y + 3)) {
    // (a thin catch of light along the rock's top edge, not a halo)
    const x = sx(o.x), y = sy(o.y) - o.r * 0.3 * u, r = o.r * 0.55 * u;
    g.strokeStyle = `rgba(225,235,255,${(0.55 * k * N.glint).toFixed(3)})`; g.lineWidth = 0.32 * u; g.lineCap = 'round';
    g.beginPath(); g.ellipse(x, y, r, r * 0.5, 0, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
  }
  g.restore();
  // the squall's blowing snow, drawn again over the dark, so it shows as lit snow
  g.save(); g.globalAlpha = Math.min(1, k * N.gust);
  for (const b of S.gusts || []) if (near(b.y0, b.y1)) gustDrift(g, u, w, S, b, sy, true);
  g.restore();
}
// Dusk and night: the slope goes dark but for lanterns at the gates and the skier's lamp.
let shade = null;
function lights(g, view, S, o, sx, sy, u, top, bottom) {
  const { w, h, dpr } = view;
  // k: how dark, 0 at dusk to 1 at night. Nightfall goes from one to the other on the way down.
  const k = darkOf(S, o);
  const night = k > 0.5, mix = (a, b) => a + (b - a) * k;
  if (S.light === 'cycle' && !S.dark && !S.dawn) return;
  if (S.light === 'dawn' || (S.light === 'cycle' && S.dawn > 0)) {
    if (S.light === 'cycle') g.globalAlpha = S.dawn;
    // first light: a golden wash, brighter where the sun comes over the hill
    const sx0 = 0.12;
    const sky = g.createLinearGradient(w, 0, w * 0.6, h);
    sky.addColorStop(0, 'rgba(255,196,120,.3)'); sky.addColorStop(0.5, 'rgba(255,214,170,.14)'); sky.addColorStop(1, 'rgba(140,150,205,.14)');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * sx0, 0, 0, w * sx0, 0, w * 0.7);
    sun.addColorStop(0, 'rgba(255,232,190,.55)'); sun.addColorStop(1, 'rgba(255,232,190,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    // (on the Open hill the first light comes up while the last of the night is still going)
    if (S.light !== 'cycle' || !S.dark) return;
  }
  const lampOnly = S.sig === 'lamp';
  if (!shade && typeof document !== 'undefined') shade = document.createElement('canvas');
  if (!shade) return;
  // (performance, 2026-12-18) the dark is all soft light and shadow, so it's painted at
  // LIGHT.res pixels a point, not the screen's 2 or 3, and stretched over the slope: a ninth of
  // the painting on a 3× phone, and no edge in it sharp enough to tell
  const res = Math.min(dpr, LIGHT.res || dpr), SW = Math.round(w * res), SH = Math.round(h * res);
  if (shade.width !== SW || shade.height !== SH) { shade.width = SW; shade.height = SH; }
  const d = shade.getContext('2d');
  d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, SW, SH);
  d.setTransform(res, 0, 0, res, 0, 0);
  const sky = d.createLinearGradient(0, 0, 0, h);
  const c = (a, b) => a.map((v, i) => i < 3 ? Math.round(mix(v, b[i])) : mix(v, b[i]).toFixed(3)).join(',');
  const dk = a => Math.min(0.96, a * LIGHT.dark);
  sky.addColorStop(0, `rgba(${c([58, 44, 92, dk(0.42)], [10, 18, 38, dk(0.86)])})`); sky.addColorStop(1, `rgba(${c([120, 70, 80, dk(0.3)], [14, 24, 48, dk(0.8)])})`);
  d.fillStyle = sky; d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  const fade = S.light === 'cycle' ? Math.min(1, duskOf(S) * 2) : 1;   // (the Open hill's dusk comes on gently)
  const hole = (x, y, r, a) => { const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); };
  // a head torch: a beam thrown ahead the way the skier is heading, and a small pool round them
  const ang = Math.atan2(S.vx || 0, Math.max(1, S.speed || 1)), R = (lampOnly ? 52 : mix(46, 36 * (NIGHT_SEE.on ? NIGHT_SEE.lamp : 1))) * LIGHT.reach * u;   // lamp only: a little further
  d.save(); d.translate(sx(o.x), sy(o.y)); d.rotate(-ang); d.scale(0.5, 1);
  hole(0, R * 0.55, R * 0.75, mix(0.85, 0.97));
  d.restore();
  hole(sx(o.x), sy(o.y), (lampOnly ? 12 : 9) * u, mix(0.6, 0.8));
  const lamps = [];
  for (const q of S.gates) {
    if (q.y < top - 10 || q.y > bottom + 10) continue;
    if (lampOnly) break;
    const xs = q.kind === 'single' ? [[q.pole, q.y]] : q.kind === 'closed' ? [[q.x, q.y - q.h / 2], [q.x, q.y + q.h / 2]] : [q, q.alt, q.alt2].filter(Boolean).flatMap(a => [[a.x - a.w / 2, q.y], [a.x + a.w / 2, q.y]]);
    for (const [x, py] of xs) { lamps.push([sx(x), sy(py) - 6 * u]); hole(sx(x), sy(py) - 3 * u, 11 * LIGHT.lantern * u, mix(0.6, 0.85)); }
  }
  // the Open hill's own lights: floodlights and windows at the lift stations, the groomer's
  // lamps thrown down the hill ahead of it, a warming hut's windows
  if (NIGHT_SEE.on && !lampOnly) seeHazards(d, S, sx, sy, u, w, top, bottom);
  const more = lampOnly ? [] : worksLights(S, top, bottom);
  for (const p of more) {
    if (p.beam) { d.save(); d.translate(sx(p.x), sy(p.y)); d.rotate(-p.beam.ang); d.scale(0.42, 1); hole(0, p.beam.len * 0.5 * u, p.beam.len * 0.62 * u, p.a); d.restore(); }
    else hole(sx(p.x), sy(p.y), p.r * u, p.a * mix(0.75, 1));
  }
  d.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = fade; g.drawImage(shade, 0, 0, Math.round(w * dpr), Math.round(h * dpr)); g.restore();
  if (NIGHT_SEE.on && !lampOnly) nightGlints(g, S, sx, sy, u, w, top, bottom, fade * Math.max(0.35, k));
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = fade;
  for (const p of more) if (p.glow) {
    const r = Math.max(2, p.r) * u, gr = g.createRadialGradient(sx(p.x), sy(p.y), 0, sx(p.x), sy(p.y), r), c = p.color || '255,220,160';
    gr.addColorStop(0, `rgba(${c},${0.85 * p.a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(sx(p.x), sy(p.y), r, 0, 7); g.fill();
  }
  g.restore();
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

// a stash's trees are drawn as the run's own firs are (kept, so each keeps its look)
const STASHED = new WeakMap();
const stashTree = t => { let o = STASHED.get(t); if (!o) { o = { kind: 'tree', x: t.x, y: t.y, r: t.r }; STASHED.set(t, o); } return o; };
// tree wells show once they count (WELLS.from), coming in over a second and a half
const WELLS_AT = new WeakMap();
function wellsFade(S) {
  if (S.mode !== 'open' || !wellsOn(S, (S.from || 0) + passed(S))) { WELLS_AT.delete(S); return 0; }
  if (!WELLS_AT.has(S)) WELLS_AT.set(S, S.time < 2 ? -9 : S.time);
  return Math.min(1, (S.time - WELLS_AT.get(S)) / 1.5);
}

// view: { w, h, dpr, unit }. S: the run. o: { x, y } where to draw the skier (between two
// steps of the rules), trail: where it has been, line: the hint line or null, ghost: where
// the kept best run is now ({ x, y, lean, tail, show }) or null, gap: the last gate's gap to
// the ghost ({ v: seconds, fade }) or null.
// The painted water of a course is painted once, ahead of time, between frames (see slalomterrain).
const WARMED = new WeakMap();
function warmWater(S, view, sr, wr = [], fr = []) {
  const { w, dpr, unit: u } = view, sig = `${w}|${u}|${dpr}`;
  if (WARMED.get(S) === sig) return;
  WARMED.set(S, sig);
  // each a job between frames (slalomwork.js), the nearest the top of the course first
  const add = (what, y, fn) => job(`paint:${what}:${y.toFixed(2)}:${sig}`, () => T.prepJob(fn), y);
  for (const p of S.patches || []) if (p.kind === 'ice') add('ice' + p.x, p.y - p.ry, () => T.prep.ice(u, p, dpr));
  // (a mogul field's light first, a few rows at a time; then its painting)
  for (const p of S.patches || []) if (p.kind === 'moguls') job(`paint:moguls${p.x}:${(p.y - p.ry).toFixed(2)}:${sig}`, function* () { const sh = T.prep.mogulShade(p, MOGULS, WIDE_); if (sh) yield* sh; yield* T.prepJob(() => T.prep.moguls(u, p, dpr, MOGULS, WIDE_)); }, p.y - p.ry);
  for (const p of S.patches || []) if (p.kind === 'camber') add('camber' + p.x, p.y - p.ry, () => T.prep.camber(u, p, dpr));
  for (const p of S.patches || []) if (p.kind === 'deep') add('deep' + p.x, p.y - p.ry, () => T.prep.deep(u, p, dpr));
  for (const r of S.ridges || []) add('ridge' + r.x0, r.y0, () => T.prep.ridge(u, r, w, dpr));
  for (const c of S.cornices || []) add('cornice', c.y, () => T.prep.cornice(u, c, w, 5 * E.EDGES.wall * (c.size || 1) * u, dpr));
  for (const r of sr) add('slush', r.y0, () => T.prep.slush(u, w, (r.y1 - r.y0) * u, r, dpr));
  for (const c of S.creeks || []) add('creek' + c.x, c.y, () => T.prep.creek(u, c, w, x => creekY(c, x), dpr));
  for (const q of S.ponds || []) add('pond', q.y0, () => T.prep.pond(u, w, (q.y1 - q.y0) * u, q, dpr));
  for (const r of wr) add('wall', r.y0, () => T.prep.wall(u, w, (r.y1 - r.y0) * u, r.y0, dpr, r));
  for (const r of fr) add('flat', r.y0, () => T.prep.flat(u, w, (r.y1 - r.y0) * u, r.y0, dpr, r));
}
// Paints a course's slow things between frames before it is shown (a finish card's Retry and
// Next): its water and ground features, and the relief and banks round each stretch in spans
// ([[y0, y1], ...], hill units). view: the game's screen.
const runsOf = list => { const out = []; for (const q of (list || []).slice().sort((p, q) => p.y0 - q.y0)) { const l = out[out.length - 1]; if (l && q.y0 <= l.y1 + 0.5) { l.y1 = Math.max(l.y1, q.y1); l.last = q; } else out.push({ ...q, first: q, last: q }); } return out; };
export function warmCourse(S, view, spans = []) {
  if (!S || !view || !view.w) return;
  warmWater(S, view, runsOf(S.slush), runsOf(S.walls), runsOf(S.flats));
  for (const [y0, y1] of spans) {
    N.warmRelief(y0, y1);
    for (const p of S.patches || []) if (p.kind === 'berm' && p.y + p.ry > y0 && p.y - p.ry < y1) warmBerm(p, view.unit, view.dpr, p.y - p.ry);
  }
}
// The slow-to-paint things just below the screen: the hill's relief, and banked walls.
function warmAhead(S, u, dpr, top, bottom) {
  const scr = bottom - top, ahead = bottom + scr * 1.5;
  nearTo(ahead, bottom + scr * 0.5);
  N.warmRelief(bottom, ahead);
  for (const p of S.patches || []) if (p.kind === 'berm' && p.y + p.ry > top && p.y - p.ry < ahead + scr) warmBerm(p, u, dpr, p.y - p.ry);
}
// REMIX.mirror: a mirrored remix is drawn as always and shown flipped (the slope's canvas by css,
// a picture's by drawing it flipped); words drawn on the snow (gate signs, START, FINISH, chips)
// are drawn flipped back so they still read, each about its own anchor, left and right alignment
// swapped with it. flipWords(g) wraps a context once; drawScene turns it on for a mirrored run.
const SWAP = { left: 'right', right: 'left', start: 'end', end: 'start' };
export function flipWords(g) {
  if (!g || g.flipWords) return g && g.flipWords;
  const raw = g.fillText.bind(g), f = { on: false };
  g.fillText = (t, x, y, mw) => {
    if (!f.on) return mw == null ? raw(t, x, y) : raw(t, x, y, mw);
    const a = g.textAlign;
    g.save(); g.translate(x, y); g.scale(-1, 1); if (SWAP[a]) g.textAlign = SWAP[a];
    if (mw == null) raw(t, 0, 0); else raw(t, 0, 0, mw);
    g.restore();
  };
  g.flipWords = f;
  return f;
}
// The name on the snow (FLOW.title). t: { word, x, y (hill units: its middle), alpha, font
// 'serif'|'sans', look 'carved'|'ink', night }. Its size is set by the screen's width: about two
// thirds of it. Carved: a shade on the uphill side of each stroke, a lit lip downhill, and the
// snow inside a touch greyer, as letters pressed in with a boot heel would be.
export function drawTitle(g, u, t, sx, sy, w) {
  const X = sx(t.x), Y = sy(t.y), want = Math.min(w * 0.66, 420);
  const face = t.font === 'sans' ? '500 {px}px Jost, "Avenir Next", system-ui, sans-serif' : '700 {px}px "Libre Caslon Text", Georgia, serif';
  let px = 64;
  g.save();
  g.font = face.replace('{px}', px);
  const m = g.measureText(t.word).width || 1;
  px = Math.max(24, px * want / m);
  g.font = face.replace('{px}', px.toFixed(1));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (t.font !== 'sans' && 'letterSpacing' in g) g.letterSpacing = (px * 0.02).toFixed(1) + 'px';
  else if ('letterSpacing' in g) g.letterSpacing = (px * 0.06).toFixed(1) + 'px';
  const a = t.alpha, d = Math.max(1, px * 0.028);
  if (t.look === 'ink') {
    g.fillStyle = t.night ? `rgba(233,238,242,${(0.78 * a).toFixed(3)})` : `rgba(22,38,58,${(0.82 * a).toFixed(3)})`;
    g.shadowColor = t.night ? 'rgba(11,21,36,.6)' : 'rgba(255,255,255,.9)'; g.shadowBlur = px * 0.12;
    g.fillText(t.word, X, Y);
  } else {
    // the shade where the snow drops away (uphill edge), then the lit lip, then the floor
    g.fillStyle = t.night ? `rgba(4,10,22,${(0.55 * a).toFixed(3)})` : `rgba(70,98,135,${(0.42 * a).toFixed(3)})`;
    g.fillText(t.word, X - d * 0.5, Y - d);
    g.fillStyle = t.night ? `rgba(170,190,220,${(0.30 * a).toFixed(3)})` : `rgba(255,255,255,${(0.95 * a).toFixed(3)})`;
    g.fillText(t.word, X + d * 0.4, Y + d * 0.8);
    g.fillStyle = t.night ? `rgba(40,58,86,${(0.55 * a).toFixed(3)})` : `rgba(196,212,230,${(0.85 * a).toFixed(3)})`;
    g.fillText(t.word, X, Y);
  }
  g.restore();
}
export function drawScene(g, view, S, o) {
  flipWords(g).on = !!S.mirror;
  const { w, h, dpr, unit: u } = view;
  const top = o.y - (h * (SKIER_AT - (o.at || 0))) / u;   // the distance down the hill at the top of the screen (o.at: VIEW lifts the skier near top speed)
  const sy = y => (y - top) * u, sx = x => x * u;
  const bottom = top + h / u;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  P.setDpr(dpr);
  { const W = windOf(S, S.time || 0); P.BLOW.x = W ? W.x : null; }   // the run's one wind (REAL.wind)
  P.lifeStep(S, S.obs.filter(t => Math.abs(t.y - S.y) < 4), under(S));
  // a gust shakes snow off the trees it crosses (a little motion, Jack's pick)
  if (S.gusts && S.gusts.length && !S.ended && P.LIFE.shake && !o.calm) {
    for (const t of S.obs) {
      if (t.kind !== 'tree' || t.y < top - 4 || t.y > bottom) continue;
      const gu = gustAt(S, t.y) / (GUST.push || 1);
      if (Math.abs(gu) > 0.35 && Math.random() < 0.025 * Math.abs(gu)) P.shed(S, t.x, t.y - 6, Math.sign(gu), 2 + Math.floor(Math.random() * 3));
    }
  }

  // the snow itself: its surface, the light on it, and the marks on it
  // by dusk and night, glints show only where the lamp or a lantern lights the snow
  const dark = S.light === 'cycle' ? duskOf(S) : S.light === 'nightfall' ? Math.max(0, Math.min(1, (o.y / (S.finish || 1) - 0.2) / 0.5)) : S.light === 'night' ? 1 : S.light === 'dusk' ? 0.5 : 0;
  const lit = !dark ? null : (x, y) => {
    let best = Math.max(0, 1 - Math.hypot(x - o.x, y - o.y - 10) / (S.sig === 'lamp' ? 38 : 32));
    if (S.sig !== 'lamp') for (const q of S.gates) if (Math.abs(q.y - y) < 12) best = Math.max(best, 1 - Math.min(Math.hypot(q.x - q.w / 2 - x, q.y - 3 - y), Math.hypot(q.x + q.w / 2 - x, q.y - 3 - y)) / 11);
    return 1 - dark + dark * best;
  };
  // groomed, natural, or a groomed piste down the middle (GROOM, slalomnature.js)
  const like = S.mode === 'daily' && S.day ? likeOf(S.day) : 1;
  N.ground(g, view, top, bottom, sx, sy, u, S.time || 0, lit, GROOM.on && NATURE.on ? y => groomAt(S, y, like) : null, GROOM.piste, GROOM.marks ?? 0.5, y => pisteMid(S, y));
  // the hill's own steeps and easings (REAL.pitch)
  if (REAL.pitch.on) RA.drawPitch(g, w, view.h, S, top, bottom, sy, y => pitchAt(S, y));
  // what comes into view in the next screen or two, painted between frames (slalomwork.js)
  warmAhead(S, u, dpr, top, bottom);

  // what lies flat on the slope: deep snow, ice, ramps
  for (const p of S.patches || []) {
    const ry = p.kind === 'berm' || p.kind === 'zone' ? p.ry : blobReach(p).y;
    if (p.y + ry < top || p.y - ry > bottom) continue;
    g.save();
    // a drift cut by a roll-in's packed track: drawn either side of it
    if (p.cut) { g.beginPath(); g.rect(-1e4, -1e4, sx(p.cut[0]) + 1e4, 2e4); g.rect(sx(p.cut[1]), -1e4, 2e4, 2e4); g.clip(); }
    if (p.kind === 'moguls') T.drawMoguls(g, u, p, sx, sy, dpr, MOGULS, WIDE_);
    else if (p.kind === 'camber') T.drawCamber(g, u, p, sx, sy, dpr);
    else if (p.kind === 'deep') T.drawDeep(g, u, p, sx, sy, dpr);
    else if (p.kind === 'ice') T.drawIce(g, u, p, sx, sy, S.time || 0, dpr);
    else if (p.kind === 'berm') { g.translate(sx(p.x), sy(p.y)); bermWall(g, u, p); }
    g.restore();
  }
  // hidden quick lines: strips of faster snow (QLINE, slalomquick.js)
  if (S.quick) drawQuick(g, u, S, sx, sy, top, bottom, S.light === 'night' ? 1 : 0);
  for (const r of S.ridges || []) {
    if (r.y1 < top - 2 || r.y0 > bottom + 2) continue;
    T.drawRidge(g, u, r, sx, sy, view.w, dpr);
    if (E.EDGES.poles) E.ridgePoles(g, u, r, sx, sy);
  }
  // walls: a run of them back to back is one long pitch
  const ws = (S.walls || []).slice().sort((p, q) => p.y0 - q.y0), runs = [];
  // (each run knows its first and last band, whose outer edges wander: NATURE)
  for (const q of ws) { const l = runs[runs.length - 1]; if (l && q.y0 <= l.y1 + 0.5) { l.y1 = Math.max(l.y1, q.y1); l.last = q; } else runs.push({ ...q, first: q, last: q }); }
  for (const r of runs) if (r.y1 > top - 2 && r.y0 < bottom + 4) T.drawWall(g, u, view.w, sy(r.y0), sy(r.y1), r.y0, dpr, r);
  // flats: likewise, back to back they are one long one
  const fs = (S.flats || []).slice().sort((p, q) => p.y0 - q.y0), fr = [];
  for (const q of fs) { const l = fr[fr.length - 1]; if (l && q.y0 <= l.y1 + 0.5) { l.y1 = Math.max(l.y1, q.y1); l.last = q; } else fr.push({ ...q, first: q, last: q }); }
  for (const r of fr) if (r.y1 > top - 2 && r.y0 < bottom + 4) T.drawFlat(g, u, view.w, sy(r.y0), sy(r.y1), r.y0, dpr, r);
  const ss = (S.slush || []).slice().sort((p, q) => p.y0 - q.y0), sr = [];
  for (const q of ss) { const l = sr[sr.length - 1]; if (l && q.y0 <= l.y1 + 0.5) { l.y1 = Math.max(l.y1, q.y1); l.last = q; } else sr.push({ ...q, first: q, last: q }); }
  warmWater(S, view, sr, runs, fr);
  for (const r of sr) if (r.y1 > top - 2 && r.y0 < bottom + 4) T.drawSlush(g, u, view.w, sy(r.y0), sy(r.y1), r, dpr);
  if (S.skates && S.skates.length) skateTracks(g, u, S, sx, sy);
  for (const c of S.creeks || []) {
    const cr = c.amp * 2 + (NATURE.on ? NATURE.creek * 2 + (NATURE.creekLean || 0) : 0);   // (NATURE: it winds and slants further)
    if (c.y + cr + 4 < top || c.y - cr - 6 > bottom) continue;
    T.drawCreek(g, u, c, sx, sy, view.w, x => creekY(c, x), S.time || 0, dpr);
  }
  for (const r of S.ramps || []) {
    if (r.zone && r.zone.y + r.zone.ry > top && r.zone.y - r.zone.ry < bottom) {
      const l = (S.landings || []).find(q => q.z === r.zone && q.how === 'in'), fl = l ? Math.max(0, 1 - (S.time - l.at) / 0.7) : 0;
      g.save(); g.translate(sx(r.zone.x), sy(r.zone.y)); if (r.zone.tan) g.rotate(-Math.atan(r.zone.tan)); zoneLines(g, u, r.zone, fl); g.restore();
    }
    if (r.y < top - 2 || r.y > bottom + 9) continue;
    g.save(); g.translate(sx(r.x), sy(r.y)); if (r.tan) g.rotate(-Math.atan(r.tan)); kicker(g, u, r); g.restore();
  }

  for (const l of S.landings || []) if (l.how !== 'in' && l.y > top - 4 && l.y < bottom + 4) { g.save(); g.translate(sx(l.x), sy(l.y)); landGouge(g, u, l); g.restore(); }

  // the shadows of trees and rocks, and the hollow round each one's foot (up top on the Open
  // hill, a fir's tree well round it: they come in softly as they start to count)
  const wells = wellsFade(S);
  for (const t of S.obs) {
    if (t.kind === 'log' || t.kind === 'block' || t.y < top - 6 || t.y > bottom + 12) continue;
    g.save(); g.translate(sx(t.x), sy(t.y));
    const n = t.x * 3 + t.y, tall = t.kind === 'tower' ? 11 : t.kind === 'rock' ? 1.5 : t.kind === 'birch' ? 7 : 8 * P.drawnSize('tree', n) * (t.big ? 1.35 : 1);
    if (t.kind === 'tree' || t.kind === 'birch') {
      // the tree's own silhouette laid on the snow (slalomtrees.js), then its hollow
      TR.drawShadow(g, u, S, t, t.big ? 1.75 : 1.3, shadowsAt(S, o, t.x, t.y), dpr);
      if (wells && wellOf(t)) { g.globalAlpha = wells; VA.drawWell(g, u, 0, 0, hitRadius(t) + WELLS.ring); g.globalAlpha = 1; }
      P.foot(g, u, hitRadius(t), tall, []);
    } else if (t.kind === 'rock') {
      TH.drawRockShadow(g, u, S, t, 1.25 * P.drawnSize('rock', n) / 1.075, shadowsAt(S, o, t.x, t.y), dpr);
      P.foot(g, u, hitRadius(t), tall, []);
    } else P.foot(g, u, hitRadius(t), tall, shadowsAt(S, o, t.x, t.y));
    g.restore();
  }

  // FLOW.title 'snow': the app's name pressed into the snow below the start house; the tracks
  // and the gates go over it, and she skis across it
  if (o.title && o.title.alpha > 0.01) drawTitle(g, u, o.title, sx, sy, w);

  // the tracks of the skis
  const surfAt = (x, y) => { for (const p of S.patches || []) if ((p.kind === 'deep' || p.kind === 'ice') && inP(p, x, y)) return p.kind; return onSlush(S, y) ? 'deep' : null; };
  // TRIES: your last tries at this course, faint under today's tracks, a scuff where you fell
  if (o.tries && o.tries.length) pastTries(g, u, o.tries, o.triesAlpha || 0.3, sx, sy, top, bottom);
  N.tracks(g, u, o.trail, o, S.down, sx, sy, surfAt);
  // where the skis slid sideways on ice: a broad scraped smear, white on the
  // grey-blue, across the way the skier was going
  if (S.scrapes) iceSmears(g, u, S.scrapes, sx, sy, top, bottom);
  // ponds over the tracks (the skis leave none on water), with the wake of a skier skimming
  for (const w of S.ponds || []) {
    if (w.y1 + 4 < top || w.y0 - 4 > bottom) continue;
    T.drawPond(g, u, view.w, sy(w.y0), sy(w.y1), w, S.time || 0, dpr);
    pondWake(g, u, S, o.trail, sx, sy, w);
    if (S.pondHelp > 0 && w.y1 > S.y && !w.sunk) pondLane(g, u, S, w, sx, sy);
  }

  // where a fallen skier slid: a broad, shallow groove in the snow, drawn as far as they've got
  if (S.grooves) {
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
  chuteFloor(g, u, S, sx, sy, top, bottom);

  // the hint line
  if (o.line && o.line.length > 1) {
    g.save();
    const pts = o.line.map(p => ({ x: sx(p.x), y: sy(p.y) }));
    if (o.line[1].t != null) {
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
    } else {
      g.strokeStyle = BRASS; g.lineWidth = 0.9 * u; g.setLineDash([1.6 * u, 2.2 * u]); g.lineCap = 'round';
      g.beginPath(); curve(g, pts); g.stroke();
    }
    g.restore();
  }

  // FLOW.look 'race': the Open hill's trailhead sign, beside where she waits
  if (RA.RACE.open && S.mode === 'open' && top < 30) RA.drawBoard(g, u, sx(WIDE_ / 2 + 26), sy(-2), RA.RACE.open.lines, { w: 44, wood: true });
  // a race course's start house (REAL.start)
  if (REAL.start.on && S.mode !== 'open' && top < 26) RA.drawStart(g, u, sx, sy, WIDE_ / 2, S, S.time || 0, `700 ${2.1 * u}px "Libre Caslon Text", Georgia, serif`, { red: RED, ink: INK });
  // the finish
  if (S.finish != null && S.finish < bottom + (REAL.crowd.on ? 40 : 10)) {
    const y = sy(S.finish);
    if (REAL.crowd.on && S.mode !== 'open') RA.drawCrowd(g, u, sx, sy, S.finish, S, S.time || 0, REAL.crowd.level);
    K.drawFinish(g, u, sx, y, S.time, `700 ${2.6 * u}px "Libre Caslon Text", Georgia, serif`, { red: RED, ink: INK });
    // FLOW.look 'race': the finish scoreboard below the line, where she stops
    if (RA.RACE.fin && !RA.RACE.fin.hide && S.mode !== 'open') {   // (hide: the score screen is up over it)
      const F = RA.RACE.fin, now = typeof performance !== 'undefined' ? performance.now() : 0;
      F.rect = (F.timer ? RA.drawTimer : RA.drawBoard)(g, u, sx(WIDE_ / 2), sy(S.finish + F.down), F.lines, { w: 86, medal: F.medal, pop: F.medal && F.at ? Math.min(1, (now - F.at) / 700) : 1 });
    }
  }

  // cornices are ground: drawn under everything standing on the snow, so a skier flying
  // off one is drawn over it (Jack, 2026-12-11: the skier went under the cliff)
  for (const c of S.cornices || []) {
    if (c.y < top - 30 || c.y > bottom + 6) continue;   // (its shade hangs well below a leaning edge)
    T.drawCornice(g, u, c, sx, sy, w, 5 * E.EDGES.wall * (c.size || 1) * u, dpr);
  }
  for (const c of S.crests || []) if (c.y > top - 4 && c.y < bottom + 24) C.ground(g, u, c, sx, sy, w);

  // a grizzly's den: a drift you'd hardly see (or the hole she came out of)
  for (const d of S.dens || []) if (d.y > top - 8 && d.y < bottom + 8) { g.save(); g.translate(sx(d.x), sy(d.y)); BR.drawDen(g, u, d, S.time, WILD.look || 1); g.restore(); }
  // the Open hill's visitors, on the snow: corduroy, a sluff, a powder stash, a hut's yard,
  // ptarmigan sitting tight (and a stash's tree line's shadows)
  const visits = (S.visits && S.visits.items) || [];
  // the animals' shadows (their legs show in them) thrown the way the light throws them now
  { const sh = shadowsAt(S, o, o.x, o.y + 20), d = Array.isArray(sh) ? sh.find(q => q.alpha > 0.05 && q.k < 3) || { a: 1.05, k: 2.1 } : sh; setBeastLook({ sun: d }); }
  for (const it of visits) {
    if (it.y1 != null && (it.y1 < top - 12 || it.y0 > bottom + 12)) continue;
    VA.drawGround(g, u, S, it, sx, sy, top, bottom, !!o.calm);
    if (it.kind === 'stash') for (const t of it.trees) if (t.y > top - 6 && t.y < bottom + 12) { g.save(); g.translate(sx(t.x), sy(t.y)); TR.drawShadow(g, u, S, stashTree(t), 1.3, shadowsAt(S, o, t.x, t.y), dpr); P.foot(g, u, t.r, 8, []); g.restore(); }
  }
  // a Free ride's little things off her line, and the company's prints (slalomcompany.js)
  const company = CO.companyOn(S);
  if (company) CO.drawGround(g, S, sx, sy, u, top, bottom, !!o.calm);
  // everything standing on the snow, far to near
  const things = [];
  if (company) for (const v of CO.things(S, sx, sy, u, top, bottom)) things.push(v);
  const night = darkOf(S, o);
  // cloud shadows drifting over a sunny slope (REAL.clouds)
  if (REAL.clouds.on && !night && (!S.light || (S.light === 'cycle' && !S.dark && !(S.dawn > 0.3)))) {
    const W = windOf(S, S.time || 0);
    RA.drawClouds(g, w, view.h, u, S, top, bottom, sx, sy, S.time || 0, REAL.clouds.every, W ? W.x : 1);
  }
  // the Open hill's other skiers and riders, now and then (REAL.people): by day, never with a grizzly about
  if (REAL.people.on && S.mode === 'open' && !night && !S.bear) {
    const clear = (x, y0, y1) => !S.obs.some(t => t.y > y0 - 4 && t.y < y1 + 4 && Math.abs(t.x - x) < 8) && !(S.patches || []).some(p => Math.abs(p.y - (y0 + y1) / 2) < (p.ry || 10) + 10) &&
      ![S.ridges, S.cornices, S.crests, S.ponds, S.creeks].some(a => (a || []).some(r => (r.y0 ?? r.y - 20) < y1 + 15 && (r.y1 ?? r.y + 20) > y0 - 15)) && !(S.lifts || []).some(l => [l.top, l.bottom].some(e => e != null && Math.abs(e - y0) < 25));
    const nearLift = q => (S.lifts || []).some(l => [l.top, l.bottom].some(e => e != null && Math.abs(e - q.y) < 70));
    for (let i = 0; i < S.gates.length; i++) {
      const q = S.gates[i];
      if (q.y < top - 30 || q.y > bottom + 20) continue;
      const G = RA.peopleNear(S, S.gates, i, q => peopleAt(S, q.n || i, nearLift(q)), clear);
      if (G && G.y > top - 16 && G.y < bottom + 6) things.push({ y: G.y + (G.kind === 'school' ? 12 : 0), real: gg => RA.drawGroup(gg, u, sx, sy, G, S.time || 0) });
    }
  }
  for (const it of visits) for (const v of VA.standing(S, it, u, sx, sy, top, bottom, !!o.calm, night)) things.push(v.tree ? { y: v.y, t: stashTree(v.tree) } : v.bonus ? { y: v.y, bonus: v.bonus } : { y: v.y, visit: v });
  if (S.bear && S.bear.y > top - 10 && S.bear.y < bottom + 10) things.push({ y: S.bear.y, bear: S.bear });
  // (a small tree bent flat under her is drawn under her as she goes over it; so is the thing she fell
  // against, while she's down, so you see her and not only its branches)
  for (const t of S.obs) if (t.kind !== 'block' && t.y > top - 6 && t.y < bottom + 12) things.push({ y: (t.bend && S.time - t.bend.at < 0.7) || (S.down > 0 && S.fall && S.fall.o === t) ? Math.min(t.y, o.y - 0.02) : t.y, t });
  for (const gate of S.gates) if (gate.y > top - 4 && gate.y < bottom + 8) things.push({ y: gate.y, gate });
  if (o.ghost && o.ghost.show > 0.01 && o.ghost.y > top - 6 && o.ghost.y < bottom + 6) things.push({ y: o.ghost.y - 0.01, ghost: true });
  for (const c of S.cornices || []) if (c.y > top - 24 && c.y < bottom + 6) things.push({ y: c.y, edge: c });
  for (const c of S.crests || []) if (c.y > top - 4 && c.y < bottom + 2) things.push({ y: c.y, post: c });
  // an Open hill lift's two stations, where its riders get on and off
  for (const l of S.lifts || []) for (const end of ['top', 'bottom']) if (l[end] != null && l[end] > top - 24 && l[end] < bottom + 22) things.push({ y: l[end], station: end, l });
  for (const q of S.gates) if (q.alt && q.y > top - 30 && q.y < bottom + 30) for (const sg of forkSigns(q)) things.push({ y: sg.y, sign: sg });
  things.push({ y: o.y, me: true });
  things.sort((a, b) => a.y - b.y);
  const nextGate = S.gates[S.next];
  for (const it of things) {
    g.save();
    if (it.t) {
      g.translate(sx(it.t.x), sy(it.t.y));
      const k = it.t.kind;
      const n = it.t.x * 3 + it.t.y;
      const shake = it.t.shook != null && P.LIFE.shake && !o.calm ? Math.max(0, 0.5 - (S.time - it.t.shook)) : 0;
      if (k === 'tree' || k === 'birch') {
        // in a gust the trees lean with it and sway (a little motion, Jack's pick)
        const gu = S.gusts && S.gusts.length ? gustAt(S, it.t.y) / (GUST.push || 1) : 0;
        const sway = gu ? gu * 0.035 + Math.sin(S.time * 3.1 + n) * 0.025 * Math.abs(gu) : 0;
        // (a tree she bent: the snow it shed lies round its foot, and it stands a little crooked after)
        const B = it.t.bend, rest = B ? B.dx * 0.08 * (0.4 + B.size) : 0;
        if (B) shedSnow(g, u, it.t);
        if (B && S.time - B.at < BEND_LOOK.long) bentTree(g, u, S, it.t, dpr, sway + rest * Math.min(1, (S.time - B.at) / BEND_LOOK.long));
        else TR.drawTree(g, u, S, it.t, it.t.big ? 1.75 : 1.3, shake, dpr, sway + rest);
      }
      else if (k === 'log') { if (it.t.tan) g.rotate(-Math.atan(it.t.tan)); TH.drawLog(g, u, S, it.t, dpr); }
      else if (k === 'rock') TH.drawRock(g, u, S, it.t, 1.25 * P.drawnSize('rock', n) / 1.075, dpr);
      else if (k === 'tower') K.drawTower(g, u * 1.3, P.LIFT.scale, hitRadius(it.t) / 1.3, P.LIFT.pad, towerNo(S, it.t), dpr);
    } else if (it.visit) {
      it.visit.draw(g);
    } else if (it.bonus) {
      // a powder stash's bonus gate: a gate's own flags, in gold
      const q = it.bonus, pu = u * GATES.size, gold = q.got ? '#e7b84a' : '#c9962e';
      for (const side of [-1, 1]) { g.save(); g.translate(sx(q.x + side * q.w / 2), sy(q.y)); P.pole(g, pu, gold, -side, 1, S.time, q.y + side, null, false, 0, 0); g.restore(); }
      VA.bonusSparks(g, u, q, sx, sy, S.time);
    } else if (it.bear) {
      g.translate(sx(it.bear.x), sy(it.bear.y));
      BR.drawBear(g, u, it.bear, S.time, wakeOf(S, it.bear), !!o.calm, crouchOf(S, it.bear), leapOf(S, it.bear));
    } else if (it.real) {
      it.real(g);
    } else if (it.station) {
      g.translate(sx(WIDE_ / 2), sy(it.y));
      LF.drawStation(g, u * 1.3, P.LIFT.scale, it.station, it.l.look, it.station === 'top' ? it.l.work : it.l.look.up, dpr);
    } else if (it.gate) {
      const q = it.gate, y = sy(q.y), G = GATES, missed = q.state === 2, limp = missed ? Math.min(1, (S.time - (q.at || 0)) / 0.5) : 0;
      const color = limp ? mixHex(q.n % 2 ? RED : NAVY, '#9aa3ad', limp * 0.75) : q.n % 2 ? RED : NAVY;
      const fade = q.state !== 1 ? 1 : Math.max(G.after, 1 - Math.max(0, S.time - Math.max(q.hit ? q.hit.at : -9, q.flap ? q.flap.at : -9) - 0.5));
      const pu = u * G.size;
      if (q === nextGate && q.kind === 'closed') {
        // a closed gate: the line to cross runs down the hill between its two flags
        const y0 = sy(q.y - q.h / 2), y1 = sy(q.y + q.h / 2), x = sx(q.x);
        g.strokeStyle = 'rgba(201,165,91,.22)'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y0 + 0.6 * u); g.lineTo(x, y1 - 0.6 * u); g.stroke();
        g.strokeStyle = 'rgba(201,165,91,.85)'; g.lineWidth = 0.35 * u;
        g.beginPath(); g.moveTo(x, y0 + 0.6 * u); g.lineTo(x, y1 - 0.6 * u); g.stroke();
      } else if (q === nextGate && q.kind !== 'single') {
        g.strokeStyle = 'rgba(201,165,91,.22)'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
        g.beginPath(); g.moveTo(sx(q.x - q.w / 2 + 0.6), y); g.lineTo(sx(q.x + q.w / 2 - 0.6), y); g.stroke();
        g.strokeStyle = 'rgba(201,165,91,.85)'; g.lineWidth = 0.35 * u;
        g.beginPath(); g.moveTo(sx(q.x - q.w / 2 + 0.6), y); g.lineTo(sx(q.x + q.w / 2 - 0.6), y); g.stroke();
      }
      if (missed && q.at != null && S.time - q.at < 1.2) {
        // the line you should have crossed, in red, fading
        const a = S.time - q.at, k = Math.min(1, a / 1.2), al = (a < 0.15 ? 1 : 1 - k) * 0.95;
        g.save(); g.strokeStyle = `rgba(200,50,42,${al})`; g.lineCap = 'round'; g.lineWidth = (0.7 + 0.5 * (1 - k)) * u;
        g.beginPath();
        if (q.kind === 'closed') { g.moveTo(sx(q.x), sy(q.y - q.h / 2) + 0.6 * u); g.lineTo(sx(q.x), sy(q.y + q.h / 2) - 0.6 * u); }
        else if (q.kind === 'single') { g.moveTo(sx(q.pole + q.pass * 0.8), y); g.lineTo(sx(q.pole + q.pass * 6), y); }
        else for (const o of [q, q.alt, q.alt2].filter(Boolean)) { g.moveTo(sx(o.x - o.w / 2 + 0.6), y); g.lineTo(sx(o.x + o.w / 2 - 0.6), y); }
        g.stroke(); g.restore();
      }
      if (q.state === 1 && q.at != null && S.time - q.at < 0.7) {
        // a gate made: a brass ring spreads from it
        const k = (S.time - q.at) / 0.7, cx = sx(q.kind === 'single' ? q.pole + q.pass * 3 : q.x), half = q.kind === 'single' ? 3 : q.kind === 'closed' ? 4 : q.w / 2;
        g.strokeStyle = `rgba(201,165,91,${0.9 * (1 - k)})`; g.lineWidth = 0.5 * u * (1 - k * 0.6);
        g.beginPath(); g.ellipse(cx, y, (half * 0.5 + half * 0.7 * k) * u, (1.2 + 3 * k) * u, 0, 0, 7); g.stroke();
      }
      const lean = i => q.hit && q.hit.i === i ? P.poleTilt(q.hit, S.time) : null;
      const gust = S.gusts && S.gusts.length ? Math.abs(gustAt(S, q.y)) / (GUST.push || 1) : 0;
      const flap = i => Math.max(q.flap && q.flap.i === i ? P.flapOf(q.flap, S.time) : 0, gust * (0.55 + 0.45 * Math.sin(S.time * 17 + i * 2 + q.n)));
      if (q.kind === 'single') {
        g.save(); g.translate(sx(q.pole), y);
        singleMarks(g, pu, color, q.pass, fade);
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
          // Giant Slalom and Super-G: panels (REAL.panels)
          if (q.panel && REAL.panels.on) RA.drawPanel(g, pu, color, side, fade, S.time, q.n * 2 + i, lean(i), flap(i), limp, !!(q.hit && q.hit.i === i && q.hit.mode === 'down'));
          else P.pole(g, pu, color, -side, fade, S.time, q.n * 2 + i, lean(i), false, flap(i), limp);
          g.restore(); i++;
        }
      }
    } else if (it.me) {
      // (sliding to her hockey stop, she's drawn ahead of where the view is: o.stop.dx, dy)
      const mx = o.x + (o.stop ? o.stop.dx : 0), my = o.y + (o.stop ? o.stop.dy : 0);
      g.translate(sx(mx), sy(my));
      if (WALL.wind && S.down === 0 && onWall(S, o.y)) windStreaks(g, u, S);
      else if (o.rush > 0 && S.down === 0 && S.air <= 0) windStreaks(g, u, S, o.rush);
      // riding a bank high: snow thrown off the wall, then streaks while its speed lasts (BANKS_MORE.spray)
      else if (BANKS_MORE.spray && S.down === 0 && S.air <= 0 && (S.sling || 0) > 0.06) windStreaks(g, u, S, Math.min(1, S.sling / (BERM.sling || 1) * 1.4));
      if (BANKS_MORE.spray && S.down === 0 && under(S) === 'berm' && (S.sling || 0) > 0.06) bankSpray(g, u, S);
      if (S.grabAt != null) slushSplat(g, u, S);
      if (S.down === 0 && Math.abs(S.slip || 0) > 1.5 && under(S) === 'ice') iceSpray(g, u, S);
      if (S.started && S.down === 0 && !S.ended && onFlat(S, o.y)) skateCue(g, u, S);
      const air = S.air > 0 ? Math.sin(Math.PI * Math.min(1, S.air / (S.flight ? S.flight.air : 0.6))) : Math.max((S.bump || 0) * 0.12, S.down > 0 ? 0 : C.floatAt(S.crests, o.y));
      const motion = skierStep(S, motionOf(S));
      const f = S.fall, e = f ? S.time - f.at : 0, k = 1.4 * SKIER.size * (LIFE.look.size || 1);
      g.save();
      const land = S.landAt != null ? S.time - S.landAt : 9;
      if (land < 0.3) { const q = 1 - land / 0.3; g.scale(1 + 0.08 * q, 1 - 0.14 * q); }   // the knees take the landing
      // the moment of a fall: thrown, her body squashed along the way she was going, as a hit does
      if (S.down > 0 && f && f.how && e < 0.16) { const q = Math.sin((e / 0.16) * Math.PI) * Math.min(1, (f.v || 30) / 60); g.scale(1 + 0.12 * q, 1 - 0.16 * q); }
      drawSkier(g, u * 1.4, {
        rise: S.air > 0 ? JUMPS.rise : 1,
        vx: S.vx, speed: S.speed, down: S.down > 0, lift: air, time: S.time, stumble: S.stumble, st: motion, wob: S.down > 0 ? null : S.wob,
        fall: S.down > 0 ? f : null, p: f ? Math.max(0, Math.min(1, (e - f.t) / (f.up || TUNE.down))) : 0, slid: f && f.t > 0 ? Math.min(1, e / f.t) : 1,
        back: f ? { x: (f.x - o.x) / k, y: (f.y - o.y) / k } : null,
        shade: S.light ? skierShade(S, o) : undefined,
        // the life-like pass (slalomlife.js): waiting through 3, 2, 1 (real seconds), and the
        // first moments of the run (her push out of the start)
        idle: !S.started && o.idle != null ? o.idle : null, push: S.started && S.time < 1 ? S.time : null,
        // her hockey stop past the line (slalom.js stopRun; k: hill units per skier unit)
        stop: o.stop ? { ...o.stop, kk: k } : null,
      });
      g.restore();
      if (LIFE.breath.show) {
        // her breath in the cold (by the run's clock, or the real one while she waits)
        const tt = S.started ? S.time + (o.stop ? o.stop.t : 0) : o.idle != null ? 100 + o.idle : null;
        if (tt != null && motion.face && S.down === 0) breathStep(S, { x: mx + motion.face.x * k, y: my + motion.face.y * k }, motion.face.ux, motion.face.uy, motion.effort || 0, tt);
        else if (tt != null && S.down > 0) breathStep(S, { x: mx, y: my - 1.5 * k }, 0, -1, 0.8, tt);
        if (tt != null) drawBreath(g, u, S, { x: mx, y: my }, tt, dpr);
      }
      if (land < 0.5) {
        // snow bursting out round the skis on landing, harder the harder the landing
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283 + 0.3, d = (1.5 + land * 14) * (0.8 + 0.4 * hash(i * 3 + 1)) * u;
          g.globalAlpha = Math.max(0, 1 - land / 0.5) * 0.9;
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.7 + 1.5 * u, (0.35 + 0.3 * hash(i)) * u, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
      }
      // a bank counted (BANK_COUNT): snow bursts off the wall (and, with cue 'badge', a tick pops up)
      if (S.ticks && S.ticks.length) bankTicks(g, u, S, mx, my);
      const pw = pondAt(S, o.y);
      if (pw && S.down > 0 && S.fall && S.fall.what === 'pond') inPond(g, u, S, k * u);
      else if (pw && S.down === 0 && !(S.air > 0)) {
        skimSpray(g, u, S, k * u, -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading, Math.max(0, Math.min(1, (S.speed / (S.sinkAt || POND.sink) - 1) / 0.8)));
      }
      if (S.down === 0 && onSlush(S, o.y)) inSlush(g, u, S, k * u, -Math.atan2(S.vx, Math.max(20, S.speed)) * SKIER.heading);
      if (S.down === 0 && (under(S) === 'deep' || (S.powder != null && S.time - S.powder < 0.05))) {   // (or a powder stash's deep snow)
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
      K.drawSign(g, u, it.sign, dpr);
    } else if (it.post) {
      C.post(g, u, it.post, sx, sy);
    } else if (it.edge) {
      E.cornice(g, u, it.edge, sx, sy);
    } else if (it.ghost) {
      wisp(g, u, o.ghost, sx, sy);
    }
    g.restore();
  }

  for (const b of S.gusts || []) if (b.y1 > top - 2 && b.y0 < bottom + 2) gustDrift(g, u, w, S, b, sy);
  P.lifeDraw(g, u, sx, sy, S);
  const cable = [50 - 3.6 * 1.3 * P.LIFT.scale, 50 + 3.6 * 1.3 * P.LIFT.scale];
  if (S.sig === 'lift') P.chairs(g, u, sx, sy, top, bottom, S.time, cable);
  // (an Open hill stretch under a lift: its chairs only over that stretch)
  // (with its stations, from bullwheel to bullwheel, and its own kind of chair)
  for (const l of S.lifts || []) {
    const a = l.top != null ? l.top - LF.wheelUp : l.y0, b = l.bottom != null ? l.bottom - LF.wheelUp : l.y1;
    if (b <= top || a >= bottom) continue;
    g.save(); g.beginPath(); g.rect(-1e4, sy(Math.max(top, a)), 2e4, sy(Math.min(bottom, b)) - sy(Math.max(top, a))); g.clip();
    P.chairs(g, u, sx, sy, top, bottom, S.time, cable, l.look ? { seats: LF.seatsOf(l.look.kind), up: l.look.up } : undefined); g.restore();
  }
  // ptarmigan put up, in the air over everything
  for (const it of visits) if (it.kind === 'birds' && it.state === 'up') VA.drawFlying(g, u, S, it, sx, sy, !!o.calm);
  // a Free ride's owl
  if (company) CO.drawAir(g, S, sx, sy, u, top, bottom);
  // a whiteout: the hill white ahead of you (the Open hill's cloud)
  if (S.fogs && S.fogs.length) {
    const fk = fogAt(S, o.y);
    BR.drawFog(g, w, view.h, u, sy(o.y), fk, FOG.see, o.calm ? 0 : S.time);
    // the next gate's markers through the white
    const q = S.gates[S.next];
    if (q && fk > 0.05) {
      const pts = q.kind === 'single' ? [[q.pole, q.y]] : q.kind === 'closed' ? [[q.x, q.y - q.h / 2], [q.x, q.y + q.h / 2]] : [q, q.alt, q.alt2].filter(Boolean).flatMap(a => [[a.x - a.w / 2, q.y], [a.x + a.w / 2, q.y]]);
      BR.drawFogMarks(g, u, pts.map(([x, y]) => [sx(x), sy(y) - 5.2 * u * GATES.size * 0.75]), q.n % 2 ? RED : NAVY, fk, S.time);
    }
  }
  // she's behind you, off the top: where she is, at the top edge
  if (S.bear && S.bear.y < top + 2 && ['run', 'gather', 'lunge', 'miss'].includes(S.bear.phase) && top - S.bear.y < 70) {
    g.save(); g.translate(0, sy(top)); BR.drawBehind(g, u, sx(S.bear.x), clamp01(1 - (top - S.bear.y) / 70), S.time, S.bear.phase === 'gather' || S.bear.phase === 'lunge'); g.restore();
  }
  for (const c of S.crests || []) {
    if (c.y < top - 4 || c.y > bottom + 2) continue;
    C.veil(g, u, c, sx, sy, w, C.hideOf(c, o.y));
  }
  if (S.light) lights(g, view, S, o, sx, sy, u, top, bottom);
  // the company's moonlit look over the night's shade
  if (company) CO.drawMoon(g, S, sx, sy, u, top, bottom);
  // the northern lights, on some Open hill nights
  // (tonight's display, if any, where you are in the night: slalomwild.js; how bright it is eases
  // from gate to gate)
  if (S.mode === 'open' && S.light === 'cycle' && S.dark > 0.5) {
    const D = auroraOf(S, dayN(S)), A = S.aurora || (S.aurora = { k: 0, act: 0, t: S.time });
    const e = Math.min(1, Math.max(0, S.time - A.t) * 0.6); A.t = S.time;
    A.k += ((D ? D.k : 0) - A.k) * (o.calm ? 1 : e); A.act += ((D ? D.act : 0) - A.act) * (o.calm ? 1 : e);
    if (D) A.kind = D.kind, A.seed = D.seed;
    if (A.k > 0.01 && A.kind) BR.drawAurora(g, w, view.h, Math.min(1, (S.dark - 0.5) * 2) * (o.calm ? 0.6 : 1), o.calm ? 0 : S.time, A);
  }

  // falling snow, coming and going (slalomlife.js): over everything on the hill, under the strip
  if (LIFE.snow.weather !== 'off') drawSnow(g, view, S, top, lit, !!o.calm);

  // the strip across the top: how far down, each gate made or missed, the pace
  const st = o.strip, sh = st ? Math.max(7, 1.8 * u) : 0;
  if (st) {
    g.save();
    if (S.mirror) { g.translate(w, 0); g.scale(-1, 1); }   // (a mirrored remix's slope is shown flipped; the strip still reads start to finish, left to right)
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
    for (const [f, k] of st.banks || []) {
      // each bank (BANK_COUNT.cue 'bar'): a small dot on the strip itself (nothing under it to
      // fight the trees or the pause button), filled blue once ridden, hollow once passed
      // without riding it, faint while still to come
      const bx = w * f, r = Math.max(2.6, sh * 0.42), by = sh / 2;
      g.beginPath(); g.arc(bx, by, r, 0, 7);
      if (k === 1) { g.fillStyle = '#2d5f86'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke(); }
      else if (k === 2) { g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#2d5f86'; g.lineWidth = 1.3; g.stroke(); }
      else { g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); }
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
  // a landing's chip: "−0.3 s" in gold where you touched down in the zone, "Short"
  // "Long" or "Wide" where you missed it, rising a little and fading; and a gold ring bursting out
  for (const l of S.landings || []) {
    const a = S.time - l.at;
    if (a < 0 || a > 1.5) continue;
    const x = sx(l.x), y = sy(l.y);
    if (l.how === 'in' && a < 0.5) {
      g.save(); g.globalAlpha = 1 - a / 0.5; g.strokeStyle = '#d9a63a'; g.lineWidth = Math.max(2, 0.7 * u);
      g.beginPath(); g.ellipse(x, y, (3 + a * 22) * u, (2 + a * 13) * u, 0, 0, 7); g.stroke(); g.restore();
    }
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
  // a gate missed: a red "Missed +3 s" pill pops up just above the skier (behind them, clear of what comes next) and rises away
  // (o.pins: the game pins its own quiet "Missed +3 s" beside the gate instead, FLOW.pin 'snow')
  for (const q of o.pins ? [] : S.gates) {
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
  // how far ahead (green, "−0.4 s") or behind (red, "+0.4 s") of the ghost the last gate was
  if (o.gap) {
    // with what it's against ("0.4 s behind silver", "0.2 s ahead of your best"), so a bare number never leaves you guessing
    const v = o.gap.v, even = Math.abs(v) < 0.05, vs = o.gap.vs || 'the ghost', text = even ? `Level with ${vs}` : `${Math.abs(v).toFixed(1)} s ${v < 0 ? 'ahead of' : 'behind'} ${vs}`;
    g.save();
    g.globalAlpha = o.gap.fade;
    // (o.glass, the whole screen the slope: see-through, in the clock's type, beside it at the top)
    g.font = o.glass ? `600 ${Math.max(13, 3.2 * u)}px Jost, system-ui, sans-serif` : `700 ${Math.max(13, 3.4 * u)}px "Libre Caslon Text", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width, ph = Math.max(o.glass ? 26 : 22, 6 * u), y = o.glass ? 14 + 15 : sh + (st && st.pace != null ? 6 : 0) + Math.max(14, 4 * u) + ph / 2;
    // (o.bare: no chip at all, the words alone with a soft halo, like the clock beside them)
    if (o.bare) { g.font = `500 ${Math.max(14, 3.4 * u)}px Jost, system-ui, sans-serif`; g.shadowColor = o.night ? 'rgba(11,21,36,.9)' : 'rgba(255,255,255,.95)'; g.shadowBlur = 6; }
    else {
      g.fillStyle = o.glass ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.9)';
      g.beginPath(); g.roundRect(w / 2 - tw / 2 - ph / 2, y - ph / 2, tw + ph, ph, ph / 2); g.fill();
      if (o.glass) { g.strokeStyle = 'rgba(22,38,58,.25)'; g.lineWidth = 1.25; g.stroke(); g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 4; }
    }
    g.fillStyle = even ? (o.bare && o.night ? '#f1f5f8' : INK) : v < 0 ? GO : RED;
    g.fillText(text, w / 2, y + 0.5);
    g.restore();
  }
}

// A small tree she's gone over (slalomimpact.js): pushed down flat the way she was going, held
// under her skis as she passes, then up again, whipping past upright and settling, its snow
// shaken off. Seen from above at the slope's slant, bent over it looks shorter (its height times
// the cosine of the bend), so flat it's a smudge of green under her. long: seconds until it's still; flat: how far
// it goes over (radians, a sapling taken square); spring: swings a second as it settles.
export const BEND_LOOK = { long: 2.4, flat: 1.25, spring: 1.7, settle: 2.6 };
// the snow a bent tree shook off: clumps and a scatter round its foot, thrown down the hill and
// the way she was going
function shedSnow(g, u, t) {
  const B = t.bend, n = t.x * 7.3 + t.y * 1.9, r = 1.2 + 1.6 * B.size;
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 9; i++) {
    const h1 = hash(n + i * 3.1), h2 = hash(n + i * 5.7);
    const x = (B.dx * 0.9 + (h1 - 0.5) * 2) * r, y = (0.6 + h2 * 1.4) * r * 0.7;
    g.beginPath(); g.ellipse(x * u, y * u, (0.35 + 0.4 * h2) * u, (0.25 + 0.25 * h1) * u, 0, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(120,140,170,.12)';
  g.beginPath(); g.ellipse(B.dx * 0.9 * r * u, 1.2 * r * 0.7 * u, r * 1.1 * u, r * 0.55 * u, 0, 0, 7); g.fill();
}
function bentTree(g, u, S, t, dpr, sway) {
  const B = t.bend, e = S.time - B.at, L = BEND_LOOK;
  const hold = 0.16 + 0.12 * B.size;
  let a;
  if (e < 0.07) a = (e / 0.07) * L.flat * B.amp;
  else if (e < hold) a = L.flat * B.amp;
  else { const q = e - hold; a = L.flat * B.amp * Math.exp(-q * L.settle) * Math.cos(q * Math.PI * 2 * L.spring * (1.1 - 0.3 * B.size)); }
  // over toward the viewer (down the hill) and a little the way she was going across
  g.rotate(B.dx * 0.6 * Math.sin(a) + sway);
  g.scale(1 - 0.1 * Math.abs(Math.sin(a)), Math.max(0.12, Math.cos(a)) * (a < 0 ? 1.04 : 1));
  TR.drawTree(g, u, S, t, t.big ? 1.75 : 1.3, 0, dpr, 0);
}
