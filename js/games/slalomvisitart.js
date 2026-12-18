// The Open hill's visitors, painted (slalomvisits.js moves them): ptarmigan, a fox, a moose or a
// few elk, the groomer and its corduroy, a warming hut, a powder stash, and tree wells.
// Seen from above and behind, as the skier and the grizzly are (the animals: slalomfauna.js); the
// hut stands up as the trees do. The sun from the upper left, shadows down and to the right. In
// hill units (u px each).

import { herdOf, VISITS, DEER, FAUNA, HUT_SIZE, YARD, REACT, STARE } from './slalomvisits.js';

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SHADOW = 'rgba(110,135,165,';
// the groomer is drawn this much bigger than its plan (a real one is wider than a gate); its
// rules in slalomvisits.js use the same size
import { CAT_SIZE } from './slalomvisits.js';
import * as FA from './slalomfauna.js';
import { BEASTS, drawQuad, drawPrints } from './slalombeast.js';
import { WILDLIFE, spineAt, printsOf, ACT, vn } from './slalomwildlife.js';

// ---------- on the snow (under everything standing) ----------

// The ground a visitor leaves or lies on: corduroy, a stash's powder, a hut's yard,
// hidden ptarmigan. sx, sy: hill to screen.
export function drawGround(g, u, S, it, sx, sy, top, bottom, calm) {
  if (it.kind === 'cat') corduroy(g, u, it, sx, sy, top, bottom);
  else if (it.kind === 'stash') powder(g, u, S, it, sx, sy, top, bottom, calm);
  else if (it.kind === 'hut') yard(g, u, it, sx, sy);
  else if (it.kind === 'birds' && it.state === 'hid') hidden(g, u, it, sx, sy, S.time);
  else if (it.kind === 'moose' && it.track) herdPrints(g, u, S, it, sx, sy, top, bottom, calm);
  else if (it.kind === 'fox' && it.body) {
    drawPrints(g, it.body, sx, sy, u * it.body.sc, { night: S.dark > 0.55 });
    // snow thrown up by a pounce
    if (it.dust && it.dust.length) { g.save(); g.fillStyle = '#ffffff'; for (const d of it.dust) { g.globalAlpha = 0.9 * (1 - d.age / d.life); g.beginPath(); g.arc(sx(d.x), sy(d.y), 0.28 * u, 0, 7); g.fill(); } g.restore(); }
  }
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
      gr.addColorStop(0, 'rgba(140,170,210,.34)'); gr.addColorStop(1, 'rgba(140,170,210,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r * 1.3, r * 0.8, 0, 0, 7); g.fill();
      // its lit crest, up and to the left
      const hg = g.createRadialGradient(cx - r * 0.5, cy - r * 0.4, 0, cx - r * 0.5, cy - r * 0.4, r * 0.8);
      hg.addColorStop(0, 'rgba(255,255,255,.9)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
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
// ptarmigan sitting tight in the snow, white on white (slalomfauna.js), each in its own hollow
function hidden(g, u, it, sx, sy, time) {
  for (let i = 0; i < it.n; i++) {
    const bx = sx(it.x + (hash(it.seed + i) - 0.5) * 6), by = sy(it.y + (hash(it.seed * 3 + i) - 0.5) * 3.5);
    g.save(); g.translate(bx, by); g.rotate((hash(it.seed * 5 + i) < 0.5 ? Math.PI : 0) + (hash(it.seed * 7 + i) - 0.5) * 1.2);
    FA.drawGrouseSittingAbove(g, u * FAUNA.m * 1.2, { time, i, calm: false });
    g.restore();
  }
}

// Tree wells: the soft hollow round a fir's foot where the snow never packs. Its inner wall on
// the sun's side (upper left) lies in shade; the far wall catches the light; a bright rim round it.
export function drawWell(g, u, x, y, r) {
  // a hollow round the trunk, deepest just under the boughs: its uphill wall (upper left, toward
  // the sun) in shade, its downhill wall lit, a raised lip of soft snow all round, firmest on the
  // downhill side where the snow drifts in; needles and a cone or two fallen in it
  const R = r * u, ry = 0.58;
  g.save(); g.translate(x + 0.06 * R, y + 0.1 * R); g.scale(1, ry);
  // the lip's soft shadow outside it, down and right
  const ls = g.createRadialGradient(0.12 * R, 0.14 * R, R * 0.85, 0.12 * R, 0.14 * R, R * 1.2);
  ls.addColorStop(0, 'rgba(120,146,184,.22)'); ls.addColorStop(1, 'rgba(120,146,184,0)');
  g.fillStyle = ls; g.beginPath(); g.arc(0.12 * R, 0.14 * R, R * 1.2, 0, 7); g.fill();
  // the hollow
  const gr = g.createRadialGradient(-0.12 * R, -0.12 * R, 0.1 * R, 0, 0, R * 0.92);
  gr.addColorStop(0, 'rgba(70,94,134,.62)'); gr.addColorStop(0.55, 'rgba(104,130,170,.48)'); gr.addColorStop(1, 'rgba(176,198,226,.28)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.92, 0, 7); g.fill();
  // the shaded uphill wall
  const sh = g.createLinearGradient(-R, -R, R * 0.4, R * 0.4);
  sh.addColorStop(0, 'rgba(58,80,120,.45)'); sh.addColorStop(0.55, 'rgba(58,80,120,0)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R * 0.92, 0, 7); g.fill();
  // the lit downhill wall
  g.strokeStyle = 'rgba(240,246,253,.6)'; g.lineWidth = 0.26 * R; g.beginPath(); g.arc(-0.04 * R, -0.04 * R, R * 0.74, Math.PI * -0.2, Math.PI * 0.75); g.stroke();
  // the lip: a bright rim all round, thicker downhill
  for (const [a0, a1, w, al] of [[Math.PI * 0.75, Math.PI * 1.85, 0.05, 0.5], [Math.PI * -0.15, Math.PI * 0.75, 0.09, 0.72]]) {
    g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = Math.max(0.8, w * R); g.beginPath(); g.arc(0, 0, R * 0.95, a0, a1); g.stroke();
  }
  // fallen needles and a cone
  g.strokeStyle = 'rgba(60,72,52,.45)'; g.lineWidth = Math.max(0.5, 0.025 * R); g.beginPath();
  for (let i = 0; i < 9; i++) { const a = hash(i * 3.1 + r) * 7, d = (0.35 + 0.45 * hash(i * 1.7 + r)) * R; const px = Math.cos(a) * d, py = Math.sin(a) * d; g.moveTo(px, py); g.lineTo(px + 0.08 * R * Math.cos(a * 3), py + 0.08 * R * Math.sin(a * 3)); }
  g.stroke();
  g.fillStyle = '#6b4a2e'; g.beginPath(); g.ellipse(0.42 * R, 0.3 * R, 0.07 * R, 0.045 * R / ry, 0.6, 0, 7); g.fill();
  g.restore();
}

// ---------- standing (in the things pass, far to near) ----------

// the parts that stand: { y, draw(g) } for the things pass
export function standing(S, it, u, sx, sy, top, bottom, calm, dark) {
  const out = [];
  const near = y => y > top - 12 && y < bottom + 12;
  if (it.kind === 'moose') for (const [i, m] of herdOf(S, it).entries()) {
    if (!near(m.y)) continue;
    // (one walking its own way, life-like: drawn along its way, bending through its turns)
    if (it.track && !m.react) out.push({ y: m.y, draw: g => { g.translate(sx(m.x), sy(m.y)); deerOnWay(g, u, S, it, i, m, calm); } });
    else out.push({ y: m.y, draw: g => { g.translate(sx(m.x), sy(m.y)); deer(g, u, it, i, S.time, calm, m.react); } });
  }
  if (it.kind === 'cat' && near(it.y)) out.push({ y: it.y, draw: g => { g.translate(sx(it.x), sy(it.y)); cat(g, u, it, S.time, calm); } });
  if (it.kind === 'fox' && it.body) {
    // life-like: its body as the company's fox is drawn (and what it sees, for its next step)
    it.view = { top, bottom };
    const f = it.body;
    if (near(f.y)) out.push({ y: f.y, draw: g => { g.translate(sx(f.x), sy(f.y)); drawQuad(g, f, x => (x - f.x) * u, y => (y - f.y) * u, u * f.sc, { T: S.time, night: S.dark > 0.55 ? 1 : 0 }); } });
  } else if (it.kind === 'fox' && near(it.y)) out.push({ y: it.y, draw: g => { g.translate(sx(it.x), sy(it.y)); fox(g, u, it, S.time, calm); } });
  if (it.kind === 'hut' && near(it.hy)) out.push({ y: it.hy, draw: g => { g.translate(sx(it.hx), sy(it.hy)); hut(g, u, it, S.time, calm, dark); } });
  if (it.kind === 'hut') for (const p of yardLamps(it)) if (near(p.y)) out.push({ y: p.y, draw: g => { g.translate(sx(p.x), sy(p.y)); yardLamp(g, u, p.i, S.time, calm, it.used); } });
  if (it.kind === 'stash') {
    for (const q of it.gates) if (near(q.y)) out.push({ y: q.y, bonus: q });   // (drawn as a gate is, in gold: slalomart.js)
    for (const t of it.trees) if (near(t.y)) out.push({ y: t.y, tree: t });
  }
  return out;
}

// a moose (a bull with broad palmed antlers, or a cow, and her calf) or an elk (a bull and his
// cows), walking across, standing up as the trees do: slalomfauna.js draws them, legs and all.
// (DEER.moose/elk set the herd's spacing; FAUNA.m is hill units to a metre: slalomvisits.js.)
// R: how it's taking being hit, if she hit it (slalomvisits.js reactStep): a flinch (head up, a
// sharp shy away), a stagger (knocked crooked, legs braced), down (over onto its side, legs
// paddling, then up in a heave), or startled (trotting on); after, it runs.
function deer(g, u, it, i, time, calm, R = null) {
  const elk = it.elk, kind = elk ? 'elk' : 'moose', dir = it.dir;
  const bull = elk ? i === 0 : hash(it.seed) < 0.6 && i === 0, calf = !elk && i > 0;
  // (its feet keep pace with the snow going by under it: the walk dial, in metres)
  let walked = time * VISITS.moose.walk / FAUNA.m;
  g.save(); g.scale(dir, 1);
  const o = { kind, bull, calf, calm, time, i };
  if (R && !calm) {
    const e = time - R.at, away = (R.fall || 1) * dir;   // (across its body, the way it's knocked: in its own frame)
    // turning round to run away from her (R.go against the way it was walking): it swings its body
    // round over a third of a second, from above a half turn
    const moving = R.phase === 'go' || R.kind === 'startle';
    if (moving && R.go && R.go !== dir) {
      const t0 = R.kind === 'startle' ? R.at : R.at + (REACT[R.kind] || [0, 0, 0]).reduce((a, b) => a + b, 0) + (STARE[R.kind] || 0);
      const q = Math.min(1, Math.max(0, (time - t0) / 0.35));
      g.rotate(Math.PI * (q * q * (3 - 2 * q)));
    }
    // staring at her: still, its head (front) turned a little toward her
    if (R.phase === 'stare') { walked = R.at; g.rotate(-Math.sign(R.fall || 1) * 0.12 * Math.sin(Math.min(1, R.p * 2) * Math.PI / 2)); }
    // running: snow kicked up off its hooves behind it
    if (moving && (R.run || 0) > 0.3) {
      g.fillStyle = 'rgba(255,255,255,.8)';
      const M = u * FAUNA.m;
      for (let j = 0; j < 5; j++) { const ph = (time * 3 + j * 0.2) % 1; g.beginPath(); g.arc((-1.1 - ph * 1.4) * M, ((j % 2 ? 0.25 : -0.25) + Math.sin(j * 2.3) * 0.1) * M, (0.16 + 0.12 * (1 - ph)) * M, 0, 7); g.fill(); }
    }
    // a run, after: legs going twice as fast
    if (R.phase === 'go' || R.kind === 'startle') walked *= R.kind === 'flinch' ? 1.6 : 2.4;
    if (R.kind === 'flinch' && e < 0.5) g.rotate(-away * 0.35 * Math.sin(Math.min(1, e / 0.12) * Math.PI / 2) * (1 - e / 0.5));
    if (R.kind === 'stagger' && R.phase === 'shove') { const q = R.p || 0; g.rotate(-away * 0.5 * Math.sin(q * Math.PI) + Math.sin(e * 22) * 0.06); g.scale(1, 1 + 0.12 * Math.sin(q * Math.PI)); }
    if (R.kind === 'down') {
      // over: the shove tips it (standing, leaning further), then it's down, then it heaves up
      const roll = R.phase === 'shove' ? Math.max(0, (R.p - 0.4) / 0.6) : R.phase === 'down' ? 1 : R.phase === 'up' ? 1 - (R.p || 0) : 0;
      if (roll > 0) {
        const ls = -away > 0 ? 1 : -1;
        if (roll < 1) { g.save(); g.globalAlpha *= 1 - roll; g.rotate(ls * 0.4 * roll); FA.drawDeerAbove(g, u * FAUNA.m, { ...o, ph: 0.2 }); g.restore(); }
        g.save(); g.globalAlpha *= roll;
        FA.drawDeerDown(g, u * FAUNA.m, { ...o, side: ls, kick: R.phase === 'up' ? 1 : R.phase === 'down' ? Math.max(0, (R.p - 0.6) / 0.4) : 0 });
        g.restore(); g.restore();
        return;
      }
    }
  }
  FA.drawDeerAbove(g, u * FAUNA.m, { ...o, ph: FA.deerCycles(kind, walked) * (calf ? 1.35 : 1) + i * 0.37 });
  g.restore();
}

// A moose or an elk on its own way across (slalomwildlife.js): its spine laid along the way it
// has walked, so it bends through a turn; its feet stepping as far as it has walked (still when it
// stands); a trot when it trots; head down to the snow when it grazes, an elk pawing first; its
// head turned to you as you come near. (g is at m, the snow under its middle.)
const AHEAD = 1.27;   // its head joint ahead of its middle, metres (as slalomfauna.js draws it)
function deerOnWay(g, u, S, it, i, m, calm) {
  const elk = it.elk, kind = elk ? 'elk' : 'moose', K = BEASTS[kind], calf = !!(it.calf && i > 0), z = calf ? 0.68 : 1;
  const M = FAUNA.m * z, t = calm ? 0 : S.time - it.t0;
  const { spine, tail } = spineAt(it, i, Math.max(0, t), AHEAD * M, K.seg * M, K.widths.length, K.tail.seg * M, K.tail.n);
  const X = x => (x + it.ox - m.x) * u, Y = y => (y + it.oy - m.y) * u;
  const walkedM = (m.s || 0) / FAUNA.m;
  const act = m.act, gait = act === ACT.trot ? 'trot' : (m.v || 0) < 0.4 ? 'stand' : 'walk';
  const bull = elk ? i === 0 : hash(it.seed) < 0.6 && i === 0 && !it.calf;
  // grazing: head down (an elk pawing through the snow first, now and again)
  const T = calm ? 0 : S.time;
  let graze = act === ACT.graze ? 1 : 0, paw = 0;
  if (graze && elk && vn(T * 0.6, it.seed + i * 3.1) > 0.15) { paw = 1; graze = 0.35; }
  // looking at her as she comes near (and raising its head from the snow to do it)
  let look = 0;
  if (!calm && WILDLIFE.look > 0) {
    const dx = S.x - m.x, dy = S.y - m.y, d = Math.hypot(dx, dy);
    if (d < 48 && dy > -30) {
      let a = Math.atan2(dy, dx) - (m.h || 0); a = Math.atan2(Math.sin(a), Math.cos(a));
      const k = WILDLIFE.look * Math.min(1, (48 - d) / 14);
      look = -Math.max(-1.15, Math.min(1.15, a)) * k;
      graze *= 1 - k; paw *= k < 0.5 ? 1 : 0;
    } else if (act === ACT.look || act === ACT.browse) look = 0.6 * vn(T * 0.45, it.seed + i * 5.3);
  }
  const ph = FA.deerCycles(kind, walkedM / z) * (calf ? 1.35 : 1) + i * 0.37;
  const a = { kind, K, spine, tail, phase: ((ph % 1) + 1) % 1, gait, look, sitting: 0, z: 0, alpha: 1, bull, time: T, i, breath: !calm, graze, paw };
  drawQuad(g, a, X, Y, u * M);
}
// The way a herd has come across the snow behind it: a soft trough and the prints of each hoof
// (life-like, slalomwildlife.js WILDLIFE.prints). Drawn on the snow, under everything standing.
function herdPrints(g, u, S, it, sx, sy, top, bottom, calm) {
  if (!WILDLIFE.prints || it.t0 == null || calm) return;
  const t = S.time - it.t0, night = !!(S.dark > 0.55);
  for (let i = 0; i < it.n; i++) {
    if (it.react && it.react[i]) continue;
    const z = it.calf && i > 0 ? 0.68 : 1, P = printsOf(it, i, t, (it.elk ? 0.95 : 1.05) * FAUNA.m * z);
    if (!P.length) continue;
    // the trough: a shallow line pushed through the snow
    g.strokeStyle = night ? 'rgba(150,180,220,.08)' : 'rgba(120,145,178,.11)'; g.lineWidth = 0.42 * FAUNA.m * z * u; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); let on = false;
    for (const p of P) { const y = p.y + it.oy; if (y < top - 6 || y > bottom + 6) { on = false; continue; } const X = sx(p.x + it.ox), Y = sy(y); if (on) g.lineTo(X, Y); else { g.moveTo(X, Y); on = true; } }
    g.stroke();
    // a hoof print each side, a little apart, cupped shadows
    g.fillStyle = night ? 'rgba(150,180,220,.2)' : 'rgba(100,125,160,.28)';
    const r = 0.1 * FAUNA.m * z * u;
    for (const p of P) {
      const y = p.y + it.oy; if (y < top - 4 || y > bottom + 4) continue;
      const ox = -Math.sin(p.h) * p.side * 0.13 * FAUNA.m * z, oy = Math.cos(p.h) * p.side * 0.13 * FAUNA.m * z;
      g.beginPath(); g.ellipse(sx(p.x + it.ox + ox), sy(y + oy), r * 1.2, r * 0.85, p.h, 0, TAU); g.fill();
    }
  }
}
const TAU = Math.PI * 2;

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
    // a wide rubber belt round its wheels, shaded across (lit on the sun's side), its lugs rolling
    // back, the steel cleats bright where they catch the light, snow packed between them
    const x0 = (sd < 0 ? -3.8 : 1.5) * u, tw = 2.3 * u;
    const tg = g.createLinearGradient(x0, 0, x0 + tw, 0); tg.addColorStop(0, '#454a52'); tg.addColorStop(0.5, '#2b2e33'); tg.addColorStop(1, '#1c1e22');
    g.fillStyle = tg; g.beginPath(); g.roundRect(x0, -4.4 * u, tw, 8.6 * u, 1.0 * u); g.fill();
    g.save(); g.beginPath(); g.roundRect(x0, -4.4 * u, tw, 8.6 * u, 1.0 * u); g.clip();
    const roll = calm ? 0 : (time * VISITS.cat.drive * 1.6) % 0.9;
    for (let y = -4.6 + roll; y < 4.4; y += 0.9) {
      g.fillStyle = '#16181b'; g.fillRect(x0, y * u, tw, 0.32 * u);
      g.fillStyle = 'rgba(190,198,210,.55)'; g.fillRect(x0 + 0.15 * u, y * u, tw - 0.3 * u, 0.08 * u);
      g.fillStyle = 'rgba(246,248,252,.5)'; g.fillRect(x0 + 0.3 * u, (y + 0.45) * u, tw - 0.6 * u, 0.14 * u);
    }
    g.restore();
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
  // the snow rolling ahead of the blade: one soft berm, lumpy, shaded under, lit on top
  g.fillStyle = 'rgba(150,170,198,.45)'; g.beginPath(); g.ellipse(0.3 * u, 6.5 * u, 4.9 * u, 0.9 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#f6f8fb'; g.beginPath(); g.moveTo(-4.6 * u, 5.9 * u);
  for (let k = 0; k <= 12; k++) { const x = -4.6 + k * 0.77, w = calm ? 0 : Math.sin(k * 2.1 + time * 4) * 0.12; g.lineTo(x * u, (6.6 + 0.25 * hash(k) + w) * u); }
  g.lineTo(4.6 * u, 5.9 * u); g.quadraticCurveTo(0, 6.4 * u, -4.6 * u, 5.9 * u); g.fill();
  if (!calm) for (let k = 0; k < 6; k++) { const e = (time * 1.4 + k / 6) % 1; g.fillStyle = `rgba(255,255,255,${0.8 * (1 - e)})`; g.beginPath(); g.arc((-4.4 + k * 1.7 + e * 0.6) * u, (6.4 + e * 1.0) * u, (0.18 + 0.12 * e) * u, 0, 7); g.fill(); }
  // its head lamps on the cab's front
  g.fillStyle = '#fff6d8'; for (const sd of [-1, 1]) { g.beginPath(); g.roundRect((sd * 1.15 - 0.3) * u, 3.55 * u, 0.6 * u, 0.3 * u, 0.1 * u); g.fill(); }
}

// a red fox loping beside you, seen from above as you are (slalomfauna.js), turned the way she
// runs, down the hill and a little across; her stride from her own gait clock
function fox(g, u, it, time, calm) {
  g.save(); g.rotate(Math.atan2(Math.max(1, it.vy || 0), it.vx || 0));
  FA.drawFoxAbove(g, u * FAUNA.m * 1.7, { ph: (it.gait || 0) * 0.42, calm, time });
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

// ptarmigan put up: a whirr of white wings, black tails, away low and fast down the hill and
// across, climbing as they go, their shadows falling behind on the snow
export function drawFlying(g, u, S, it, sx, sy, calm) {
  if (it.kind !== 'birds' || it.state !== 'up') return;
  const e = S.time - it.at;
  for (let i = 0; i < it.n; i++) {
    const d = e - i * 0.07;
    if (d < 0) continue;
    const ang = it.dir * (0.45 + 0.45 * hash(it.seed + i)), sp = 58 + 16 * hash(i + it.seed);   // (fast and low, away down the hill and across)
    const x = it.x + (hash(it.seed + i) - 0.5) * 6 + Math.sin(ang) * sp * d, y = it.y + (hash(it.seed * 3 + i) - 0.5) * 3.5 + Math.cos(ang) * sp * d;
    const a = clamp(2.2 - d * 0.6, 0, 1), alt = Math.min(1, d * 3) * (1.2 + d * 4);   // (up off the snow, then climbing)
    // a burst of quick beats, then a glide on bowed wings, then beating again (as ptarmigan fly)
    const beat = calm ? 0.25 : (d % 1.1) < 0.7 ? (d * 9 + i * 0.3) % 1 : 0.62;
    const X = sx(x), Y = sy(y);
    g.fillStyle = `rgba(110,135,165,${0.22 * a / (1 + alt * 0.15)})`; g.beginPath(); g.ellipse(X + alt * 0.4 * u, Y + 0.2 * u, 0.9 * u, 0.25 * u, 0, 0, 7); g.fill();
    g.save(); g.translate(X, Y - alt * 0.3 * u); g.rotate(Math.PI / 2 - ang); g.globalAlpha = a;
    FA.drawGrouseFlyingAbove(g, u * FAUNA.m * 1.2 * (1 + Math.min(0.4, d * 0.3)), { flap: beat });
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
// kind: bear, den, moose, elk, cat, hut, stash, birds, fox, well.
export function drawSpecimen(g, w, h, kind, time = 0, calm = false, BR = null, TR = null) {
  const Z = { bear: 1.5, den: 1.8, moose: 1.3, elk: 0.9, cat: 0.5, hut: 0.6, stash: 0.42, well: 1.1, birds: 2, fox: 1.3 };
  const u = Math.min(w / 34, h / 20) * (Z[kind] || 1), sx = x => w / 2 + x * u, sy = y => h / 2 + y * u, top = -h / 2 / u - 4, bottom = h / 2 / u + 4;
  const sn = g.createLinearGradient(0, 0, w, h); sn.addColorStop(0, '#fbfcfe'); sn.addColorStop(1, '#e9eef5');
  g.fillStyle = sn; g.fillRect(0, 0, w, h);
  const t = calm ? 0 : time, S = { time: t, mode: 'open' };
  const at = (x, y, f) => { g.save(); g.translate(sx(x), sy(y)); f(); g.restore(); };
  const tree = (x, y) => { if (!TR) return; const o = { kind: 'tree', x: 40 + x, y: 4000 + y, r: 2.6 }; at(x, y, () => TR.drawTree(g, u, S, o, 1.3, 0, 1, 0)); };
  if (kind === 'bear' && BR) at(0, 0, () => BR.drawBear(g, u, { phase: 'run', face: 0.25, gait: t * 7, seed: 1 }, t, 1, calm));
  if (kind === 'den' && BR) at(0, 0, () => BR.drawDen(g, u, { state: 'sleep', n: 1 }, t, 2.4));
  if (kind === 'moose') at(-1.5, 0, () => deer(g, u, { elk: false, dir: 1, seed: 1 }, 0, t, calm));
  if (kind === 'elk') { const it = { elk: true, dir: -1, seed: 2 }; [[-7, -2], [0.5, 2], [8, -0.5]].forEach(([x, y], i) => at(x, y, () => deer(g, u, it, i, t, calm))); }
  if (kind === 'cat') { const it = { x: 0, y: 2, top: -60, seed: 1 }; corduroy(g, u, it, sx, sy, top, bottom); at(0, 3, () => cat(g, u, it, t, calm)); }
  if (kind === 'hut') {
    const it = { kind: 'hut', side: -1, x: 6, y: 9.5, hx: -5.5, hy: 2, seed: 2, used: false };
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
  if (kind === 'fox') at(0, -1, () => fox(g, u, { vx: 6, vy: 18, gait: t * 6 }, t, calm));
  if (kind === 'well') { at(0, 4, () => drawWell(g, u, 0, 0, 2.6 + 2.4)); tree(0, 4); }
}
