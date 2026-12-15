// The Open hill's visitors, painted (slalomvisits.js moves them): ptarmigan, a fox, a moose or a
// few elk, the groomer and its corduroy, a sluff, a warming hut, a powder stash, and tree wells.
// Seen from above and behind, as the skier and the grizzly are: the sun from the upper left,
// shadows down and to the right. In hill units (u px each).

import { herdOf, sluffOf, VISITS, DEER, HUT_SIZE, YARD } from './slalomvisits.js';

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SHADOW = 'rgba(110,135,165,';
// the groomer is drawn this much bigger than its plan (a real one is wider than a gate); its
// rules in slalomvisits.js use the same size
import { CAT_SIZE } from './slalomvisits.js';

// ---------- on the snow (under everything standing) ----------

// The ground a visitor leaves or lies on: corduroy, a sluff, a stash's powder, a hut's yard,
// hidden ptarmigan. sx, sy: hill to screen.
export function drawGround(g, u, S, it, sx, sy, top, bottom, calm) {
  if (it.kind === 'cat') corduroy(g, u, it, sx, sy, top, bottom);
  else if (it.kind === 'sluff') sluff(g, u, S, it, sx, sy, calm);
  else if (it.kind === 'stash') powder(g, u, S, it, sx, sy, top, bottom, calm);
  else if (it.kind === 'hut') yard(g, u, it, sx, sy);
  else if (it.kind === 'birds' && it.state === 'hid') hidden(g, u, it, sx, sy, S.time);
}
// fresh corduroy behind the groomer: a stripe of fine ridges across it, a little berm each side
function corduroy(g, u, it, sx, sy, top, bottom) {
  const y0 = Math.max(top - 2, it.top), y1 = Math.min(bottom + 2, it.y - 4.5 * CAT_SIZE);
  if (y1 <= y0) return;
  const x = sx(it.x), w = 8 * CAT_SIZE * u;
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  gr.addColorStop(0, 'rgba(200,214,232,.9)'); gr.addColorStop(0.15, 'rgba(244,247,252,.95)'); gr.addColorStop(0.85, 'rgba(236,241,249,.95)'); gr.addColorStop(1, 'rgba(190,205,226,.9)');
  g.fillStyle = gr; g.fillRect(x - w / 2, sy(y0), w, sy(y1) - sy(y0));
  // the ridges: the tiller's comb, fine lines straight across, every half unit
  g.strokeStyle = 'rgba(150,170,198,.45)'; g.lineWidth = Math.max(0.6, 0.12 * u);
  g.beginPath();
  for (let y = Math.ceil(y0 * 2) / 2; y < y1; y += 0.5) { g.moveTo(x - w / 2 + 0.4 * u, sy(y)); g.lineTo(x + w / 2 - 0.4 * u, sy(y)); }
  g.stroke();
  // the berms the blade leaves along each edge
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const sd of [-1, 1]) g.fillRect(x + sd * (w / 2 + 0.15 * u) - 0.35 * u, sy(y0), 0.7 * u, sy(y1) - sy(y0));
  g.fillStyle = SHADOW + '.25)';
  g.fillRect(x + w / 2 + 0.5 * u, sy(y0), 0.45 * u, sy(y1) - sy(y0));
}
// a sluff pouring across: a soft river of loose snow tumbling down from the side, a cloud of
// powder rolling at its front and spray thrown ahead; then lumpy debris where it settled, its
// edges softening as it fades
function sluff(g, u, S, it, sx, sy, calm) {
  const st = sluffOf(S, it);
  if (!st) return;
  const F = VISITS.sluff, L = st.f, t = st.t, settled = !st.flowing;
  const fade = settled ? clamp(1 - (t - st.end) / 30, 0.3, 1) : 1, done = settled ? clamp((t - st.end + 0.5) / 0.8, 0, 1) : 0;
  const ang = Math.atan2(it.dy, it.dx);
  g.save(); g.translate(sx(it.ox), sy(it.oy)); g.rotate(ang);
  const blob = (x, y, r, inner, outer) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, inner); gr.addColorStop(0.55, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // its shadow side and its bed: soft-edged, a little wider where it's spread
  const step = 1.3, n = Math.ceil(L / step);
  for (let i = 0; i <= n; i++) {
    const sA = Math.min(L, i * step), wob = (hash(it.seed + i * 0.7) - 0.5) * 1.6 * u, r = (3.3 + 1.1 * hash(it.seed * 2 + i) + (settled ? 0.6 : 0)) * u;
    blob(sA * u + 0.5 * u, wob + 0.7 * u, r, `rgba(128,150,184,${0.22 * fade})`, 'rgba(128,150,184,0)');
  }
  for (let i = 0; i <= n; i++) {
    const sA = Math.min(L, i * step), wob = (hash(it.seed + i * 0.7) - 0.5) * 1.6 * u, r = (3.1 + 1.0 * hash(it.seed * 2 + i) + (settled ? 0.5 : 0)) * u;
    blob(sA * u, wob, r, `rgba(234,239,247,${0.85 * fade})`, 'rgba(234,239,247,0)');
  }
  if (!settled) {
    // tumbling clods, carried along it (faster in the middle)
    for (let i = 0; i < L / 1.1; i++) {
      const lane = (hash(it.seed * 3 + i) - 0.5) * 2, sp = F.flow * (0.55 + 0.35 * (1 - Math.abs(lane)));
      const sA = (hash(it.seed + i * 1.9) * L + t * sp) % Math.max(1, L), off = lane * 2.6 * u + Math.sin(t * 6 + i) * 0.3 * u, r = (0.35 + 0.45 * hash(i * 1.3 + it.seed)) * u;
      g.fillStyle = 'rgba(150,168,196,.45)'; g.beginPath(); g.arc(sA * u + 0.25 * u, off + 0.3 * u, r, 0, 7); g.fill();
      g.fillStyle = '#fbfcfe'; g.beginPath(); g.arc(sA * u, off, r, 0, 7); g.fill();
    }
    // streaks of powder along the flow
    if (!calm) {
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = Math.max(0.7, 0.18 * u); g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < 9; i++) { const sA = (hash(it.seed + i * 4.1) * L + t * F.flow * 0.9) % Math.max(1, L), off = (hash(i + it.seed * 5) - 0.5) * 5 * u; g.moveTo(sA * u, off); g.lineTo(Math.max(0, sA - 2.5) * u, off); }
      g.stroke();
    }
  } else {
    // the debris it left: clumps, each a few rounded lumps lit from the upper left
    for (let i = 0; i < L / 1.5; i++) {
      const sA = i * 1.5 + hash(it.seed + i) * 1.2, off = (hash(it.seed * 3 + i) - 0.5) * 5.2 * u;
      if (sA > L) continue;
      for (let k = 0; k < 3; k++) {
        const x = sA * u + (hash(i * 7 + k) - 0.5) * 0.9 * u, y = off + (hash(i * 5 + k * 3) - 0.5) * 0.9 * u, r = (0.3 + 0.35 * hash(i + k * 11 + it.seed)) * u * (0.6 + 0.4 * done);
        g.fillStyle = `rgba(140,160,190,${0.4 * fade})`; g.beginPath(); g.arc(x + 0.22 * u, y + 0.25 * u, r, 0, 7); g.fill();
        g.fillStyle = `rgba(253,254,255,${fade})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
    }
  }
  // its front: a cloud of powder rolling, and spray thrown on ahead (and a last puff as it stops)
  const puff = settled ? clamp(1 - (t - st.end) / 1.2, 0, 1) : 1;
  if (puff > 0 && !calm) {
    for (let i = 0; i < 8; i++) {
      const a = hash(it.seed + i * 2.1) * Math.PI * 1.4 - Math.PI * 0.7, rr = (1.6 + 1.8 * hash(i + it.seed)) * u * (1 + 0.18 * Math.sin(t * 7 + i)) * (settled ? 1 + (1 - puff) : 1);
      blob(L * u + Math.cos(a) * 1.4 * u, Math.sin(a) * 2.8 * u, rr, `rgba(255,255,255,${0.75 * puff})`, 'rgba(255,255,255,0)');
    }
    g.fillStyle = `rgba(255,255,255,${0.9 * puff})`;
    for (let i = 0; i < 12; i++) { const e = (t * 2.5 + hash(i + it.seed)) % 1, a = (hash(i * 3 + it.seed) - 0.5) * 1.6; g.beginPath(); g.arc((L + 1.5 + e * 4) * u * Math.cos(a * 0.3), Math.sin(a) * (2 + e * 3) * u, 0.2 * u * (1 - e), 0, 7); g.fill(); }
  }
  g.restore();
}
// an untracked powder field: brighter, softer white with no edge to it, soft blue hollows where
// it lies in pillows, the wind's small ripples, glints of light
function powder(g, u, S, it, sx, sy, top, bottom, calm) {
  const y0 = Math.max(top - 4, it.y0 - 6), y1 = Math.min(bottom + 4, it.y1 + 6);
  if (y1 <= y0) return;
  // the run's side of it fades out at the tree line, its top and bottom fade too: drawn in slices
  const xa = it.side < 0 ? -10 : it.edge - 1, xb = it.side < 0 ? it.edge + 1 : 110, inner = it.side < 0 ? xb : xa;
  for (let y = Math.floor(y0 / 2) * 2; y < y1; y += 2) {
    const f = clamp((y - it.y0 + 6) / 12, 0, 1) * clamp((it.y1 + 6 - y) / 12, 0, 1);
    if (f <= 0) continue;
    const gr = g.createLinearGradient(sx(inner), 0, sx(inner - it.side * 0 + (it.side < 0 ? -5 : 5)), 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${0.6 * f})`);
    g.fillStyle = gr; g.fillRect(sx(xa), sy(y), sx(xb) - sx(xa), 2 * u + 0.5);
  }
  // pillows and hollows
  for (let y = Math.floor(it.y0 / 8) * 8; y < it.y1; y += 8) {
    if (y < y0 - 8 || y > y1 + 8) continue;
    for (let k = 0; k < 3; k++) {
      const px = it.x + (hash(y + k * 7) - 0.5) * 1.8 * it.rx, py = y + hash(y * 1.7 + k) * 8, r = (2.2 + 2.5 * hash(y + k)) * u;
      if (py < it.y0 + 3 || py > it.y1 - 3) continue;
      const cx = sx(px) + r * 0.35, cy = sy(py) + r * 0.3;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r * 1.3);
      gr.addColorStop(0, 'rgba(150,178,214,.24)'); gr.addColorStop(1, 'rgba(150,178,214,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r * 1.3, r * 0.8, 0, 0, 7); g.fill();
      // its lit crest, up and to the left
      const hg = g.createRadialGradient(cx - r * 0.5, cy - r * 0.4, 0, cx - r * 0.5, cy - r * 0.4, r * 0.8);
      hg.addColorStop(0, 'rgba(255,255,255,.7)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(cx - r * 0.5, cy - r * 0.4, r * 0.8, 0, 7); g.fill();
    }
    // a few small wind ripples, short soft arcs
    g.strokeStyle = 'rgba(170,192,222,.28)'; g.lineWidth = Math.max(0.6, 0.1 * u); g.lineCap = 'round';
    g.beginPath();
    for (let k = 0; k < 2; k++) { const rx = it.x + (hash(y * 3 + k) - 0.5) * 1.5 * it.rx, ry = y + 2 + k * 4, L = (2 + 2 * hash(y + k * 5)) * u; if (ry < it.y0 + 4 || ry > it.y1 - 4) continue; g.moveTo(sx(rx) - L, sy(ry)); g.quadraticCurveTo(sx(rx), sy(ry) - 0.6 * u, sx(rx) + L, sy(ry)); }
    g.stroke();
  }
  // glints
  if (!calm) for (let i = 0; i < 16; i++) {
    const gx = it.x + (hash(it.seed + i) - 0.5) * 2 * it.rx, gy = it.y0 + 4 + hash(it.seed * 2 + i) * (it.y1 - it.y0 - 8), tw = 0.5 + 0.5 * Math.sin(S.time * 3 + i * 1.7);
    if (gy < y0 || gy > y1 || tw < 0.6) continue;
    g.fillStyle = `rgba(255,255,255,${tw})`; g.beginPath(); g.arc(sx(gx), sy(gy), 0.22 * u, 0, 7); g.fill();
  }
}
// the warming hut's yard: packed snow, soft at its edge, boot prints, ski tracks in from the run,
// and a ring of little lanterns on posts round it, so you can see it's a place to go
function yard(g, u, it, sx, sy) {
  const x = sx(it.x), y = sy(it.y), RX = (YARD.rx + 1.5) * u, RY = (YARD.ry + 1.5) * u;
  g.save(); g.translate(x, y); g.scale(1, RY / RX);
  const pk = g.createRadialGradient(0, 0, RX * 0.3, 0, 0, RX);
  pk.addColorStop(0, 'rgba(206,216,232,.55)'); pk.addColorStop(0.75, 'rgba(214,224,238,.4)'); pk.addColorStop(1, 'rgba(214,224,238,0)');
  g.fillStyle = pk; g.beginPath(); g.arc(0, 0, RX, 0, 7); g.fill();
  g.restore();
  // tracks in from the run, curving to the door
  g.strokeStyle = 'rgba(150,170,198,.55)'; g.lineWidth = Math.max(0.6, 0.12 * u);
  g.beginPath();
  for (let k = 0; k < 3; k++) { g.moveTo(x - it.side * 18 * u, y - 14 * u + k * 3 * u); g.quadraticCurveTo(x - it.side * 6 * u, y - 5 * u + k * 2 * u, x + it.side * (k - 1) * 1.6 * u, y + (k - 1) * 2 * u); }
  g.stroke();
  // boot prints round the door
  g.fillStyle = 'rgba(140,160,188,.45)';
  for (let i = 0; i < 22; i++) { const a = hash(it.seed + i) * 6.283, r = Math.sqrt(hash(it.seed * 2 + i)) * YARD.rx * 0.9; g.beginPath(); g.ellipse(x + Math.cos(a) * r * u, y + Math.sin(a) * r * 0.8 * u, 0.24 * u, 0.38 * u, a, 0, 7); g.fill(); }
}
// where the yard's lanterns stand: round its edge, open toward the run where the tracks come in
function yardLamps(it) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a0 = 0.55 + i * 0.6, a = it.side < 0 ? a0 : Math.PI - a0;
    pts.push({ x: it.x + Math.cos(a) * (YARD.rx + 1.3), y: it.y + Math.sin(a) * (YARD.ry + 1.3), i });
  }
  return pts;
}
// one of them: a short post, a lantern on a hook, its glass warm (brighter once the yard's been
// used: it's done its job, and it glows)
function yardLamp(g, u, i, time, calm, used) {
  u *= 1.6;
  g.fillStyle = SHADOW + '.25)'; g.beginPath(); g.ellipse(0.3 * u, 0.2 * u, 0.5 * u, 0.22 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#5a3d26'; g.fillRect(-0.12 * u, -2.6 * u, 0.24 * u, 2.6 * u);
  g.fillRect(-0.12 * u, -2.6 * u, 0.7 * u, 0.16 * u);
  const fl = calm ? 1 : 0.85 + 0.15 * Math.sin(time * 8 + i * 1.9);
  g.fillStyle = '#2b2e33'; g.fillRect(0.38 * u, -2.5 * u, 0.06 * u, 0.3 * u);
  g.fillStyle = `rgba(255,${used ? 226 : 200},${used ? 150 : 120},${fl})`; g.beginPath(); g.roundRect(0.22 * u, -2.25 * u, 0.4 * u, 0.55 * u, 0.12 * u); g.fill();
  g.fillStyle = '#2b2e33'; g.fillRect(0.2 * u, -2.3 * u, 0.44 * u, 0.1 * u);
  g.fillStyle = '#f7f9fc'; g.fillRect(-0.14 * u, -2.7 * u, 0.3 * u, 0.12 * u);   // a cap of snow
}
// ptarmigan sitting tight in the snow: white on white, a dark eye, the black of a tail
function hidden(g, u, it, sx, sy, time) {
  u *= 1.8;
  for (let i = 0; i < it.n; i++) {
    const bx = sx(it.x + (hash(it.seed + i) - 0.5) * 6), by = sy(it.y + (hash(it.seed * 3 + i) - 0.5) * 3.5);
    g.fillStyle = SHADOW + '.22)'; g.beginPath(); g.ellipse(bx + 0.35 * u, by + 0.25 * u, 0.75 * u, 0.4 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfcfe'; g.beginPath(); g.ellipse(bx, by, 0.65 * u, 0.45 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#151515'; g.beginPath(); g.arc(bx - 0.35 * u, by - 0.05 * u, 0.07 * u, 0, 7); g.fill();
    g.fillRect(bx + 0.45 * u, by - 0.08 * u, 0.2 * u, 0.16 * u);
    // now and then one shifts: a blink of its red eyebrow
    if ((time + i * 1.3) % 5 < 0.15) { g.fillStyle = '#d8322a'; g.fillRect(bx - 0.45 * u, by - 0.2 * u, 0.2 * u, 0.06 * u); }
  }
}

// Tree wells: the soft hollow round a fir's foot where the snow never packs. Its inner wall on
// the sun's side (upper left) lies in shade; the far wall catches the light; a bright rim round it.
export function drawWell(g, u, x, y, r) {
  const R = r * u, ry = 0.62;
  g.save(); g.translate(x + 0.1 * R, y + 0.12 * R); g.scale(1, ry);
  const gr = g.createRadialGradient(0, 0, 0.15 * R, 0, 0, R);
  gr.addColorStop(0, 'rgba(92,118,158,.55)'); gr.addColorStop(0.6, 'rgba(120,146,184,.38)'); gr.addColorStop(0.92, 'rgba(160,184,214,.12)'); gr.addColorStop(1, 'rgba(160,184,214,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  // the shaded inner wall, upper left
  const sh = g.createRadialGradient(0.25 * R, 0.25 * R, 0.45 * R, 0.1 * R, 0.1 * R, R * 0.98);
  sh.addColorStop(0, 'rgba(70,96,138,0)'); sh.addColorStop(0.8, 'rgba(70,96,138,.32)'); sh.addColorStop(1, 'rgba(70,96,138,0)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R * 0.98, Math.PI * 0.85, Math.PI * 1.85); g.closePath(); g.fill();
  // the lit far wall, lower right
  g.strokeStyle = 'rgba(236,243,252,.55)'; g.lineWidth = 0.22 * R; g.beginPath(); g.arc(0, 0, R * 0.78, Math.PI * -0.15, Math.PI * 0.7); g.stroke();
  // the rim
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(0.8, 0.07 * R) / ry * 0.7; g.beginPath(); g.arc(0, 0, R * 0.98, Math.PI * 0.9, Math.PI * 1.8); g.stroke();
  g.restore();
}

// ---------- standing (in the things pass, far to near) ----------

// the parts that stand: { y, draw(g) } for the things pass
export function standing(S, it, u, sx, sy, top, bottom, calm, dark) {
  const out = [];
  const near = y => y > top - 12 && y < bottom + 12;
  if (it.kind === 'moose') for (const [i, m] of herdOf(S, it).entries()) { if (near(m.y)) out.push({ y: m.y, draw: g => { g.translate(sx(m.x), sy(m.y)); deer(g, u, it, i, S.time, calm); } }); }
  if (it.kind === 'cat' && near(it.y)) out.push({ y: it.y, draw: g => { g.translate(sx(it.x), sy(it.y)); cat(g, u, it, S.time, calm); } });
  if (it.kind === 'fox' && near(it.y)) out.push({ y: it.y, draw: g => { g.translate(sx(it.x), sy(it.y)); fox(g, u, it, S.time, calm); } });
  if (it.kind === 'hut' && near(it.hy)) out.push({ y: it.hy, draw: g => { g.translate(sx(it.hx), sy(it.hy)); hut(g, u, it, S.time, calm, dark); } });
  if (it.kind === 'hut') for (const p of yardLamps(it)) if (near(p.y)) out.push({ y: p.y, draw: g => { g.translate(sx(p.x), sy(p.y)); yardLamp(g, u, p.i, S.time, calm, it.used); } });
  if (it.kind === 'stash') {
    for (const q of it.gates) if (near(q.y)) out.push({ y: q.y, bonus: q });   // (drawn as a gate is, in gold: slalomart.js)
    for (const t of it.trees) if (near(t.y)) out.push({ y: t.y, tree: t });
  }
  return out;
}

// a moose (a bull with broad palmed antlers, or a cow) or an elk, walking across, seen from
// above as she and the bear are: its long back along the way it walks, the shoulders high, the
// head out front with its ears sticking out each side, the legs only just showing as they step
function deer(g, u, it, i, time, calm) {
  const elk = it.elk, s = elk ? DEER.elk : DEER.moose, dir = it.dir, ph = (calm ? 0 : time * (elk ? 4.4 : 3.4)) + i * 1.7;
  const bull = elk ? i === 0 : hash(it.seed) < 0.6, calf = !elk && i > 0;
  const C = elk ? { body: '#a07a52', dark: '#5a3d26', lit: '#c9a57c', head: '#6a4a30', rump: '#efe0c2' }
    : { body: '#4f3a28', dark: '#2a1d14', lit: '#7a5c40', head: '#3a2a1e', rump: '#4f3a28' };
  const k = s * (calf ? 0.7 : 1);
  // its shadow, down and to the right
  g.fillStyle = SHADOW + '.32)'; g.beginPath(); g.ellipse(1.4 * u, 1.2 * u, 4.6 * k * u, 1.7 * k * u, 0, 0, 7); g.fill();
  g.save(); g.scale(dir * k, k);   // drawn walking to +x
  // hooves, just showing past the body as each leg reaches and pushes
  for (const [hx, side, off] of [[2.1, -1, 0], [2.1, 1, Math.PI], [-2.2, -1, Math.PI], [-2.2, 1, 0]]) {
    const sw = Math.sin(ph + off) * 0.7, up = Math.max(0, Math.cos(ph + off));
    g.fillStyle = C.dark; g.beginPath(); g.ellipse((hx + sw) * u, side * 1.25 * u, 0.42 * u, 0.26 * u, 0, 0, 7); g.fill();
    if (up > 0.6) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc((hx + sw - 0.5) * u, side * 1.35 * u, 0.15 * u, 0, 7); g.fill(); }
  }
  // the body, lit from the upper left, rolling a little as it walks
  const roll = calm ? 0 : Math.sin(ph) * 0.06;
  g.save(); g.rotate(roll);
  // shaded round, as a body is (not a log): lit high on the upper left
  const bg = g.createRadialGradient(-0.4 * u, -0.7 * u, 0.2 * u, 0, 0, 3.6 * u);
  bg.addColorStop(0, C.lit); bg.addColorStop(0.55, C.body); bg.addColorStop(1, C.dark);
  g.fillStyle = bg;
  g.beginPath();
  if (elk) {
    // an elk: round haunches, a slimmer middle, deep shoulders
    g.moveTo(-3.1 * u, 0);
    g.bezierCurveTo(-3.1 * u, -1.25 * u, -1.6 * u, -1.25 * u, -0.6 * u, -0.95 * u);
    g.bezierCurveTo(0.6 * u, -0.85 * u, 1.4 * u, -1.25 * u, 2.4 * u, -1.0 * u);
    g.bezierCurveTo(3.2 * u, -0.7 * u, 3.2 * u, 0.7 * u, 2.4 * u, 1.0 * u);
    g.bezierCurveTo(1.4 * u, 1.25 * u, 0.6 * u, 0.85 * u, -0.6 * u, 0.95 * u);
    g.bezierCurveTo(-1.6 * u, 1.25 * u, -3.1 * u, 1.25 * u, -3.1 * u, 0);
  } else {
    // a moose: the withers stand high and wide, the rump falls away
    g.moveTo(-3.3 * u, 0);
    g.bezierCurveTo(-3.3 * u, -1.15 * u, -1 * u, -1.1 * u, 0.6 * u, -1.15 * u);
    g.bezierCurveTo(2.0 * u, -1.5 * u, 3.0 * u, -0.9 * u, 3.3 * u, 0);
    g.bezierCurveTo(3.0 * u, 0.9 * u, 2.0 * u, 1.5 * u, 0.6 * u, 1.15 * u);
    g.bezierCurveTo(-1 * u, 1.1 * u, -3.3 * u, 1.15 * u, -3.3 * u, 0);
  }
  g.fill();
  if (elk) {
    // the pale rump patch, soft-edged, and the dark mane over the shoulders, soft too
    const rg = g.createRadialGradient(-2.6 * u, 0, 0, -2.6 * u, 0, 0.9 * u);
    rg.addColorStop(0, C.rump); rg.addColorStop(0.7, C.rump); rg.addColorStop(1, 'rgba(239,224,194,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(-2.6 * u, 0, 0.75 * u, 0.85 * u, 0, 0, 7); g.fill();
    const mg = g.createRadialGradient(2.2 * u, -0.1 * u, 0, 2.2 * u, 0, 1.2 * u);
    mg.addColorStop(0, C.dark); mg.addColorStop(0.75, 'rgba(90,61,38,.85)'); mg.addColorStop(1, 'rgba(90,61,38,0)');
    g.fillStyle = mg; g.beginPath(); g.ellipse(2.2 * u, 0, 1.25 * u, 1.05 * u, 0, 0, 7); g.fill();
  } else {
    // the dark hump of the withers, a sheen of light along it
    const hm = g.createRadialGradient(1.7 * u, -0.1 * u, 0, 1.7 * u, 0, 1.4 * u);
    hm.addColorStop(0, C.dark); hm.addColorStop(0.7, 'rgba(42,29,20,.8)'); hm.addColorStop(1, 'rgba(42,29,20,0)');
    g.fillStyle = hm; g.beginPath(); g.ellipse(1.7 * u, 0, 1.45 * u, 1.15 * u, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(140,110,80,.45)'; g.beginPath(); g.ellipse(1.4 * u, -0.5 * u, 0.85 * u, 0.32 * u, 0, 0, 7); g.fill();
  }
  // the little tail
  g.fillStyle = elk ? '#cdb994' : C.dark; g.beginPath(); g.ellipse((elk ? -3.2 : -3.45) * u, 0, 0.3 * u, 0.2 * u, 0, 0, 7); g.fill();
  g.restore();
  // neck and head, out front, nodding with each step
  const nod = calm ? 0 : Math.sin(ph * 2) * 0.08;
  g.save(); g.translate(3.1 * u, 0); g.rotate(nod);
  g.fillStyle = C.dark; g.beginPath(); g.ellipse(0.55 * u, 0, 0.9 * u, 0.62 * u, 0, 0, 7); g.fill();
  // the head: a broad brow tapering to the muzzle (a moose's long and heavy, an elk's finer)
  const L = elk ? 1.9 : 2.3, Wd = elk ? 0.62 : 0.72;
  const hg = g.createLinearGradient(0, -Wd * u, 0, Wd * u); hg.addColorStop(0, C.lit); hg.addColorStop(0.5, C.head); hg.addColorStop(1, C.dark);
  g.fillStyle = hg; g.beginPath();
  g.moveTo(0.9 * u, -Wd * u); g.quadraticCurveTo((0.9 + L) * u, -Wd * 0.75 * u, (1.0 + L) * u, 0); g.quadraticCurveTo((0.9 + L) * u, Wd * 0.75 * u, 0.9 * u, Wd * u);
  g.quadraticCurveTo(0.55 * u, 0, 0.9 * u, -Wd * u); g.fill();
  if (!elk) { g.fillStyle = C.dark; g.beginPath(); g.ellipse((0.75 + L) * u, 0, 0.55 * u, Wd * 0.8 * u, 0, 0, 7); g.fill(); }   // the moose's big nose
  // ears, sticking out each side and flicking
  for (const sd of [-1, 1]) {
    const fl = calm ? 0 : Math.max(0, Math.sin(time * 1.3 + i * 2 + sd)) ** 8 * 0.5;
    g.save(); g.translate(0.95 * u, sd * Wd * 0.9 * u); g.rotate(sd * (0.9 + fl));
    g.fillStyle = C.head; g.beginPath(); g.ellipse(0, sd * 0.45 * u, 0.24 * u, 0.55 * u, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(240,220,190,.5)'; g.beginPath(); g.ellipse(0, sd * 0.45 * u, 0.1 * u, 0.32 * u, 0, 0, 7); g.fill();
    g.restore();
  }
  // eyes, a glint each
  g.fillStyle = '#120d0b'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(1.55 * u, sd * Wd * 0.75 * u, 0.13 * u, 0, 7); g.fill(); }
  // antlers
  if (bull) {
    g.fillStyle = elk ? '#e2d2b0' : '#d6c29e'; g.strokeStyle = elk ? '#a8916a' : '#9c8460'; g.lineWidth = 0.12 * u; g.lineJoin = 'round';
    for (const sd of [-1, 1]) {
      if (elk) {
        // a long beam swept back over the shoulders, its tines pointing up and forward
        g.lineWidth = 0.3 * u; g.strokeStyle = '#cdb994'; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0.9 * u, sd * 0.4 * u); g.bezierCurveTo(0.6 * u, sd * 1.6 * u, -0.8 * u, sd * 2.0 * u, -2.0 * u, sd * 1.6 * u); g.stroke();
        g.lineWidth = 0.2 * u;
        g.beginPath(); for (const [bx, by] of [[0.7, 1.05], [0.15, 1.6], [-0.6, 1.85], [-1.3, 1.85]]) { g.moveTo(bx * u, sd * by * u); g.lineTo((bx + 0.7) * u, sd * (by + 0.5) * u); } g.stroke();
      } else {
        // the broad palms out to each side, fingered round their edge
        g.beginPath(); g.moveTo(0.95 * u, sd * 0.5 * u); g.quadraticCurveTo(0.7 * u, sd * 1.2 * u, -0.2 * u, sd * 1.9 * u);
        for (let k2 = 0; k2 < 6; k2++) g.lineTo((-0.2 + k2 * 0.42) * u, sd * (1.9 + (k2 % 2 ? 0.25 : 0.7)) * u);
        g.lineTo(2.2 * u, sd * 1.5 * u); g.quadraticCurveTo(1.6 * u, sd * 0.9 * u, 0.95 * u, sd * 0.5 * u); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(120,100,70,.5)'; g.beginPath(); g.moveTo(0.9 * u, sd * 0.6 * u); g.lineTo(0.5 * u, sd * 1.6 * u); g.stroke();
      }
    }
  }
  g.restore();
  // its breath in the cold
  if (!calm) { const b = (time * 0.7 + i * 0.37) % 1; g.fillStyle = `rgba(244,247,252,${0.45 * (1 - b)})`; g.beginPath(); g.arc((3.1 + 1.1 + (elk ? 1.9 : 2.3) + b * 2) * u, 0, (0.45 + b) * u, 0, 7); g.fill(); }
  g.restore();
}

// the groomer, working down the hill: tracks, a cab with its light bar, the blade out front,
// the tiller behind combing the snow into corduroy (its lights are in lightsOf)
function cat(g, u, it, time, calm) {
  u *= CAT_SIZE;
  g.fillStyle = SHADOW + '.32)'; g.beginPath(); g.roundRect(-2.4 * u, -4.2 * u, 6.6 * u, 10.2 * u, 1.2 * u); g.fill();
  // the tiller and its comb, behind (uphill)
  g.fillStyle = '#5b6068'; g.beginPath(); g.roundRect(-4.2 * u, -6.4 * u, 8.4 * u, 1.8 * u, 0.5 * u); g.fill();
  g.fillStyle = '#c9ced6'; g.fillRect(-4.0 * u, -6.3 * u, 8 * u, 0.4 * u);
  g.fillStyle = '#3a3e44'; for (let k = 0; k < 16; k++) g.fillRect((-3.9 + k * 0.5) * u, -4.7 * u, 0.18 * u, 0.5 * u);
  // the tracks, their cleats rolling back
  for (const sd of [-1, 1]) {
    g.fillStyle = '#2b2e33'; g.beginPath(); g.roundRect((sd < 0 ? -3.8 : 1.5) * u, -4.4 * u, 2.3 * u, 8.6 * u, 0.6 * u); g.fill();
    g.strokeStyle = '#4c5058'; g.lineWidth = Math.max(0.6, 0.16 * u); g.beginPath();
    const roll = calm ? 0 : (time * VISITS.cat.drive * 1.6) % 0.9;
    for (let y = -4.2 + roll; y < 4.1; y += 0.9) { g.moveTo((sd < 0 ? -3.7 : 1.6) * u, y * u); g.lineTo((sd < 0 ? -1.6 : 3.7) * u, y * u); }
    g.stroke();
  }
  // the body: a red hood out front (downhill), the cab set back, glass all round under a white
  // roof, a deck behind it
  const bg = g.createLinearGradient(-1.8 * u, 0, 1.8 * u, 0); bg.addColorStop(0, '#e8573c'); bg.addColorStop(0.5, '#d23f2a'); bg.addColorStop(1, '#9c2718');
  g.fillStyle = bg; g.beginPath(); g.roundRect(-1.8 * u, -3.7 * u, 3.6 * u, 7.6 * u, 0.7 * u); g.fill();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-1.8 * u, -3.0 * u, 3.6 * u, 0.12 * u); g.fillRect(-0.9 * u, 1.6 * u, 1.8 * u, 0.1 * u);   // panel lines
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-1.6 * u, 1.9 * u, 0.25 * u, 1.8 * u);   // the hood's lit edge
  // the cab: its glass all round, the roof over it
  const gl = g.createLinearGradient(0, -2.7 * u, 0, 1.4 * u); gl.addColorStop(0, '#2a3a4e'); gl.addColorStop(0.6, '#1b2533'); gl.addColorStop(1, '#4b6584');
  g.fillStyle = gl; g.beginPath(); g.roundRect(-1.75 * u, -2.7 * u, 3.5 * u, 4.1 * u, 0.6 * u); g.fill();
  g.fillStyle = 'rgba(160,200,240,.35)'; g.beginPath(); g.moveTo(-1.5 * u, 1.3 * u); g.lineTo(-0.6 * u, 1.3 * u); g.lineTo(-1.2 * u, -0.6 * u); g.lineTo(-1.6 * u, -0.6 * u); g.closePath(); g.fill();   // a glint on the glass
  const rf = g.createLinearGradient(-1.4 * u, 0, 1.4 * u, 0); rf.addColorStop(0, '#ffffff'); rf.addColorStop(1, '#d4dae3');
  g.fillStyle = rf; g.beginPath(); g.roundRect(-1.4 * u, -2.35 * u, 2.8 * u, 3.35 * u, 0.45 * u); g.fill();
  // the light bar along the roof's front, four lamps, and the amber beacon turning
  g.fillStyle = '#2b2e33'; g.beginPath(); g.roundRect(-1.3 * u, 0.55 * u, 2.6 * u, 0.38 * u, 0.15 * u); g.fill();
  g.fillStyle = '#fff3cf'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc((-0.98 + k * 0.65) * u, 0.74 * u, 0.13 * u, 0, 7); g.fill(); }
  const bl = calm ? 0.5 : 0.5 + 0.5 * Math.sin(time * 9);
  g.fillStyle = '#5b4a2a'; g.beginPath(); g.arc(0, -0.8 * u, 0.42 * u, 0, 7); g.fill();
  g.fillStyle = `rgba(255,${Math.round(150 + 50 * bl)},40,${0.65 + 0.35 * bl})`; g.beginPath(); g.arc(0, -0.8 * u, 0.32 * u, 0, 7); g.fill();
  g.fillStyle = `rgba(255,240,200,${0.8 * bl})`; g.beginPath(); g.arc(-0.1 * u, -0.9 * u, 0.1 * u, 0, 7); g.fill();
  // the exhaust stack behind the cab, a breath of smoke
  g.fillStyle = '#3a3e44'; g.beginPath(); g.arc(1.2 * u, -3.2 * u, 0.22 * u, 0, 7); g.fill();
  if (!calm) for (let k = 0; k < 3; k++) { const e = (time * 0.9 + k / 3) % 1; g.fillStyle = `rgba(200,206,214,${0.35 * (1 - e)})`; g.beginPath(); g.arc((1.2 + e * 0.8) * u, (-3.4 - e * 2.6) * u, (0.25 + e * 0.6) * u, 0, 7); g.fill(); }
  // the blade out front: a wide curved steel shovel, snow rolling ahead of it
  const blg = g.createLinearGradient(0, 4.4 * u, 0, 5.6 * u); blg.addColorStop(0, '#9aa1ab'); blg.addColorStop(1, '#5d636c');
  g.fillStyle = blg; g.beginPath(); g.moveTo(-4.6 * u, 4.2 * u); g.quadraticCurveTo(0, 5.4 * u, 4.6 * u, 4.2 * u); g.lineTo(4.4 * u, 5.4 * u); g.quadraticCurveTo(0, 6.4 * u, -4.4 * u, 5.4 * u); g.closePath(); g.fill();
  g.fillStyle = '#f6f8fb'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc((-3.6 + k * 1.2) * u, (6.1 + 0.25 * Math.sin(k * 2 + time * 3)) * u, (0.45 + 0.2 * hash(k)) * u, 0, 7); g.fill(); }
  // its head lamps on the cab's front
  g.fillStyle = '#fff6d8'; for (const sd of [-1, 1]) { g.beginPath(); g.roundRect((sd * 1.15 - 0.3) * u, 3.55 * u, 0.6 * u, 0.3 * u, 0.1 * u); g.fill(); }
}

