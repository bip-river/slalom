// Slalom's start and finish cards, the pieces that go inside them (element 22): the little moving
// picture of a course's new thing, the row of goal chips, the big time with its medal badge, and
// the gate-by-gate splits. Each returns a DOM node; the rules decide what goes in them.
import { follow, steer, step, thingY, humanRun, MEDALS, WIDE, CEREMONY_AT, atOf } from './slalom.js';
import { drawScene } from './slalomart.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

// A moving picture of a course where its idea first shows (element 22), refined (Jack, 2026-12-14:
// "too short and too fast ... or even don't show the correct scene. Also, some slo-mo or even
// step by step could be useful ... movements should appear like a good human player (gold
// medal)"; his picks 1a-7a): each course has its own shot. It starts at the gate before the
// moment and ends at the gate after it (4 to 7 s), skied by a good human (humanRun, not the hint
// line's snapping aim), zoomed in on the moment where that helps. mode: 'real' (real speed),
// 'slow' (real speed in, slow motion through the moment, real speed out) or 'steps' (stops at
// each step with a few words). thumb: a faint thumb at the bottom shows what a good thumb does,
// where steering is the lesson. After a course has been finished once, a short version plays:
// just the moment, at real speed.
// at(S): where the moment is (hill units down); default the course's first new thing.
// slow: [from, to, rate] in hill units round the moment. steps: [[dy, words], ...] (dy may be a
// function of the course, for where a thing ends).
// before/after: gates before and after the moment the shot runs from and to.
const gateAt = (S, i) => (S.gates[Math.min(i, S.gates.length - 1)] || { y: 40 }).y;
const firstGate = (S, f) => { const i = S.gates.findIndex(f); return i < 0 ? null : S.gates[i].y; };
const firstOf = (arr, f) => (arr && arr.length ? f(arr[0]) : null);
const patchOf = (S, kind) => { const p = (S.patches || []).find(q => q.kind === kind); return p ? p.y - p.ry : null; };
export const SHOT_V1 = { mode: 'old' };          // today's loop (1 to 2 s), for side by side
export const SHOTS = {
  open: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, after: 2 },
  birch: { at: S => gateAt(S, 2), mode: 'real', zoom: 1.5, after: 2 },
  rhythm: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, after: 3 },
  lift: { mode: 'real', zoom: 1.5, after: 2 },
  giant: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, after: 2 },
  narrowing: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, before: 1, after: 4 },
  single: { mode: 'steps', zoom: 1.5, steps: [[-24, 'One flag, pointing one way.'], [-6, 'Pass on the side it points to.']] },
  deep: { at: S => patchOf(S, 'deep'), mode: 'slow', zoom: 1.5, slow: [-4, 16, 0.4] },
  lake: { at: S => patchOf(S, 'ice'), mode: 'slow', zoom: 1.5, thumb: true, slow: [-8, 28, 0.4], words: 'Turn early. Your skis slide wide on ice.' },
  tight: { at: S => firstGate(S, (g, i) => S.gates[i + 1] && S.gates[i + 1].y - g.y < 24), mode: 'slow', zoom: 1.5, slow: [-6, 26, 0.45], after: 2 },
  jump: { at: S => firstOf(S.ramps, r => r.y - 8), mode: 'slow', zoom: 1.5, slow: [0, 34, 0.4] },
  dawn: { mode: 'real', zoom: 1, after: 2 },
  field: { at: S => patchOf(S, 'moguls'), mode: 'slow', zoom: 1.5, slow: [-2, 26, 0.45], words: 'Turn in the dips, between the bumps.' },
  alley: { at: S => firstGate(S, g => g.kind === 'closed'), mode: 'steps', zoom: 1.5, thumb: true, before: 1, after: 1, steps: [[-30, 'Come in above the first flag.'], [-12, 'Cross between the two flags.'], [10, 'Out below, and on to the next.']] },
  fork3: { at: S => firstGate(S, g => g.alt), mode: 'steps', zoom: 1, steps: [[-34, 'Narrow, middle or wide.'], [-12, 'The narrow way is quickest.']] },
  rollers: { at: S => firstOf(S.crests, c => c.y), mode: 'slow', zoom: 1.5, slow: [-8, 22, 0.4], words: 'Over the top, trust the arrow.' },
  gully: { at: S => patchOf(S, 'berm'), mode: 'slow', zoom: 1.5, slow: [-4, 28, 0.45], words: 'Ride the bank, low and round.' },
  cornice: { at: S => firstOf(S.cornices, c => c.y), mode: 'slow', zoom: 1.5, slow: [-6, 30, 0.4] },
  narrows: { mode: 'real', zoom: 1.5, after: 2 },
  kickers: { at: S => firstOf(S.ramps, r => r.y - 8), mode: 'slow', zoom: 1, slow: [8, 70, 0.4], after: 1, words: 'Land in the zone.' },
  lamp: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, after: 2 },
  ridge: { at: S => firstOf(S.ridges, r => r.y0), mode: 'slow', zoom: 1.5, slow: [-6, 30, 0.5] },
  superg: { at: S => gateAt(S, 2), mode: 'real', zoom: 1, after: 2 },
  summit: { mode: 'real', zoom: 1, after: 2 },
  delay: { at: S => firstGate(S, g => g.delay), mode: 'steps', zoom: 1, thumb: true, before: 1, steps: [[-44, 'The next gate is far across.'], [-30, 'Start the turn early.']] },
  bridge: { at: S => firstOf(S.creeks, c => c.y), mode: 'steps', zoom: 1.5, steps: [[-26, 'A creek, with a narrow bridge on the line.'], [-4, 'Cross on the bridge.']] },
  camber: { at: S => patchOf(S, 'camber'), mode: 'slow', zoom: 1.5, thumb: true, slow: [-4, 26, 0.4], words: 'Aim high. The skis slide out.' },
  wall: { at: S => firstOf(S.walls, w => w.y0), mode: 'slow', zoom: 1, slow: [-4, 40, 0.5], words: 'Steep and fast: start each turn early.' },
  flat: { at: S => firstOf(S.flats, w => w.y0), mode: 'steps', zoom: 1.5, thumb: true, steps: [[-2, 'It flattens out and slows you.'], [6, 'Flick your thumb left, right, left, right.']] },
  slush: { at: S => firstOf(S.slush, w => w.y0), mode: 'slow', zoom: 1.5, thumb: true, slow: [-4, 28, 0.45], words: 'Steer smooth and round. No sudden swings.' },
  pond: { at: S => firstOf(S.ponds, w => w.y0), mode: 'steps', zoom: 1.5, thumb: true, steps: [[-14, 'Finish your turn before the water.'], [2, 'Hold your thumb still.'], [S => S.ponds[0].y1 + 1 - S.ponds[0].y0, 'Out on the far side.']] },
  gust: { at: S => firstOf(S.gusts, b => b.y0), mode: 'slow', zoom: 1.5, thumb: true, slow: [-4, 30, 0.45], words: 'Watch the blowing snow. Aim into the wind.' },
};
// hold: seconds stopped at each step (Jack's pick 2.1, 2026-12-14); end: the pause before it starts again; real: the shortest a
// real-speed shot runs (s); slowWall/shortWall: how long a slow shot lasts, in full and short;
// rate: the slowest and the least slow slow motion; around: the least a slow motion spans round
// its moment (hill units).
export const stepDy = (q, S) => (typeof q[0] === 'function' ? q[0](S) : q[0]);
export const SHOT = { hold: 2.1, end: 0.8, stepRate: 0.65, short: [-30, 50], real: 4.2, slowWall: 5.2, shortWall: 2.6, rate: [0.25, 0.6], around: [-12, 36] };
let shotFor = sig => SHOTS[sig] || { mode: 'real', zoom: 1 };
export const setShotFor = f => { shotFor = f; };

