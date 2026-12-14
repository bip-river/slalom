// Slalom's look: cut paper (Jack's pick, 2026-12-11). Everything that stands on the snow is
// made of flat pieces of coloured paper, each lifted off the snow by a hard shadow, and no
// two trees or rocks are alike. Each piece is painted by layer(); kinds 'shade' (a dark
// side, which paper doesn't have) are skipped, so the same drawings could take another
// treatment later.
//
// Every sprite is drawn from where it stands on the snow, (0, 0), up the screen; u is the
// size of a unit, n a number that is the same each time for the same thing (so it keeps
// its shape), t the time in seconds (for the wind).

// Where a ridge's lane is at hill distance y (as ridgeAt in slalom.js, which imports this file).
const ridgeAt = (r, y) => { const u = Math.min(1, Math.max(0, (y - r.y0) / ((r.y1 - r.y0) || 1))); return { x: r.x0 + (r.x1 - r.x0) * u + (r.bow || 0) * Math.sin(Math.PI * u) ** 2, half: r.half * (1 - (r.taper || 0) * u) }; };
export const SNOW = '#fbfaf5';
let dpr = 1;
export const setDpr = d => { dpr = d || 1; };
// Small signs of life (Jack wanted all four): flags in the wind, snow shaken off trees you
// pass close to, spray off the skis in a hard turn, chairs going up the lift.
// plume: powder thrown up behind and to the sides when skiing through deep snow (0: none).
// sprayLook: 'today' (white bits) or 'shaded' (each bit casts a soft shadow, so it shows on
// white snow); sprayAmt: how much a hard turn throws (1 as before).
export const LIFE = { wind: true, shake: true, spray: true, chairs: true, spill: true, puff: 0.7, sprayLook: 'shaded', sprayAmt: 1, plume: 0.6 };   // spray: Jack's pick, 2026-12-12
// puff (0 to 1, 0 through 0.50.0; Jack's pick 0.7): a burst of snow where a skier falls, bigger the faster.
// spill (Jack, 2026-12-11: "try it"): ski close to a ridge's edge and crumbs of snow break
// off and tumble down its side; fly off a cornice and a piece of its lip goes with you.
export const setLife = o => Object.assign(LIFE, o);

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Paints the path that make() traces as one piece of paper, lifted off what is under it.
// kind: 'base', 'shade' (skipped: paper has no shading, only lift), 'snow', 'accent'.
export function layer(g, u, make, kind, color, lift = 1) {
  if (kind === 'shade') return;
  g.beginPath(); make();
  g.save();
  g.shadowColor = 'rgba(30,50,80,.22)'; g.shadowOffsetX = 0.7 * u * dpr * lift; g.shadowOffsetY = 0.9 * u * dpr * lift; g.shadowBlur = 0;
  g.fillStyle = color; g.fill(); g.restore();
}

