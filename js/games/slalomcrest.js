// Slalom's blind crests: the slope rises to a rounded top and falls away beyond it, so the
// skier can't see the far side until they're nearly on top. How one is drawn (Jack's picks,
// 2026-12-11): the slope up to the top catches the light and its ridges bunch toward the top;
// the top is soft and rounded, lit on its near side with shadow behind it; over it, shadow just
// past the top fading fast into snow, so the ground plainly falls away but nothing ahead shows;
// a yellow warning diamond on a post (slalomkit.js); earlier skiers' tracks run up to the top
// and vanish over it; a short lift over the top, drawn only. How to play says what a crest is.
//   reveal  how far before the top the far side starts to show, in hill units (6 to 20)
import { layer } from './slalompaper.js';
import { drawCrestSign } from './slalomkit.js';

export const CREST = { reveal: 15 };
export const setCrest = o => Object.assign(CREST, o);

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// How hidden the far side is, 1 far off to 0 on top, for a skier at hill distance y.
export const hideOf = (c, y) => Math.max(0, Math.min(1, (c.y - 2 - y) / CREST.reveal));

const lipY = (c, y, u) => x => y + Math.sin(x * 0.21 + c.y) * 0.8 * u;

// Under everything standing: the rise up to the top, the top itself, the tracks.
export function ground(g, u, c, sx, sy, w) {
  const y = sy(c.y), lip = lipY(c, y, u);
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
}

// Over everything: what hides the far side while the skier is still below the top.
export function veil(g, u, c, sx, sy, w, hide) {
  if (!(hide > 0)) return;
  const y = sy(c.y), far = (c.far ? 120 : 72) * u, top = y + 0.6 * u;
  // shadow where the ground rolls away, fading in a few steps into plain snow that hides
  // all of the far side; as the skier nears the top the whole of it thins away
  const f = g.createLinearGradient(0, top, 0, top + far);
  f.addColorStop(0, `rgba(150,170,194,${hide})`); f.addColorStop(0.05, `rgba(192,207,222,${hide})`);
  f.addColorStop(0.14, `rgba(232,238,244,${hide})`); f.addColorStop(0.8, `rgba(241,245,248,${hide})`); f.addColorStop(1, 'rgba(241,245,248,0)');
  g.fillStyle = f; g.fillRect(0, top, w, far);
}

// The canvas's pixels to a css px (for sprites, which are painted at the screen's own sharpness).
const dprOf = g => { const m = g.getTransform ? g.getTransform() : null; return m ? Math.max(1, Math.round(Math.hypot(m.a, m.b) * 4) / 4) : 1; };
// Stands on the top: what tells the skier a crest is here and which way the next gate is.
export function post(g, u, c, sx, sy) {
  const y = sy(c.y), d = c.side;
  g.save(); g.translate(sx(c.x), y);
  drawCrestSign(g, u * 1.3, d, dprOf(g));
  g.restore();
}

// A short lift over the top, for drawing only: 0 away from a crest, up to 0.35 just past it.
export function floatAt(crests, y) {
  for (const c of crests || []) { const d = y - c.y + 0.5; if (d > 0 && d < 4.5) return 0.35 * Math.sin(Math.PI * d / 4.5); }
  return 0;
}
