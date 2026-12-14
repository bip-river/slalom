// Slalom's blind crests: the slope rises to a rounded top and falls away beyond it, so the
// skier can't see the far side until they're nearly on top. Jack (2026-12-11): "not even
// clear to me that is what it is". Ways of drawing one, switchable until he picks:
//   near    'rise' (the slope up to the top catches the light and its contour lines bunch
//           toward the top, as a hill does), 'none' (as before)
//   far     'view' (over the top you see only the far valley: pale peaks and a hazy floor
//           far below, so the hill plainly drops away), 'drop' (the far side shows, but in
//           shadow and foreshortened, coming up into view as you near the top),
//           'fade' (Jack, 2026-12-11: in between: shadow just over the top, fading fast
//           into snow, so the ground plainly falls away but nothing ahead shows),
//           'haze' (as before: a white veil)
//   lip     'round' (a soft, rounded top lit on its near side with shadow behind it),
//           'line' (as before: a thin white strip)
//   post    'sign' (a yellow warning diamond with an arrow, on a post, as real ski areas
//           mark a blind spot), 'poles' (crossed orange bamboo poles and an arrow board),
//           'arrow' (as before: a small brass arrow board)
//   tracks  true: earlier skiers' tracks run up to the top and vanish over it
//   float   true: a short lift over the top, drawn only (Jack: "try it")
//   label   true: "Blind crest" beside the first crest of a run (Jack: once)
//   reveal  how far before the top the far side starts to show, in hill units (6 to 20)
import { layer } from './slalompaper.js';
import { KIT, drawCrestSign } from './slalomkit.js';

// Jack's picks (2026-12-11): fade, rise, round, sign, tracks, float on, far side shows from
// 15 (was 10), and no label: How to play says what a crest is instead.
export const CREST = { near: 'rise', far: 'fade', lip: 'round', post: 'sign', tracks: true, float: true, label: false, reveal: 15 };
export const CREST_V1 = { near: 'none', far: 'haze', lip: 'line', post: 'arrow', tracks: false, float: false, label: false, reveal: 10 };
export const setCrest = o => Object.assign(CREST, o);

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const INK = '#1c1917', BRASS = '#c9a55b';

// How hidden the far side is, 1 far off to 0 on top, for a skier at hill distance y.
export const hideOf = (c, y) => Math.max(0, Math.min(1, (c.y - 2 - y) / CREST.reveal));

const lipY = (c, y, u) => x => y + Math.sin(x * 0.21 + c.y) * 0.8 * u;