// How trees and rocks look. pine: 'today' (as through 0.50.0), 'snowy' (heavy snow on every
// tier and a drift at the foot), 'spruce' (taller and narrower, five tiers, blue-green).
// spread: how much sizes differ (1 as before). well: a soft hollow in the snow round each
// trunk and rock, as big as what you'd hit. shadow: a soft shadow cast down-right.
export const WOODS_V1 = { pine: 'today', spread: 1, well: false, shadow: false };
// Jack's picks (2026-12-12): today's pines, sizes differing half again as much, tree wells and
// shadows on.
export const WOODS = { ...WOODS_V1, spread: 1.5, well: true, shadow: true };
// How big a tree or rock is drawn, around 1 (n: its number, from where it stands).
export const sizeOf = (kind, n) => (kind === 'rock' ? 1.075 + (hash(n) - 0.5) * 0.45 : kind === 'birch' ? 1.05 + (hash(n) - 0.5) * 0.3 : 1.05 + (hash(n) - 0.5) * 0.4) * 1;
export const drawnSize = (kind, n) => { const s = sizeOf(kind, n), mid = kind === 'rock' ? 1.075 : 1.05; return mid + (s - mid) * WOODS.spread; };
// The sun as through 0.50.0: from the upper left, the same by day, dawn, dusk and night.
export const SUN_V1 = { a: 0.55, k: 1, alpha: 1 };
// A tree's shadow and the hollow round its foot, drawn flat on the snow before anything stands.
// sh: where the shadow falls ({ a: radians from straight down, toward the right; k: length;
// alpha }), or a list of them (one per light); by default light from the upper left.
export function foot(g, u, r, tall, sh = SUN_V1) {
  if (WOODS.shadow) for (const d of Array.isArray(sh) ? sh : [sh]) {
    if (!d || d.alpha < 0.02) continue;
    // a long soft shadow cast away from the light
    g.save(); g.rotate(-d.a);
    g.fillStyle = `rgba(110,135,165,${(0.24 * d.alpha).toFixed(3)})`;
    g.beginPath(); g.ellipse(0, (tall * 0.42 * d.k) * u, r * 0.75 * u, tall * 0.5 * d.k * u, 0, 0, 7); g.fill();
    g.restore();
  }
  if (WOODS.well) {
    // the hollow is a true circle on the slope, exactly what the rules count as the trunk or rock
    const gr = g.createRadialGradient(0, 0, r * 0.3 * u, 0, 0, r * u);
    gr.addColorStop(0, 'rgba(120,145,172,.40)'); gr.addColorStop(0.85, 'rgba(120,145,172,.24)'); gr.addColorStop(1, 'rgba(120,145,172,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.fill();
  }
}
// A pine: three or four tiers of boughs with ragged edges, lit from the upper left, snow
// along the boughs. Size, lean and how much snow differ from tree to tree.
export function pine(g, u, n = 0, shake = 0) {
  const look = WOODS.pine, spruce = look === 'spruce';
  const s = 1.05 + (hash(n) * 0.4 - 0.2) * WOODS.spread, tiers = spruce ? 5 : hash(n + 1) < 0.45 ? 4 : 3, lean = (hash(n + 2) - 0.5) * 0.08, snowy = look === 'snowy' ? 1 : 0.5 + hash(n + 3) * 0.5;
  u *= s;
  if (look === 'snowy') layer(g, u, () => g.ellipse(0, 0.6 * u, 2.6 * u, 0.9 * u, 0, 0, 7), 'snow', SNOW);
  layer(g, u, () => g.rect(-0.45 * u, -0.6 * u, 0.9 * u, 1.6 * u), 'base', '#5c3d1c');
  g.save(); g.rotate(lean + shake * Math.sin(shake * 40) * 0.06);
  const step = spruce ? 1.75 : tiers === 4 ? 1.85 : 2.3;
  for (let i = 0; i < tiers; i++) {
    const base = 0.7 - i * step, top = base - (spruce ? 3.1 : tiers === 4 ? 3.4 : 3.9) - (i === tiers - 1 ? 0.7 : 0), half = spruce ? 2.7 - i * 0.42 : 3.6 - i * (tiers === 4 ? 0.62 : 0.8);
    const jag = k => (hash(n * 3 + i * 7 + k) - 0.5) * 0.5;
    const edge = () => {
      g.moveTo(0, top * u);
      for (let k = 1; k <= 3; k++) { const f = k / 3; g.lineTo((half * f + 0.35 + jag(k)) * u, (top + (base - top) * f - 0.45) * u); g.lineTo((half * f) * u, (top + (base - top) * f) * u); }
      for (let k = 1; k <= 4; k++) { const x = half - (2 * half * k) / 4; g.quadraticCurveTo((x + half / 4) * u, (base + 0.55 + jag(k + 4) * 0.4) * u, x * u, base * u); }
      for (let k = 2; k >= 0; k--) { const f = k / 3; g.lineTo((-half * f - 0.35 + jag(k + 9)) * u, (top + (base - top) * f - 0.45) * u); g.lineTo((-half * f) * u, (top + (base - top) * f) * u); }
      g.closePath();
    };
    const tone = spruce ? ['#1c4648', '#214f52', '#27595b', '#2d6364', '#336c6c'][i] : ['#1b5240', '#215c48', '#286a53', '#2f775e'][i];
    layer(g, u, edge, 'base', tone);
    // the dark side, right of a line from the top to just right of the middle
    g.save(); g.beginPath(); edge(); g.clip();
    layer(g, u, () => { g.moveTo(0, (top - 1) * u); g.lineTo((half + 1) * u, (top - 1) * u); g.lineTo((half + 1) * u, (base + 1) * u); g.lineTo(half * 0.25 * u, (base + 1) * u); g.closePath(); }, 'shade', 'rgba(8,34,26,.38)');
    g.restore();
    // snow lying along the upper left of the boughs and on their tips
    if (snowy > 0.55 || i === tiers - 1) {
      const heavy = look === 'snowy';
      layer(g, u, () => {
        const a = { x: -0.15, y: top + 0.35 }, b = { x: -half * 0.7, y: top + (base - top) * 0.72 };
        g.moveTo(a.x * u, a.y * u);
        g.quadraticCurveTo((a.x + b.x) / 2 * u - 0.5 * u, (a.y + b.y) / 2 * u, b.x * u, b.y * u);
        g.quadraticCurveTo((b.x + 0.5) * u, (b.y + 0.2) * u, (a.x + b.x) / 2 * u + 0.4 * u, (a.y + b.y) / 2 * u + 0.5 * u);
        g.quadraticCurveTo(0.35 * u, (a.y + 1.1) * u, a.x * u, a.y * u);
      }, 'snow', SNOW);
      // heavy snow: a second band along the lower right of the bough, and a cap on the top
      if (heavy) {
        layer(g, u, () => g.ellipse(half * 0.35 * u, (base - 0.25) * u, half * 0.55 * u, 0.42 * u, -0.08, 0, 7), 'snow', SNOW);
        if (i === tiers - 1) layer(g, u, () => g.ellipse(0, (top + 0.5) * u, 0.75 * u, 0.6 * u, 0, 0, 7), 'snow', SNOW);
      }
    }
    layer(g, u, () => g.ellipse((-half + 0.4) * u, (base + 0.05) * u, 0.75 * u * snowy, 0.32 * u, 0, 0, 7), 'snow', SNOW);
  }
  g.restore();
}

// A birch in winter: bare, a white trunk with dark marks that forks into thin purple-brown
// twigs, a little snow in the forks.
export function birch(g, u, n = 0) {
  const s = 1.05 + (hash(n) * 0.3 - 0.15) * WOODS.spread, lean = (hash(n + 1) - 0.5) * 0.12;
  u *= s;
  g.save(); g.rotate(lean);
  // twigs: a fan of fine lines from three limbs
  g.lineCap = 'round';
  const limbs = [[-0.2, -4.0, -2.6, -8.2], [0.15, -4.8, 2.3, -8.6], [0, -5.6, 0.4, -9.4]];
  g.strokeStyle = '#7d6670'; g.lineWidth = 0.32 * u;
  g.beginPath(); for (const [x0, y0, x1, y1] of limbs) { g.moveTo(x0 * u, y0 * u); g.lineTo(x1 * u, y1 * u); } g.stroke();
  g.strokeStyle = '#8f7782'; g.lineWidth = 0.13 * u;
  g.beginPath();
  for (const [x0, y0, x1, y1] of limbs) for (let k = 0; k < 4; k++) {
    const f = 0.35 + k * 0.17, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, side = k % 2 ? 1 : -1, len = 1.1 + hash(n + k + x0) * 1.0;
    g.moveTo(x * u, y * u); g.lineTo((x + side * len * 0.8) * u, (y - len) * u);
  }
  g.stroke();
  // the trunk
  layer(g, u, () => { g.moveTo(-0.45 * u, 0.6 * u); g.lineTo(-0.3 * u, -5.2 * u); g.lineTo(0.3 * u, -5.2 * u); g.lineTo(0.45 * u, 0.6 * u); g.closePath(); }, 'base', '#f4f1ea');
  layer(g, u, () => { g.moveTo(0.1 * u, 0.6 * u); g.lineTo(0.18 * u, -5.2 * u); g.lineTo(0.3 * u, -5.2 * u); g.lineTo(0.45 * u, 0.6 * u); g.closePath(); }, 'shade', 'rgba(120,130,150,.35)');
  g.fillStyle = '#24201c';
  for (let k = 0; k < 5; k++) { const y = -0.4 - k * 1.0 - hash(n + k) * 0.4, w = 0.25 + hash(n + k + 0.5) * 0.35, x = hash(n + k + 0.3) < 0.5 ? -0.4 : 0.4 - w; g.fillRect(x * u, y * u, w * u, 0.18 * u); }
  layer(g, u, () => g.ellipse(-0.1 * u, -4.15 * u, 0.45 * u, 0.2 * u, -0.3, 0, 7), 'snow', SNOW);
  g.restore();
}

// A rock: an outline that differs from rock to rock, a lit face and a dark face, and a cap
// of snow that follows its top.
export function rock(g, u, n = 0) {
  const s = 1.075 + (hash(n) * 0.45 - 0.225) * WOODS.spread, k = 5 + Math.floor(hash(n + 1) * 3);
  u *= s;
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = Math.PI + (Math.PI * i) / (k - 1), r = 2.1 + hash(n + i * 3) * 0.9;
    pts.push([Math.cos(a) * r * 1.2, Math.min(0.8, Math.sin(a) * r * 0.95)]);
  }
  const outline = () => { g.moveTo(pts[0][0] * u, 0.9 * u); for (const [x, y] of pts) g.lineTo(x * u, y * u); g.lineTo(pts[k - 1][0] * u, 0.9 * u); g.closePath(); };
  layer(g, u, outline, 'base', '#7d776d');
  g.save(); g.beginPath(); outline(); g.clip();
  layer(g, u, () => { g.moveTo(0.2 * u, -4 * u); g.lineTo(5 * u, -4 * u); g.lineTo(5 * u, 2 * u); g.lineTo(-0.6 * u, 2 * u); g.closePath(); }, 'shade', 'rgba(30,28,26,.32)');
  g.restore();
  // snow cap: along the top, a little inside the outline
  layer(g, u, () => {
    const top = pts.slice(1, k - 1);
    g.moveTo(pts[1][0] * u * 0.95, (pts[1][1] + 0.05) * u);
    for (const [x, y] of top) g.lineTo(x * 0.95 * u, (y - 0.12) * u);
    for (let i = top.length - 1; i >= 0; i--) { const [x, y] = top[i]; g.lineTo(x * 0.8 * u, (y + 0.55 + hash(n + i) * 0.4) * u); }
    g.closePath();
  }, 'snow', SNOW);
}

