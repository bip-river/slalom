// Figures for the strategy guides: a small picture drawn with the app's own cards,
// Mines squares or 2048 tiles, shown as a still, an animation that plays by itself, or a
// step-through the reader controls. A guide's tip carries one as `fig` (see golf.js).
//
//   mode   'still'  one picture (frame `still`, the last by default)
//          'play'   plays its steps by itself and loops; Replay starts it again
//          'steps'  the reader taps Next and Back
//   steps  [{ say, ... }]: each step is one picture. What a step may carry depends on kind.
//   start  what the caption says before the first step, in 'play' and 'steps'
//   alt    what the picture is, for a screen reader
//
// With Reduce Motion on, an animation becomes a step-through the reader taps along, with
// nothing gliding between pictures.
// Nothing here is saved or counted, and nothing here touches the game in progress.

import { el } from '../core/util.js';
import { makeCardEl } from '../core/cards.js';
import { cardId } from './index.js';
import { boardSvg, stoneSvg, ownerSvg, side, px } from '../games/goart.js';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const GAP = 5, PAD = 9;

// ---- cards -----------------------------------------------------------------
//   span    width of the layout, in cards
//   piles   [{ cards: '7h 6c' (top first), x, y, fan: 'down' | 'right' | 'none', slot }]
//           x counts cards across, y counts card heights down; '#1' is a face-down card
//   step    { move: [[card, pile]], add: [[card, pile]], flip: [['#1', card]], drop: [cards],
//             ring, bad, ok: [cards], num: { card: n }, tap: card }
//           flip turns a face-down card over where it lies; drop takes cards off the table;
//           tap shows a finger's tap on a card, where it stood before this step
function cardsView(board, spec) {
  const list = t => (t ? t.trim().split(/\s+/) : []);
  const piles = spec.piles.map(p => ({ ...p, start: list(p.cards) }));
  const codes = new Set(piles.flatMap(p => p.start));
  for (const s of spec.steps) for (const [c] of [...(s.add || []), ...(s.flip || []).map(f => [f[1]])]) codes.add(c);

  const at = i => {                                   // every pile's cards after step i
    const L = piles.map(p => p.start.slice());
    const here = new Set(piles.flatMap(p => p.start));
    for (let k = 0; k <= i; k++) {
      const s = spec.steps[k];
      for (const [c, to] of s.add || []) { L[to].push(c); here.add(c); }
      for (const [down, up] of s.flip || []) {          // a face-down card turned over, in place
        const p = L.findIndex(l => l.includes(down));
        L[p][L[p].indexOf(down)] = up; here.delete(down); here.add(up);
      }
      for (const c of s.drop || []) {                   // a card taken off the table
        const p = L.findIndex(l => l.includes(c));
        L[p].splice(L[p].indexOf(c), 1); here.delete(c);
      }
      for (const [c, to] of s.move || []) {
        const from = L.findIndex(l => l.includes(c));
        L[from].splice(L[from].indexOf(c), 1);
        L[to].push(c);
      }
    }
    return { L, here };
  };
  const most = piles.map(() => 0);
  for (let i = -1; i < spec.steps.length; i++) at(i).L.forEach((l, p) => { most[p] = Math.max(most[p], l.length); });

  const nodes = new Map(), slots = [];
  piles.forEach(p => { if (p.slot) { const s = el('div', { class: 'slot' }); slots.push(s); board.append(s); } });
  for (const c of codes) {
    const n = makeCardEl(c[0] === '#' ? 0 : cardId(c));
    if (c[0] === '#') n.classList.add('down');
    n.style.opacity = '0';
    nodes.set(c, n);
    board.append(n);
  }

  const tapEl = el('div', { class: 'fig-tapdot' });
  board.append(tapEl);
  let cw = 0, ch = 0, where = new Map();
  const fit = () => {
    const W = board.clientWidth - PAD * 2;
    cw = Math.max(20, Math.min(spec.maxCw || 54, Math.floor((W - (spec.span - 1) * GAP) / spec.span)));
    ch = Math.round(cw * 1.4);
    const s = board.style;
    s.setProperty('--cw', cw + 'px'); s.setProperty('--ch', ch + 'px'); s.setProperty('--cr', Math.max(3, Math.round(cw * 0.085)) + 'px');
    const fan = p => (p.fan === 'right' ? cw * 0.34 : p.fan === 'none' ? 0 : ch * (spec.fanY || 0.3));
    let H = 0;
    piles.forEach((p, k) => {
      const f = p.fan === 'right' ? 0 : fan(p);
      H = Math.max(H, p.y * ch + ch + Math.max(0, most[k] - 1) * f);
    });
    s.height = Math.ceil(H + PAD * 2) + 'px';
    piles.forEach((p, k) => {
      if (!p.slot) return;
      const slot = slots[piles.slice(0, k).filter(q => q.slot).length];
      slot.style.transform = `translate3d(${PAD + p.x * (cw + GAP)}px,${PAD + p.y * ch}px,0)`;
    });
    return fan;
  };

  const show = (i, animate = true) => {
    const fan = fit();
    const { L, here } = at(i), step = spec.steps[i] || {}, now = new Map();
    if (!animate) for (const n of nodes.values()) n.classList.add('no-anim');
    L.forEach((cards, k) => cards.forEach((c, j) => {
      const p = piles[k], n = nodes.get(c);
      const x = PAD + p.x * (cw + GAP) + (p.fan === 'right' ? j * fan(p) : 0);
      const y = PAD + p.y * ch + (p.fan === 'right' ? 0 : j * fan(p));
      n.style.transform = `translate3d(${x}px,${y}px,0)`;
      now.set(c, k);
      const moved = where.has(c) && where.get(c) !== k;
      n.style.zIndex = moved ? 200 + j : String(j + 1);
      if (moved) setTimeout(() => { n.style.zIndex = String(j + 1); }, 420);
    }));
    where = now;
    // A finger's tap on a card (step.tap: a card): a ring over the middle of it.
    // With motion off the ring sits on the card where it ends up, or is left out if the card has gone.
    const still = !!board.closest('.fig.still');
    if (step.tap && nodes.has(step.tap) && !(still && !here.has(step.tap))) {
      const B = still ? L : at(i - 1).L, k = B.findIndex(l => l.includes(step.tap)), p = piles[k], j = B[k].indexOf(step.tap);
      const x = PAD + p.x * (cw + GAP) + (p.fan === 'right' ? j * fan(p) : 0), y = PAD + p.y * ch + (p.fan === 'right' ? 0 : j * fan(p));
      // A card with others lying on it shows only a strip: the ring goes there.
      const strip = p.fan !== 'right' && p.fan !== 'none' && j < B[k].length - 1 ? Math.max(fan(p) / 2, 11) : ch / 2;
      tapEl.style.left = x + cw / 2 - 15 + 'px'; tapEl.style.top = y + strip - 15 + 'px';
      tapEl.classList.remove('on'); void tapEl.offsetWidth; tapEl.classList.add('on');
    } else tapEl.classList.remove('on');
    for (const [c, n] of nodes) {
      n.style.opacity = here.has(c) ? '1' : '0';
      n.classList.toggle('hint', (step.ring || []).includes(c));
      n.classList.toggle('fig-bad', (step.bad || []).includes(c));
      n.classList.toggle('fig-ok', (step.ok || []).includes(c));
      let b = n.querySelector('.fig-badge');
      const num = step.num && step.num[c];
      if (num) { if (!b) { b = el('span', { class: 'fig-badge' }); n.append(b); } b.textContent = num; } else if (b) b.remove();
    }
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => { for (const n of nodes.values()) n.classList.remove('no-anim'); }));
  };
  return { show, fit };
}

