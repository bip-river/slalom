// The Open hill's wild things, painted (slalomwild.js moves them): the grizzly and her den, a
// whiteout, the northern lights. Seen from above and behind, as the
// skier is: the sun from the upper left, her shadow down and to the right. In hill units (u px each).

const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FUR = { dark: '#4a2f1c', mid: '#74502f', lit: '#9a7148', tip: '#c9ad86', snout: '#b48c62', nose: '#1f1714' };

// A den under the snow: a low drift you'd only see if you looked (a shade darker on its downhill
// side, a thin dark slit where the snow has sagged over the way in, now and then a breath of
// steam). Once broken: the hole, its rim, the chunks thrown out round it.
export function drawDen(g, u, d, time, look = 1) {
  if (d.state === 'sleep') {
    const a = look;   // (the options page can make it easier to see: look > 1)
    const gr = g.createRadialGradient(-1.2 * u, -0.6 * u, 0, 0, 0, 4.6 * u);
    gr.addColorStop(0, `rgba(255,255,255,${0.5 * a})`); gr.addColorStop(0.55, `rgba(236,242,250,${0.2 * a})`); gr.addColorStop(1, 'rgba(236,242,250,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 4.6 * u, 2.1 * u, 0, 0, 7); g.fill();
    const sh = g.createRadialGradient(1.2 * u, 0.9 * u, 0, 1.2 * u, 0.9 * u, 3.6 * u);
    sh.addColorStop(0, `rgba(118,140,172,${0.16 * a})`); sh.addColorStop(1, 'rgba(118,140,172,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(1.0 * u, 0.8 * u, 3.6 * u, 1.5 * u, 0, 0, 7); g.fill();
    // the slit, faint
    g.strokeStyle = `rgba(70,82,104,${0.2 * a})`; g.lineWidth = 0.22 * u; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.9 * u, 1.05 * u); g.quadraticCurveTo(0, 1.45 * u, 0.9 * u, 1.05 * u); g.stroke();
    // breath, now and then, rising off it
    const ph = (time + hash(d.n) * 4) % 4.2;
    if (ph < 1.1) {
      const k = ph / 1.1;
      for (let i = 0; i < 3; i++) {
        const t = clamp(k * 1.4 - i * 0.2, 0, 1);
        if (t <= 0) continue;
        g.fillStyle = `rgba(245,248,252,${0.28 * (1 - t) * a})`;
        g.beginPath(); g.arc((0.2 + i * 0.3 + t * 0.8) * u, (1.1 - t * 2.4) * u, (0.35 + t * 0.6) * u, 0, 7); g.fill();
      }
    }
    return;
  }
  // broken: the hole and its rim
  const e = time - (d.at || 0);
  g.fillStyle = 'rgba(110,135,165,.25)'; g.beginPath(); g.ellipse(0.3 * u, 0.4 * u, 3.0 * u, 1.6 * u, 0, 0, 7); g.fill();
  const hg = g.createRadialGradient(0, 0.5 * u, 0, 0, 0.3 * u, 2.1 * u);
  hg.addColorStop(0, '#1e1916'); hg.addColorStop(0.7, '#3b3330'); hg.addColorStop(1, '#6a6670');
  g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0.3 * u, 2.0 * u, 1.05 * u, 0, 0, 7); g.fill();
  // the rim: a broken lip of snow, thicker on the uphill side
  g.fillStyle = '#fbfaf5';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, r = 0.35 + 0.25 * hash(d.n + i);
    g.beginPath(); g.ellipse(Math.cos(a) * 2.1 * u, (0.3 + Math.sin(a) * 1.15) * u - (Math.sin(a) < 0 ? 0.15 * u : 0), r * 1.3 * u, r * 0.8 * u, 0, 0, 7); g.fill();
  }
  // the chunks: thrown out as it broke, then lying round it
  for (let i = 0; i < 14; i++) {
    const a = hash(d.n * 3 + i) * Math.PI * 2, R = 2.6 + 3.6 * hash(d.n + i * 1.7), s = 0.25 + 0.4 * hash(d.n * 1.3 + i);
    const t = clamp(e / 0.55, 0, 1), z = Math.sin(t * Math.PI) * (1.5 + 2 * hash(i)) ;
    const x = Math.cos(a) * R * (0.25 + 0.75 * t), y = Math.sin(a) * R * 0.55 * (0.25 + 0.75 * t) - z;
    g.fillStyle = 'rgba(126,150,178,.35)'; g.beginPath(); g.ellipse(x * u + 0.2 * u, (Math.sin(a) * R * 0.55 * (0.25 + 0.75 * t) + 0.2) * u, s * 1.2 * u, s * 0.6 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfaf5'; g.beginPath(); g.ellipse(x * u, y * u, s * 1.2 * u, s * 0.8 * u, a, 0, 7); g.fill();
  }
}