// A fallen log across the line: bark with grooves, the cut end showing its rings, a stub
// of a branch, and a soft cushion of snow along the top.
export function log(g, u, half, n = 0) {
  const w = half * u, h = 1.5 * u;
  layer(g, u, () => g.roundRect(-w, -h, 2 * w, 2 * h, h), 'base', '#6b4526');
  layer(g, u, () => g.roundRect(-w, 0.15 * h, 2 * w, 0.85 * h, [0, 0, h, h]), 'shade', 'rgba(30,18,8,.35)');
  layer(g, u, () => g.ellipse(w - 0.9 * u, 0, 0.85 * u, 1.3 * u, 0, 0, 7), 'base', '#cfae7c');
  layer(g, u, () => { const x = -w * 0.35; g.moveTo(x, -h * 0.6); g.lineTo(x - 0.9 * u, -h - 1.3 * u); g.lineTo(x - 0.4 * u, -h - 1.4 * u); g.lineTo(x + 0.5 * u, -h * 0.6); g.closePath(); }, 'base', '#5b3a1f');
  layer(g, u, () => {
    g.moveTo(-w + 1.2 * u, -h + 0.25 * u);
    for (let k = 0; k <= 6; k++) { const x = -w + 1.2 * u + k * (2 * w - 3.2 * u) / 6; g.quadraticCurveTo(x - 0.6 * u, -h - (0.55 + hash(n + k) * 0.35) * u, x, -h + 0.1 * u); }
    g.lineTo(w - 2 * u, -h + 0.55 * u); g.lineTo(-w + 1.2 * u, -h + 0.6 * u); g.closePath();
  }, 'snow', SNOW);
}