// a red fox loping beside you: from above, its body stretching and gathering, its brush out behind
function fox(g, u, it, time, calm) {
  u *= 1.5;   // (a fox is about half her length, its brush and all)
  const a = Math.atan2(it.vx, Math.max(1, it.vy)), ph = calm ? 0 : it.gait * 2.4, stretch = Math.sin(ph) * 0.25;
  g.fillStyle = SHADOW + '.25)'; g.beginPath(); g.ellipse(0.8 * u, 0.7 * u, 1.0 * u, 2.4 * u, -a, 0, 7); g.fill();
  g.save(); g.rotate(-a);
  // the brush: long, full, white-tipped, swaying
  const sw = calm ? 0 : Math.sin(ph * 0.5) * 0.35;
  g.save(); g.translate(0, -1.4 * u); g.rotate(sw);
  const tg = g.createLinearGradient(0, 0, 0, -2.6 * u); tg.addColorStop(0, '#c4561c'); tg.addColorStop(0.75, '#d9692a'); tg.addColorStop(0.76, '#f6f1e6'); tg.addColorStop(1, '#f6f1e6');
  g.fillStyle = tg; g.beginPath(); g.ellipse(0, -1.3 * u, 0.5 * u, 1.4 * u, 0, 0, 7); g.fill();
  g.restore();
  // legs: black stockings, reaching and gathering
  g.strokeStyle = '#1e1714'; g.lineWidth = 0.22 * u; g.lineCap = 'round';
  for (const [hy, sd] of [[0.8, -1], [0.8, 1], [-0.9, -1], [-0.9, 1]]) { const r = (hy > 0 ? 1 : -1) * (0.5 + stretch * 1.6); g.beginPath(); g.moveTo(sd * 0.35 * u, hy * u); g.lineTo(sd * 0.55 * u, (hy + r) * u); g.stroke(); }
  // the body, rufous, lit on its left
  const bg = g.createRadialGradient(-0.2 * u, 0, 0, 0, 0, 1.6 * u); bg.addColorStop(0, '#e87a3a'); bg.addColorStop(1, '#a8461a');
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 0.6 * u, (1.5 + stretch * 0.4) * u, 0, 0, 7); g.fill();
  // the head: white cheeks, black-backed ears, a dark nose
  g.fillStyle = '#d9692a'; g.beginPath(); g.ellipse(0, 1.8 * u, 0.5 * u, 0.6 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#f6f1e6'; g.beginPath(); g.ellipse(0, 2.2 * u, 0.32 * u, 0.35 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#1e1714'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 0.2 * u, 1.55 * u); g.lineTo(sd * 0.55 * u, 1.25 * u); g.lineTo(sd * 0.42 * u, 1.75 * u); g.closePath(); g.fill(); }
  g.beginPath(); g.arc(0, 2.55 * u, 0.1 * u, 0, 7); g.fill();
  g.restore();
}

