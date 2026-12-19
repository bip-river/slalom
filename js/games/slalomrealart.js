// How the life-like things of REAL (slalomreal.js) look (Jack, 2026-12-18: "go with your read").
// Drawn from slalomart.js; each one only when its dial is on.
import { layer, SNOW, LIFE, FLAG, BLOW } from './slalompaper.js';
import * as K from './slalomkit.js';
import { RACE } from './slalomflow.js';
export { RACE };

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// B3: a Giant Slalom or Super-G gate's side: two poles, the turning pole on the gate's edge and
// an outside pole beyond it, a panel of cloth stretched between them. Drawn from where the
// turning pole stands, as P.pole is. side: -1 the gate's left side (its outside pole further
// left), 1 its right. tilt: the turning pole's knock (poleTilt), down: knocked flat, when the
// panel tears off it and hangs from the outside pole alone.
export const PANEL = { gap: 2.3, h: 5.6, top: 0.3, bottom: 2.4 };
export function drawPanel(g, u, color, side, fade, t = 0, n = 0, tilt = null, flap = 0, limp = 0, down = false) {
  const P = PANEL, H = P.h, ox = side * P.gap * u;
  g.globalAlpha = fade;
  // snow kicked up round both feet
  for (const [x, k] of [[0, 1], [ox, 0.8]]) {
    g.fillStyle = 'rgba(110,135,165,.3)'; g.beginPath(); g.ellipse(x + 0.3 * u, 0.3 * u, 1.1 * u * k, 0.45 * u * k, 0, 0, 7); g.fill();
    g.fillStyle = SNOW; g.beginPath(); g.ellipse(x, 0.12 * u, 0.8 * u * k, 0.34 * u * k, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 3; i++) {
    const x = ox * 0.5 + (hash(n + i * 1.7) - 0.5) * 3.2 * u, y = (0.5 + hash(n + i * 2.9) * 0.9) * u, r = (0.14 + 0.14 * hash(n + i)) * u;
    g.fillStyle = 'rgba(150,170,195,.55)'; g.beginPath(); g.arc(x + r * 0.4, y + r * 0.4, r, 0, 7); g.fill();
    g.fillStyle = SNOW; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // the top of the turning pole, tipped as P.pole tips it (seen from above, a pole tipped down
  // the hill looks shorter)
  let tx = 0, ty = -1;
  if (tilt) { tx = Math.sin(tilt.ax); ty = Math.sin(tilt.ay) * Math.cos(tilt.ax) - Math.cos(tilt.ax) * Math.cos(tilt.ay); }
  const inner = f => [tx * H * u * f, ty * H * u * f], outer = f => [ox, -H * u * f];
  g.lineCap = 'round';
  for (const [a, b] of [[[0, 0], inner(1)], [[ox, 0], outer(1)]]) {
    g.strokeStyle = '#1c1917'; g.lineWidth = 0.5 * u;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 0.12 * u;
    g.beginPath(); g.moveTo(a[0] - 0.12 * u, a[1] - 1.2 * u); g.lineTo(b[0] - 0.12 * u, b[1] + 0.2 * u); g.stroke();
  }
  // the panel: its corners on the two poles, its edges billowing in the wind and after a brush
  const bl = BLOW.x, wind = (LIFE.wind ? FLAG.wind * (bl == null ? 1 : 0.45 + 0.65 * Math.min(1.6, Math.abs(bl))) : 0) * (1 - limp);
  const bil = (wind * Math.sin(t * (bl == null ? 5 : 4 + 3 * Math.min(1.6, Math.abs(bl))) + n) * 0.22 + flap * Math.sin(t * 22) * 0.7) * u;
  const ftop = 1 - P.top / H, fbot = 1 - P.bottom / H;
  let a = inner(ftop), b = outer(ftop), c = outer(fbot), d = inner(fbot);
  if (down) {
    // torn off the turning pole: it hangs from the outside pole's top corner
    a = [ox - side * 0.5 * u, b[1] + 2.2 * u]; d = [ox - side * 0.2 * u, c[1] + 2.6 * u];
  }
  const sag = limp * 0.9 * u;
  const path = () => {
    g.moveTo(a[0], a[1]);
    g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bil * 0.6 + sag * 0.4, b[0], b[1]);
    g.quadraticCurveTo(b[0] + side * bil * 0.3, (b[1] + c[1]) / 2, c[0], c[1]);
    g.quadraticCurveTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + bil + sag, d[0], d[1]);
    g.closePath();
  };
  layer(g, u, path, 'accent', color, 0.8);
  // soft folds across the cloth, and a pale band through its middle as real panels have
  g.save(); g.beginPath(); path(); g.clip();
  const x0 = Math.min(a[0], d[0], b[0]) - u, x1 = Math.max(a[0], d[0], b[0]) + u;
  const sh = Math.sin(t * 4 + n) * 0.3 * u, gr = g.createLinearGradient(x0 + sh, 0, x1 + sh, 0);
  gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(0.4, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(0,0,0,.14)'); gr.addColorStop(1, 'rgba(255,255,255,.06)');
  g.fillStyle = gr; g.fillRect(x0, Math.min(a[1], b[1]) - u, x1 - x0, 6 * u);
  const my = (a[1] + d[1]) / 2, mb = (b[1] + c[1]) / 2;
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.55 * u;
  g.beginPath(); g.moveTo(a[0], my); g.lineTo(b[0], mb); g.stroke();
  g.restore();
  g.globalAlpha = 1;
}

// A1: the hill's own steeps and easings, seen: the snow a shade bluer where it drops away and
// warmer where it eases (only as strong as the speed it gives or takes). Drawn over the ground.
export const PITCH_LOOK = { steep: 0.17, ease: 0.14, step: 2 };
export function drawPitch(g, w, h, S, top, bottom, sy, at) {
  // (in flat bands of solid colour, a few points tall, and none where the hill is even: a
  // gradient over the whole screen cost a phone's software raster several ms a frame)
  const L = PITCH_LOOK;
  for (let y = Math.floor(top / L.step) * L.step; y <= bottom; y += L.step) {
    const p = (at(y) + at(y + L.step)) / 2, al = p > 0 ? L.steep * p : -L.ease * p;
    if (al < 0.012) continue;
    const y0 = Math.max(0, Math.round(sy(y))), y1 = Math.min(h, Math.round(sy(y + L.step)));
    if (y1 <= y0) continue;
    g.fillStyle = p > 0 ? `rgba(70,100,145,${al.toFixed(3)})` : `rgba(255,236,200,${al.toFixed(3)})`;
    g.fillRect(0, y0, w, y1 - y0);
  }
}

// B1: the start of a race course: a start house over the top of the ramp, its banner, a timing
// wand at her shins that she pushes open going out (it swings back once she's gone), rope
// lines either side of the start, and a starter beside the wand. Look only: the clock is as it
// was. x: where she waits; sx, sy: hill to screen. sy(0) is where she stands.
export function drawStart(g, u, sx, sy, x, S, t, font, colors) {
  const { red, ink } = colors, X = sx(x), Y0 = sy(0);
  // the packed ramp out of the house, scraped by every racer
  g.fillStyle = 'rgba(150,170,195,.16)';
  g.beginPath(); g.moveTo(X - 5 * u, sy(-12)); g.lineTo(X + 5 * u, sy(-12)); g.lineTo(X + 6.5 * u, sy(10)); g.lineTo(X - 6.5 * u, sy(10)); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,170,195,.22)'; g.lineWidth = 0.18 * u;
  g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(X + i * 1.6 * u, sy(-11)); g.lineTo(X + i * 2.1 * u, sy(10)); } g.stroke();
  // rope lines down both sides of the start
  for (const s of [-1, 1]) K.ropeLine(g, u, [2, 8, 14, 20].map(y => [X + s * (12 + y * 0.12) * u, sy(y)]), 40 + s * 7);
  // the house: four posts, a pitched roof seen from above (the sunny slope lighter), a banner
  const H = 7, L = X - 11 * u, R = X + 11 * u, back = sy(-12), front = sy(-4);
  for (const px of [L + 0.6 * u, R - 0.6 * u]) {
    g.save(); g.translate(px, front); g.scale(u, u); K.seat(g, 1.1, px, 1); K.post(g, 0, 0.2, -H, 0.9, [110, 84, 58], [64, 46, 30]); g.restore();
  }
  const rb = back - H * u, rf = front - H * u, mid = (rb + rf) / 2;
  g.save(); g.shadowColor = 'rgba(30,50,80,.25)'; g.shadowOffsetX = 1.4 * u; g.shadowOffsetY = 2.4 * u;
  g.fillStyle = '#24364f'; g.fillRect(L - 0.8 * u, rb, R - L + 1.6 * u, rf - rb + 0.6 * u); g.restore();
  g.fillStyle = '#34507a'; g.fillRect(L - 0.8 * u, rb, R - L + 1.6 * u, mid - rb);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(L - 0.8 * u, mid - 0.25 * u, R - L + 1.6 * u, 0.5 * u);
  K.snowEdge(g, L - 0.8 * u, R + 0.8 * u, rb + 0.2 * u, 0.7 * u, 11);
  // the banner along its front edge
  const bt = rf + 0.4 * u, bb = rf + 3 * u;
  g.save(); g.shadowColor = 'rgba(30,50,80,.22)'; g.shadowOffsetX = 0.7 * u; g.shadowOffsetY = 0.9 * u;
  g.fillStyle = red; g.beginPath(); g.moveTo(L, bt); g.lineTo(R, bt);
  g.lineTo(R, bb); g.quadraticCurveTo(X, bb + 0.5 * u + Math.sin(t * 2) * 0.1 * u, L, bb); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,250,240,.9)'; g.lineWidth = 0.25 * u;
  g.beginPath(); g.moveTo(L, bt + 0.2 * u); g.lineTo(R, bt + 0.2 * u); g.stroke();
  g.fillStyle = '#fbf6e8'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  // (FLOW.look 'race': the course's own name on the banner, a size smaller at a time until it fits)
  const word = RACE.start ? RACE.start.name.toUpperCase() : 'START';
  if (RACE.start) { let px = 2.1 * u; g.font = font.replace(/[\d.]+px/, px + 'px'); while (g.measureText(word).width > R - L - 2 * u && px > 1.2 * u) { px -= 0.1 * u; g.font = font.replace(/[\d.]+px/, px + 'px'); } }
  g.fillText(word, X, (bt + bb) / 2 + 0.2 * u);
  g.font = font;
  // the board by the start house: your goal here (and what kind of run it is)
  if (RACE.start && RACE.start.lines.length) drawBoard(g, u, R + 19 * u, sy(-3), RACE.start.lines.map((t, i) => ({ text: t, size: i ? 1.9 : 2.4, color: i ? '#cfe0f2' : '#ffd54a' })), { w: 30, t });
  // the timing wand: a post on her left and a bar across at her shins, pushed open down the hill
  // as she goes out, swinging back shut behind her
  const y = S.started ? S.y : 0;
  const open = !S.started ? 0 : y < 3 ? Math.min(1, Math.max(0, (y - 0.4) / 1.4)) : Math.max(0, Math.exp(-(y - 3) / 9) * Math.cos((y - 3) / 5));
  const hx = X - 5 * u, hy = sy(2.4), ang = open * 1.25, len = 8.5 * u, lift = 1.6 * u;
  g.save(); g.translate(hx, hy); g.scale(u, u); K.seat(g, 0.9, 3, 1); K.post(g, 0, 0.2, -2.6, 0.8, [70, 96, 130], [22, 38, 58]); g.restore();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(110,135,165,.28)'; g.lineWidth = 0.35 * u;
  g.beginPath(); g.moveTo(hx + 0.6 * u, hy + 0.3 * u); g.lineTo(hx + 0.6 * u + Math.cos(ang) * len, hy + 0.3 * u + Math.sin(ang) * len); g.stroke();
  g.strokeStyle = ink; g.lineWidth = 0.32 * u;
  g.beginPath(); g.moveTo(hx, hy - lift); g.lineTo(hx + Math.cos(ang) * len, hy - lift + Math.sin(ang) * len * 0.8); g.stroke();
  g.strokeStyle = '#e8c23a'; g.lineWidth = 0.16 * u; g.setLineDash([0.6 * u, 0.6 * u]);
  g.beginPath(); g.moveTo(hx, hy - lift); g.lineTo(hx + Math.cos(ang) * len, hy - lift + Math.sin(ang) * len * 0.8); g.stroke(); g.setLineDash([]);
  // the starter, beside the wand: seen from above, a red hat, a navy jacket, shadow on the snow
  person(g, u, X - 9 * u, sy(1.2), { coat: '#24364f', hat: red, face: 1 }, t, 3);
}