// ---- Mines -----------------------------------------------------------------
//   board   rows of '#' closed, '.' open and empty, a digit for an open number, '*' a mine shown
//   step    { board (rows, if squares have opened), tap: square, flag, ring, why, must, safe: [square], ... } squares counted left to right, top to bottom
function minesView(board, spec) {
  const rows = spec.board.length, cols = spec.board[0].length;
  const grid = el('div', { class: 'mines-board' });
  board.append(grid);
  grid.style.gridTemplateColumns = `repeat(${cols}, var(--cell))`;
  const cells = [];
  for (let i = 0; i < rows * cols; i++) { const c = el('div', { class: 'cell' }); cells.push(c); grid.append(c); }
  const fit = () => { grid.style.setProperty('--cell', Math.max(22, Math.min(40, Math.floor((board.clientWidth - PAD * 2 - 10) / cols))) + 'px'); };
  const show = i => {
    fit();
    const s = spec.steps[i] || {};
    const rowsNow = s.board || spec.board;
    cells.forEach((c, k) => {
      const ch = rowsNow[(k / cols) | 0][k % cols], open = ch !== '#';
      let cls = 'cell';
      if (open) cls += ' open' + (ch !== '.' ? ' n' + ch : '');
      if ((s.flag || []).includes(k)) cls += ' flag';
      if ((s.ring || []).includes(k)) cls += ' hint';
      if ((s.why || []).includes(k)) cls += ' why';
      if ((s.must || []).includes(k)) cls += ' must';
      if ((s.safe || []).includes(k)) cls += ' fig-safe';
      if (s.tap === k) cls += ' fig-tapped';
      if (ch === '*') cls += ' mine hit';
      c.className = cls;
      c.textContent = open && ch !== '.' && ch !== '*' ? ch : '';
    });
  };
  return { show, fit };
}