// the warming hut: logs, a deep roof of snow, warm windows, smoke from the chimney, its sign, a
// lantern by the door, a bench and a stack of wood
function hut(g, u, it, time, calm, dark) {
  g.save(); g.scale(u * HUT_SIZE, u * HUT_SIZE);
  const fl = it.side < 0 ? 1 : -1;   // (its door faces the run)
  g.scale(fl, 1);
  g.fillStyle = SHADOW + '.3)'; g.beginPath(); g.ellipse(0.8, 0.4, 5.2, 1.6, 0, 0, 7); g.fill();
  // the woodpile against its side
  g.fillStyle = '#7a5434'; g.fillRect(-4.6, -1.6, 1.2, 1.6); g.fillStyle = '#c9a074'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-4.35 + (k % 2) * 0.55, -0.3 - Math.floor(k / 2) * 0.5, 0.22, 0, 7); g.fill(); }
  // the walls, log by log
  const W = 7.2, H = 3.9;
  const wg = g.createLinearGradient(-W / 2, 0, W / 2, 0); wg.addColorStop(0, '#a87650'); wg.addColorStop(1, '#6e4a2c');
  g.fillStyle = wg; g.fillRect(-W / 2, -H, W, H);
  g.strokeStyle = 'rgba(40,24,14,.35)'; g.lineWidth = 0.08; g.beginPath(); for (let k = 1; k < 8; k++) { g.moveTo(-W / 2, -k * H / 8); g.lineTo(W / 2, -k * H / 8); } g.stroke();
  g.fillStyle = '#c9a074'; for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * (W / 2 + 0.05), -0.25 - k * H / 8, 0.2, 0, 7); g.fill(); }
  // windows: warm light inside (brighter by night)
  const warm = 0.75 + 0.25 * dark, flick = calm ? 1 : 0.92 + 0.08 * Math.sin(time * 7 + it.seed);
  for (const wx of [-2.6, 2.0]) {
    g.fillStyle = '#4a3320'; g.fillRect(wx - 0.15, -2.75, 1.5, 1.3);
    g.fillStyle = `rgba(255,${Math.round(180 + 40 * warm)},${Math.round(90 + 30 * warm)},${flick})`; g.fillRect(wx, -2.6, 1.2, 1.0);
    g.strokeStyle = '#4a3320'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(wx + 0.6, -2.6); g.lineTo(wx + 0.6, -1.6); g.moveTo(wx, -2.1); g.lineTo(wx + 1.2, -2.1); g.stroke();
  }
  // the door, a little open, light spilling out
  g.fillStyle = '#5a2e1e'; g.fillRect(-0.9, -2.9, 1.7, 2.9);
  g.fillStyle = `rgba(255,214,140,${0.7 * flick})`; g.fillRect(0.45, -2.8, 0.35, 2.8);
  // the roof: deep snow over the eaves, icicles along the front
  g.fillStyle = '#5a3d26'; g.beginPath(); g.moveTo(-W / 2 - 0.7, -H); g.lineTo(0, -H - 2.4); g.lineTo(W / 2 + 0.7, -H); g.closePath(); g.fill();
  g.fillStyle = '#f7f9fc'; g.beginPath(); g.moveTo(-W / 2 - 0.9, -H + 0.15); g.quadraticCurveTo(-W / 4, -H - 1.6, 0, -H - 2.9); g.quadraticCurveTo(W / 4, -H - 1.6, W / 2 + 0.9, -H + 0.15); g.lineTo(W / 2 + 0.6, -H - 0.5); g.lineTo(0, -H - 3.5); g.lineTo(-W / 2 - 0.6, -H - 0.5); g.closePath(); g.fill();
  g.fillStyle = 'rgba(200,220,240,.9)'; for (let k = 0; k < 9; k++) { const ix = -W / 2 + 0.3 + k * 0.85; g.beginPath(); g.moveTo(ix - 0.12, -H + 0.1); g.lineTo(ix, -H + 0.5 + 0.4 * hash(k + it.seed)); g.lineTo(ix + 0.12, -H + 0.1); g.closePath(); g.fill(); }
  // the chimney and its smoke, drifting
  g.fillStyle = '#6b6f76'; g.fillRect(1.8, -H - 3.4, 0.8, 1.8);
  g.fillStyle = '#f7f9fc'; g.fillRect(1.7, -H - 3.6, 1.0, 0.3);
  if (!calm) for (let k = 0; k < 6; k++) { const t = ((time * 0.35 + k / 6) % 1); g.fillStyle = `rgba(232,236,242,${0.55 * (1 - t)})`; g.beginPath(); g.arc(2.2 + t * 3.2 * fl, -H - 3.8 - t * 4.2, 0.35 + t * 0.9, 0, 7); g.fill(); }
  // its sign over the door
  g.save(); g.scale(fl, 1);
  g.fillStyle = '#2b4a3a'; g.beginPath(); g.roundRect(-2.2, -H - 0.95, 4.4, 0.8, 0.15); g.fill();
  g.fillStyle = '#f6f1e2'; g.font = '700 0.48px "Jost", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WARMING HUT', 0, -H - 0.53);
  g.restore();
  // a lantern by the door
  g.fillStyle = '#2b2e33'; g.fillRect(1.15, -2.4, 0.12, 0.6);
  g.fillStyle = `rgba(255,214,140,${flick})`; g.beginPath(); g.roundRect(1.0, -1.85, 0.42, 0.55, 0.1); g.fill();
  // the bench out front, two pairs of skis stood in the snow
  g.fillStyle = '#7a5434'; g.fillRect(-3.2, 0.6, 2.4, 0.3);
  for (const [sx0, c] of [[3.2, '#c8322a'], [3.8, '#2f63b0']]) { g.fillStyle = c; g.fillRect(sx0, -2.6, 0.18, 3.0); g.fillRect(sx0 + 0.24, -2.5, 0.18, 2.9); }
  g.restore();
}

