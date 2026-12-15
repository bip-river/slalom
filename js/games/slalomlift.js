// Slalom's lift stations, painted (Jack, 2026-12-15 1:10 PM MT: "it doesn't make sense to have
// the ski lift start and stop without whatever the things are at the bottom and top of a lift in
// real life where skiers mount and dismount ... make them variable and add sufficient detail").
//
// What a real chairlift has at each end, in the same hand as the towers (slalomkit.js): cut paper
// lifted off the snow, the sun from the upper left, snow where snow would lie.
//   Top (unloading): the return bullwheel the chairs come round, held taut by a counterweight
//   hanging in a frame (or, on a detachable lift, all inside a long housing); the unload ramp, a
//   built-up shelf of snow the chairs set you on, sloping away; the stop gate; signs ("Unload",
//   "Raise bar"); a small hut for the operator.
//   Bottom (loading): the drive bullwheel over its motor house (or the housing); the red load
//   line on the snow (and the loading carpet, on a detachable); the maze of ropes and bamboo
//   where you wait; the operator's hut, warm in its window; the lift's name board.
// Four kinds of lift (double, triple, quad, six), four liveries, three huts: each lift its own.
// Nothing here changes what you can hit (slalomhill.js stands hidden blocks in for them).

import { sprite } from './slalomtrees.js';
import { seat, snowEdge, post, bamboo, hash, hex, STEEL, SNOW, SNOW_SH, SHADE } from './slalomkit.js';

// the four liveries: the steel's paint and the trim
export const PAINTS = [
  { name: 'forest', main: [70, 104, 88], trim: [222, 178, 66] },
  { name: 'signal', main: [178, 60, 46], trim: [246, 240, 226] },
  { name: 'alpine', main: [44, 86, 132], trim: [236, 196, 70] },
  { name: 'sun', main: [214, 162, 48], trim: [40, 46, 56] },
];
export const NAMES = ['Ptarmigan', 'Larkspur', 'Cirque', 'Moraine', 'Lupine', 'Kestrel', 'Juniper', 'Talus', 'Marmot', 'Bighorn', 'Aspen', 'Cornice'];
const lit = (c, k = 40) => c.map(v => Math.min(255, v + k));
const dim = (c, k = 0.68) => c.map(v => Math.round(v * k));
const SEATS = { double: 2, triple: 3, quad: 4, six: 6 };
export const seatsOf = kind => SEATS[kind] || 2;
const detachable = kind => kind === 'quad' || kind === 'six';

// a box seen from the front and a little above: its front face (w by h, standing on y = 0 at
// its foot), and its roof (gable: a pitched roof with snow; flat: a parapet with snow)
function shed(g, x, y, w, h, col, roof, n, opts = {}) {
  const d = opts.depth ?? w * 0.32;          // how far back its top runs (the roof seen from above)
  // the side: a sliver on the right, in shade
  if (roof !== 'gable') { g.fillStyle = hex(dim(col, 0.62)); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2 + d * 0.35, y - d * 0.5); g.lineTo(x + w / 2 + d * 0.35, y - h - d * 0.5); g.lineTo(x + w / 2, y - h); g.closePath(); g.fill(); }
  // the front, lit from the left
  const fg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  fg.addColorStop(0, hex(lit(col, 26))); fg.addColorStop(0.55, hex(col)); fg.addColorStop(1, hex(dim(col, 0.82)));
  g.fillStyle = fg; g.fillRect(x - w / 2, y - h, w, h);
  if (opts.boards) { g.strokeStyle = 'rgba(40,24,14,.28)'; g.lineWidth = 0.07; g.beginPath(); for (let i = 1; i < opts.boards; i++) { const yy = y - h * i / opts.boards; g.moveTo(x - w / 2, yy); g.lineTo(x + w / 2, yy + 0.02); } g.stroke(); }
  if (opts.battens) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 0.09; g.beginPath(); for (let i = 1; i < opts.battens; i++) { const xx = x - w / 2 + w * i / opts.battens; g.moveTo(xx, y); g.lineTo(xx, y - h); } g.stroke(); }
  // the roof
  if (roof === 'gable') {
    // seen from above and in front: the gable end faces you, the ridge runs back up the hill;
    // both slopes show from up here, the lit one on the left, deep in snow, with a fascia board
    const e = 0.5, rise = h * 0.4, D = opts.roofD ?? w * 0.26, ry = y - h - rise;
    // the gable end above the wall
    g.fillStyle = hex(dim(col, 0.9)); g.beginPath(); g.moveTo(x - w / 2, y - h); g.lineTo(x, ry); g.lineTo(x + w / 2, y - h); g.closePath(); g.fill();
    // the right slope, in shade, then the left, lit (each from its eave back to the ridge)
    g.fillStyle = hex(SNOW_SH); g.beginPath(); g.moveTo(x, ry); g.lineTo(x + w / 2 + e, y - h + e * 0.6); g.lineTo(x + w / 2 + e, y - h + e * 0.6 - D); g.lineTo(x, ry - D); g.closePath(); g.fill();
    g.fillStyle = hex(SNOW); g.beginPath(); g.moveTo(x, ry); g.lineTo(x - w / 2 - e, y - h + e * 0.6); g.lineTo(x - w / 2 - e, y - h + e * 0.6 - D); g.lineTo(x, ry - D); g.closePath(); g.fill();
    // the ridge, a soft fold in the snow, and a few lumps along the eaves
    g.strokeStyle = 'rgba(160,180,204,.6)'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry - D); g.stroke();
    // the fascia boards along the gable, under the snow's edge
    g.strokeStyle = hex(opts.trim || dim(col, 0.45)); g.lineWidth = 0.28; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - w / 2 - e, y - h + e * 0.6); g.lineTo(x, ry); g.lineTo(x + w / 2 + e, y - h + e * 0.6); g.stroke();
    g.fillStyle = hex(SNOW);
    g.beginPath(); g.moveTo(x - w / 2 - e - 0.1, y - h + e * 0.6 - 0.05); g.quadraticCurveTo(x - w / 4, ry + rise * 0.3 - 0.5, x, ry - 0.25); g.quadraticCurveTo(x + w / 4, ry + rise * 0.3 - 0.5, x + w / 2 + e + 0.1, y - h + e * 0.6 - 0.05);
    g.lineTo(x + w / 2 + e, y - h + e * 0.6 - 0.4); g.lineTo(x, ry - 0.55); g.lineTo(x - w / 2 - e, y - h + e * 0.6 - 0.4); g.closePath(); g.fill();
    for (let i = 0; i < 3; i++) { const t = 0.2 + 0.3 * i; g.beginPath(); g.ellipse(x - w / 2 - e + t * (w / 2 + e), y - h + e * 0.6 - t * (rise + e * 0.6) + 0.05, 0.3 + 0.15 * hash(n + i), 0.2, -0.6, 0, 7); g.fill(); }
  } else {
    // a flat roof seen from above, snow lying in a pillow on it
    g.fillStyle = hex(dim(col, 0.55)); g.beginPath(); g.moveTo(x - w / 2 - 0.2, y - h); g.lineTo(x + w / 2 + 0.2, y - h); g.lineTo(x + w / 2 + 0.2 + d * 0.35, y - h - d * 0.5); g.lineTo(x - w / 2 - 0.2 + d * 0.35, y - h - d * 0.5); g.closePath(); g.fill();
    g.fillStyle = hex(SNOW); g.beginPath(); g.moveTo(x - w / 2, y - h - 0.12); g.lineTo(x + w / 2, y - h - 0.12); g.lineTo(x + w / 2 + d * 0.3, y - h - d * 0.45); g.lineTo(x - w / 2 + d * 0.3, y - h - d * 0.45); g.closePath(); g.fill();
    snowEdge(g, x - w / 2 - 0.15, x + w / 2 + 0.15, y - h, 0.4, n);
  }
}
// a window: dark glass, a warm light inside, a frame and the sky's glint
function pane(g, x, y, w, h, warm = 0.6, frame = [236, 232, 220]) {
  g.fillStyle = hex(frame); g.fillRect(x - 0.12, y - 0.12, w + 0.24, h + 0.24);
  const gl = g.createLinearGradient(x, y, x + w, y + h);
  gl.addColorStop(0, `rgba(${Math.round(60 + 170 * warm)},${Math.round(80 + 110 * warm)},${Math.round(110 + 10 * warm)},1)`); gl.addColorStop(1, `rgba(${Math.round(36 + 120 * warm)},${Math.round(46 + 70 * warm)},${Math.round(70)},1)`);
  g.fillStyle = gl; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(x + w * 0.15, y + h * 0.85); g.lineTo(x + w * 0.6, y + h * 0.15); g.stroke();
  g.strokeStyle = hex(frame); g.lineWidth = 0.1; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
}
// smoke from a stovepipe, a few soft rounds drifting up and to the right
function smoke(g, x, y, n) {
  for (let i = 0; i < 5; i++) { const t = i / 4; g.fillStyle = `rgba(236,238,242,${0.5 - 0.08 * i})`; g.beginPath(); g.arc(x + t * 2.4 + hash(n + i) * 0.4, y - t * 3.2, 0.35 + t * 0.55, 0, 7); g.fill(); }
}