// Someone standing on the snow, seen from above as the skier is: shadow, coat, arms, a hat.
// look: { coat, hat, pants, face (1: facing down the hill) }, n: a number that keeps their shape.
export function person(g, u, x, y, look, t = 0, n = 0, scale = 1) {
  const s = u * scale, sway = Math.sin(t * 1.3 + n) * 0.08 * s;
  g.fillStyle = 'rgba(110,135,165,.35)'; g.beginPath(); g.ellipse(x + 1.6 * s, y + 1.4 * s, 2.6 * s, 1.1 * s, 0.5, 0, 7); g.fill();
  // skis across the hill (how anyone stands still on a slope), or a snowboard
  if (look.skis) for (const k of [-0.55, 0.55]) { g.strokeStyle = look.skis; g.lineWidth = 0.42 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 2.4 * s, y + k * s + 0.3 * s); g.lineTo(x + 2.4 * s, y + k * s + 0.3 * s); g.stroke(); }
  if (look.board) { g.fillStyle = look.board; g.beginPath(); g.roundRect(x - 2.6 * s, y - 0.3 * s, 5.2 * s, 1.15 * s, 0.55 * s); g.fill(); }
  // boots and legs
  g.fillStyle = look.pants || '#2b2d33';
  g.beginPath(); g.ellipse(x - 0.7 * s, y + 0.2 * s, 0.55 * s, 0.8 * s, 0, 0, 7); g.ellipse(x + 0.7 * s, y + 0.2 * s, 0.55 * s, 0.8 * s, 0, 0, 7); g.fill();
  // coat: shoulders and body, lit on the left
  const coat = () => { g.beginPath(); g.ellipse(x + sway, y - 1.6 * s, 1.75 * s, 1.35 * s, 0, 0, 7); };
  layer(g, s, coat, 'accent', look.coat, 0.6);
  g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(x - 0.6 * s + sway, y - 2 * s, 0.8 * s, 0.6 * s, 0, 0, 7); g.fill();
  // arms by their sides, or raised (arms 0..1: cheering)
  const ar = look.arms || 0;
  g.fillStyle = look.coat; g.beginPath();
  for (const k of [-1, 1]) g.ellipse(x + k * (1.75 + 0.2 * ar) * s + sway, y - (1.2 + 2.2 * ar) * s, 0.45 * s, (0.95 + 0.5 * ar) * s, k * (-0.15 + 0.35 * ar), 0, 7);
  g.fill();
  if (ar > 0.3) { g.fillStyle = '#1c1917'; for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 2.05 * s + sway, y - (3.6 + 1.2 * ar) * s, 0.35 * s, 0, 7); g.fill(); } }
  // head: face (a touch of skin) toward the hill below, then the hat
  g.fillStyle = '#e2b892'; g.beginPath(); g.arc(x + sway, y - 2.75 * s + (look.face ? 0.25 * s : -0.25 * s), 0.72 * s, 0, 7); g.fill();
  g.fillStyle = look.hat; g.beginPath(); g.arc(x + sway, y - 2.85 * s + (look.face ? -0.12 * s : 0.12 * s), 0.7 * s, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x - 0.2 * s + sway, y - 3.05 * s, 0.25 * s, 0, 7); g.fill();
}