// a bonus gate made: a ring of gold sparks between its flags, for a moment
export function bonusSparks(g, u, q, sx, sy, time) {
  if (!q.got || q.at == null || time - q.at > 1.2) return;
  const k = (time - q.at) / 1.2, y = sy(q.y);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + k * 2; g.fillStyle = `rgba(255,214,110,${0.9 * (1 - k)})`; g.beginPath(); g.arc(sx(q.x) + Math.cos(a) * (2 + 4 * k) * u, y - 2 * u + Math.sin(a) * (1 + 2.4 * k) * u, 0.3 * u * (1 - k * 0.5), 0, 7); g.fill(); }
}

// ---------- in the air (over everything) ----------

// ptarmigan put up: white birds, black tails, wings beating fast, away and down the hill, rising
export function drawFlying(g, u, S, it, sx, sy, calm) {
  if (it.kind !== 'birds' || it.state !== 'up') return;
  const e = S.time - it.at;
  for (let i = 0; i < it.n; i++) {
    const d = e - i * 0.07;
    if (d < 0) continue;
    const ang = it.dir * (0.45 + 0.45 * hash(it.seed + i)), sp = 58 + 16 * hash(i + it.seed);   // (fast and low, away down the hill and across)
    const x = it.x + (hash(it.seed + i) - 0.5) * 6 + Math.sin(ang) * sp * d, y = it.y + (hash(it.seed * 3 + i) - 0.5) * 3.5 + Math.cos(ang) * sp * d;
    const sc = 1 + Math.min(0.6, d * 0.5), a = clamp(2.2 - d * 0.6, 0, 1), flap = calm ? 0.5 : Math.abs(Math.sin(d * 28 + i));
    const X = sx(x), Y = sy(y);
    const U = u * 1.8;
    // its shadow on the snow, further off as it climbs
    g.fillStyle = `rgba(110,135,165,${0.2 * a})`; g.beginPath(); g.ellipse(X + (0.8 + d * 6) * u, Y + (0.6 + d * 5) * u, 0.6 * u, 0.3 * u, 0, 0, 7); g.fill();
    g.save(); g.translate(X, Y); g.rotate(-ang + Math.PI); g.scale(sc * U, sc * U); g.globalAlpha = a;
    g.fillStyle = '#fbfcfe'; g.strokeStyle = 'rgba(120,130,150,.6)'; g.lineWidth = 0.06;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, -0.1); g.quadraticCurveTo(sd * 0.9, -0.5 - flap * 0.6, sd * 1.5 * (0.4 + 0.6 * flap), -0.2 + flap * 0.3); g.quadraticCurveTo(sd * 0.7, 0.2, 0, 0.25); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.ellipse(0, 0, 0.32, 0.6, 0, 0, 7); g.fill();
    g.fillStyle = '#151515'; g.beginPath(); g.ellipse(0, 0.62, 0.22, 0.14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -0.48, 0.06, 0, 7); g.fill();
    g.restore();
  }
}