// One pole of a gate, standing from where it is planted, with its flag. tilt: how a hit has
// tipped it (poleTilt), or null. t: time, for the wind. tall: a single flag. flap: how hard
// its cloth is flapping after a skier went under it.
// The flags' cloth. shape: 'pennant' (a tapering pennant, as through 0.50.0), 'panel' (a
// race panel: a rectangle of cloth with a white band, as on giant slalom gates), 'square' (a
// short square flag). wind: how much it ripples (1 as before).
// look: 'paint' (batch 3 of the things on the snow, 2026-12-14: a shaded pole, a plastic hinge,
// snow kicked up round its foot, folds in the cloth) or 'today'.
export const FLAG_V1 = { shape: 'pennant', wind: 1, look: 'today' };
export const FLAG = { ...FLAG_V1, look: 'paint' };
export function pole(g, u, color, dir, fade, t = 0, n = 0, tilt = null, tall = false, flap = 0, limp = 0) {
  g.globalAlpha = fade;
  const H = tall ? 7.4 : 5.6, F = tall ? 5.2 : 3.4;
  const painted = FLAG.look === 'paint';
  if (painted) {
    // snow kicked up round its foot: a shaded hollow, a packed collar, a few clumps thrown downhill
    g.fillStyle = 'rgba(110,135,165,.3)'; g.beginPath(); g.ellipse(0.3 * u, 0.3 * u, 1.2 * u, 0.5 * u, 0, 0, 7); g.fill();
    g.fillStyle = SNOW; g.beginPath(); g.ellipse(0, 0.12 * u, 0.85 * u, 0.36 * u, 0, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) {
      const x = (hash(n + i * 1.7) - 0.5) * 2.4 * u, y = (0.5 + hash(n + i * 2.9) * 0.9) * u, r = (0.14 + 0.14 * hash(n + i)) * u;
      g.fillStyle = 'rgba(150,170,195,.55)'; g.beginPath(); g.arc(x + r * 0.4, y + r * 0.4, r, 0, 7); g.fill();
      g.fillStyle = SNOW; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  } else layer(g, u, () => g.ellipse(0, 0.15 * u, 0.9 * u, 0.4 * u, 0, 0, 7), 'snow', SNOW);   // packed snow at its foot
  // Where the top of the pole is: tipped to the side it moves across the screen; tipped down
  // the hill it leans toward the bottom of the screen and looks shorter, as seen from above.
  const ax = tilt ? tilt.ax : 0, ay = tilt ? tilt.ay : 0;
  const tx = Math.sin(ax), ty = Math.sin(ay) * Math.cos(ax) - Math.cos(ax) * Math.cos(ay);
  const along = Math.max(0.12, Math.hypot(tx, ty));
  g.save(); g.rotate(Math.atan2(tx, -ty)); g.scale(1, along);
  g.lineCap = 'round';
  g.strokeStyle = '#1c1917'; g.lineWidth = 0.5 * u;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -H * u); g.stroke();
  if (painted) {
    // the light down its left side, and a black plastic hinge with a grey collar
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 0.12 * u;
    g.beginPath(); g.moveTo(-0.12 * u, -1.2 * u); g.lineTo(-0.12 * u, -H * u + 0.2 * u); g.stroke();
    layer(g, u, () => g.roundRect(-0.42 * u, -1.15 * u, 0.84 * u, 0.65 * u, 0.2 * u), 'accent', '#3a3f47', 0.5);
    g.fillStyle = '#8a929c'; g.fillRect(-0.42 * u, -1.15 * u, 0.84 * u, 0.16 * u);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.3 * u, -1.0 * u, 0.14 * u, 0.4 * u);
  } else
  // the hinge near the foot, as on a real gate
  layer(g, u, () => g.roundRect(-0.38 * u, -1.0 * u, 0.76 * u, 0.5 * u, 0.15 * u), 'accent', '#c9a55b');
  // folds in the cloth (painted): soft bands across it that move with the wave
  const folds = (cloth, len) => {
    if (!painted) return;
    g.save(); g.beginPath(); cloth(); g.clip();
    // soft light and dark across the cloth, drifting a little with the wave
    const sh = Math.sin(t * 5 + n) * 0.06 * len * u, gr = g.createLinearGradient(sh, 0, dir * len * u + sh, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.48, 'rgba(0,0,0,.15)');
    gr.addColorStop(0.66, 'rgba(255,255,255,.08)'); gr.addColorStop(0.85, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.04)');
    g.fillStyle = gr; g.fillRect(-len * u, -H * u - u, 2 * len * u, 5 * u);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-u * 3 * len, -H * u - u, 6 * len * u, 1.1 * u);   // light along the top edge
    g.restore();
  };
  // the flag: a panel of cloth, rippling when there's wind
  // flap: 1 just after a skier went under the cloth, falling to 0
  // limp: 0 to 1, the cloth hanging slack down the pole (a missed gate)
  const wind = (LIFE.wind ? FLAG.wind : 0) * (1 - limp), wave = wind * Math.sin(t * 7 + n) * 0.45 + flap * Math.sin(t * 24) * 1.3, wave2 = wind * Math.sin(t * 7 + n + 1.7) * 0.35 + flap * Math.sin(t * 24 + 1.4) * 1.1;
  const reach = 1 - limp * 0.8, sag = limp * 3.2;
  if (FLAG.shape === 'panel' && !tall) {
    const Fp = F * 1.05 * reach, top = -H, bot = -H + 2.9 + sag;
    const cloth = () => {
      g.moveTo(0, top * u);
      g.quadraticCurveTo(dir * Fp * 0.5 * u, (top + wave * 0.6) * u, dir * Fp * u, (top + 0.2 + wave2 * 0.6 + sag) * u);
      g.lineTo(dir * Fp * u, (bot + wave2 * 0.5) * u);
      g.quadraticCurveTo(dir * Fp * 0.5 * u, (bot + 0.2 + wave * 0.5) * u, 0, (bot - sag * 0.5) * u);
      g.closePath();
    };
    layer(g, u, cloth, 'accent', color); folds(cloth, Fp);
    layer(g, u, () => g.rect(dir > 0 ? 0.35 * u : -(Fp - 0.35) * u, (top + 1.0 + sag * 0.5 + wave * 0.3) * u, (Fp - 0.7) * u, 0.75 * u), 'accent', 'rgba(255,255,255,.88)', 0);
  } else if (FLAG.shape === 'square' && !tall) {
    const Fs = F * 0.62 * reach;
    const cloth = () => {
      g.moveTo(0, -H * u);
      g.quadraticCurveTo(dir * Fs * 0.5 * u, (-H + wave * 0.5) * u, dir * Fs * u, (-H + 0.2 + wave2 * 0.5 + sag) * u);
      g.lineTo(dir * Fs * u, (-H + 2.1 + wave2 * 0.4 + sag) * u);
      g.quadraticCurveTo(dir * Fs * 0.5 * u, (-H + 2.2 + wave * 0.4) * u, 0, (-H + 2.1) * u);
      g.closePath();
    };
    layer(g, u, cloth, 'accent', color); folds(cloth, Fs);
  } else {
    const cloth = () => {
      g.moveTo(0, -H * u);
      g.quadraticCurveTo(dir * F * 0.5 * reach * u, (-H - 0.3 + wave + sag * 0.5) * u, dir * F * reach * u, (-H + 0.9 + wave2 + sag) * u);
      g.lineTo(dir * F * 0.95 * reach * u, (-H + 1.9 + wave2 * 0.8 + sag) * u);
      g.quadraticCurveTo(dir * F * 0.5 * reach * u, (-H + 2.2 + wave + sag * 0.5) * u, 0, (-H + 2.3) * u);
      g.closePath();
    };
    layer(g, u, cloth, 'accent', color); folds(cloth, F * reach);
  }
  g.restore();
  g.globalAlpha = 1;
}