// Under everything standing: the rise up to the top, the top itself, the tracks.
export function ground(g, u, c, sx, sy, w) {
  const y = sy(c.y), lip = lipY(c, y, u);
  if (CREST.near === 'rise') {
    // light on the rising slope, strongest just below the top
    // a faint blue shade low on the rise, brightening to full light at the top
    const rise = 26 * u, glow = g.createLinearGradient(0, y - rise, 0, y);
    glow.addColorStop(0, 'rgba(196,210,226,0)'); glow.addColorStop(0.45, 'rgba(196,210,226,.32)'); glow.addColorStop(0.85, 'rgba(255,253,246,.7)'); glow.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = glow; g.fillRect(0, y - rise, w, rise);
    // contour lines: further apart down the slope, bunching up toward the top
    // drawn as wind-carved ridges in the snow: each a soft shade under a lit crest, broken
    // here and there, so it reads as snow shaped by the hill and not as lines on a map
    g.lineCap = 'round'; g.setLineDash([]);
    for (const d of [1.6, 3.6, 6.4, 10.4, 15.6]) {
      const at = x => lip(x) - d * u + Math.sin(x * 0.13 + d) * 0.4 * u + Math.sin(x * 0.57 + d * 3) * 0.15 * u, k = 1 - d / 22;
      for (const [dy, col, lw] of [[0, `rgba(118,146,178,${(0.34 * k).toFixed(3)})`, 0.3], [-0.24 * u, `rgba(255,255,255,${(0.9 * k).toFixed(3)})`, 0.14]]) {
        g.strokeStyle = col; g.lineWidth = lw * u; g.beginPath();
        let on = false;
        for (let x = -1; x <= 101; x += 1) {
          const gap = Math.sin(x * 0.29 + d * 7.1) + Math.sin(x * 0.11 + d) > 1.3;
          if (gap) { on = false; continue; }
          on ? g.lineTo(sx(x), at(x) + dy) : g.moveTo(sx(x), at(x) + dy); on = true;
        }
        g.stroke();
      }
    }
    g.setLineDash([]);
  }
  if (CREST.tracks) {
    // two old tracks run up to the top and vanish over it
    for (const [x0, bend] of [[c.x - 14 - hash(c.y) * 8, 4], [c.x + 10 + hash(c.y + 1) * 10, -3]]) {
      for (const off of [-0.45, 0.45]) {
        const fade = g.createLinearGradient(0, y - 26 * u, 0, y);
        fade.addColorStop(0, 'rgba(150,172,195,0)'); fade.addColorStop(1, 'rgba(150,172,195,.6)');
        g.strokeStyle = fade; g.lineWidth = 0.22 * u;
        g.beginPath(); g.moveTo(sx(x0 + off), y - 26 * u); g.quadraticCurveTo(sx(x0 + bend + off), y - 12 * u, sx(x0 + bend * 0.4 + off), lip(x0 + bend * 0.4));
        g.stroke();
      }
    }
  }
  if (CREST.lip === 'round') {
    // the top: a band of bright snow fading up the slope, then a soft shadow where it rolls away
    const sh = g.createLinearGradient(0, y, 0, y + 3.2 * u);
    sh.addColorStop(0, 'rgba(120,145,172,.55)'); sh.addColorStop(1, 'rgba(120,145,172,0)');
    g.fillStyle = sh;
    g.beginPath(); g.moveTo(0, lip(0)); for (let x = 0; x <= 100; x += 1) g.lineTo(sx(x), lip(x)); g.lineTo(w, y + 3.2 * u); g.lineTo(0, y + 3.2 * u); g.fill();
    layer(g, u, () => {
      g.moveTo(0, lip(0) - 1.8 * u);
      for (let x = 0; x <= 100; x += 1) g.lineTo(sx(x), lip(x) - 1.8 * u);
      for (let x = 100; x >= 0; x -= 1) g.lineTo(sx(x), lip(x) + (0.15 + 0.25 * Math.sin(x * 0.9 + c.y) * Math.sin(x * 0.37)) * u);
      g.closePath();
    }, 'snow', '#ffffff', 0.35);
  } else {
    g.fillStyle = 'rgba(126,150,172,.42)';
    g.beginPath(); g.moveTo(0, lip(0));
    for (let x = 0; x <= 100; x += 5) g.lineTo(sx(x), lip(x));
    g.lineTo(w, y + 2.4 * u); g.lineTo(0, y + 2.4 * u); g.fill();
    layer(g, u, () => {
      g.moveTo(0, lip(0) - 1.4 * u);
      for (let x = 0; x <= 100; x += 5) g.lineTo(sx(x), lip(x) - 1.4 * u);
      for (let x = 100; x >= 0; x -= 5) g.lineTo(sx(x), lip(x) + 0.2 * u);
      g.closePath();
    }, 'snow', '#ffffff', 0.6);
  }
}