// ---- 2048 ------------------------------------------------------------------
//   board   16 values, row by row (0 is empty)
//   step    { ring: [square], num: { square: n } }
//   or tiles and steps with { set, swipe: 'left' | 'right' | 'up' | 'down' } (see showKept)
function tilesView(board, spec) {
  const grid = el('div', { class: 'g2048-board' });
  for (let i = 0; i < 16; i++) grid.append(el('span', { class: 'g2048-slot' }));
  const layer = el('div', { class: 'g2048-tiles no-anim' });
  grid.append(layer);
  board.append(grid);
  let cell = 60, gap = 7;
  const fit = () => {
    const W = Math.min(board.clientWidth - PAD * 2, 300);
    gap = 7; cell = Math.max(30, Math.floor((W - gap * 5) / 4));
    const s = grid.style;
    s.setProperty('--gap', gap + 'px'); s.setProperty('--cell', cell + 'px'); s.setProperty('--size', cell * 4 + gap * 5 + 'px');
  };
  // With `tiles` ({ name: { v, at } }) the tiles are kept from step to step, so they slide
  // and join as in the game: a step's `set` gives { name: { at, v, gone, hide } }.
  const kept = new Map();
  const showKept = (i, animate) => {
    fit();
    layer.classList.toggle('no-anim', !animate);
    const S = {};
    for (const k in spec.tiles) S[k] = { ...spec.tiles[k] };
    for (let j = 0; j <= i; j++) for (const [k, v] of Object.entries(spec.steps[j].set || {})) S[k] = { ...S[k], ...v };
    for (const [k, t] of Object.entries(S)) {
      let n = kept.get(k);
      if (!n) { n = el('div', {}, el('div', { class: 'tile-in' })); kept.set(k, n); layer.append(n); }
      n.className = `tile v${t.v} d${Math.min(String(t.v).length, 5)}`;
      n.firstChild.textContent = String(t.v);
      n.style.transform = `translate(${gap + (t.at % 4) * (cell + gap)}px,${gap + ((t.at / 4) | 0) * (cell + gap)}px)`;
      n.style.opacity = t.gone || t.hide ? '0' : '1';
      n.style.zIndex = t.gone ? '1' : '2';
    }
    const st = spec.steps[i] || {};
    arrow.textContent = st.swipe ? { left: '←', right: '→', up: '↑', down: '↓' }[st.swipe] : '';
    arrow.className = 'fig-swipe' + (st.swipe ? ' on ' + st.swipe : '');
  };
  const arrow = el('div', { class: 'fig-swipe' });
  if (spec.tiles) grid.append(arrow);
  const show = (i, animate = true) => {
    if (spec.tiles) { showKept(i, animate); return; }
    fit();
    const s = spec.steps[i] || {};
    layer.replaceChildren(...spec.board.map((v, k) => {
      if (!v) return null;
      const t = el('div', { class: `tile v${v} d${Math.min(String(v).length, 5)}` }, el('div', { class: 'tile-in', text: String(v) }));
      t.style.transform = `translate(${gap + (k % 4) * (cell + gap)}px,${gap + ((k / 4) | 0) * (cell + gap)}px)`;
      if ((s.ring || []).includes(k)) t.firstChild.classList.add('fig-ring');
      if (s.num && s.num[k]) t.append(el('span', { class: 'fig-badge', text: String(s.num[k]) }));
      return t;
    }).filter(Boolean));
  };
  return { show, fit };
}