// ---------- lights at night ----------

// where the visitors' lights are, in hill units: the groomer's head lamps thrown down the hill
// ahead of it, its beacon; the warming hut's windows and lantern. { x, y, r, a, beam, glow, color }
export function lightsOf(S, top, bottom) {
  const out = [];
  for (const it of (S.visits && S.visits.items) || []) {
    if (it.kind === 'cat' && it.y > top - 60 && it.y < bottom + 30) {
      out.push({ x: it.x, y: it.y + 5 * CAT_SIZE, r: 30, a: 0.95, beam: { ang: 0, len: 34 } });
      out.push({ x: it.x, y: it.y, r: 9, a: 0.6 });
      out.push({ x: it.x, y: it.y - 0.8 * CAT_SIZE, r: 1.6, a: 0.7, glow: true, color: '255,160,50' });
      out.push({ x: it.x, y: it.y - 6 * CAT_SIZE, r: 7, a: 0.45 });   // the work lights over the tiller
    }
    if (it.kind === 'hut' && it.hy > top - 30 && it.hy < bottom + 30) {
      out.push({ x: it.hx - it.side * 2, y: it.hy + 3, r: 15, a: 0.75 });
      const fl = it.side < 0 ? 1 : -1;   // (as the hut is drawn: its windows and its door)
      for (const wx of [-2.0, 2.6, 0.6]) out.push({ x: it.hx + fl * wx * HUT_SIZE, y: it.hy - (wx === 0.6 ? 1.4 : 2.1) * HUT_SIZE, r: 2, a: 0.75, glow: true, color: '255,196,110' });
      for (const p of yardLamps(it)) out.push({ x: p.x + 0.4, y: p.y - 2, r: 5, a: 0.55 }, { x: p.x + 0.4, y: p.y - 2, r: 1.2, a: 0.9, glow: true, color: '255,206,130' });
    }
  }
  return out;
}