// B2: a race course's finish area: blue padded fences funnelling to the line, and people behind
// them with a few flags on sticks, waving as she comes and cheering when she crosses. level: 0 a
// few people, 1 a crowd (Jack's pick), 2 packed. fy: the finish line's hill y.
const COATS = ['#a52a21', '#2f5d46', '#c98a1b', '#213a5c', '#5e3557', '#3b6ea5', '#d9822b', '#2b2d33', '#8a3d62', '#4f7a3a'];
const HATS = ['#c8322a', '#f3f1ea', '#1c1917', '#e8c23a', '#2d5f86', '#c9a55b'];
export function drawCrowd(g, u, sx, sy, fy, S, t, level = 1) {
  const n = level > 1 ? 52 : level > 0 ? 30 : 6;
  const near = S.ended ? 1 : Math.max(0, Math.min(1, 1 - (fy - S.y - 10) / 50));   // how excited: she's coming
  // the fences: from 34 units above the line to 10 below, closing in toward the posts
  for (const s of [-1, 1]) {
    const at = y => [sx(50 + s * (41.5 - 2 * Math.min(1, Math.max(0, (y - fy + 34) / 34)))), sy(y)];
    const ys = []; for (let y = fy - 34; y <= fy + 10; y += 4) ys.push(y);
    const pts = ys.map(at), H = 1.7 * u;
    g.fillStyle = 'rgba(110,135,165,.28)';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 0.9 * u, y + 0.5 * u) : g.moveTo(x + 0.9 * u, y + 0.5 * u))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + 2.2 * u, pts[i][1] + 0.5 * u); g.closePath(); g.fill();
    const T = 0.9 * u * s;   // the pad's thickness, outward
    g.fillStyle = '#2d5f86';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1] - H); g.closePath(); g.fill();
    g.fillStyle = '#3d76a6';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - H) : g.moveTo(x, y - H))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + T, pts[i][1] - H + 0.2 * u); g.closePath(); g.fill();
    g.fillStyle = '#24507a';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x - T * 0.0 + T, y + 0.2 * u) : g.moveTo(x + T, y + 0.2 * u))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + T, pts[i][1] - H + 0.2 * u); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.22 * u;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - H) : g.moveTo(x, y - H))); g.stroke();
    g.strokeStyle = 'rgba(20,35,55,.5)'; g.lineWidth = 0.18 * u;
    g.beginPath(); for (const [x, y] of pts) { g.moveTo(x, y); g.lineTo(x, y - H); } g.stroke();
  }
  // the people, outside the fences, most toward the line
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, h1 = hash(i * 3.1 + 1), h2 = hash(i * 7.7 + 2), h3 = hash(i * 1.3 + 5);
    const y = fy - 30 + 40 * Math.sqrt(h1), edge = 41.5 - 2 * Math.min(1, Math.max(0, (y - fy + 34) / 34));
    const x = 50 + s * (edge + 2.2 + h2 * 4.5);
    const cheer = near * (0.5 + 0.5 * Math.sin(t * (5 + 3 * h3) + i)) * (h3 > 0.25 ? 1 : 0.3);
    person(g, u, sx(x), sy(y) - cheer * 0.35 * u, { coat: COATS[Math.floor(h2 * COATS.length)], hat: HATS[Math.floor(h3 * HATS.length)], face: 1, arms: cheer }, t, i, 0.82);
    // a few flags on sticks, waving more as she comes
    if (i % 7 === 3) {
      const fx = sx(x) + 1.2 * u, fy0 = sy(y) - 2 * u, wv = Math.sin(t * (3 + 4 * near) + i) * (0.3 + 0.7 * near);
      g.strokeStyle = '#4a3a28'; g.lineWidth = 0.18 * u; g.beginPath(); g.moveTo(fx, fy0); g.lineTo(fx + wv * 0.6 * u, fy0 - 4.5 * u); g.stroke();
      layer(g, u, () => { g.moveTo(fx + wv * 0.6 * u, fy0 - 4.5 * u); g.lineTo(fx + wv * 0.6 * u + 2.6 * u, fy0 - 4.1 * u + wv * 0.3 * u); g.lineTo(fx + wv * 0.5 * u + 2.4 * u, fy0 - 3 * u + wv * 0.3 * u); g.lineTo(fx + wv * 0.55 * u, fy0 - 3.2 * u); g.closePath(); }, 'accent', HATS[(i >> 1) % HATS.length] === '#f3f1ea' ? '#c8322a' : HATS[(i >> 1) % HATS.length], 0.6);
    }
  }
}