// one leg, from the hip at (x, y), reaching `reach` along the body (+ forward), the paw and claws
function leg(g, u, x, y, reach, front) {
  const px = x * 1.05, py = y + reach;
  g.strokeStyle = FUR.dark; g.lineWidth = 1.15 * u; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x * u, y * u); g.lineTo(px * u, py * u); g.stroke();
  g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(px * u, (py + 0.25) * u, 0.62 * u, 0.5 * u, 0, 0, 7); g.fill();
  if (front) {
    g.strokeStyle = '#e8dcc4'; g.lineWidth = 0.1 * u;
    g.beginPath(); for (const o of [-0.35, 0, 0.35]) { g.moveTo((px + o) * u, (py + 0.6) * u); g.lineTo((px + o * 1.2) * u, (py + 1.0) * u); } g.stroke();
  }
}
// the head, facing +y: ears, the broad brow, the long snout, the nose; roar: 0..1, the jaw open
function head(g, u, y, roar, tilt = 0) {
  g.save(); g.translate(0, y * u); g.rotate(tilt);
  for (const s of [-1, 1]) { g.fillStyle = FUR.dark; g.beginPath(); g.arc(s * 0.95 * u, -0.55 * u, 0.45 * u, 0, 7); g.fill(); g.fillStyle = FUR.mid; g.beginPath(); g.arc(s * 0.95 * u, -0.5 * u, 0.22 * u, 0, 7); g.fill(); }
  const hg = g.createRadialGradient(-0.4 * u, -0.2 * u, 0, 0, 0, 1.5 * u);
  hg.addColorStop(0, FUR.lit); hg.addColorStop(1, FUR.dark);
  g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, 1.3 * u, 1.35 * u, 0, 0, 7); g.fill();
  if (roar > 0) {
    // the jaw dropped open: dark mouth, pale teeth, as she roars
    g.fillStyle = '#5a1e1a'; g.beginPath(); g.ellipse(0, 1.55 * u, 0.6 * u, (0.45 + 0.45 * roar) * u, 0, 0, 7); g.fill();
    g.fillStyle = '#f1ead8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.35 * u, 1.2 * u); g.lineTo(s * 0.25 * u, (1.45 + 0.1 * roar) * u); g.lineTo(s * 0.15 * u, 1.2 * u); g.fill(); }
  }
  g.fillStyle = FUR.snout; g.beginPath(); g.ellipse(0, 1.15 * u, 0.62 * u, 0.78 * u, 0, 0, 7); g.fill();
  g.fillStyle = FUR.nose; g.beginPath(); g.ellipse(0, 1.75 * u, 0.32 * u, 0.22 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#120d0b'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.48 * u, 0.15 * u, 0.13 * u, 0, 7); g.fill(); }
  g.restore();
}
// fur: a few strokes along the back, grizzled tips over the hump
function fur(g, u, n) {
  g.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = (hash(n + i) - 0.5) * 3.2, y = -3.4 + hash(n * 2 + i) * 6.2, l = 0.5 + 0.4 * hash(i);
    const hump = Math.max(0, 1 - Math.abs(y - 1.1) / 1.6);
    g.strokeStyle = hump > 0.3 && hash(n + i * 3) < 0.7 ? `rgba(214,192,156,${0.35 + 0.3 * hump})` : 'rgba(40,24,14,.35)';
    g.lineWidth = 0.12 * u; g.beginPath(); g.moveTo(x * u, y * u); g.lineTo((x + (hash(i) - 0.5) * 0.3) * u, (y - l) * u); g.stroke();
  }
}