// The shot's plan for a course: where it starts and ends, the human's thumb, frame by frame.
export function planShot(S0, sig, short = false) {
  const sh = shotFor(sig);
  const at = (sh.at && sh.at(S0)) ?? thingY(S0) ?? gateAt(S0, 1) - 30;
  const gs = S0.gates;
  let i = gs.findIndex(g => g.y >= at - 2); if (i < 0) i = gs.length - 1;
  let y0 = Math.max(0, (gs[i - (sh.before ?? 1)] ? gs[i - (sh.before ?? 1)].y : 0) - 10);
  let y1 = (gs[i + (sh.after ?? 1)] ? gs[i + (sh.after ?? 1)].y : at + 60) + 12;
  if (y1 < at + 30) y1 = at + 30;
  if (short && sh.mode === 'real') { y0 = Math.max(0, (gs[i - 1] ? gs[i - 1].y : 0) - 10); y1 = gs[i].y + 12; }   // one gate's turn
  else if (short) { y0 = Math.max(0, at + SHOT.short[0]); y1 = Math.min(y1, at + SHOT.short[1]); }
  const S = S0;
  for (let k = 0; k < 60 * 90 && !S.ended && S.y < y0; k++) { steer(S, follow(S)); step(S, 1 / 60); }
  const start = structuredClone(S);
  let run = humanRun(start, y1);
  // at real speed, too short to read: run on to one more gate (up to two)
  for (let more = 1; !short && sh.mode === 'real' && run.n < SHOT.real * 60 && more <= 2; more++) {
    const gy = gs[i + (sh.after ?? 1) + more];
    if (!gy) break;
    y1 = gy.y + 12; run = humanRun(start, y1);
  }
  // slow motion: as slow as it takes for the whole shot to last about SHOT.slowWall seconds
  let slow = sh.slow && [Math.min(sh.slow[0], SHOT.around[0]), Math.max(sh.slow[1], SHOT.around[1]), sh.slow[2]];
  if (sh.mode === 'slow' && slow) {
    const X = structuredClone(start);
    let tin = 0;
    for (let k = 0; k < run.n && !X.ended; k++) { const d = X.y - at; if (d >= slow[0] && d <= slow[1]) tin += 1 / 60; steer(X, run.thumb[k]); step(X, 1 / 60); }
    const tout = run.n / 60 - tin, wall = (short ? SHOT.shortWall : SHOT.slowWall);
    if (tin > 0) slow = [slow[0], slow[1], Math.max(SHOT.rate[0], Math.min(SHOT.rate[1], tin / Math.max(0.5, wall - tout)))];
  }
  // the short version keeps its slow motion, and a stepped shot plays through without stopping
  const quick = short && sh.mode === 'steps' ? { ...sh, mode: 'slow', slow: [-1e3, 1e3, SHOT.stepRate], words: sh.steps.map(q => q[1]).join(' ') } : { ...sh, slow };
  return { sh: quick, at, y0, y1, start, run };
}