// C1: the Open hill's other skiers and riders, now and then, off to the side and never near her
// line: a ski school line behind its instructor, a snowboarder sitting to buckle in, two skiers
// stopped to look at the view. Kept per gate (a group is where it is for the run).
const PEOPLE_KINDS = ['school', 'boarder', 'pair'];
const groups = new WeakMap();   // gate -> group or null
export function peopleNear(S, gates, i, chance, clear) {
  const q = gates[i], next = gates[i + 1];
  if (!q || !next) return null;
  if (groups.has(q)) return groups.get(q);
  let G = null;
  const h = hash((q.n || i) * 5.31 + (S.seed | 0) * 0.17);
  if (h < chance(q)) {
    const kind = PEOPLE_KINDS[Math.floor(hash((q.n || i) * 2.7 + 3) * 3)];
    const y = q.y + (next.y - q.y) * (0.35 + 0.3 * hash((q.n || i) * 1.9));
    // the side away from her line between these two gates
    const mid = (q.x + next.x) / 2, side = mid < 50 ? 1 : -1;
    const x = 50 + side * (39 + 5 * hash((q.n || i) * 4.1));
    const span = kind === 'school' ? [-2, 13] : [-2, 3];
    const lineX = yy => q.x + (next.x - q.x) * Math.max(0, Math.min(1, (yy - q.y) / ((next.y - q.y) || 1)));
    const ok = [span[0], 0, span[1]].every(dy => Math.abs(lineX(y + dy) - x) > 18) && clear(x, y + span[0] - 3, y + span[1] + 3);
    if (ok) G = { kind, x, y, side, n: q.n || i };
  }
  groups.set(q, G);
  return G;
}
const SKIS = ['#1c1917', '#c8322a', '#2d5f86', '#e8c23a'];
export function drawGroup(g, u, sx, sy, G, t) {
  const c = k => COATS[Math.floor(hash(G.n * 3.3 + k * 1.7) * COATS.length)], hat = k => HATS[Math.floor(hash(G.n * 2.1 + k * 2.9) * HATS.length)];
  if (G.kind === 'school') {
    // the instructor in red at the front (lowest), six small ones in a wavy line up the hill behind
    person(g, u, sx(G.x), sy(G.y + 12), { coat: '#b3302a', hat: '#f3f1ea', skis: '#1c1917', face: 1 }, t, G.n, 0.85);
    for (let k = 0; k < 6; k++) person(g, u, sx(G.x + Math.sin(k * 1.1 + G.n) * 1.6), sy(G.y + 10 - k * 2.1), { coat: c(k), hat: hat(k), skis: SKIS[k % 4], face: 1, arms: k === 2 ? 0.5 + 0.5 * Math.sin(t * 3) : 0 }, t, G.n + k, 0.55);
  } else if (G.kind === 'boarder') {
    person(g, u, sx(G.x), sy(G.y), { coat: c(0), hat: hat(0), board: SKIS[G.n % 4], face: 1 }, t, G.n, 0.8);
  } else {
    // two skiers stopped side by side, looking out across the valley (away from the trail)
    person(g, u, sx(G.x - 1.6 * G.side), sy(G.y), { coat: c(0), hat: hat(0), skis: SKIS[G.n % 4], face: 1 }, t, G.n, 0.8);
    person(g, u, sx(G.x + 1.6 * G.side), sy(G.y + 0.6), { coat: c(1), hat: hat(1), skis: SKIS[(G.n + 1) % 4], face: 1, arms: 0.35 + 0.1 * Math.sin(t) }, t, G.n + 1, 0.8);
  }
}