// The operator's hut, three ways: timber (logs, a stovepipe), painted (red board and batten,
// white trim) and modern (grey panels, a long window). Its window faces the line.
function hut(g, x0, y0, style, n, P) {
  // (drawn about its own foot, a little larger than life so it reads beside the bullwheel)
  g.save(); g.translate(x0, y0); g.scale(1.3, 1.3);
  const x = 0, y = 0;
  seat(g, 3.6, n, 3);
  if (style === 0) {
    shed(g, x, y, 5.6, 3.6, [150, 104, 62], 'gable', n, { boards: 7 });
    // log ends at the corners
    g.fillStyle = '#c9a074'; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 2.8, y - 0.26 - i * 0.51, 0.2, 0, 7); g.fill(); }
    pane(g, x - 1.9, y - 2.7, 1.7, 1.2, 0.7);
    g.fillStyle = '#7a2d22'; g.fillRect(x + 0.6, y - 2.6, 1.3, 2.6); g.fillStyle = '#c9a55b'; g.beginPath(); g.arc(x + 1.65, y - 1.3, 0.09, 0, 7); g.fill();
    g.fillStyle = '#3a3a3c'; g.fillRect(x + 1.6, y - 5.6, 0.36, 1.5); smoke(g, x + 1.8, y - 6.0, n);
  } else if (style === 1) {
    shed(g, x, y, 5.4, 3.4, [168, 52, 40], 'gable', n, { battens: 9 });
    g.strokeStyle = '#f3efe4'; g.lineWidth = 0.18; g.strokeRect(x - 2.7, y - 3.4, 5.4, 3.4);
    pane(g, x - 2.1, y - 2.6, 2.4, 1.3, 0.65);
    g.fillStyle = '#f3efe4'; g.fillRect(x + 0.8, y - 2.5, 1.2, 2.5); g.fillStyle = '#9a3326'; g.fillRect(x + 0.95, y - 2.35, 0.9, 2.35);
  } else {
    shed(g, x, y, 6, 3.1, [128, 136, 146], 'flat', n, { battens: 6 });
    pane(g, x - 2.7, y - 2.5, 4.2, 1.35, 0.55, [70, 76, 86]);
    g.fillStyle = hex(P.trim); g.fillRect(x - 3, y - 0.55, 6, 0.28);
    g.fillStyle = '#4a4f57'; g.fillRect(x + 1.85, y - 2.3, 0.95, 2.3);
  }
  g.restore();
}
// a rider standing in line, seen from above and behind as the skier is: skis, shoulders, helmet
function waiter(g, x, y, jacket, hat) {
  g.fillStyle = SHADE + '.3)'; g.beginPath(); g.ellipse(x + 0.5, y + 0.35, 0.9, 0.35, 0, 0, 7); g.fill();
  g.strokeStyle = '#1c1917'; g.lineWidth = 0.18; g.lineCap = 'round';
  g.beginPath(); for (const o of [-0.28, 0.28]) { g.moveTo(x + o, y - 1.7); g.lineTo(x + o, y + 0.9); } g.stroke();
  g.strokeStyle = '#6b7280'; g.lineWidth = 0.07; g.beginPath(); for (const o of [-0.85, 0.85]) { g.moveTo(x + o * 0.8, y - 0.6); g.lineTo(x + o, y + 0.4); } g.stroke();
  const jg = g.createRadialGradient(x - 0.25, y - 0.55, 0, x, y - 0.35, 0.85);
  jg.addColorStop(0, hex(lit(jacket, 40))); jg.addColorStop(1, hex(dim(jacket, 0.78)));
  g.fillStyle = jg; g.beginPath(); g.ellipse(x, y - 0.35, 0.75, 0.55, 0, 0, 7); g.fill();
  g.fillStyle = hex(hat); g.beginPath(); g.arc(x, y - 0.55, 0.36, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 0.12, y - 0.68, 0.12, 0, 7); g.fill();
}
// a sign board on two posts: a coloured panel with a word and an arrow
function board(g, x, y, text, bg, fg, w = 4.2, arrow = 0, h = 1.5) {
  for (const s of [-1, 1]) post(g, x + s * (w / 2 - 0.4), y, y - 2.4, 0.26, [190, 196, 204], [110, 116, 126]);
  g.fillStyle = 'rgba(30,40,55,.25)'; g.fillRect(x - w / 2 + 0.12, y - 2.4 - h + 0.12, w, h);
  g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - 2.4 - h, w, h, 0.2); g.fill();
  g.fillStyle = fg; g.font = `700 ${(h * 0.52).toFixed(2)}px "Jost", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x - arrow * 0.45, y - 2.4 - h / 2 + 0.04);
  if (arrow) { const ax = x + arrow * (w / 2 - 0.55), ay = y - 2.4 - h / 2; g.strokeStyle = fg; g.lineWidth = 0.18; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax - arrow * 0.5, ay); g.lineTo(ax, ay); g.moveTo(ax - arrow * 0.25, ay - 0.3); g.lineTo(ax, ay); g.lineTo(ax - arrow * 0.25, ay + 0.3); g.stroke(); }
  snowEdge(g, x - w / 2 + 0.05, x + w / 2 - 0.05, y - 2.4 - h, 0.3, x * 3 + y);
}
// the bullwheel seen from above and the front: its rim, spokes and hub, and the haul rope
// round the half the cables leave from (back: round its far side, the top station's)
function bullwheel(g, A, H, P, back, n) {
  const ry = A * 0.34;
  // its shadow far below on the snow
  g.fillStyle = SHADE + '.16)'; g.beginPath(); g.ellipse(2.2, 1.2, A * 0.95, ry * 0.9, 0, 0, 7); g.fill();
  // spokes and hub
  g.strokeStyle = hex(dim(P.main, 0.75)); g.lineWidth = 0.32;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; g.moveTo(0, H); g.lineTo(Math.cos(a) * A * 0.94, H + Math.sin(a) * ry * 0.94); } g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 0.08;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; g.moveTo(-0.08, H - 0.08); g.lineTo(Math.cos(a) * A * 0.94 - 0.08, H + Math.sin(a) * ry * 0.94 - 0.08); } g.stroke();
  const hb = g.createRadialGradient(-0.35, H - 0.3, 0, 0, H, 1.6);
  hb.addColorStop(0, hex(lit(P.main, 60))); hb.addColorStop(1, hex(dim(P.main, 0.6)));
  g.fillStyle = hb; g.beginPath(); g.ellipse(0, H, 1.6, 1.0, 0, 0, 7); g.fill();
  g.fillStyle = hex(P.trim); g.beginPath(); g.ellipse(0, H - 0.1, 0.6, 0.38, 0, 0, 7); g.fill();
  // the rim: a steel channel, lit along its top
  g.strokeStyle = hex(dim(P.main, 0.55)); g.lineWidth = 0.75; g.beginPath(); g.ellipse(0, H + 0.12, A, ry, 0, 0, 7); g.stroke();
  g.strokeStyle = hex(P.main); g.lineWidth = 0.55; g.beginPath(); g.ellipse(0, H, A, ry, 0, 0, 7); g.stroke();
  g.strokeStyle = hex(lit(P.main, 70)); g.lineWidth = 0.14; g.beginPath(); g.ellipse(0, H - 0.18, A - 0.1, ry - 0.05, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  // the haul rope in the rim's groove, round the side it turns
  g.strokeStyle = '#2b2f36'; g.lineWidth = 0.26; g.beginPath(); g.ellipse(0, H, A, ry, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI); g.stroke();
  // snow caught on the top of the rim
  g.fillStyle = hex(SNOW); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.15 + 0.7 * i / 5); g.beginPath(); g.ellipse(Math.cos(a) * A, H + Math.sin(a) * ry - 0.25, 0.5 + 0.3 * hash(n + i), 0.2, 0, 0, 7); g.fill(); }
}
// a detachable lift's housing: a long rounded hood over the wheel and the station rail, glass
// along its front, its livery stripe, its name on the nose; stood on two legs
function housing(g, A, H, P, n, name) {
  const x0 = -A - 2.2, x1 = A + 2.2, yT = H - 2.6, yB = H + 1.9, d = 2.2;
  for (const s of [-1, 1]) { post(g, s * A * 0.55, 0.2, yB, 0.9, lit(STEEL.lit, 10), STEEL.dark); g.fillStyle = 'rgba(60,70,84,.35)'; g.fillRect(s * A * 0.55 - 0.7, -0.1, 1.4, 0.35); }
  // the roof seen from above
  g.fillStyle = hex(dim(P.main, 0.62)); g.beginPath(); g.roundRect(x0 + d * 0.35, yT - d * 0.5, x1 - x0, d * 0.6, 1.2); g.fill();
  // the body: rounded ends, lit from the left
  const bg = g.createLinearGradient(0, yT, 0, yB);
  bg.addColorStop(0, '#e8ebef'); bg.addColorStop(0.5, '#c9ced6'); bg.addColorStop(1, '#8e96a2');
  g.fillStyle = bg; g.beginPath(); g.roundRect(x0, yT, x1 - x0, yB - yT, 1.6); g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.roundRect(x0 + 0.6, yT + 0.15, (x1 - x0) * 0.45, 0.3, 0.15); g.fill();
  // the glass band
  const gl = g.createLinearGradient(0, yT + 0.8, 0, yT + 2.0);
  gl.addColorStop(0, '#2c3f58'); gl.addColorStop(1, '#4f6f92');
  g.fillStyle = gl; g.beginPath(); g.roundRect(x0 + 1.2, yT + 0.85, x1 - x0 - 2.4, 1.15, 0.5); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.08; g.beginPath();
  for (let x = x0 + 2.4; x < x1 - 1.5; x += 2.6) { g.moveTo(x, yT + 1.85); g.lineTo(x + 0.7, yT + 0.95); }
  g.stroke();
  // the livery stripe and the name plate
  g.fillStyle = hex(P.main); g.fillRect(x0 + 0.4, yB - 1.05, x1 - x0 - 0.8, 0.55);
  g.fillStyle = hex(P.trim); g.fillRect(x0 + 0.4, yB - 0.5, x1 - x0 - 0.8, 0.14);
  g.fillStyle = '#f6f3ea'; g.beginPath(); g.roundRect(-3.2, yB - 1.15, 6.4, 0.75, 0.2); g.fill();
  g.fillStyle = hex(dim(P.main, 0.8)); g.font = '700 0.55px "Jost", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name.toUpperCase(), 0, yB - 0.76);
  snowEdge(g, x0 + 1, x1 - 1, yT + 0.05, 0.55, n);
}

// ---- what else stands round a station (Jack, round 2, Q3 "more detail: a patrol shack, ski
// racks, a trail map board, lights at night, etc.") ----

// a ski rack: a timber rail on two posts, skis and poles stood against it in pairs
const SKI = [[200, 54, 44], [40, 64, 110], [236, 190, 60], [30, 30, 34], [86, 150, 106], [236, 236, 230], [150, 70, 160]];
function rack(g, x, y, n, len = 5.2) {
  g.fillStyle = SHADE + '.22)'; g.beginPath(); g.ellipse(x + 0.6, y + 0.3, len / 2 + 0.6, 0.45, 0, 0, 7); g.fill();
  const pairs = Math.floor(len / 0.95);
  // the skis behind the rail: each pair stood up tails down, tips over the rail, leaning back
  for (let i = 0; i < pairs; i++) {
    if (hash(n * 1.7 + i) < 0.3) continue;
    const c = SKI[Math.floor(hash(n + i * 2.9) * SKI.length)], bx = x - len / 2 + 0.45 + i * 0.95 + (hash(i + n) - 0.5) * 0.2;
    for (const o of [0, 0.24]) {
      const sg = g.createLinearGradient(bx + o, 0, bx + o + 0.2, 0);
      sg.addColorStop(0, hex(lit(c, 40))); sg.addColorStop(1, hex(dim(c, 0.75)));
      g.fillStyle = sg; g.beginPath(); g.moveTo(bx + o, y); g.lineTo(bx + o + 0.05, y - 3.1); g.quadraticCurveTo(bx + o + 0.1, y - 3.45, bx + o + 0.24, y - 3.3); g.lineTo(bx + o + 0.2, y); g.closePath(); g.fill();
    }
    // a pair of poles beside them, straps hung over the rail
    if (hash(n * 0.3 + i) < 0.5) { g.strokeStyle = '#3a3d44'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(bx + 0.62, y + 0.05); g.lineTo(bx + 0.55, y - 2.5); g.moveTo(bx + 0.72, y + 0.05); g.lineTo(bx + 0.7, y - 2.5); g.stroke(); }
  }
  for (const sd of [-1, 1]) post(g, x + sd * len / 2, y + 0.1, y - 1.9, 0.26, [168, 122, 78], [104, 72, 44]);
  const rg = g.createLinearGradient(0, y - 2.1, 0, y - 1.7); rg.addColorStop(0, '#a77a4d'); rg.addColorStop(1, '#6e4a2c');
  g.fillStyle = rg; g.fillRect(x - len / 2 - 0.3, y - 2.1, len + 0.6, 0.38);
  snowEdge(g, x - len / 2 - 0.25, x + len / 2 + 0.25, y - 2.1, 0.22, n + 5);
}
// the trail map: a framed board on two posts, a little painted mountain on it, its runs in green,
// blue and black, a red dot for where you are
function mapBoard(g, x, y, n, here) {
  const w = 6.4, h = 3.6, top = y - 2.2 - h;
  for (const sd of [-1, 1]) post(g, x + sd * (w / 2 - 0.5), y, y - 2.4, 0.3, [150, 110, 70], [92, 64, 40]);
  g.fillStyle = SHADE + '.25)'; g.fillRect(x - w / 2 + 0.18, top + 0.18, w, h);
  g.fillStyle = '#5a3d26'; g.beginPath(); g.roundRect(x - w / 2 - 0.2, top - 0.2, w + 0.4, h + 0.4, 0.25); g.fill();
  const sk = g.createLinearGradient(0, top, 0, top + h); sk.addColorStop(0, '#9cc0e4'); sk.addColorStop(1, '#e8eef6');
  g.fillStyle = sk; g.fillRect(x - w / 2, top, w, h);
  // the peaks
  g.fillStyle = '#f7f8fb'; g.beginPath(); g.moveTo(x - w / 2, top + h);
  const pk = [[-0.42, 0.42], [-0.18, 0.12], [0.05, 0.3], [0.24, 0.08], [0.5, 0.5]];
  for (const [px, py] of pk) g.lineTo(x + px * w, top + py * h);
  g.lineTo(x + w / 2, top + h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(110,130,160,.6)'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(x - 0.18 * w, top + 0.12 * h); g.lineTo(x - 0.05 * w, top + 0.7 * h); g.moveTo(x + 0.24 * w, top + 0.08 * h); g.lineTo(x + 0.15 * w, top + 0.75 * h); g.stroke();
  // the forest along the foot
  g.fillStyle = '#4f7a5e'; for (let i = 0; i < 14; i++) { const tx = x - w / 2 + 0.25 + i * (w - 0.5) / 13, ty = top + h - 0.15 - 0.25 * hash(n + i); g.beginPath(); g.moveTo(tx, ty - 0.5); g.lineTo(tx + 0.22, ty); g.lineTo(tx - 0.22, ty); g.closePath(); g.fill(); }
  // the runs and the lift line
  const runs = [['#3f9a58', -0.18, 0.12, -0.36, 0.95], ['#2f63b0', 0.24, 0.08, 0.02, 0.95], ['#1c1917', -0.18, 0.12, 0.0, 0.6], ['#2f63b0', 0.24, 0.08, 0.42, 0.9]];
  g.lineCap = 'round';
  for (const [c, x0, y0, x1, y1] of runs) { g.strokeStyle = c; g.lineWidth = 0.13; g.beginPath(); g.moveTo(x + x0 * w, top + y0 * h); g.quadraticCurveTo(x + (x0 + x1) / 2 * w + 0.4, top + (y0 + y1) / 2 * h, x + x1 * w, top + y1 * h); g.stroke(); }
  g.strokeStyle = '#2b2f36'; g.lineWidth = 0.05; g.setLineDash([0.18, 0.12]); g.beginPath(); g.moveTo(x + 0.1 * w, top + 0.95 * h); g.lineTo(x + 0.22 * w, top + 0.1 * h); g.stroke(); g.setLineDash([]);
  // you are here
  const hx = x + (here === 'top' ? 0.22 : 0.1) * w, hy = top + (here === 'top' ? 0.12 : 0.92) * h;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, 0.24, 0, 7); g.fill(); g.fillStyle = '#d8322a'; g.beginPath(); g.arc(hx, hy, 0.16, 0, 7); g.fill();
  g.fillStyle = '#5a3d26'; g.font = '700 0.42px "Jost", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f6f3ea'; g.fillText('TRAIL MAP', x, top - 0.02 - 0.02);
  snowEdge(g, x - w / 2 - 0.2, x + w / 2 + 0.2, top - 0.2, 0.4, n + 9);
}
// signs to the runs: a post with arrow plates, green circle, blue square, black diamond
function trailSigns(g, x, y, n, dir) {
  post(g, x, y, y - 5.4, 0.32, [150, 110, 70], [92, 64, 40]);
  const plates = [['#3f9a58', 'circle'], ['#2f63b0', 'square'], ['#1c1917', 'diamond']].filter((_, i) => hash(n + i * 3.7) < 0.85 || i === 0);
  plates.forEach(([c, mark], i) => {
    const d = i % 2 ? -dir : dir, py = y - 5.2 + i * 1.15, w = 3.2, x0 = d > 0 ? x : x - w;
    g.fillStyle = SHADE + '.2)'; g.fillRect(x0 + 0.15, py + 0.15, w, 0.9);
    g.fillStyle = '#f6f3ea'; g.beginPath(); g.moveTo(x0, py); g.lineTo(x0 + w - (d > 0 ? 0 : 0) , py); g.lineTo(d > 0 ? x0 + w + 0.5 : x0 + w, py + 0.45); g.lineTo(x0 + w, py + 0.9); g.lineTo(x0, py + 0.9); if (d < 0) { g.lineTo(x0 - 0.5, py + 0.45); } g.closePath(); g.fill();
    const mx = d > 0 ? x0 + 0.55 : x0 + w - 0.55, my = py + 0.45;
    g.fillStyle = c; g.beginPath();
    if (mark === 'circle') g.arc(mx, my, 0.3, 0, 7); else if (mark === 'square') g.rect(mx - 0.27, my - 0.27, 0.54, 0.54); else { g.moveTo(mx, my - 0.36); g.lineTo(mx + 0.3, my); g.lineTo(mx, my + 0.36); g.lineTo(mx - 0.3, my); g.closePath(); }
    g.fill();
    g.fillStyle = '#2b2f36'; for (let k = 0; k < 3; k++) g.fillRect((d > 0 ? x0 + 1.1 : x0 + 0.4) + k * 0.55, py + 0.38, 0.4, 0.12);   // (its name, too small to read)
  });
  snowEdge(g, x - 0.3, x + 0.3, y - 5.4, 0.25, n);
}
// the ski patrol's hut: red, a white cross on the front, its name over the door, a rescue sled
// stood on end by it, a radio mast
function patrol(g, x, y, n) {
  g.save(); g.translate(x, y); g.scale(1.25, 1.25);
  seat(g, 3.8, n + 3, 3);
  shed(g, 0, 0, 6.2, 3.8, [176, 42, 36], 'gable', n + 11, { battens: 10, trim: [246, 240, 226] });
  g.fillStyle = '#f6f3ea'; g.fillRect(-2.75, -3.2, 1.9, 0.62); g.fillRect(-2.11, -3.85, 0.62, 1.9);
  g.font = '700 0.5px "Jost", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PATROL', 1.15, -3.3);
  pane(g, -2.4, -1.85, 1.7, 1.05, 0.75);
  g.fillStyle = '#f6f3ea'; g.fillRect(0.45, -2.85, 1.45, 2.85); g.fillStyle = '#8f2a22'; g.fillRect(0.6, -2.7, 1.15, 2.7);
  g.strokeStyle = '#3a3d44'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(2.6, -3.6); g.lineTo(2.6, -7.6); g.moveTo(2.3, -7.0); g.lineTo(2.9, -7.0); g.moveTo(2.4, -6.4); g.lineTo(2.8, -6.4); g.stroke();
  g.fillStyle = '#d8322a'; g.beginPath(); g.arc(2.6, -7.7, 0.13, 0, 7); g.fill();
  g.restore();
}
// a floodlight on a steel pole: two lamps on a crossbar (lit at night: lightsOf, for the drawing)
function flood(g, x, y, h, n) {
  post(g, x, y, y - h, 0.3, STEEL.lit, STEEL.dark);
  g.fillStyle = '#4a4f57'; g.fillRect(x - 1.1, y - h - 0.25, 2.2, 0.25);
  for (const sd of [-1, 1]) { g.fillStyle = '#2e3238'; g.beginPath(); g.roundRect(x + sd * 0.75 - 0.42, y - h - 0.55, 0.84, 0.55, 0.12); g.fill(); g.fillStyle = '#f3e3b4'; g.fillRect(x + sd * 0.75 - 0.3, y - h - 0.12, 0.6, 0.1); }
  snowEdge(g, x - 1.05, x + 1.05, y - h - 0.25, 0.18, n);
}
// the ticket gates at the maze's mouth: two grey stands with a green light and a swing arm
function scanners(g, x, y, n) {
  for (let i = 0; i < 2; i++) {
    const sx = x + i * 2.2;
    g.fillStyle = SHADE + '.25)'; g.beginPath(); g.ellipse(sx + 0.5, y + 0.2, 0.7, 0.3, 0, 0, 7); g.fill();
    const gg = g.createLinearGradient(sx - 0.4, 0, sx + 0.4, 0); gg.addColorStop(0, '#c9ced6'); gg.addColorStop(1, '#7d848f');
    g.fillStyle = gg; g.beginPath(); g.roundRect(sx - 0.4, y - 2.2, 0.8, 2.2, 0.15); g.fill();
    g.fillStyle = '#2b2f36'; g.fillRect(sx - 0.3, y - 2.0, 0.6, 0.5);
    g.fillStyle = '#5fd07a'; g.beginPath(); g.arc(sx, y - 1.75, 0.13, 0, 7); g.fill();
    g.strokeStyle = '#e8c23a'; g.lineWidth = 0.14; g.beginPath(); g.moveTo(sx + 0.4, y - 1.2); g.lineTo(sx + 1.55, y - 1.25); g.stroke();
    snowEdge(g, sx - 0.4, sx + 0.4, y - 2.2, 0.18, n + i);
  }
}
// a timber bench, snow on its seat
function bench(g, x, y, n) {
  g.fillStyle = SHADE + '.22)'; g.beginPath(); g.ellipse(x + 0.5, y + 0.2, 2.2, 0.4, 0, 0, 7); g.fill();
  for (const sd of [-1, 1]) post(g, x + sd * 1.6, y, y - 1.0, 0.22, [120, 86, 54], [80, 56, 34]);
  g.fillStyle = '#8a5f3a'; g.fillRect(x - 2, y - 1.15, 4, 0.36); g.fillStyle = '#6e4a2c'; g.fillRect(x - 2, y - 2.1, 4, 0.3);
  snowEdge(g, x - 2, x + 2, y - 1.15, 0.22, n);
}
// what a station has besides the lift itself: which of these it has, and where (work: the side
// away from the skiing), from its look: each station its own
export function extrasOf(end, look, work) {
  const n = look.paint * 7 + look.hut * 3 + (end === 'top' ? 1 : 0), A = 3.6 * 2.8, w = work, U = look.up || -1, h = i => hash(n * 2.3 + i);
  const out = [];
  if (end === 'top') {
    if (h(1) < 0.85) out.push({ what: 'patrol', x: w * (A + 15.5), y: -5.5 });
    out.push({ what: 'map', x: w * (A + 3.4), y: 11.5 });
    out.push({ what: 'signs', x: w * (A + 10), y: 11, dir: w });
    if (h(2) < 0.7) out.push({ what: 'rack', x: w * (A + 13.5), y: 4.2 });
    out.push({ what: 'flood', x: w * (A + 1.2), y: -8.5, h: 6.5 });
  } else {
    out.push({ what: 'rack', x: w * (A + 13.5), y: 2.6, len: h(4) < 0.5 ? 6.2 : 4.4 });
    if (h(5) < 0.7) out.push({ what: 'map', x: w * (A + 17), y: 11.5 });
    // (the ticket scanners where the maze begins, at its far end)
    out.push({ what: 'scanners', x: U * A + w * 8.2 - (w < 0 ? 2.2 : 0), y: 9.4 });
    if (h(6) < 0.65) out.push({ what: 'bench', x: w * (A + 11.5), y: 6.2 });
    out.push({ what: 'flood', x: w * (A + 2), y: -6.5, h: 6.5 });
    if (h(7) < 0.5) out.push({ what: 'flood', x: -w * (A + 3), y: -7.5, h: 6 });
  }
  return out.sort((a, b) => a.y - b.y);   // (drawn far to near)
}
function paintExtras2(g, end, look, work, n, list) {
  for (const e of list) {
    if (e.what === 'patrol') patrol(g, e.x, e.y, n);
    else if (e.what === 'map') mapBoard(g, e.x, e.y, n, end);
    else if (e.what === 'signs') trailSigns(g, e.x, e.y, n, e.dir);
    else if (e.what === 'rack') rack(g, e.x, e.y, n + e.x, e.len);
    else if (e.what === 'flood') flood(g, e.x, e.y, e.h, n);
    else if (e.what === 'scanners') scanners(g, e.x, e.y, n);
    else if (e.what === 'bench') bench(g, e.x, e.y, n);
  }
}
// where a station's lights are at night, in its own units from its foot: { x, y, r, beam }
// (the floodlights' pools, the windows' glow)
export function lightsOf(end, look, work) {
  const A = 3.6 * 2.8, out = [];
  for (const e of extrasOf(end, look, work)) {
    if (e.what === 'flood') out.push({ x: e.x, y: e.y + 4, r: 13, a: 0.9 }, { x: e.x, y: e.y - e.h, r: 2, a: 1, glow: true });
    if (e.what === 'patrol') out.push({ x: e.x - 2.3, y: e.y - 1.6, r: 4.5, a: 0.6, glow: true });
  }
  out.push({ x: work * (A + 6.2) - 1.5, y: -2, r: 5, a: 0.6, glow: true });   // the operator's window
  return out;
}

// One station, painted at 1 unit = 1 (as a tower is: drawn at u * 1.3), its bullwheel at the
// origin's x, on the ground at y = 0. end: 'top' or 'bottom'. look: from liftLook (slalomhill.js).
function paintStation(g, end, look, k, work = 1) {
  const A = 3.6 * k, H = -7.2, P = PAINTS[look.paint % PAINTS.length], det = detachable(look.kind);
  const n = look.paint * 7 + look.hut * 3 + (end === 'top' ? 1 : 0), name = NAMES[(look.paint * 5 + look.hut * 3 + SEATS[look.kind]) % NAMES.length];
  const U = look.up || -1;   // the chairs go up the left cable (-1) or the right
  // the groomed apron round the station: packed snow, the cat's corduroy across it
  g.fillStyle = 'rgba(214,224,236,.55)'; g.beginPath(); g.ellipse(0, 1.2, A + 6.5, 4.2, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(170,186,206,.35)'; g.lineWidth = 0.08; g.beginPath();
  for (let y = -1.6; y < 4.6; y += 0.45) { const w = (A + 6) * Math.sqrt(Math.max(0, 1 - ((y - 1.2) / 4.2) ** 2)); g.moveTo(-w, y); g.lineTo(w, y); }
  g.stroke();
  seat(g, A + 2, n, 4);
  const extra = extrasOf(end, look, work), back = extra.filter(e => e.y < -3), front = extra.filter(e => e.y >= -3);
  paintExtras2(g, end, look, work, n, back);
  // behind the wheel: the top's counterweight frame, the bottom's motor house
  if (!det) {
    if (end === 'top') {
      // an A-frame of steel uphill of the wheel, the counterweight hanging in it on the tension rope
      for (const s of [-1, 1]) { g.save(); g.translate(s * 1.6, -2.2); g.rotate(-s * 0.12); post(g, 0, 0, -11.5, 0.55, lit(P.main, 20), dim(P.main, 0.6)); g.restore(); }
      g.fillStyle = hex(dim(P.main, 0.7)); g.fillRect(-2.6, -13.6, 5.2, 0.6);
      g.strokeStyle = '#2b2f36'; g.lineWidth = 0.14; g.beginPath(); g.moveTo(0, -13.1); g.lineTo(0, -8.2); g.moveTo(-0.3, -13.1); g.quadraticCurveTo(-0.2, -10, 0, H); g.stroke();
      const cw = g.createLinearGradient(-1.4, 0, 1.4, 0); cw.addColorStop(0, '#c9c4b8'); cw.addColorStop(1, '#8a857a');
      g.fillStyle = cw; g.fillRect(-1.4, -8.4, 2.8, 2.6);
      g.strokeStyle = 'rgba(60,56,50,.4)'; g.lineWidth = 0.07; g.strokeRect(-1.4, -8.4, 2.8, 2.6);
      snowEdge(g, -1.35, 1.35, -8.4, 0.3, n + 2);
      snowEdge(g, -2.5, 2.5, -13.6, 0.35, n + 4);
    } else {
      shed(g, 0, -1.6, 2 * A * 0.72, 4.6, P.main.map(v => Math.round(v * 0.85 + 30)), 'gable', n, { battens: 10 });
      // louvres and a steel door
      g.fillStyle = 'rgba(30,36,44,.55)'; for (let i = 0; i < 4; i++) g.fillRect(-A * 0.6, -4.9 + i * 0.42, 2.4, 0.22);
      g.fillStyle = hex(STEEL.mid); g.fillRect(A * 0.3, -4.6, 1.6, 3);
    }
  }
  // the column under the wheel (a detachable's legs are the housing's)
  if (!det) {
    const cg = g.createLinearGradient(-0.9, 0, 0.9, 0);
    cg.addColorStop(0, hex(lit(P.main, 34))); cg.addColorStop(0.4, hex(P.main)); cg.addColorStop(1, hex(dim(P.main, 0.6)));
    g.fillStyle = cg; g.beginPath(); g.moveTo(-1, 0.3); g.lineTo(-0.7, H); g.lineTo(0.7, H); g.lineTo(1, 0.3); g.closePath(); g.fill();
    g.strokeStyle = hex(dim(P.main, 0.7)); g.lineWidth = 0.22; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(s * 0.6, H + 1.4); g.lineTo(s * A * 0.5, H + 0.6); }
    g.stroke();
    g.fillStyle = '#b9b4a8'; g.fillRect(-1.6, -0.2, 3.2, 0.6);   // its concrete footing
  }
  if (det) housing(g, A, H, P, n, name);
  else bullwheel(g, A, H, P, end === 'top', n);
  // the near side: where riders unload (top) or load (bottom), under the up cable; the hut and
  // the rest stand on the work side (you ski past on the other)
  const rx = U * A, out = work === U;   // (out: the work side is the up cable's: room outside it)
  if (end === 'top') {
    // the unload ramp: a shelf of packed snow, flat where the chair sets you down, then a slope
    // away to the work side (drawn for a ramp sloping left, mirrored when it slopes right)
    const fl = out ? U : -U, r0 = 1.0, r1 = 5.4;
    g.save(); g.translate(rx, 0); g.scale(-fl, 1);
    g.fillStyle = SHADE + '.28)'; g.beginPath(); g.moveTo(-4.6, r1 + 0.4); g.lineTo(3.6, r1 + 0.4); g.lineTo(3.2, r0 + 1.6); g.closePath(); g.fill();
    const rg = g.createLinearGradient(-5, 0, 3, 0); rg.addColorStop(0, '#d5e0ec'); rg.addColorStop(1, '#bfcde0');
    g.fillStyle = rg; g.beginPath(); g.moveTo(-3.2, r0 + 0.9); g.lineTo(-5.6, r1); g.lineTo(3.4, r1); g.lineTo(3.2, r0 + 0.9); g.closePath(); g.fill();
    g.fillStyle = hex(SNOW); g.beginPath(); g.moveTo(-3.2, r0 - 0.4); g.lineTo(3.2, r0 - 0.4); g.lineTo(3.2, r0 + 0.95); g.lineTo(-3.2, r0 + 0.95); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(170,186,206,.45)'; g.lineWidth = 0.07; g.beginPath(); for (let y = r0 + 1.3; y < r1; y += 0.45) { g.moveTo(-3.2 - (y - r0) * 0.5, y); g.lineTo(3.3, y); } g.stroke();
    // bamboo at its corners, the stop gate's wand across the far end
    for (const [x, y] of [[-3.3, r0 + 0.8], [3.3, r0 + 0.8], [3.4, r1]]) bamboo(g, x, y, x + 0.15, y - 3.2, 0.3, n + x);
    post(g, 3.4, r0 - 0.2, r0 - 1.6, 0.3, STEEL.lit, STEEL.dark);
    g.strokeStyle = '#1c1917'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(3.4, r0 - 1.4); g.lineTo(6.4, r0 - 2.0); g.stroke();
    g.strokeStyle = '#e8c23a'; g.lineWidth = 0.22; g.setLineDash([0.4, 0.4]); g.beginPath(); g.moveTo(3.4, r0 - 1.4); g.lineTo(6.4, r0 - 2.0); g.stroke(); g.setLineDash([]);
    g.restore();
    // its signs: which way to ski off, and (uphill, on the line) raise the bar
    board(g, out ? rx - U * 6.5 : work * 6, r0 + 2.2, 'UNLOAD', '#e8c23a', '#1c1917', 4.6, fl);
    board(g, rx, -14.5, 'RAISE BAR', '#f6f3ea', hex(dim(P.main, 0.8)), 5.2, 0, 1.2);
  } else {
    // the loading line on the snow under the up cable, and a loading carpet on a detachable
    const lx = rx, ly = 0.8;
    if (det) {
      g.fillStyle = '#3b3f46'; g.beginPath(); g.roundRect(lx - 2.6, ly - 1.8, 5.2, 5.6, 0.3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.06; g.beginPath(); for (let y = ly - 1.5; y < ly + 3.6; y += 0.35) { g.moveTo(lx - 2.4, y); g.lineTo(lx + 2.4, y); } g.stroke();
      g.fillStyle = '#e8c23a'; g.fillRect(lx - 2.6, ly - 1.8, 0.25, 5.6); g.fillRect(lx + 2.35, ly - 1.8, 0.25, 5.6);
    }
    g.fillStyle = '#c8322a'; g.fillRect(lx - 2.8, ly - 0.15, 5.6, 0.4);
    g.fillStyle = '#e8eef5'; g.fillRect(lx - 2.8, ly - 1.1, 5.6, 0.12);   // the "wait here" line behind it
    // the maze where you wait: ropes on bamboo, switching back and forth, out on the work side
    const o = work, mz = [[lx + o * 0.6, ly + 4.2], [lx + o * 6.6, ly + 4.2], [lx + o * 6.6, ly + 6.2], [lx - o * 1.5, ly + 6.2], [lx - o * 1.5, ly + 8.2], [lx + o * 6.6, ly + 8.2]];
    g.lineCap = 'round';
    for (let i = 1; i < mz.length; i++) {
      const [ax, ay] = mz[i - 1], [bx, by] = mz[i];
      g.strokeStyle = SHADE + '.25)'; g.lineWidth = 0.14; g.beginPath(); g.moveTo(ax + 0.8, ay - 1.4); g.quadraticCurveTo((ax + bx) / 2 + 0.8, (ay + by) / 2 - 0.8, bx + 0.8, by - 1.4); g.stroke();
    }
    for (const [x, y] of mz) bamboo(g, x, y, x + 0.1, y - 2.6, 0.26, n + x * 2);
    for (let i = 1; i < mz.length; i++) {
      const [ax, ay] = mz[i - 1], [bx, by] = mz[i];
      g.strokeStyle = '#2b5ea8'; g.lineWidth = 0.16; g.beginPath(); g.moveTo(ax, ay - 2.2); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 1.5, bx, by - 2.2); g.stroke();
    }
    // a few riders waiting their turn in the maze, skis on, poles planted
    const JACKETS = [[200, 70, 52], [52, 92, 150], [236, 186, 60], [70, 130, 96], [150, 80, 160]];
    for (let i = 0; i < 4; i++) {
      if (hash(n * 3.1 + i) < 0.3) continue;
      const row = i % 2, px = lx + o * (0.6 + 1.4 + 1.6 * i + (row ? 0 : 0.4)), py = ly + 5.3 + row * 2.0;
      waiter(g, px, py, JACKETS[Math.floor(hash(n + i * 7.7) * JACKETS.length)], JACKETS[Math.floor(hash(n + i * 3.3) * JACKETS.length)]);
    }
    board(g, lx - o * 5.2, ly + 1.6, 'LOAD', '#c8322a', '#fbf6e8', 3.6, o);
    // the lift's name board, by the maze
    board(g, lx + o * 4, ly + 12.6, `${name} ${look.kind === 'double' ? '2' : look.kind === 'triple' ? '3' : look.kind === 'quad' ? '4' : '6'}`, hex(P.main), '#fbf6e8', 6.6, 0, 1.4);
  }
  // the operator's hut on the work side, its window on the line
  hut(g, work * (A + 6.2), -0.6, look.hut, n, P);
  paintExtras2(g, end, look, work, n, front);
}

// Draw station s ({ end, look }) with its wheel over the cable line's middle (x = 0), its foot
// at the origin, as a tower is drawn: u already times 1.3.
export function drawStation(g, u, k, end, look, work, dpr = 1) {
  const A = 3.6 * k, box = { x0: -A - 24, x1: A + 24, y0: -21, y1: 17 };
  const key = `station|${end}|${look.kind}|${look.paint}|${look.hut}|${look.up}|${work}|${k}`;
  const sp = sprite(key, u, dpr, f => paintStation(f, end, look, k, work), box, 0.45);
  if (!sp) { g.save(); g.scale(u, u); paintStation(g, end, look, k, work); g.restore(); return; }
  g.drawImage(sp.pic, sp.ox, sp.oy, sp.W, sp.H);
}
// where the chairs turn at a station, in hill units above its foot (the wheel stands this high)
export const wheelUp = 7.2 * 1.3;
// for the specimen sheet on the options page: the painter itself
export { paintStation };