// A ramp of packed snow: a kicker with side walls, grooming lines up its face and the red
// marks of the way over.
export function ramp(g, u, half, used) {
  const w = half * u;
  g.fillStyle = 'rgba(126,150,172,.5)';
  g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.lineTo(w * 0.86, 1.8 * u); g.lineTo(-w * 0.86, 1.8 * u); g.closePath(); g.fill();
  const face = () => { g.moveTo(-w * 0.72, -6.5 * u); g.lineTo(w * 0.72, -6.5 * u); g.lineTo(w, 0); g.lineTo(-w, 0); g.closePath(); };
  layer(g, u, face, 'base', '#f3f6f8');
  layer(g, u, () => { g.moveTo(w * 0.72, -6.5 * u); g.lineTo(w, 0); g.lineTo(w * 0.8, 0); g.lineTo(w * 0.58, -6.5 * u); g.closePath(); }, 'shade', 'rgba(110,135,160,.35)');
  g.strokeStyle = used ? 'rgba(165,42,33,.35)' : '#a52a21'; g.lineWidth = 0.55 * u; g.lineCap = 'round';
  for (const y of [-4.6, -2.4]) { g.beginPath(); g.moveTo(-1.5 * u, y * u); g.lineTo(0, (y + 1.3) * u); g.lineTo(1.5 * u, y * u); g.stroke(); }
}

// A chairlift tower: a lattice post, a cross-arm with its wheels, the cables up the hill,
// and with chairs on, chairs going up them.
export function tower(g, u, t = 0, r = 2 / 1.3) {
  const steel = '#4a4f57', k = LIFT.scale, uk = u * k;   // the cross-arm and cables scale with the chairs; the post doesn't
  // base 'pad': the padded wrap real towers on a run wear, as wide as what you'd hit (r)
  const pad = () => {
    const h = 2.6, c = LIFT.pad;
    layer(g, u, () => g.roundRect(-r * u, -h * u, 2 * r * u, (h + 0.5) * u, 0.5 * u), 'base', c);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-r * u, -h * 0.62 * u, 2 * r * u, 0.35 * u);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-r * 0.62 * u, -h * u, r * 0.35 * u, (h + 0.5) * u);
    layer(g, u, () => g.ellipse(0, -h * u, r * u, 0.38 * u, 0, 0, 7), 'snow', SNOW, 0.3);
  };
  g.strokeStyle = steel; g.lineCap = 'round';
  g.lineWidth = 0.35 * u;
  g.beginPath(); g.moveTo(-0.7 * u, 0.6 * u); g.lineTo(-0.35 * u, -8 * u); g.moveTo(0.7 * u, 0.6 * u); g.lineTo(0.35 * u, -8 * u); g.stroke();
  g.lineWidth = 0.14 * u; g.beginPath();
  for (let k = 0; k < 7; k++) { const y0 = 0.6 - k * 1.2, y1 = y0 - 1.2, x0 = 0.7 - (k * 1.2) / 8.6 * 0.35, x1 = 0.7 - ((k + 1) * 1.2) / 8.6 * 0.35; g.moveTo(-x0 * u, y0 * u); g.lineTo(x1 * u, y1 * u); }
  g.stroke();
  if (LIFT.base === 'pad') pad();
  layer(g, u, () => g.roundRect(-4.4 * uk, -8.4 * u, 8.8 * uk, 0.7 * u, 0.2 * u), 'base', '#5a6069');
  for (const x of [-3.6, 3.6]) layer(g, u, () => g.arc(x * uk, -8 * u, 0.6 * u * Math.sqrt(k), 0, 7), 'accent', '#c9a55b');
  layer(g, u, () => g.ellipse(0, -8.6 * u, 3.6 * uk, 0.3 * u, 0, 0, 7), 'snow', SNOW);
  g.strokeStyle = 'rgba(74,79,87,.55)'; g.lineWidth = 0.18 * u;
  if (LIFT.cable === 'tower') { g.beginPath(); g.moveTo(-3.6 * uk, -8 * u); g.lineTo(-3.6 * uk, -60 * u); g.moveTo(3.6 * uk, -8 * u); g.lineTo(3.6 * uk, -60 * u); g.stroke(); }
}