// ---------- one at a time (the field guide and the options page) ----------

// One wild thing on a patch of snow, w by h px, gently alive (time in seconds; calm: still).
// kind: bear, den, moose, elk, cat, sluff, hut, stash, birds, fox, well.
export function drawSpecimen(g, w, h, kind, time = 0, calm = false, BR = null, TR = null) {
  const Z = { bear: 1.5, den: 1.8, moose: 1.05, elk: 0.95, cat: 0.62, sluff: 0.8, hut: 0.72, stash: 0.6, well: 0.9, birds: 1.3, fox: 1.7 };
  const u = Math.min(w / 34, h / 20) * (Z[kind] || 1), sx = x => w / 2 + x * u, sy = y => h / 2 + y * u, top = -h / 2 / u - 4, bottom = h / 2 / u + 4;
  const sn = g.createLinearGradient(0, 0, w, h); sn.addColorStop(0, '#fbfcfe'); sn.addColorStop(1, '#e9eef5');
  g.fillStyle = sn; g.fillRect(0, 0, w, h);
  const t = calm ? 0 : time, S = { time: t, mode: 'open' };
  const at = (x, y, f) => { g.save(); g.translate(sx(x), sy(y)); f(); g.restore(); };
  const tree = (x, y) => { if (!TR) return; const o = { kind: 'tree', x: 40 + x, y: 4000 + y, r: 2.6 }; at(x, y, () => TR.drawTree(g, u, S, o, 1.3, 0, 1, 0)); };
  if (kind === 'bear' && BR) at(0, 0, () => BR.drawBear(g, u, { phase: 'run', face: 0.25, gait: t * 7, seed: 1 }, t, 1, calm));
  if (kind === 'den' && BR) at(0, 0, () => BR.drawDen(g, u, { state: 'sleep', n: 1 }, t, 2.4));
  if (kind === 'moose') at(-1, 0, () => deer(g, u, { elk: false, dir: 1, seed: 1 }, 0, t, calm));
  if (kind === 'elk') { const it = { elk: true, dir: -1, seed: 2 }; [[-6, -3], [1, 1], [8, -1.5]].forEach(([x, y], i) => at(x, y, () => deer(g, u, it, i, t, calm))); }
  if (kind === 'cat') { const it = { x: 0, y: 2, top: -60, seed: 1 }; corduroy(g, u, it, sx, sy, top, bottom); at(0, 3, () => cat(g, u, it, t, calm)); }
  if (kind === 'sluff') { const k = (t % 4.5), it = { kind: 'sluff', t0: calm ? -9 : 0, ox: -24, oy: -9, dx: Math.cos(0.42), dy: Math.sin(0.42), len: 50, seed: 3 }; sluff(g, u, { time: calm ? 0 : k }, it, sx, sy, calm); }
  if (kind === 'hut') {
    const it = { kind: 'hut', side: -1, x: 6, y: 4.5, hx: -5.5, hy: -3, seed: 2, used: false };
    yard(g, u, it, sx, sy);
    const things = [{ y: it.hy, f: () => at(it.hx, it.hy, () => hut(g, u, it, t, calm, 0)) }, ...yardLamps(it).map(p => ({ y: p.y, f: () => at(p.x, p.y, () => yardLamp(g, u, p.i, t, calm, false)) }))];
    things.sort((a, b) => a.y - b.y).forEach(o => o.f());
  }
  if (kind === 'stash') {
    const it = { kind: 'stash', x: -6, rx: 10, edge: 7, side: -1, y0: -14, y1: 30, seed: 4 };
    powder(g, u, S, it, sx, sy, top, bottom, calm);
    for (const [y, x] of [[-4, 8.6], [6, 5.4], [16, 8.2]]) tree(x, y);
  }
  if (kind === 'birds') {
    const k = t % 3.2, it = { kind: 'birds', x: 0, y: 2, n: 5, seed: 5, state: k < 1.2 ? 'hid' : 'up', at: 1.2, dir: 1 };
    if (it.state === 'hid') hidden(g, u, it, sx, sy, k); else drawFlying(g, u, { time: k }, it, sx, sy, calm);
  }
  if (kind === 'fox') at(0, 0, () => fox(g, u, { vx: 6, vy: 18, gait: t * 6 }, t, calm));
  if (kind === 'well') { at(0, 4, () => drawWell(g, u, 0, 0, 2.6 + 2.4)); tree(0, 4); }
}