export function vignette(make, opts = {}) {
  const { w = 264, h = 200, sig = null, short = false } = opts;
  const box = el('div', 'sl-vigbox');
  const c = el('canvas', 'sl-vig');
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = w + 'px'; c.style.height = h + 'px';
  c.setAttribute('aria-hidden', 'true');
  const cap = el('p', 'sl-vigcap');
  box.append(c, cap);
  const g = c.getContext('2d');
  const sh0 = shotFor(sig);
  if (sh0.mode === 'old') return oldLoop(box, c, g, make(), w, h, dpr);
  const P = planShot(make(), sig, short), sh = P.sh;
  const zoom = sh.zoom || 1, ow = w * zoom;
  const off = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (off) { off.width = Math.round(ow * dpr); off.height = Math.round(h * dpr); }
  const og = off && off.getContext('2d');
  const view = { w: ow, h, dpr, unit: ow / WIDE };
  const steps = (sh.mode === 'steps' && sh.steps) || [];
  const words = sh.mode === 'slow' ? sh.words || '' : '';
  cap.hidden = !steps.length && !words;
  let S, trail, i, k, held, last = 0, acc = 0, camx = null, thumbs;
  const reset = () => { S = structuredClone(P.start); trail = []; i = 0; k = 0; held = 0; thumbs = []; cap.textContent = steps.length ? '' : words; cap.classList.remove('on'); };
  reset();
  const rateNow = () => {
    if (sh.mode === 'steps') return SHOT.stepRate;
    if (sh.mode === 'slow' && sh.slow) { const d = S.y - P.at; return d >= sh.slow[0] && d <= sh.slow[1] ? sh.slow[2] : 1; }
    return 1;
  };
  const frame = ts => {
    if (!c.isConnected && last) return;
    requestAnimationFrame(frame);
    if (c.isConnected && c.offsetParent === null) return;
    const dt = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts;
    if (held > 0) {
      held -= dt;
      if (held <= 0) { if (i >= P.run.n || S.ended) reset(); }
    } else {
      acc += dt * rateNow();
      while (acc >= 1 / 60 && held <= 0) {
        acc -= 1 / 60;
        if (i >= P.run.n || S.ended) { held = SHOT.end; break; }
        steer(S, P.run.thumb[i++]); step(S, 1 / 60);
        thumbs.push(S.tx); if (thumbs.length > 24) thumbs.shift();
        const l = trail[trail.length - 1];
        if (S.down === 0 && !(S.air > 0) && (!l || S.y - l.y > 1.4)) trail.push({ x: S.x, y: S.y });
        if (k < steps.length && S.y - P.at >= stepDy(steps[k], P.start)) {
          cap.textContent = (steps.length > 1 ? k + 1 + '  ' : '') + steps[k][1]; cap.classList.add('on');
          k++; held = SHOT.hold; acc = 0;
        }
      }
    }
    if (!og) return;
    drawScene(og, view, S, { x: S.x, y: S.y, trail });
    // the camera: centred on the skier, easing after them, never past the hill's edges
    const sxv = x => (S.mirror ? ow - x * view.unit : x * view.unit);   // a mirrored remix is drawn flipped
    const want = sxv(S.x) - w / 2;
    camx = camx == null ? want : camx + (want - camx) * Math.min(1, dt * 3);
    const cx = Math.max(0, Math.min(ow - w, camx));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(off, Math.round(cx * dpr), 0, c.width, c.height, 0, 0, c.width, c.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (sh.mode === 'slow' && sh.slow && rateNow() < 1) tag(g, 'Slow motion');
    if (held > 0 && sh.mode === 'steps' && i < P.run.n) tag(g, '❚❚ ' + k + ' of ' + steps.length);
    if (sh.thumb) thumbMark(g, w, h, thumbs.map(x => sxv(x) - cx));
  };
  requestAnimationFrame(frame);
  return box;
}
// a small label in the picture's top left corner
function tag(g, text) {
  g.font = '600 11px system-ui, sans-serif';
  const tw = g.measureText(text).width;
  g.fillStyle = 'rgba(20,28,40,.62)'; roundRect(g, 6, 6, tw + 12, 18, 9); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 12, 15);
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// what a good thumb does: a faint pad along the bottom, the thumb on it, and where it has just been
function thumbMark(g, w, h, xs) {
  const y = h - 13;
  g.fillStyle = 'rgba(20,28,40,.18)'; roundRect(g, 8, y - 7, w - 16, 14, 7); g.fill();
  for (let j = 0; j < xs.length - 1; j++) {
    const a = (j / xs.length) * 0.35;
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.beginPath(); g.arc(Math.max(14, Math.min(w - 14, xs[j])), y, 5, 0, 7); g.fill();
  }
  const x = Math.max(14, Math.min(w - 14, xs[xs.length - 1] ?? w / 2));
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = 'rgba(20,28,40,.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(x, y, 7, 8.5, 0, 0, 7); g.fill(); g.stroke();
}
// today's loop, kept for side by side on the options page (SHOT_V1)
function oldLoop(box, c, g, S0, w, h, dpr) {
  const at = thingY(S0) ?? (S0.gates[1] ? S0.gates[1].y - 30 : 40);
  for (let i = 0; i < 60 * 40 && !S0.ended && S0.y < at - 16; i++) { steer(S0, follow(S0)); step(S0, 1 / 60); }
  const start = structuredClone(S0);
  let S = structuredClone(start), trail = [], last = 0, acc = 0, held = 0;
  const view = { w, h, dpr, unit: w / WIDE };
  const frame = ts => {
    if (!c.isConnected && last) return;
    requestAnimationFrame(frame);
    if (c.isConnected && c.offsetParent === null) return;
    const dt = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts;
    acc += dt;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      if (held > 0) { held -= 1 / 60; if (held <= 0) { S = structuredClone(start); trail = []; } continue; }
      steer(S, follow(S)); step(S, 1 / 60);
      const l = trail[trail.length - 1];
      if (S.down === 0 && !(S.air > 0) && (!l || S.y - l.y > 1.4)) trail.push({ x: S.x, y: S.y });
      if (S.y > at + 60 || S.ended || S.time - start.time > 3.2) held = 0.6;
    }
    drawScene(g, view, S, { x: S.x, y: S.y, trail });
  };
  requestAnimationFrame(frame);
  return box;
}