// Over everything: what hides the far side while the skier is still below the top.
export function veil(g, u, c, sx, sy, w, hide) {
  if (!(hide > 0)) return;
  const y = sy(c.y), far = (c.far ? 120 : 72) * u, top = y + (CREST.lip === 'round' ? 0.6 : 2.4) * u;
  if (CREST.far === 'view') {
    // the far valley: a pale sky-blue floor far below, a ridge of peaks, mist between
    g.save(); g.globalAlpha = hide;
    const sky = g.createLinearGradient(0, top, 0, top + far);
    sky.addColorStop(0, '#d9e4ef'); sky.addColorStop(0.12, '#e6edf4'); sky.addColorStop(0.85, '#eef2f6'); sky.addColorStop(1, 'rgba(238,242,246,0)');
    g.fillStyle = sky; g.fillRect(0, top, w, far);
    // distant peaks, two ranges, the nearer one darker and lower; snow on their tops
    for (const [k, col, hgt, base] of [[0, '#c3d1df', 13, 17], [1, '#a9bccf', 8, 22]]) {
      const pts = [];
      for (let x = -6, i = 0; x <= 108; x += 7 + hash(c.y + i * 3 + k) * 8, i++) pts.push([x, base - hgt * (0.35 + 0.65 * hash(c.y * 0.7 + i + k * 9)), x + 3.5 + hash(i + k) * 3]);
      g.fillStyle = col; g.beginPath(); g.moveTo(0, top + base * u);
      for (const [x, h, x2] of pts) { g.lineTo(sx(x), top + h * u); g.lineTo(sx(x2), top + (h + (base - h) * 0.55) * u); }
      g.lineTo(w, top + base * u); g.lineTo(w, top + (base + 14) * u); g.lineTo(0, top + (base + 14) * u); g.closePath(); g.fill();
      if (k === 0) {
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (const [x, h] of pts) { const d = (base - h) * 0.32; g.beginPath(); g.moveTo(sx(x), top + h * u); g.lineTo(sx(x + d * 0.5), top + (h + d) * u); g.lineTo(sx(x - d * 0.45), top + (h + d) * u); g.closePath(); g.fill(); }
      }
    }
    // the valley floor far below: tiny dark trees in the haze
    g.fillStyle = 'rgba(90,120,140,.35)';
    for (let i = 0; i < 40; i++) { const x = hash(c.y + i) * 100, yy = top + (31 + hash(c.y + i + 0.5) * 8) * u; g.fillRect(sx(x), yy, 0.35 * u, 0.7 * u); }
    const mist = g.createLinearGradient(0, top + 24 * u, 0, top + 44 * u);
    mist.addColorStop(0, 'rgba(238,242,246,0)'); mist.addColorStop(1, 'rgba(238,242,246,1)');
    g.fillStyle = mist; g.fillRect(0, top + 24 * u, w, 20 * u);
    g.fillStyle = '#eef2f6'; g.fillRect(0, top + 44 * u, w, far - 56 * u);
    g.restore();
  } else if (CREST.far === 'fade') {
    // shadow where the ground rolls away, fading in a few steps into plain snow that hides
    // all of the far side; as the skier nears the top the whole of it thins away
    const f = g.createLinearGradient(0, top, 0, top + far);
    f.addColorStop(0, `rgba(150,170,194,${hide})`); f.addColorStop(0.05, `rgba(192,207,222,${hide})`);
    f.addColorStop(0.14, `rgba(232,238,244,${hide})`); f.addColorStop(0.8, `rgba(241,245,248,${hide})`); f.addColorStop(1, 'rgba(241,245,248,0)');
    g.fillStyle = f; g.fillRect(0, top, w, far);
  } else if (CREST.far === 'drop') {
    // the far side in shadow, its top part hidden; the hidden part shrinks as the skier nears
    const hid = far * hide;
    const sh = g.createLinearGradient(0, top, 0, top + hid);
    sh.addColorStop(0, `rgba(150,170,192,${0.85 * hide})`); sh.addColorStop(0.5, `rgba(205,217,229,${0.9 * hide})`); sh.addColorStop(1, 'rgba(240,244,247,0)');
    g.fillStyle = sh; g.fillRect(0, top, w, hid);
  } else {
    const fall = g.createLinearGradient(0, y, 0, y + far);
    fall.addColorStop(0, `rgba(222,230,238,${hide})`); fall.addColorStop(0.12, `rgba(240,244,247,${hide})`);
    fall.addColorStop(0.8, `rgba(240,244,247,${hide})`); fall.addColorStop(1, 'rgba(240,244,247,0)');
    g.fillStyle = fall; g.fillRect(0, top, w, far);
  }
}