// The bear, at the origin, as she is now: B from slalomwild.js (phase, face, gait), wake 0..1,
// crouch 0..1 (gathering to spring), leap 0..1 (in the air).
export function drawBear(g, u, B, time, wake, calm = false, crouch = 0, leap = 0) {
  const run = B.phase !== 'wake';
  const air = B.phase === 'lunge' ? Math.sin(leap * Math.PI) : 0;
  // her shadow on the snow, down and to the right (further off, and smaller, while she's in the air)
  if (wake > 0.17) { g.fillStyle = `rgba(110,135,165,${0.28 - 0.1 * air})`; g.beginPath(); g.ellipse((1.3 + 2.6 * air) * u, (1.1 + 2.2 * air) * u, (2.6 - 0.6 * air) * u, (4.0 - 0.8 * air) * u, -B.face, 0, 7); g.fill(); }
  g.save();
  g.rotate(-(run ? B.face : 0));
  if (!run) {
    // waking: her head out of the hole, a shake of snow off it, then up on her feet with a roar
    if (wake < 0.17) { g.restore(); return; }
    if (wake < 0.5) {
      const k = (wake - 0.17) / 0.33;
      g.save(); g.scale(0.55 + 0.45 * k, 0.55 + 0.45 * k);
      // snow still on her head
      head(g, u, 0.6, 0);
      g.fillStyle = 'rgba(251,250,245,.9)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((hash(i) - 0.5) * 1.6 * u, (0.2 + hash(i + 4) * 0.6) * u, 0.45 * u, 0.3 * u, 0, 0, 7); g.fill(); }
      g.restore(); g.restore(); return;
    }
    const shake = wake < 0.72 ? (calm ? 0 : Math.sin(time * 38) * 0.35 * (1 - (wake - 0.5) / 0.22)) : 0;
    const up = wake < 0.72 ? 0.85 : 0.85 + 0.15 * (wake - 0.72) / 0.28;
    g.scale(up, up);
    body(g, u, B, 0, true);
    head(g, u, 3.7, wake >= 0.72 ? Math.sin(clamp((wake - 0.72) / 0.28, 0, 1) * Math.PI) : 0, shake);
    if (wake < 0.72 && !calm) {
      // the snow she shakes off, flung out round her
      g.fillStyle = 'rgba(251,250,245,.85)';
      for (let i = 0; i < 10; i++) { const a = hash(i * 1.9) * Math.PI * 2, r = 2.2 + ((time * 9 + i) % 3); g.beginPath(); g.arc(Math.cos(a) * r * u, (2.4 + Math.sin(a) * r * 0.7) * u, 0.22 * u, 0, 7); g.fill(); }
    }
    if (wake >= 0.72) breath(g, u, (wake - 0.72) / 0.28, 6, 0.45);
    g.restore(); return;
  }
  const lunge = B.phase === 'lunge', miss = B.phase === 'miss', gather = B.phase === 'gather', got = B.phase === 'got', leave = B.phase === 'leave';
  // snow kicked up behind her (a burst as she springs; a spray as she skids)
  if (!calm && !got) {
    const n = miss ? 9 : gather ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const t = (B.gait * (miss ? 1.2 : 0.5) + i / n) % 1, side = miss ? (hash(i) - 0.5) * 7 : (hash(i) - 0.5) * 2.5;
      g.fillStyle = `rgba(250,250,246,${(miss ? 0.75 : 0.55) * (1 - t)})`; g.beginPath(); g.arc(side * u, (miss ? 2.5 + t * 3 : -4 - t * 3) * u, (0.3 + t * (miss ? 1 : 0.6)) * u, 0, 7); g.fill();
    }
  }
  g.save();
  if (gather) g.scale(1 + 0.08 * crouch, 1 - 0.16 * crouch);       // low, bunched up
  if (lunge) g.scale(1 + 0.18 * air, 1 + 0.22 * air);              // in the air, nearer you
  if (miss) g.rotate(Math.sin(Math.min(1, B.gait) * 3) * 0.35);    // slewing round in the skid
  body(g, u, B, lunge ? 1 : miss ? -1 : gather ? -0.5 * crouch : 0, got || leave && B.got);
  head(g, u, 3.9 + (lunge ? 0.6 : 0) + (gather ? -0.4 * crouch : 0) + (got ? 0.3 : 0), lunge ? 1 : gather ? 0.35 * crouch : 0, miss ? Math.sin(time * 20) * 0.15 : got ? Math.sin(time * 2.2) * 0.25 : 0);
  g.restore();
  // her breath in the cold: a growl as she gathers, a huff standing over you
  if (gather && !calm) breath(g, u, crouch, 5.2, 0.5);
  if (got && !calm) breath(g, u, (time * 0.8) % 1, 5, 0.4);
  g.restore();
}
// puffs of breath ahead of her muzzle, k 0..1 through one breath
function breath(g, u, k, at, a) {
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(244,247,252,${a * (1 - k)})`; g.beginPath(); g.arc((hash(i) - 0.5) * 1.6 * u, (at + k * 3 + i * 0.7) * u, (0.6 + k + i * 0.2) * u, 0, 7); g.fill(); }
}
// legs, body, hump: stretch 1 for a lunge (reaching out), -1 for a skid
function body(g, u, B, stretch, standing) {
  const s = Math.sin(B.gait * 2.2), c = Math.cos(B.gait * 2.2);
  const fr = standing ? 0.4 : 1.2 * s + stretch * 1.2, bk = standing ? -0.3 : -1.2 * s - 0.2;
  // legs under her: a gallop (fronts together, backs together, opposite), splayed in a skid
  for (const sd of [-1, 1]) {
    leg(g, u, sd * (1.55 + (stretch < 0 ? 0.5 : 0)), 1.6, fr + sd * 0.15 * c, true);
    leg(g, u, sd * (1.45 + (stretch < 0 ? 0.4 : 0)), -2.4, bk - sd * 0.15 * c, false);
  }
  // the body: long, heavy, lit on its left
  const bg = g.createRadialGradient(-0.8 * u, 0, 0, 0, 0, 4 * u);
  bg.addColorStop(0, FUR.lit); bg.addColorStop(0.6, FUR.mid); bg.addColorStop(1, FUR.dark);
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, -0.4 * u, 2.15 * u, (3.6 + stretch * 0.3) * u, 0, 0, 7); g.fill();
  // the grizzly's hump over her shoulders, silver-tipped
  const hg = g.createRadialGradient(-0.4 * u, 1.0 * u, 0, 0, 1.1 * u, 1.9 * u);
  hg.addColorStop(0, FUR.tip); hg.addColorStop(0.5, FUR.lit); hg.addColorStop(1, 'rgba(116,80,47,0)');
  g.fillStyle = hg; g.beginPath(); g.ellipse(0, 1.1 * u, 1.9 * u, 1.4 * u, 0, 0, 7); g.fill();
  fur(g, u, B.seed || 1);
  // the stubby tail
  g.fillStyle = FUR.dark; g.beginPath(); g.arc(0, -4.0 * u, 0.35 * u, 0, 7); g.fill();
}

// She's behind you, off the top of the screen: a warning at the top edge where she is, closer
// the brighter. x: across, in px; k: 0 far .. 1 near.
// alarm: she's crouching to spring (or in the air): the glow goes red and quickens.
export function drawBehind(g, u, x, k, time, alarm = false) {
  const r = (2.2 + 1.2 * k + (alarm ? 0.8 : 0)) * u, a = 0.35 + 0.5 * k, pulse = 0.85 + 0.15 * Math.sin(time * (alarm ? 22 : 9));
  const gr = g.createRadialGradient(x, 0, 0, x, 0, r * 2.4), c = alarm ? '196,52,32' : '122,62,30';
  gr.addColorStop(0, `rgba(${c},${(alarm ? 0.7 : 0.45) * a * pulse})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, 0, r * 2.4, r * 1.6, 0, 0, Math.PI); g.fill();
  // a paw print, pointing down at you
  g.fillStyle = `rgba(60,34,20,${a})`;
  g.beginPath(); g.ellipse(x, r * 0.75, r * 0.42, r * 0.34, 0, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; g.beginPath(); g.arc(x + t * r * 0.48, r * (1.25 - 0.08 * Math.abs(t) * 0) + Math.abs(t) * r * -0.12, r * 0.13, 0, 7); g.fill(); }
}