// D2: cloud shadows drifting over a sunny slope: soft blue-grey shapes two or three gates long,
// anchored to the hill, sliding across it with the wind in about eight seconds. Drawn over the
// snow and what lies flat on it, under everything standing (so nothing you could hit is dimmed).
// every: 1 now and then (about one band in three), 0.5 rare.
export const CLOUDS = { band: 220, share: 0.45, speed: 16, shade: 0.2, gap: 70 };
export function drawClouds(g, w, h, u, S, top, bottom, sx, sy, t, every, wx) {
  const C = CLOUDS, dir = wx < 0 ? -1 : 1, seed = ((S.seed | 0) % 89) + (S.course || 0) * 1.9;
  for (let j = Math.floor((top - 120) / C.band); j <= Math.floor((bottom + 120) / C.band); j++) {
    if (hash(j * 3.7 + seed) > C.share * every) continue;
    const yc = j * C.band + C.band * (0.25 + 0.5 * hash(j * 1.3 + seed)), ry = 30 + 18 * hash(j * 2.9 + seed), rx = 38 + 22 * hash(j * 5.1 + seed);
    if (yc + ry * 1.4 < top || yc - ry * 1.4 > bottom) continue;
    // across and back off the slope, round and round: in view about a third of the time
    const lap = 100 + rx * 2 + C.gap, pos = ((t * C.speed * (0.8 + 0.4 * hash(j + seed)) + hash(j * 7.3 + seed) * lap) % lap) - rx;
    const xc = dir > 0 ? pos - 90 : 100 - pos + 90;
    if (xc + rx * 1.3 < 0 || xc - rx * 1.3 > 100) continue;
    for (let i = 0; i < 4; i++) {
      const lx = xc + (hash(j * 9.1 + i) - 0.5) * rx, ly = yc + (hash(j * 4.3 + i * 2) - 0.5) * ry, r = (0.55 + 0.35 * hash(j + i * 3.3)) * Math.max(rx, ry);
      const gr = g.createRadialGradient(sx(lx), sy(ly), 0, sx(lx), sy(ly), r * u);
      gr.addColorStop(0, `rgba(70,92,125,${C.shade * 0.6})`); gr.addColorStop(0.6, `rgba(70,92,125,${C.shade * 0.5})`); gr.addColorStop(1, 'rgba(70,92,125,0)');
      g.fillStyle = gr; g.fillRect(sx(lx) - r * u, sy(ly) - r * u, 2 * r * u, 2 * r * u);
    }
  }
}