// Stands on the top: what tells the skier a crest is here and which way the next gate is.
// The canvas's pixels to a css px (for sprites, which are painted at the screen's own sharpness).
const dprOf = g => { const m = g.getTransform ? g.getTransform() : null; return m ? Math.max(1, Math.round(Math.hypot(m.a, m.b) * 4) / 4) : 1; };
export function post(g, u, c, sx, sy, first = false) {
  const y = sy(c.y), d = c.side;
  g.save(); g.translate(sx(c.x), y);
  if (first && CREST.label) {
    // the first crest of a run says what it is, on a paper tag on the side away from the arrow
    g.save();
    g.font = `700 ${2.3 * u}px "Source Sans 3", system-ui, sans-serif`; g.textBaseline = 'middle';
    const t = 'Blind crest', tw = g.measureText(t).width, px = -d * (3.2 * u) - (d > 0 ? tw + 1.6 * u : 0);
    layer(g, u, () => g.roundRect(px, -12.4 * u, tw + 1.6 * u, 3.2 * u, 0.6 * u), 'base', '#fffdf6', 0.5);
    g.fillStyle = INK; g.fillText(t, px + 0.8 * u, -10.8 * u);
    g.restore();
  }
  if (CREST.post === 'sign' && KIT.crests === 'paint') drawCrestSign(g, u * 1.3, d, dprOf(g));
  else if (CREST.post === 'sign') {
    g.scale(1.3, 1.3);
    // a yellow warning diamond with a black arrow, on a dark post
    layer(g, u, () => g.rect(-0.3 * u, -6.6 * u, 0.6 * u, 6.8 * u), 'base', '#3d3a36', 0.6);
    layer(g, u, () => { g.moveTo(0, -12 * u); g.lineTo(3 * u, -9 * u); g.lineTo(0, -6 * u); g.lineTo(-3 * u, -9 * u); g.closePath(); }, 'accent', '#f2c230', 0.9);
    g.strokeStyle = INK; g.lineWidth = 0.28 * u; g.beginPath(); g.moveTo(0, -11.5 * u); g.lineTo(2.5 * u, -9 * u); g.lineTo(0, -6.5 * u); g.lineTo(-2.5 * u, -9 * u); g.closePath(); g.stroke();
    g.fillStyle = INK; g.beginPath();
    g.moveTo(-d * 1.3 * u, -9.35 * u); g.lineTo(d * 0.2 * u, -9.35 * u); g.lineTo(d * 0.2 * u, -10.2 * u); g.lineTo(d * 1.6 * u, -9 * u); g.lineTo(d * 0.2 * u, -7.8 * u); g.lineTo(d * 0.2 * u, -8.65 * u); g.lineTo(-d * 1.3 * u, -8.65 * u); g.closePath(); g.fill();
  } else if (CREST.post === 'poles') {
    // crossed orange bamboo poles (a blind spot, in ski-area marking) and an arrow board
    for (const s of [-1, 1]) layer(g, u, () => { g.moveTo(s * 2.2 * u, 0.2 * u); g.lineTo(s * 2.2 * u + 0.5 * u, 0.2 * u); g.lineTo(-s * 2.2 * u + 0.5 * u, -8 * u); g.lineTo(-s * 2.2 * u, -8 * u); g.closePath(); }, 'base', '#e86a1c', 0.5);
    layer(g, u, () => { g.moveTo(-d * 2 * u, -10.4 * u); g.lineTo(d * 1.6 * u, -10.4 * u); g.lineTo(d * 3.2 * u, -8.4 * u); g.lineTo(d * 1.6 * u, -6.4 * u); g.lineTo(-d * 2 * u, -6.4 * u); g.closePath(); }, 'accent', '#f2c230', 0.8);
    g.fillStyle = INK; g.beginPath(); g.moveTo(-d * 1 * u, -8.7 * u); g.lineTo(d * 1.2 * u, -8.7 * u); g.lineTo(d * 1.2 * u, -9.5 * u); g.lineTo(d * 2.3 * u, -8.4 * u); g.lineTo(d * 1.2 * u, -7.3 * u); g.lineTo(d * 1.2 * u, -8.1 * u); g.lineTo(-d * 1 * u, -8.1 * u); g.closePath(); g.fill();
  } else {
    layer(g, u, () => g.rect(-0.3 * u, -6 * u, 0.6 * u, 6.2 * u), 'base', '#6b4526', 0.6);
    layer(g, u, () => { g.moveTo(-d * 1.6 * u, -7.6 * u); g.lineTo(d * 1.4 * u, -7.6 * u); g.lineTo(d * 2.8 * u, -5.7 * u); g.lineTo(d * 1.4 * u, -3.8 * u); g.lineTo(-d * 1.6 * u, -3.8 * u); g.closePath(); }, 'accent', BRASS, 0.8);
    layer(g, u, () => { g.moveTo(-d * 0.8 * u, -6.0 * u); g.lineTo(d * 1.0 * u, -6.0 * u); g.lineTo(d * 1.0 * u, -6.8 * u); g.lineTo(d * 2.0 * u, -5.7 * u); g.lineTo(d * 1.0 * u, -4.6 * u); g.lineTo(d * 1.0 * u, -5.4 * u); g.lineTo(-d * 0.8 * u, -5.4 * u); g.closePath(); }, 'accent', INK, 0.15);
  }
  g.restore();
}

// A short lift over the top, for drawing only: 0 away from a crest, up to 0.35 just past it.
export function floatAt(crests, y) {
  if (!CREST.float) return 0;
  for (const c of crests || []) { const d = y - c.y + 0.5; if (d > 0 && d < 4.5) return 0.35 * Math.sin(Math.PI * d / 4.5); }
  return 0;
}