// A whiteout: the hill fades to white ahead of you, thick from `see` units below you on. k: how
// thick here (fogAt), yAt: the skier's height on the screen in px; see: in units.
export function drawFog(g, w, h, u, yAt, k, see, time) {
  if (k <= 0.01) return;
  // the white, thin round you, thick ahead (and behind, a little)
  const gr = g.createLinearGradient(0, 0, 0, h);
  const at = clamp(yAt / h, 0, 1), near = clamp((yAt + see * u * 0.35) / h, 0, 1), far = clamp((yAt + see * u) / h, 0, 1);
  gr.addColorStop(0, `rgba(242,245,249,${k * 0.8})`);
  gr.addColorStop(Math.max(0, at - 0.12), `rgba(242,245,249,${k * 0.45})`);
  gr.addColorStop(at, `rgba(242,245,249,${k * 0.18})`);
  gr.addColorStop(Math.max(at, near), `rgba(242,245,249,${k * 0.4})`);
  gr.addColorStop(Math.max(at, far), `rgba(242,245,249,${k})`);
  gr.addColorStop(1, `rgba(242,245,249,${k})`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // the cloud drifting through: soft banks of brighter white moving across
  for (let i = 0; i < 5; i++) {
    const x = ((time * (6 + i * 2) * u + i * 211) % (w + 300)) - 150, y = (0.2 + 0.16 * i) * h;
    const c = g.createRadialGradient(x, y, 0, x, y, 120 + 30 * i);
    c.addColorStop(0, `rgba(255,255,255,${0.22 * k})`); c.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = c; g.fillRect(x - 160, y - 160, 320, 320);
  }
  // snow blowing through it, sideways on the wind: near flakes big and quick, far ones fine
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const near = hash(i * 1.7) , sp = (40 + 70 * near) * u * 0.25, len = (2 + 6 * near) * (u / 4);
    const x = ((hash(i) * (w + 80) + time * sp) % (w + 80)) - 40, y = ((hash(i * 3.1) * h + time * (8 + 10 * near) * u * 0.25 + Math.sin(time * 2 + i) * 6) % h);
    g.strokeStyle = near > 0.6 ? `rgba(255,255,255,${0.75 * k})` : `rgba(206,216,230,${0.5 * k})`;
    g.lineWidth = 0.6 + 1.4 * near;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - len, y - len * 0.25); g.stroke();
  }
}
// In a whiteout the course crews' markers still show: the next gate's flag tops, a dot of its
// colour on each, through the white (so you've something to steer by)
export function drawFogMarks(g, u, pts, color, k, time) {
  if (k <= 0.05) return;
  for (const [x, y] of pts) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 3);
    g.fillStyle = color; g.globalAlpha = Math.min(1, k * 0.8) * pulse;
    g.beginPath(); g.moveTo(x, y - 0.9 * u); g.lineTo(x + 0.7 * u, y); g.lineTo(x, y + 0.9 * u); g.lineTo(x - 0.7 * u, y); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
}