// The lift. cable: 'tower' (a length of cable drawn up from each tower, as through 0.50.0,
// so between far-apart towers the chairs hang from nothing) or 'through' (both cables run the
// whole way, as on a real lift). seats: 'bench' (a two-seat chair, as before), 'quad' (four
// seats with a safety bar), 'gondola' (closed cabins). riders: share of chairs with someone
// on. gap: units between chairs (22). speed: units a second (4). shadows: the cables' shadows
// on the snow too.
export const LIFT_V1 = { cable: 'tower', seats: 'bench', riders: 0, gap: 22, speed: 4, shadows: false, base: 'today', pad: '#d9822b', foot: false, scale: 1, chair: 'today' };
export const LIFT = { ...LIFT_V1, cable: 'through', riders: 0.65, shadows: true, scale: 2.8, gap: 70, base: 'pad', foot: true, chair: 'paint' };   // Jack's picks, 2026-12-12 (chair 'paint': 2026-12-14)
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
};
const RIDERS = [['#a52a21', '#c9a55b'], ['#2f5d46', '#f3f1ea'], ['#c98a1b', '#1c1917'], ['#213a5c', '#f3f1ea'], ['#5e3557', '#c9a55b']];
// Chairs going up the lift line (up on the left cable, down on the right), drawn over the
// whole screen where towers stand: xs are the two cables, in hill units.
export function chairs(g, u, sx, sy, top, bottom, t, xs) {
  const L = LIFT, u0 = u;
  if (L.cable === 'through') {
    // the cables, and their shadows on the snow below and to the right
    const y0 = sy(top - 10), y1 = sy(bottom + 10);
    if (L.shadows) {
      g.strokeStyle = 'rgba(110,135,165,.22)'; g.lineWidth = 0.16 * u;
      g.beginPath(); for (const x of xs) { g.moveTo(sx(x) + 3 * u, y0); g.lineTo(sx(x) + 3 * u, y1); } g.stroke();
    }
    g.strokeStyle = 'rgba(74,79,87,.55)'; g.lineWidth = 0.18 * u;
    g.beginPath(); for (const x of xs) { g.moveTo(sx(x), y0); g.lineTo(sx(x), y1); } g.stroke();
  }
  if (!LIFE.chairs) return;
  const gap = L.gap;
  for (const [x, d] of [[xs[0], -1], [xs[1], 1]]) {
    for (let y = Math.floor(top / gap) * gap - gap; y < bottom + gap; y += gap) {
      const shift = d * t * L.speed, cy = y + (shift % gap + gap) % gap;
      // which chair this is follows the chair as it moves, so its riders stay on it
      const id = (Math.round(y / gap) - Math.floor(shift / gap)) * 2 + (d > 0 ? 1 : 0);
      const who = hash(id * 1.7) < L.riders ? [RIDERS[Math.floor(hash(id + 3) * 5)], hash(id + 5) < 0.5 ? RIDERS[Math.floor(hash(id + 7) * 5)] : null] : [];
      const X = sx(x), Y = sy(cy);
      u = u0 * L.scale;   // the chair, its riders and its shadow at the lift's own scale
      g.strokeStyle = '#4a4f57'; g.lineWidth = 0.25 * u;
      g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + 2.2 * u); g.stroke();
      if (L.seats === 'gondola') {
        g.fillStyle = 'rgba(126,150,172,.3)'; g.beginPath(); g.ellipse(X + 3 * u, Y + 7 * u, 2 * u, 1.3 * u, 0, 0, 7); g.fill();
        layer(g, u, () => g.roundRect(X - 1.9 * u, Y + 2.0 * u, 3.8 * u, 3.0 * u, 0.9 * u), 'accent', '#a52a21');
        layer(g, u, () => g.roundRect(X - 1.4 * u, Y + 2.6 * u, 2.8 * u, 1.0 * u, 0.3 * u), 'accent', 'rgba(220,235,245,.85)', 0.1);
        layer(g, u, () => g.roundRect(X - 1.9 * u, Y + 2.0 * u, 3.8 * u, 0.5 * u, 0.25 * u), 'snow', SNOW);
        continue;
      }
      const w = L.seats === 'quad' ? 5.4 : 3.8;
      g.fillStyle = 'rgba(126,150,172,.3)'; g.beginPath(); g.ellipse(X + 3 * u, Y + 6 * u, w / 2 * u, 0.7 * u, 0, 0, 7); g.fill();   // its shadow on the snow
      if (L.chair === 'paint') {
        // the grip on the cable, the hanger bending out to the seat, the seat's back and its
        // cushion (lit on the left), the arms at its ends, snow on an empty one
        g.fillStyle = '#2b3038'; g.fillRect(X - 0.45 * u, Y - 0.3 * u, 0.9 * u, 0.6 * u);
        g.strokeStyle = '#4a4f57'; g.lineWidth = 0.28 * u; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 0.25 * u, Y + 1.2 * u, X, Y + 2.2 * u); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.08 * u; g.beginPath(); g.moveTo(X - 0.08 * u, Y + 0.3 * u); g.quadraticCurveTo(X + 0.15 * u, Y + 1.2 * u, X - 0.08 * u, Y + 2.0 * u); g.stroke();
        layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.0 * u, w * u, 0.75 * u, 0.3 * u), 'accent', '#1f3550');
        const cg = g.createLinearGradient(X - w / 2 * u, 0, X + w / 2 * u, 0);
        cg.addColorStop(0, '#46698f'); cg.addColorStop(0.5, '#2c4a6e'); cg.addColorStop(1, '#22394f');
        layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.6 * u, w * u, 1.2 * u, 0.4 * u), 'accent', cg, 0.4);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(X - w / 2 * u + 0.3 * u, Y + 2.7 * u, (w - 0.6) * u, 0.18 * u);
        g.fillStyle = '#4a4f57'; for (const s of [-1, 1]) g.fillRect(X + s * (w / 2 + 0.05) * u - 0.15 * u, Y + 2.1 * u, 0.3 * u, 1.9 * u);
        if (!who.length) {
          // a lumpy pillow of snow on the cushion, shaded underneath
          for (const [c, dy] of [['rgba(190,206,224,.95)', 0.12], [SNOW, 0]]) {
            g.fillStyle = c; g.beginPath(); g.moveTo(X - (w / 2 - 0.25) * u, Y + (3.2 + dy) * u);
            for (let j = 1; j <= 3; j++) { const xx = X + (-w / 2 + 0.25 + (w - 0.5) * j / 3) * u; g.quadraticCurveTo(xx - (w - 0.5) / 6 * u, Y + (2.35 + dy - 0.3 * hash(id * 1.3 + j)) * u, xx, Y + (2.8 + dy - 0.1 * hash(id + j)) * u); }
            g.lineTo(X + (w / 2 - 0.25) * u, Y + (3.2 + dy) * u); g.closePath(); g.fill();
          }
        }
      } else {
      layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.1 * u, w * u, 1.7 * u, 0.45 * u), 'accent', '#2c4a6e');
      if (!who.length) layer(g, u, () => g.roundRect(X - w / 2 * u, Y + 2.1 * u, w * u, 0.5 * u, 0.2 * u), 'snow', SNOW);
      }
      who.forEach((c, i) => {
        if (!c) return;
        const px = X + (i ? 1 : -1) * w * 0.24 * u, py = Y + 2.9 * u;
        // skis hanging below the chair, tips forward (down the hill on the way down, up on the way up)
        g.strokeStyle = '#1c1917'; g.lineWidth = 0.2 * u; g.lineCap = 'round';
        g.beginPath(); for (const o of [-0.32, 0.32]) { g.moveTo(px + o * u, py + d * 0.6 * u); g.lineTo(px + o * u * 1.15, py + d * 3.2 * u); } g.stroke();
        // shoulders and arms in the jacket, then the helmet with its goggle band, as the skier is drawn
        layer(g, u, () => g.ellipse(px, py, 0.85 * u, 0.62 * u, 0, 0, 7), 'base', c[0], 0.3);
        for (const o of [-0.78, 0.78]) layer(g, u, () => g.arc(px + o * u, py + 0.15 * u, 0.22 * u, 0, 7), 'accent', shade(c[0], 0.6), 0.1);
        layer(g, u, () => g.arc(px, py - d * 0.12 * u, 0.42 * u, 0, 7), 'accent', c[1], 0.2);
      });
      if (L.seats === 'quad') { g.strokeStyle = '#4a4f57'; g.lineWidth = 0.2 * u; g.beginPath(); g.moveTo(X - w / 2 * u, Y + 4.1 * u); g.lineTo(X + w / 2 * u, Y + 4.1 * u); g.stroke(); }
    }
  }
}