// ---- Go ---------------------------------------------------------------------
//   board   rows of text for a small board: X black, O white, . empty
//   maxW    how wide to draw it at most, in pixels (230 by default)
//   step    { board (rows, if the stones change), ring, dot, cross: [[col, row]], tap: [col, row], own: [[col, row, 1 | 2]] }
//           ring circles a point; dot marks an empty point (a liberty, an eye); cross, a point
//           where a stone may not go; tap, a finger tapping; own, a point counted for one side
function goView(board, spec) {
  const n = spec.board.length, s = side(n);
  const box = el('div', { class: 'fig-go' });
  board.append(box);
  const show = i => {
    const st = spec.steps[i] || {}, rows = st.board || spec.board;
    let h = boardSvg(n, 'wood');
    rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X' || ch === 'O') h += stoneSvg(c, r, ch === 'X' ? 1 : 2, 'wood'); }));
    for (const [c, r] of st.dot || []) h += `<circle cx="${px(c)}" cy="${px(r)}" r="15" fill="#a52a21"/>`;
    for (const [c, r] of st.ring || []) h += `<circle cx="${px(c)}" cy="${px(r)}" r="52" fill="none" stroke="#a52a21" stroke-width="9"/>`;
    for (const [c, r, who] of st.own || []) h += ownerSvg(c, r, who);
    for (const [c, r] of st.cross || []) h += `<path d="M${px(c) - 26} ${px(r) - 26}l52 52m0-52l-52 52" stroke="#a52a21" stroke-width="11" stroke-linecap="round"/>`;
    if (st.tap) h += `<g class="fig-tap" style="transform:translate(${px(st.tap[0])}px,${px(st.tap[1])}px)"><circle r="46"/></g>`;
    box.innerHTML = `<svg viewBox="0 0 ${s} ${s}" style="width:min(100%,${spec.maxW || 230}px)" aria-hidden="true">${h}</svg>`;
  };
  return { show, fit() {} };
}