// The northern lights over the hill at night: curtains of green fading to violet along their tops,
// slowly folding; a shooting star now and then. a: how much of the night it is (0..1).
export function drawAurora(g, w, h, a, time, seed = 1) {
  if (a <= 0.01) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  // its light on the snow first: a faint green wash, brighter up the hill, drifting with the bands
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, `rgba(70,200,150,${0.1 * a})`); wash.addColorStop(0.5, `rgba(70,180,150,${0.04 * a})`); wash.addColorStop(1, 'rgba(70,180,150,0)');
  g.fillStyle = wash; g.fillRect(0, 0, w, h);
  // then the curtains: soft folded ribbons, green at their foot fading to violet above, each one
  // smooth (one shape, so no seams), with fine rays combed through them
  for (let c = 0; c < 3; c++) {
    const base = h * (0.1 + 0.09 * c), amp = h * 0.045, ph = seed * 1.7 + c * 2.1, len = h * (0.16 - 0.025 * c);
    const at = x => base + amp * (Math.sin(x * 0.011 + time * 0.22 + ph) + 0.45 * Math.sin(x * 0.029 - time * 0.37 + ph * 2));
    const tall = x => len * (0.7 + 0.3 * Math.sin(x * 0.017 + time * 0.5 + c));
    const al = a * (0.16 - 0.035 * c);
    // drawn in narrow columns edge to edge (never overlapping, so no seams), each column's
    // light following the fold, so the top and the foot both fade right out
    for (let x = 0; x < w; x += 4) {
      const y = at(x + 2), t = tall(x + 2);
      const gr = g.createLinearGradient(0, y - t, 0, y + 8);
      gr.addColorStop(0, 'rgba(150,90,210,0)'); gr.addColorStop(0.45, `rgba(140,100,215,${al * 0.45})`); gr.addColorStop(0.8, `rgba(90,230,160,${al})`); gr.addColorStop(0.9, `rgba(170,255,200,${al * 0.9})`); gr.addColorStop(1, 'rgba(90,230,160,0)');
      g.fillStyle = gr; g.fillRect(x, y - t, 4, t + 8);
    }
    // the rays: fine, uneven, shimmering along the curtain
    g.lineWidth = 1.2; g.lineCap = 'round';
    for (let i = 0; i < w / 9; i++) {
      const x = (i * 9 + hash(seed + c * 31 + i) * 9 + time * (6 + 4 * c)) % (w + 40) - 20, sh = 0.5 + 0.5 * Math.sin(time * (1.5 + hash(i + c)) + i * 1.3);
      if (sh < 0.35) continue;
      const y = at(x), t = tall(x) * (0.6 + 0.4 * hash(i * 3 + c));
      const rg = g.createLinearGradient(0, y - t, 0, y + 3);
      rg.addColorStop(0, 'rgba(160,120,230,0)'); rg.addColorStop(0.8, `rgba(150,255,200,${al * 0.7 * sh})`); rg.addColorStop(1, 'rgba(150,255,200,0)');
      g.strokeStyle = rg; g.beginPath(); g.moveTo(x, y - t); g.lineTo(x, y + 3); g.stroke();
    }
  }
  // a shooting star: one every 9 s or so, a quick streak across the top
  const P = 9, k = (time % P) / 0.7, n = Math.floor(time / P);
  if (k < 1) {
    const x0 = w * (0.15 + 0.6 * hash(seed + n)), y0 = h * (0.05 + 0.12 * hash(seed * 2 + n)), L = w * 0.25;
    const x = x0 + L * k, y = y0 + L * 0.35 * k;
    const gr = g.createLinearGradient(x - 60, y - 21, x, y);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${0.9 * a * (1 - k * 0.6)})`);
    g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 60, y - 21); g.lineTo(x, y); g.stroke();
  }
  g.restore();
}