// Bits of snow: shaken off trees you pass close to, and sprayed off the skis in a hard turn.
// Kept here, in hill units, and moved on by the run's own clock.
// Each run keeps its own, so two runs drawn side by side don't wipe each other's.
const runs = new WeakMap();
const bitsOf = S => { let r = runs.get(S); if (!r) runs.set(S, r = { bits: [], t: S.time }); return r; };
export function lifeStep(S, near, on = null) {
  const r = bitsOf(S), bits = r.bits, dt = Math.max(0, Math.min(0.1, S.time - r.t));
  r.t = S.time;
  for (const b of bits) { if (b.vd != null) { b.drop += b.vd * dt; b.vd += 22 * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 30 * dt; b.life -= dt; }
  for (let i = bits.length - 1; i >= 0; i--) if (bits[i].life <= 0) bits.splice(i, 1);
  if (LIFE.puff && S.fall && !S.fall.puffed && S.time - S.fall.at < 0.2) {
    const f = S.fall, n = Math.round((10 + 22 * Math.min(1, f.v / 30)) * LIFE.puff);
    f.puffed = true;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7 * Math.min(1, f.v / 25);
      bits.push({ x: f.x + Math.cos(a) * 0.8, y: f.y + Math.sin(a) * 0.8, vx: Math.cos(a) * sp + f.dx * f.v * 0.25, vy: Math.sin(a) * sp * 0.6 + f.v * 0.3, z: 0.5 + Math.random(), vz: 5 + Math.random() * 7, life: 0.6 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.45 });
    }
  }
  if (!dt || S.down > 0 || S.air > 0 || S.ended) return;
  if (LIFE.plume && on === 'deep' && S.speed > 6) {
    const k = Math.random() < LIFE.plume * 3 % 1 ? Math.ceil(LIFE.plume * 3) : Math.floor(LIFE.plume * 3);
    for (let i = 0; i < k; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      bits.push({ x: S.x + side * (1 + Math.random() * 1.5), y: S.y + 1 + Math.random() * 2, vx: side * (2 + Math.random() * 5) - S.vx * 0.2, vy: S.speed * (0.35 + Math.random() * 0.3), z: 0.4, vz: 7 + Math.random() * 7, life: 0.5 + Math.random() * 0.5, r: 0.3 + Math.random() * 0.5 });
    }
  }
  if (LIFE.spray && Math.abs(S.vx) > 14 && S.speed > 12) {
    const k = Math.round(Math.min(3, Math.floor(Math.abs(S.vx) / 12)) * LIFE.sprayAmt);
    for (let i = 0; i < k; i++) bits.push({ x: S.x - Math.sign(S.vx) * 1.2 + (Math.random() - 0.5), y: S.y + 1.5, vx: -S.vx * (0.25 + Math.random() * 0.25), vy: S.speed * 0.55, z: 0.3, vz: 6 + Math.random() * 5, life: 0.45 + Math.random() * 0.25, r: 0.25 + Math.random() * 0.3 });
  }
  if (LIFE.spill) {
    for (const r of S.ridges || []) {
      if (S.y < r.y0 + 2 || S.y > r.y1 - 2) continue;
      const { x: cx, half } = ridgeAt(r, S.y), off = S.x - cx;
      if (Math.abs(off) > half - (r.edge || 1.6) && S.speed > 6 && Math.random() < 0.55) {
        const sd = Math.sign(off) || 1;
        bits.push({ x: cx + sd * (half + 0.3), y: S.y + Math.random() * 1.5, vx: sd * (2 + Math.random() * 3), vy: S.speed * 0.15, z: 0, vz: 0, drop: 0, vd: 4 + Math.random() * 4, life: 0.7 + Math.random() * 0.4, r: 0.2 + Math.random() * 0.3 });
      }
      break;
    }
    for (const c of S.cornices || []) {
      if (c.spilt || S.y < c.y - 0.5 || S.y > c.y + 3) continue;
      c.spilt = true;
      for (let i = 0; i < 16; i++) bits.push({ x: S.x + (Math.random() - 0.5) * 6, y: c.y + Math.random(), vx: (Math.random() - 0.5) * 4, vy: S.speed * 0.2, z: 0, vz: 0, drop: 0, vd: 5 + Math.random() * 6, life: 0.8 + Math.random() * 0.5, r: 0.25 + Math.random() * 0.4 });
    }
  }
  if (LIFE.shake) for (const o of near) {
    if (o.shook || (o.kind && o.kind !== 'tree')) continue;
    if (Math.abs(o.y - S.y) < 2 && Math.abs(o.x - S.x) < 7) {
      o.shook = S.time;
      for (let i = 0; i < 14; i++) bits.push({ x: o.x + (Math.random() - 0.5) * 4, y: o.y - 2 + (Math.random() - 0.5) * 2, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 2, z: 4 + Math.random() * 5, vz: -2 - Math.random() * 3, life: 0.9 + Math.random() * 0.5, r: 0.2 + Math.random() * 0.35 });
    }
  }
}
// Snow blown off a tree's boughs in a gust: a few crumbs from (x, y), high up, drifting dir-ward.
export function shed(S, x, y, dir, n = 3) {
  const bits = bitsOf(S).bits;
  for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - 0.5) * 3, y: y - 1 + (Math.random() - 0.5) * 2, vx: dir * (5 + Math.random() * 6), vy: (Math.random() - 0.3) * 2, z: 5 + Math.random() * 6, vz: -1 - Math.random() * 2, life: 0.8 + Math.random() * 0.6, r: 0.15 + Math.random() * 0.25 });
}
export function lifeDraw(g, u, sx, sy, S) {
  for (const b of bitsOf(S).bits) {
    // a crumb falling down a drop sinks (drawn lower, smaller) as it goes further down
    const k = b.drop ? 1 / (1 + b.drop * 0.12) : 1;
    if (LIFE.sprayLook === 'shaded' && !b.drop) {
      // its shadow on the snow, further off the higher it flies (light from the upper left)
      g.fillStyle = `rgba(110,135,165,${Math.min(1, b.life * 2.2) * 0.3})`;
      g.beginPath(); g.arc(sx(b.x) + b.z * 0.45 * u, sy(b.y) + b.z * 0.25 * u, b.r * u * 1.1, 0, 7); g.fill();
    }
    g.fillStyle = `rgba(255,255,255,${Math.min(1, b.life * 2.2) * 0.95})`;
    g.beginPath(); g.arc(sx(b.x), sy(b.y) - b.z * u + (b.drop || 0) * 0.6 * u, b.r * u * k, 0, 7); g.fill();
  }
}
// How hard a flag's cloth is flapping after a skier went under it: 1 falling to 0.
export const flapOf = (f, now) => (f ? Math.max(0, Math.exp(-(now - f.at) * 3.5)) : 0);
// How a touched pole is tipped, as { ax, ay } in radians: ax to the side, ay down the hill.
// The pole is hinged at the snow on a spring, so the knock is a damped spring set going by
// one push: it swings the way the skier was going, past upright once or twice, and settles
// in under a second. One knocked flat ('down') goes over and stays.
// spring: rad/s it swings at; damp: how fast the swing dies; knock: how far a hit sends it.
export const POLE_SPRING = { spring: 13, damp: 3.4, knock: 1 };
export function poleTilt(hit, now) {
  if (!hit) return null;
  const d = Math.max(0, now - hit.at);
  const th = hit.mode === 'down' ? 1.45 * Math.min(1, d / 0.18)
    : (hit.a || 1) * 1.45 * POLE_SPRING.knock * Math.exp(-POLE_SPRING.damp * d) * Math.sin(POLE_SPRING.spring * d);
  if (Math.abs(th) < 0.002 && d > 0.2) return null;
  const ux = hit.ux != null ? hit.ux : hit.dir * 0.6, uy = hit.uy != null ? hit.uy : 0.8;
  return { ax: th * ux, ay: th * uy };
}