// ---- scene: any game drawn in SVG -------------------------------------------
// A board drawn once, with pieces on it that can glide, change, fade or be ringed. A game
// builds these from its own drawing code (see checkers.js in this folder for one).
//   view    [x, y, w, h]: the part of the drawing to show
//   ground  SVG text drawn under everything (the board); bg, a CSS background for around it
//   items   { name: { svg, at: [x, y], r, box, hide } }  svg is drawn around 0,0; r is its ring's size,
//           or box: [w, h] for a ring that's a box
//   step    { set: { name: { at, svg, hide } }, ring, bad, ok: [names], tap: [x, y], marks: SVG text }
//           set carries over to later steps; ring, bad, ok, tap and marks are for that step only
const NS = 'http://www.w3.org/2000/svg';
function sceneView(board, spec) {
  const [vx, vy, vw, vh] = spec.view;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.maxWidth = (spec.maxW || 320) + 'px';
  if (spec.cls) board.classList.add(spec.cls);              // a game's own colors, set in CSS
  if (spec.bg) board.style.background = spec.bg;            // the game's own table, in place of the felt
  svg.innerHTML = `<g>${spec.ground || ''}</g>`;
  const marks = document.createElementNS(NS, 'g');
  // Pieces that move at some point are drawn last, so they pass over the others.
  const movers = new Set(spec.steps.flatMap(s => Object.keys(s.set || {}).filter(k => s.set[k].at)));
  const names = Object.keys(spec.items).sort((a, b) => movers.has(a) - movers.has(b));
  const nodes = new Map();
  for (const k of names) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'fig-item');
    nodes.set(k, g);
    svg.append(g);
  }
  svg.append(marks);
  board.append(svg);
  const at = i => {
    const S = {};
    for (const k of names) S[k] = { ...spec.items[k] };
    for (let j = 0; j <= i; j++) for (const [k, v] of Object.entries(spec.steps[j].set || {})) Object.assign(S[k], v);
    return S;
  };
  const show = (i, animate = true) => {
    const S = at(i), st = spec.steps[i] || {};
    for (const [k, g] of nodes) {
      const it = S[k];
      g.classList.toggle('no-anim', !animate);
      const key = it.svg + (it.box || '');
      if (g.dataset.svg !== key) {
        g.dataset.svg = key;
        const b = it.box;                               // a ring that's a box [w, h], for things that aren't round
        g.innerHTML = (b ? `<rect class="fig-ring-c" x="${-b[0] / 2}" y="${-b[1] / 2}" width="${b[0]}" height="${b[1]}" rx="${Math.min(b[0], b[1]) * 0.18}"/>` : `<circle class="fig-ring-c" r="${it.r || 44}"/>`) + it.svg;
      }
      g.style.transform = `translate(${it.at[0]}px,${it.at[1]}px)`;
      g.style.opacity = it.hide ? '0' : '1';
      g.classList.toggle('ring', (st.ring || []).includes(k));
      g.classList.toggle('bad', (st.bad || []).includes(k));
      g.classList.toggle('ok', (st.ok || []).includes(k));
    }
    let m = st.marks || '';
    if (st.tap) m += `<g class="fig-tap${st.tapQuiet ? ' quiet' : ''}" style="transform:translate(${st.tap[0]}px,${st.tap[1]}px)"><circle r="${spec.tapR || 34}"/></g>`;
    marks.innerHTML = m;
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => { for (const g of nodes.values()) g.classList.remove('no-anim'); }));
  };
  return { show, fit() {} };
}

const VIEWS = { cards: cardsView, mines: minesView, tiles: tilesView, go: goView, scene: sceneView };

// ---- one picture plays at a time ---------------------------------------------
// Several animations can be on the screen together. Only the one the reader is looking at
// plays: the highest one that is nearly all in view (the lowest, once the list is scrolled
// to its end), or one the reader has tapped, for as long as it stays in view.
const players = new Set();
let focused = null, pinned = null, queued = false;
const seen = p => {
  const r = p.board.getBoundingClientRect(), vh = window.innerHeight || 0;
  if (!r.height || !r.width) return 0;
  let top = Math.max(r.top, 0), bottom = Math.min(r.bottom, vh);
  for (let n = p.board.parentElement; n && n !== document.body; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) {
      const b = n.getBoundingClientRect(); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
      p.atEnd = n.scrollTop + n.clientHeight >= n.scrollHeight - 2 && n.scrollTop > 0;
      break;
    }
  }
  p.top = r.top;
  return Math.max(0, bottom - top) / r.height;
};
function refocus() {
  queued = false;
  for (const p of [...players]) if (!p.board.isConnected) { players.delete(p); if (focused === p) focused = null; if (pinned === p) pinned = null; }
  const inView = [...players].filter(p => seen(p) >= 0.75).sort((a, b) => a.top - b.top);
  if (pinned && !inView.includes(pinned)) pinned = null;
  const want = pinned || (inView.length && inView[0].atEnd ? inView[inView.length - 1] : inView[0]) || null;
  if (want === focused) return;
  if (focused) focused.focus(false);
  focused = want;
  if (focused) focused.focus(true);
}
const queueFocus = () => {
  if (queued) return;
  queued = true;
  (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : setTimeout)(refocus);
};
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('scroll', queueFocus, { capture: true, passive: true });
  document.addEventListener('visibilitychange', queueFocus);
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', queueFocus);
}

// ---- the figure ------------------------------------------------------------