// The goals as chips, ticked when done. long: a line under them for the challenge's own words.
// fresh: which goals were won this run (the medal moment's 'ring'): those light up one by one
// after the medal lands, gold flashing out of them, in time with the music's rising bells.
export function chips(list, long = true, fresh = null, at = CEREMONY_AT) {
  const box = el('div', 'sl-chips');
  const row = el('div', 'sl-chiprow');
  let k = 0;
  list.forEach((q, i) => {
    const ring = fresh && fresh[i];
    const ch = el('span', 'sl-chip' + (q.done ? ' done' : '') + (ring ? ' ring' : ''));
    if (ring) ch.style.animationDelay = (at.chips + at.gap * k++).toFixed(2) + 's';
    ch.append(el('i', null, q.done ? '✓' : '○'), document.createTextNode(q.text));
    row.append(ch);
  });
  box.append(row);
  const c = list.find(q => q.long);
  if (c && long) box.append(el('p', 'sl-chal', 'Challenge: ' + c.long.charAt(0).toLowerCase() + c.long.slice(1) + '.'));
  return box;
}

// A medal as it hangs: a ribbon (the slalom flags' red and blue, with a white stripe) to a struck
// disc with a raised rim and a snowflake standing out of its face. m: 1 bronze, 2 silver, 3 gold,
// 4 Diamond (an ice-blue disc cut in facets). size: the disc's width in px.
const METAL = {
  1: ['#ffe1c2', '#d08a52', '#8a4e24', '#5e3215'],
  2: ['#ffffff', '#d3d9de', '#8d969e', '#5c646b'],
  3: ['#fff6cf', '#ecc45a', '#a8781a', '#6e4c0a'],
  4: ['#ffffff', '#cdeffa', '#6fb9d6', '#2f7f9f'],
};
let medalN = 0;
export function medalSvg(m, size = 96) {
  const [hi, mid, lo, deep] = METAL[m] || METAL[1], id = 'slm' + (++medalN), r = 46;
  const flake = Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3, c = Math.cos(a), sn = Math.sin(a), p = (d, w) => `${(50 + c * d - sn * w).toFixed(1)},${(50 + sn * d + c * w).toFixed(1)}`;
    return `M50,50 L${p(24, 0)} M${p(13, 0)} L${p(19, 6)} M${p(13, 0)} L${p(19, -6)}`;
  }).join(' ');
  const facets = m === 4 ? `<g opacity=".55" stroke="#ffffff" stroke-width=".8" fill="none">${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, b = a + Math.PI / 4; return `<path d="M50,50 L${(50 + 38 * Math.cos(a)).toFixed(1)},${(50 + 38 * Math.sin(a)).toFixed(1)} L${(50 + 38 * Math.cos(b)).toFixed(1)},${(50 + 38 * Math.sin(b)).toFixed(1)} Z" fill="${i % 2 ? '#ffffff22' : '#2f7f9f18'}"/>`; }).join('')}</g>` : '';
  return `<svg class="sl-msvg" viewBox="0 -38 100 140" width="${size}" height="${(size * 1.4).toFixed(0)}" aria-hidden="true">
<defs>
<radialGradient id="${id}f" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${lo}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
<clipPath id="${id}c"><circle cx="50" cy="50" r="${r - 5}"/></clipPath>
</defs>
<g class="sl-ribbon">
<path d="M26,-38 L46,-38 L58,10 L40,14 Z" fill="#b8322a"/><path d="M32,-38 L39,-38 L50,12 L44,13 Z" fill="#fff" opacity=".9"/>
<path d="M74,-38 L54,-38 L42,10 L60,14 Z" fill="#1f3a64"/><path d="M68,-38 L61,-38 L50,12 L56,13 Z" fill="#fff" opacity=".9"/>
<rect x="38" y="0" width="24" height="9" rx="2" fill="url(#${id}r)"/>
</g>
<circle cx="50" cy="52" r="${r}" fill="#00000030"/>
<circle cx="50" cy="50" r="${r}" fill="url(#${id}r)"/>
<circle cx="50" cy="50" r="${r - 5}" fill="url(#${id}f)"/>
<circle cx="50" cy="50" r="${r - 5}" fill="none" stroke="${deep}" stroke-opacity=".35" stroke-width="1"/>
${facets}
<path d="${flake}" stroke="${hi}" stroke-width="4" stroke-linecap="round" fill="none" transform="translate(-.8,-.8)" opacity=".9"/>
<path d="${flake}" stroke="${deep}" stroke-width="4" stroke-linecap="round" fill="none" transform="translate(.9,.9)" opacity=".45"/>
<path d="${flake}" stroke="${mid}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
<g clip-path="url(#${id}c)"><rect class="sl-shine" x="-40" y="-10" width="26" height="120" fill="#ffffff" opacity=".55" transform="rotate(20 50 50)"/></g>
</svg>`;
}