// FLOW.look 'race' (slalomflow.js): a board on two posts, standing on the snow, dark with bright
// words, like a race's timing board. x, y: screen point of its foot, centered; lines: [{ text,
// size (in hill units), color }]; o: { w (hill units), medal (1-4 or 5 the fastest line), pop
// (0 to 1: how far the medal has popped in) }.
const MEDAL_FILL = { 1: ['#e7b48a', '#a8683a'], 2: ['#f3f5f7', '#9aa3ab'], 3: ['#ffe28a', '#c99a1e'], 4: ['#e9f6ff', '#7fb5d8'], 5: ['#ffb4a8', '#c8322a'] };
// The finish timer board, refined (Jack, 2026-12-19: "Scoreboard needs more refinement and polish
// and better looks"): a slim race-timing panel that hugs its words. lines: [{ text, kind: 'label' |
// 'time', color }]: a small spaced capitals line, and the time, its hundredths a step smaller.
export function drawTimer(g, u, x, y, lines, o = {}) {
  const pad = 2.4 * u, medal = o.medal ? 7.2 * u : 0, mg = medal ? 2.2 * u : 0, gap = 1.1 * u;
  const LS = 'letterSpacing' in g;
  const sizeOf = l => (l.kind === 'time' ? 7.4 * u : 2.2 * u);
  const set = (l, px) => { g.font = `${l.kind === 'time' ? 500 : 600} ${px}px Jost, system-ui, sans-serif`; if (LS) g.letterSpacing = l.kind === 'time' ? '0px' : `${(0.32 * u).toFixed(2)}px`; };
  const parts = l => { const i = l.text.lastIndexOf('.'); return l.kind === 'time' && i > 0 ? [l.text.slice(0, i), l.text.slice(i)] : [l.text, '']; };
  const widthOf = (l, px) => { const [a, b] = parts(l); set(l, px); let w = g.measureText(a).width; if (b) { set(l, px * 0.62); w += g.measureText(b).width; } return w; };
  const maxW = (o.max || 72) * u, room = maxW - 2 * pad - medal - mg;
  const sizes = lines.map(l => { let px = sizeOf(l); while (widthOf(l, px) > room && px > 1.2 * u) px -= 0.1 * u; return px; });
  const cw = Math.max(...lines.map((l, i) => widthOf(l, sizes[i])));
  const W = Math.min(maxW, Math.max((o.min || 30) * u, cw + 2 * pad + medal + mg));
  const hs = lines.map((l, i) => (l.kind === 'time' ? sizes[i] * 0.86 : sizes[i]));
  const H = Math.max(2 * pad + hs.reduce((a, b) => a + b, 0) + gap * (lines.length - 1), medal + 2 * pad);
  const L = x - W / 2, T = y - 3.4 * u - H;
  // two slim legs, set in the snow
  for (const px of [L + 4 * u, L + W - 4 * u]) {
    g.save(); g.translate(px, y); g.scale(u, u); K.seat(g, 1, px, 1); K.post(g, 0, 0.2, -3.6, 0.5, [64, 80, 102], [20, 32, 48]); g.restore();
  }
  const r = 2 * u;
  const path = () => { g.beginPath(); if (g.roundRect) g.roundRect(L, T, W, H, r); else g.rect(L, T, W, H); };
  g.save(); g.shadowColor = 'rgba(16,32,56,.30)'; g.shadowOffsetX = 0.8 * u; g.shadowOffsetY = 1.6 * u; g.shadowBlur = 2.2 * u;
  const gr = g.createLinearGradient(0, T, 0, T + H); gr.addColorStop(0, '#22385a'); gr.addColorStop(1, '#101c2d');
  g.fillStyle = gr; path(); g.fill(); g.restore();
  // a hairline of light round the edge, brighter along the top
  g.save(); path(); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.4 * u; path(); g.stroke();
  const sh = g.createLinearGradient(0, T, 0, T + H * 0.5); sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(L, T, W, H * 0.5);
  g.restore();
  K.snowEdge(g, L + r * 0.6, L + W - r * 0.6, T, 0.35 * u, Math.round(x));
  let cx = x;
  if (medal) {
    const p = o.pop == null ? 1 : o.pop, mx = L + pad + medal / 2, my = T + H / 2;
    const k = p < 1 ? 1 + 0.6 * Math.sin(Math.PI * p) * (1 - p) : 1, rr = medal / 2 * Math.min(1, p * 1.6) * k;
    if (rr > 0.2) {
      const [a, b] = MEDAL_FILL[o.medal] || MEDAL_FILL[1], mg2 = g.createRadialGradient(mx - rr * 0.3, my - rr * 0.35, rr * 0.1, mx, my, rr);
      mg2.addColorStop(0, a); mg2.addColorStop(1, b);
      g.fillStyle = mg2; g.beginPath(); g.arc(mx, my, rr, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.22 * u; g.beginPath(); g.arc(mx, my, rr * 0.78, 0, 7); g.stroke();
    }
    cx = L + pad + medal + mg + (W - 2 * pad - medal - mg) / 2;
  }
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  let ty = T + (H - (hs.reduce((a, b) => a + b, 0) + gap * (lines.length - 1))) / 2;
  lines.forEach((l, i) => {
    const px = sizes[i], [a, b] = parts(l), w = widthOf(l, px);
    let lx = cx - w / 2;
    const base = ty + (l.kind === 'time' ? hs[i] : px * 0.82);
    set(l, px); g.fillStyle = l.color || (l.kind === 'time' ? '#ffffff' : '#f2c14e');
    g.fillText(a, lx, base); lx += g.measureText(a).width;
    if (b) { set(l, px * 0.62); g.fillStyle = 'rgba(207,224,242,.85)'; g.fillText(b, lx, base); }
    ty += hs[i] + gap;
  });
  if (LS) g.letterSpacing = '0px';
  g.textAlign = 'center'; g.textBaseline = 'top';
  return { x: L, y: T, w: W, h: H };
}
export function drawBoard(g, u, x, y, lines, o = {}) {
  const wood = o.wood;
  const pad = 1.6 * u, gap = 0.7 * u;
  const hs = lines.map(l => l.size * u);
  const medal = o.medal ? 9 * u : 0;
  const H = pad * 2 + hs.reduce((a, b) => a + b, 0) + gap * (lines.length - 1);
  const W = (o.w || 34) * u, L = x - W / 2, T = y - 3.2 * u - Math.max(H, medal + 2 * pad);
  const bh = Math.max(H, medal + 2 * pad);
  // two legs, set in the snow
  for (const px of [L + 3 * u, L + W - 3 * u]) {
    g.save(); g.translate(px, y); g.scale(u, u); K.seat(g, 1, px, 1); K.post(g, 0, 0.2, -3.4, 0.7, wood ? [130, 96, 62] : [70, 96, 130], wood ? [70, 50, 32] : [22, 38, 58]); g.restore();
  }
  g.save(); g.shadowColor = 'rgba(20,40,70,.32)'; g.shadowOffsetX = 1.1 * u; g.shadowOffsetY = 1.8 * u; g.shadowBlur = 1.2 * u;
  g.fillStyle = wood ? '#6b4a2e' : '#16263a'; if (g.roundRect) { g.beginPath(); g.roundRect(L, T, W, bh, 0.9 * u); g.fill(); } else g.fillRect(L, T, W, bh); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 0.25 * u; g.strokeRect(L + 0.5 * u, T + 0.5 * u, W - u, bh - u);
  K.snowEdge(g, L, L + W, T, 0.5 * u, Math.round(x));
  let cx = x;
  if (medal) {
    const p = o.pop == null ? 1 : o.pop, mx = L + pad + medal / 2, my = T + bh / 2;
    const k = p < 1 ? 1 + 0.6 * Math.sin(Math.PI * p) * (1 - p) : 1, r = medal / 2 * Math.min(1, p * 1.6) * k;
    if (r > 0.2) {
      const [a, b] = MEDAL_FILL[o.medal] || MEDAL_FILL[1], gr = g.createRadialGradient(mx - r * 0.3, my - r * 0.35, r * 0.1, mx, my, r);
      gr.addColorStop(0, a); gr.addColorStop(1, b);
      g.fillStyle = gr; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.25 * u; g.stroke();
    }
    cx = x + (pad + medal) / 2;
  }
  g.textAlign = 'center'; g.textBaseline = 'top';
  let ty = T + (bh - H) / 2 + pad;
  const room = W - 2 * pad - (medal ? medal + pad : 0);
  lines.forEach((l, i) => {
    let px = hs[i];
    g.font = `${l.weight || 700} ${px}px Jost, system-ui, sans-serif`;
    while (g.measureText(l.text).width > room && px > 0.9 * u) { px -= 0.1 * u; g.font = `${l.weight || 700} ${px}px Jost, system-ui, sans-serif`; }
    g.fillStyle = l.color || '#fff';
    g.fillText(l.text, cx, ty + (hs[i] - px) / 2);
    ty += hs[i] + gap;
  });
  if (wood) { g.strokeStyle = 'rgba(40,24,12,.35)'; g.lineWidth = 0.15 * u; g.beginPath(); for (let k = 1; k < 4; k++) { const yy = T + bh * k / 4; g.moveTo(L + 0.6 * u, yy); g.lineTo(L + W - 0.6 * u, yy); } g.stroke(); }
  return { x: L, y: T, w: W, h: bh };
}