export function makeFigure(spec) {
  const root = el('figure', { class: 'fig' });
  const board = el('div', { class: 'fig-board fig-' + spec.kind, role: 'img', 'aria-label': spec.alt || '' });
  const say = el('p', { class: 'fig-say', 'aria-live': 'polite' });
  const ctl = el('div', { class: 'fig-ctl' });
  root.append(board, say, ctl);
  const view = VIEWS[spec.kind](board, spec);
  const n = spec.steps.length;
  // Every caption lies in the same place, one on top of another, and only the current one
  // shows. The space is as tall as the tallest, so nothing below moves when the words change.
  const lines = [spec.start || '', ...spec.steps.map(s => s.say)].map(t => {
    const l = el('span', { class: 'fig-line', 'aria-hidden': 'true' });
    l.innerHTML = t;                                                  // our own text, with a little <b>
    say.append(l);
    return l;
  });

  let at = -1, width = 0, timer = 0, started = false, animate = false, me = null;
  if (reduced()) root.classList.add('still');
  const go = (i, anim = true) => {
    at = i;
    view.show(i, anim && animate);
    lines.forEach((l, k) => { const on = k === i + 1; l.classList.toggle('on', on); l.setAttribute('aria-hidden', on ? 'false' : 'true'); });
  };
  const button = (label, onTap, primary) => {
    const b = el('button', { class: 'fig-btn' + (primary ? ' primary' : ''), type: 'button', text: label });
    b.addEventListener('click', onTap);
    return b;
  };
  const alive = () => root.isConnected;

  const mode = spec.mode || 'still';
  const still = () => go(spec.still != null ? spec.still : n - 1, false);
  // Plays from the start, round and round, for as long as this is the picture in focus.
  function loop(wait = 1400) {
    clearTimeout(timer);
    go(-1, false);
    const tick = () => {
      if (!alive() || focused !== me) return;
      if (document.hidden) { timer = setTimeout(tick, 500); return; }
      if (at + 1 < n) { go(at + 1); timer = setTimeout(tick, spec.stepMs || 1700); } else timer = setTimeout(loop, 3600);
    };
    timer = setTimeout(tick, wait);
  }
  const start = () => {
    if (mode === 'still') { still(); return; }
    // With Reduce Motion on, an animation becomes a step-through: the same pictures, but
    // the reader moves on with Next, and nothing glides.
    if (mode === 'play' && !reduced()) {
      // Replay sits in the picture's corner, out of the way of the words under it.
      // While another picture is playing, this one waits at its start and the button shows Play.
      const again = button('', e => { e.stopPropagation(); take(); });
      again.className = 'fig-replay';
      again.innerHTML = '<svg class="fig-i-replay" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.05-4.95M19 4v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="fig-i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
      board.append(again);
      me = {
        board,
        focus(on) {
          clearTimeout(timer);
          root.classList.toggle('waiting', !on);
          again.setAttribute('aria-label', on ? 'Replay' : 'Play');
          if (on) loop(700); else go(-1, false);
        },
      };
      // A tap on the picture or its button plays it, from the start.
      const take = () => { pinned = me; if (focused === me) loop(300); else refocus(); };
      board.addEventListener('click', take);
      go(-1, false);
      me.focus(false);
      players.add(me);
      queueFocus();
      return;
    }
    const next = button('Next', () => { go(at + 1); sync(); }, true), back = button('Back', () => { go(at - 1); sync(); });
    const sync = () => { next.disabled = at >= n - 1; back.disabled = at < 0; };
    ctl.append(next, back);
    go(-1, false); sync();
  };

  // Laid out once it is on the screen and has a width; again if the width changes.
  const ro = new ResizeObserver(() => {
    if (!board.clientWidth || board.clientWidth === width) return;
    width = board.clientWidth;
    if (!started) { started = true; start(); animate = !reduced(); } else go(at, false);
  });
  ro.observe(board);
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(queueFocus, { threshold: [0, 0.75, 1] }) : null;
  if (io) io.observe(board);
  return {
    node: root,
    destroy() {
      clearTimeout(timer); ro.disconnect(); if (io) io.disconnect();
      if (me) { players.delete(me); if (focused === me) focused = null; if (pinned === me) pinned = null; queueFocus(); }
    },
  };
}