// Diamond as a jeweller would make it (CEREMONY.diamond 'velvet' or 'frost'): a platinum medal,
// polished in bands, with a beaded (milgrain) edge, holding a round brilliant-cut stone seen from
// above: an octagonal table, eight star facets, eight kites, sixteen upper girdle facets, each
// its own shade of white and steel, a few carrying a breath of colour (the stone's fire) that
// flashes in turn. Hung on a midnight ribbon with two silver pinstripes.
const pt = (r, a) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
const P = ps => ps.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
export function diamondSvg(size = 112) {
  const id = 'sld' + (++medalN), R = 29, T = 15.5, S = 22.5, k8 = i => (i * Math.PI) / 4 - Math.PI / 2, mid = i => k8(i) + Math.PI / 8;
  // light and dark in the pattern a brilliant shows from above: stars and kites out of step, each
  // pair of girdle facets one bright and one dark, so the stone reads as cut, not frosted
  const star = ['#ffffff', '#9fb2c2'], kite = ['#6f8496', '#eaf1f6'], gird = [['#f7fbfd', '#4f6476'], ['#40515f', '#dce7ee']];
  const fire = ['#ff8fc4', '#ffd84d', '#6fd6ff', '#b08cff', '#7dffb9', '#ffa860', '#7fa8ff', '#ff86e0'];
  let facets = '', fires = '';
  for (let i = 0; i < 8; i++) {
    const t0 = pt(T, k8(i)), t1 = pt(T, k8(i + 1)), s0 = pt(S, mid(i)), sp = pt(S, mid(i - 1)), g0 = pt(R, k8(i)), g1 = pt(R, k8(i + 1)), gm = pt(R, mid(i));
    facets += `<polygon points="${P([t0, t1, s0])}" fill="${star[i % 2]}"/>`;
    facets += `<polygon points="${P([t0, s0, g0, sp])}" fill="${kite[i % 2]}"/>`;
    facets += `<polygon points="${P([s0, g0, gm])}" fill="${gird[i % 2][0]}"/><polygon points="${P([s0, gm, g1])}" fill="${gird[i % 2][1]}"/>`;
    fires += `<polygon class="sl-fire" style="animation-delay:${((i * 0.37) % 2.6).toFixed(2)}s" points="${P(i % 2 ? [t0, s0, g0, sp] : [s0, gm, g1])}" fill="${fire[i]}"/>`;
  }
  const table = P(Array.from({ length: 8 }, (_, i) => pt(T, k8(i))));
  const beads = Array.from({ length: 56 }, (_, i) => { const [x, y] = pt(41.2, (i / 56) * 2 * Math.PI); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.05"/>`; }).join('');
  return `<svg class="sl-msvg sl-dsvg" viewBox="0 -38 100 140" width="${size}" height="${(size * 1.4).toFixed(0)}" aria-hidden="true">
<defs>
<linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#c3cad1"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset=".62" stop-color="#8d969f"/><stop offset=".8" stop-color="#e6eaee"/><stop offset="1" stop-color="#a4adb6"/></linearGradient>
<linearGradient id="${id}q" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset=".5" stop-color="#9aa3ac"/><stop offset="1" stop-color="#dfe4e9"/></linearGradient>
<radialGradient id="${id}s" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#dde7ee"/><stop offset="1" stop-color="#9eb0be"/></radialGradient>
<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8fb"/><stop offset=".45" stop-color="#d3dfe7"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#b4c4d0"/></linearGradient>
<clipPath id="${id}c"><circle cx="50" cy="50" r="45"/></clipPath>
<linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" stop-color="#0b1424"/><stop offset=".5" stop-color="#1d2b48"/><stop offset="1" stop-color="#0b1424"/></linearGradient>
</defs>
<g class="sl-ribbon">
<path d="M26,-38 L46,-38 L58,10 L40,14 Z" fill="url(#${id}r)"/><path d="M74,-38 L54,-38 L42,10 L60,14 Z" fill="url(#${id}r)"/>
<path d="M33,-38 L34.6,-38 L46.4,11.6 L44.9,12 Z M38.4,-38 L40,-38 L51.4,10.6 L50,11 Z" fill="#dfe5ea" opacity=".85"/>
<path d="M67,-38 L65.4,-38 L53.6,11.6 L55.1,12 Z M61.6,-38 L60,-38 L48.6,10.6 L50,11 Z" fill="#dfe5ea" opacity=".85"/>
<rect x="38" y="0" width="24" height="9" rx="2" fill="url(#${id}p)"/>
</g>
<circle cx="50" cy="52.5" r="46" fill="#00000038"/>
<circle cx="50" cy="50" r="46" fill="url(#${id}p)"/>
<circle cx="50" cy="50" r="43.4" fill="url(#${id}q)"/>
<g fill="#ffffff" opacity=".9">${beads}</g>
<circle cx="50" cy="50" r="38.5" fill="url(#${id}p)" stroke="#6f7881" stroke-opacity=".5" stroke-width=".6"/>
<circle cx="50" cy="50" r="32" fill="#4c555e"/>
<circle cx="50" cy="50" r="30.4" fill="#2b3640"/>

<g class="sl-stone">
<circle cx="50" cy="50" r="${R}" fill="url(#${id}s)"/>
<g stroke="#ffffff" stroke-opacity=".75" stroke-width=".35" stroke-linejoin="round">${facets}
<polygon points="${table}" fill="url(#${id}t)"/></g>
<g>${fires}</g>
<circle cx="50" cy="50" r="${R}" fill="none" stroke="#ffffff" stroke-width=".7"/>
</g>
${Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 - Math.PI / 2 + Math.PI / 6, [x1, y1] = pt(32.2, a - 0.09), [x2, y2] = pt(32.2, a + 0.09), [xt, yt] = pt(26.6, a); return `<path d="M${x1.toFixed(2)},${y1.toFixed(2)} Q${pt(29, a - 0.12).map(v => v.toFixed(2)).join(',')} ${xt.toFixed(2)},${yt.toFixed(2)} Q${pt(29, a + 0.12).map(v => v.toFixed(2)).join(',')} ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="url(#${id}p)" stroke="#59626b" stroke-width=".35"/>`; }).join('')}
<g clip-path="url(#${id}c)"><rect class="sl-shine sl-dshine" x="-40" y="-10" width="18" height="120" fill="#ffffff" opacity=".6" transform="rotate(24 50 50)"/></g>
</svg>`;
}

// Star glints over a medal: four-pointed sparks that open and close in turn at the places light
// would catch (points in the medal's own 100-wide units, from its top-left).
const GLINTS = {
  2: [[30, 30, 1], [70, 64, 0.8], [56, 22, 0.6]],
  3: [[28, 32, 1], [72, 62, 0.9], [58, 20, 0.7], [36, 76, 0.6], [80, 36, 0.8]],
  4: [[50, 32, 1.25], [36, 44, 0.8], [64, 58, 1], [44, 64, 0.7], [58, 40, 0.9], [22, 30, 0.6], [80, 72, 0.7], [76, 28, 0.85]],
};
function glints(m, size, start) {
  const pts = GLINTS[m]; if (!pts) return null;
  const box = el('div', 'sl-glints'); box.style.width = size + 'px'; box.style.height = (size * 1.4) + 'px';
  const per = m === 4 ? 2.8 : 3.4;
  pts.forEach(([x, y, k], i) => {
    const g = el('i', 'sl-glint');
    const d = 14 * k * size / 100;
    g.style.cssText = `left:${(x * size / 100 - d / 2).toFixed(1)}px;top:${((y + 38) * size / 100 - d / 2).toFixed(1)}px;width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;animation-delay:${(start + 0.15 + (i * per) / pts.length * 0.9).toFixed(2)}s;animation-duration:${per}s`;
    box.append(g);
  });
  return box;
}

// How big and how much each medal's moment is on the graded ladder (CEREMONY.ladder 'graded'):
// size of the medal, how strong the rays behind it, sparkles thrown, whether light sweeps across
// it and how often, a glow, gold leaf drifting down after, the size of its name.
const TIER = {
  1: { size: 92, rays: 0.4, flecks: 14, shine: 0, halo: 0, leaf: 0, name: 19, spread: 0.9 },
  2: { size: 100, rays: 0.7, flecks: 26, shine: 1, halo: 0, leaf: 0, name: 21, spread: 1.05 },
  3: { size: 110, rays: 1, flecks: 40, shine: 2, halo: 1, leaf: 16, name: 25, spread: 1.25 },
  4: { size: 112, rays: 1, flecks: 46, shine: 2, halo: 1, leaf: 0, name: 22, spread: 1.3 },
};
const FLAT = m => ({ size: 104, rays: 1, flecks: 18 + 10 * m, shine: 2, halo: 0, leaf: 0, name: 22, spread: 1 + 0.15 * m });

// The medal won this run as the card's centrepiece: it arrives (enter), sparkles and rays burst
// out behind it as it lands (burst), and its name stands under it. A medal you already had is
// smaller and still. On the graded ladder each medal is a step up from the one below, and Diamond
// (velvet) arrives in its own case.
export function medalHero(m, fresh, cer) {
  const graded = cer.ladder === 'graded', jewel = m === 4 && (cer.diamond === 'velvet' || cer.diamond === 'frost');
  const T = graded ? TIER[m] : FLAT(m), at = atOf(fresh ? m : 0).medal;
  const big = fresh || cer.held !== 'small' ? T.size : 60;
  const style = jewel ? ' dv-' + cer.diamond : '';
  const pace = m === 4 && cer.dpace === 'still' && fresh ? 'enter-still' : 'enter-' + cer.enter;
  const box = el('div', 'sl-hero m' + m + style + (graded ? ' graded' : '') + (fresh ? ' fresh ' + pace : ' held'));
  box.style.setProperty('--land', at + 's');
  const stage = el('div', 'sl-hstage');
  if (fresh && cer.burst) {
    if (T.halo) stage.append(el('div', 'sl-halo' + (jewel ? ' cool' : '')));
    const rays = el('div', 'sl-rays'); rays.style.setProperty('--rays', T.rays); stage.append(rays);
    if (graded && m >= 3) { const r2 = el('div', 'sl-rays sl-rays2'); r2.style.setProperty('--rays', T.rays * 0.7); stage.append(r2); }
    stage.append(burst(m, big, T, jewel ? cer.diamond : null, at));
  }
  const hang = el('div', 'sl-hang');
  hang.innerHTML = jewel ? diamondSvg(big) : medalSvg(m, big);
  if (fresh && graded && T.shine === 1) hang.classList.add('shine-once');
  if (fresh && (graded || jewel)) { const gl = glints(m, big, at); if (gl) hang.append(gl); }
  stage.append(hang);
  const name = el('div', 'sl-hname', MEDALS[m]);
  if (graded && fresh) name.style.fontSize = T.name + 'px';
  box.append(stage, name);
  if (jewel && fresh) { const rule = el('div', 'sl-hrule'); rule.append(el('i')); box.append(rule); box.append(el('div', 'sl-hnew', 'Fast, with every gate and no falls')); }
  else if (fresh) box.append(el('div', 'sl-hnew', m === 4 ? 'Fast, with every gate and no falls!' : 'New medal!'));
  return box;
}

// Sparkles out of the medal as it lands: flecks and snowflakes thrown up and out, falling back and
// fading, drawn on a canvas behind it. Gold also lets gold leaf drift down after; Diamond (jewel)
// throws a fine spray of light and then silver dust that hangs and twinkles (velvet) or a glitter
// fall (frost). Starts at `at`; skipped when the phone asks for less motion.
function burst(m, size, T = FLAT(m), jewel = null, at = CEREMONY_AT.medal) {
  const W = size * 2.6, H = size * 2.4, c = el('canvas', 'sl-burst');
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px';
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return c;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const tint = jewel ? ['#ffffff', '#e4f3fb'] : ({ 1: ['#e9a46a', '#fff1e0'], 2: ['#dfe6ec', '#ffffff'], 3: ['#f2c84b', '#fff4c4'], 4: ['#9fe0f5', '#ffffff'] }[m] || ['#f2c84b', '#fff']);
  const P = [], L = [], D = [];
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < T.flecks; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.7, v = (0.5 + rnd()) * size * T.spread;
    P.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: jewel ? 0.8 + rnd() * 1.4 : 1.5 + rnd() * 2.8, flake: !jewel && rnd() < 0.35, star: jewel && rnd() < 0.3, col: tint[rnd() < 0.6 ? 0 : 1], spin: rnd() * 6 });
  }
  for (let i = 0; i < T.leaf; i++) L.push({ x: (rnd() - 0.5) * W * 0.8, y: -rnd() * H * 0.3, w: 3 + rnd() * 4, h: 2 + rnd() * 3, ph: rnd() * 6, sp: 0.6 + rnd() * 0.6, start: 0.5 + rnd() * 0.9 });
  if (jewel) for (let i = 0; i < (jewel === 'frost' ? 70 : 34); i++) D.push({ x: rnd() * W, y: jewel === 'frost' ? -rnd() * H : rnd() * H, r: 0.5 + rnd() * 1.1, ph: rnd() * 6, f: 1.5 + rnd() * 2.5, v: jewel === 'frost' ? 18 + rnd() * 30 : -3 - rnd() * 5 });
  const cx = W / 2, cy = H * 0.56, life = jewel ? 9 : T.leaf ? 4 : 1.8;
  const star = (x, y, d) => { g.beginPath(); g.moveTo(x, y - d); g.quadraticCurveTo(x, y, x + d, y); g.quadraticCurveTo(x, y, x, y + d); g.quadraticCurveTo(x, y, x - d, y); g.quadraticCurveTo(x, y, x, y - d); g.fill(); };
  let t0 = null;
  const frame = ts => {
    if (!c.isConnected && t0 != null) return;
    if (t0 == null) t0 = ts;
    const t = (ts - t0) / 1000 - at;
    g.clearRect(0, 0, W, H);
    if (t > life) return;
    requestAnimationFrame(frame);
    if (t < 0) return;
    for (const p of P) {
      if (t > 1.8) break;
      const drag = jewel ? 1 - Math.min(0.6, t * 0.45) : 1;
      const x = cx + p.vx * t * drag, y = cy + p.vy * t * drag + 0.5 * size * (jewel ? 0.7 : 2.2) * t * t, a = Math.max(0, 1 - t / 1.6);
      g.globalAlpha = a; g.fillStyle = p.col; g.strokeStyle = p.col;
      if (p.star) star(x, y, p.r * 3.2 * (0.6 + 0.4 * Math.sin(t * 9 + p.spin)));
      else if (p.flake) {
        g.lineWidth = 1.1; g.beginPath();
        for (let k = 0; k < 3; k++) { const q = p.spin + t * 3 + k * Math.PI / 3, d = p.r * 1.6; g.moveTo(x - Math.cos(q) * d, y - Math.sin(q) * d); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); }
        g.stroke();
      } else { g.beginPath(); g.arc(x, y, p.r, 0, 7); g.fill(); }
    }
    for (const l of L) {                       // gold leaf: tumbling, drifting side to side
      const u = t - l.start; if (u < 0) continue;
      const y = l.y + u * 34 * l.sp, x = cx + l.x + Math.sin(u * 2.2 + l.ph) * 12, a = Math.min(1, u * 3) * Math.max(0, 1 - (u - 2) / 1.4);
      g.save(); g.translate(x, y); g.rotate(Math.sin(u * 3 + l.ph) * 1.2); g.scale(1, Math.cos(u * 4 + l.ph));
      g.globalAlpha = Math.max(0, a); g.fillStyle = (Math.cos(u * 4 + l.ph) > 0) ? '#f3cf63' : '#b88a1f'; g.fillRect(-l.w / 2, -l.h / 2, l.w, l.h); g.restore();
    }
    for (const d of D) {                       // silver dust: hangs in the light, twinkling
      const u = t - 0.3; if (u < 0) continue;
      let y = d.y + d.v * u; if (jewel === 'frost') y = y % (H + 10);
      const tw = 0.5 + 0.5 * Math.sin(u * d.f + d.ph), a = Math.min(1, u * 1.5) * Math.max(0, 1 - (u - (life - 2.3)) / 2) * (0.25 + 0.75 * tw * tw);
      g.globalAlpha = Math.max(0, a); g.fillStyle = '#ffffff';
      if (tw > 0.93) star(d.x, y, d.r * 4); else { g.beginPath(); g.arc(d.x, y, d.r, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
  return c;
}

// The finish card's top: the time big, how it compares with your best before this run, and the
// medal you hold here, as a badge ("New" if this run won it) or (CEREMONY) as the card's medal.
export function bigTime(time, prev, medal, fresh, fmt, cer = null) {
  const box = el('div', 'sl-big');
  const hero = cer && medal && (fresh ? cer.medal === 'hero' : cer.medal === 'hero' && cer.held === 'small');
  if (hero) box.append(medalHero(medal, fresh, cer));
  box.append(el('div', 'sl-time', fmt(time)));
  if (prev == null) box.append(el('div', 'sl-vs', 'Your first time here'));
  else {
    const d = Math.round((time - prev) * 100) / 100;
    box.append(el('div', 'sl-vs ' + (d < 0 ? 'up' : d > 0 ? 'down' : ''), d < 0 ? `${(-d).toFixed(2)} s faster than your best` : d > 0 ? `${d.toFixed(2)} s slower than your best` : 'Exactly your best'));
  }
  if (medal && !hero) {
    const b = el('div', 'sl-medal m' + medal);
    b.append(el('span', 'sl-disc'), document.createTextNode(MEDALS[medal] + (fresh ? ' · new!' : '')));
    box.append(b);
  }
  return box;
}

// The medal ladder (CARDS.ladder; Jack, 2026-12-14: "should we show what's required to obtain the
// next medal?"): Diamond at the top down to bronze, each with its time, the ones you hold here
// filled, your run as a dark row in its place between them, and the next medal you don't hold
// ringed in red with what it takes ("0.6 s faster", "the same, clean"). rungs: [{ m, time, held,
// next, need, note }] top first; you: { time, note, at } (at: the index it stands above).
export function ladder(rungs, you, fmt) {
  const box = el('div', 'sl-ladder');
  const row = (cls, disc, name, small, time) => {
    const r = el('div', 'sl-rung ' + cls);
    const d = el('span', 'sl-ldisc'); if (disc) d.classList.add('m' + disc);
    const t = el('span', 'sl-lname', name);
    if (small) t.append(el('small', null, small));
    r.append(d, t, el('b', null, fmt(time)));
    return r;
  };
  rungs.forEach((q, i) => {
    if (you && you.at === i) box.append(row('you', 0, 'Your run', you.note, you.time));
    box.append(row((q.held ? 'held' : '') + (q.next ? ' next' : ''), q.m, MEDALS[q.m] + (q.held ? ' ✓' : ''), q.next ? q.need : q.note, q.time));
  });
  if (you && you.at >= rungs.length) box.append(row('you', 0, 'Your run', you.note, you.time));
  return box;
}

// Gate by gate against the pace you raced: red bars up where you lost time, green down where you
// gained, and a line naming the stretch where you lost the most.
export function splits(sp, against, w = 280, h = 60) {
  const box = el('div', 'sl-splits');
  const c = el('canvas');
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const n = sp.d.length, bw = w / Math.max(1, n), mid = h / 2;
  const top = Math.max(0.25, ...sp.d.filter(v => v != null).map(Math.abs));   // the biggest gate fills half the height
  g.fillStyle = 'rgba(28,25,23,.07)'; g.fillRect(0, 0, w, h);
  if (sp.worst) { g.fillStyle = 'rgba(165,42,33,.1)'; g.fillRect((sp.worst.from - 1) * bw, 0, 3 * bw, h); }
  sp.d.forEach((v, i) => {
    if (v == null) return;
    const k = Math.max(-1, Math.min(1, v / top)), bh = Math.max(1, Math.abs(k) * (mid - 3));
    g.fillStyle = v > 0 ? '#a52a21' : '#2f7a4e';
    g.fillRect(i * bw + bw * 0.18, v > 0 ? mid - bh : mid, bw * 0.64, bh);
  });
  g.fillStyle = '#1c1917'; g.fillRect(0, mid - 0.5, w, 1);
  box.append(el('div', 'sl-split-h', 'Gate by gate against ' + against), c);
  const t = sp.total;
  box.append(el('p', 'sl-split-l', (sp.worst ? `Most lost: gates ${sp.worst.from} to ${sp.worst.to} (${sp.worst.lost.toFixed(1)} s). ` : '') + (Math.abs(t) < 0.05 ? 'Level with it at the finish.' : t < 0 ? `${(-t).toFixed(1)} s ahead at the last gate.` : `${t.toFixed(1)} s behind at the last gate.`)));
  return box;
}
