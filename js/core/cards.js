// Playing cards: the data model shared by every solitaire, and the table that
// draws piles, animates moves and turns pointer input into taps and drags.
//
// A card in a pile is one integer: (id << 1) | faceUp, where id = (rank - 1) * 4 + suit
// and suits run clubs, diamonds, hearts, spades. Piles are plain arrays of these
// integers, so a whole game state is JSON and an undo step is just a copy of it.
// A game with more than one pack (Spider) numbers its other copies on from 52: id + 52 * k
// is the same face as id, so every card on the table still has an id of its own.

import { el, reducedMotion } from './util.js';
import { sound } from './sound.js';
import { haptics } from './haptics.js';

export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'];

export const mk = (id, up = true) => id * 2 + (up ? 1 : 0);
export const idOf = v => v >> 1;
export const isUp = v => (v & 1) === 1;
export const faceOf = v => (v >> 1) % 52;
export const rankOf = v => (faceOf(v) >> 2) + 1;
export const suitOf = v => faceOf(v) & 3;
export const isRed = v => { const s = faceOf(v) & 3; return s === 1 || s === 2; };
export const faceUp = v => v | 1;
export const faceDown = v => v & ~1;
export const freshDeck = () => Array.from({ length: 52 }, (_, i) => i);
export const cardName = v => RANKS[rankOf(v)] + '♣♦♥♠'[suitOf(v)];
// In words, for messages: "7 of hearts", "queen of spades".
export const cardWords = v => `${{ 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' }[rankOf(v)] || rankOf(v)} of ${SUITS[suitOf(v)]}`;

// Suit shapes drawn for this app, on a 100 x 100 grid.
export const SUIT_PATHS = [
  // club
  'M31 27a19 19 0 1 0 38 0a19 19 0 1 0-38 0ZM8 58a19 19 0 1 0 38 0a19 19 0 1 0-38 0ZM54 58a19 19 0 1 0 38 0a19 19 0 1 0-38 0ZM38 50a12 12 0 1 0 24 0a12 12 0 1 0-24 0ZM47 56C47 76 42 89 33 96L67 96C58 89 53 76 53 56Z',
  // diamond
  'M50 4C59 22 72 38 88 50C72 62 59 78 50 96C41 78 28 62 12 50C28 38 41 22 50 4Z',
  // heart
  'M50 90C22 66 6 50 6 31C6 17 16 8 28 8C38 8 46 14 50 23C54 14 62 8 72 8C84 8 94 17 94 31C94 50 78 66 50 90Z',
  // spade
  'M50 5C42 24 8 40 8 62C8 74 17 82 28 82C36 82 43 78 47 70C46 82 42 90 33 96L67 96C58 90 54 82 53 70C57 78 64 82 72 82C83 82 92 74 92 62C92 40 58 24 50 5Z',
];

const pip = (suit, cls) =>
  `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT_PATHS[suit]}"/></svg>`;

// Court emblems, drawn for this app on a 100 x 100 grid: shapes filled gold and
// edged in the suit colour, plain lines, and dots as [x, y, radius].
export const COURT = {
  // jack: a plume
  11: {
    gold: ['M25 86C22 56 42 28 82 13 82 47 62 76 33 87Z'],
    line: ['M19 91C33 70 53 44 77 19'],
    dots: [],
  },
  // queen: a coronet set with pearls
  12: {
    gold: [
      'M18 74C15 58 19 46 27 39 31 50 36 56 42 58 43 46 46 35 50 28 54 35 57 46 58 58 64 56 69 50 73 39 81 46 85 58 82 74Z',
      'M23.5 74H76.5A5.5 5.5 0 0 1 76.5 85H23.5A5.5 5.5 0 0 1 23.5 74Z',
    ],
    line: [],
    dots: [[27, 33, 5.2], [50, 21, 5.8], [73, 33, 5.2]],
  },
  // king: a crown
  13: {
    gold: [
      'M17 72 11 33 31 50 50 23 69 50 89 33 83 72Z',
      'M19.5 72H80.5A2.5 2.5 0 0 1 83 74.5V82.5A2.5 2.5 0 0 1 80.5 85H19.5A2.5 2.5 0 0 1 17 82.5V74.5A2.5 2.5 0 0 1 19.5 72Z',
    ],
    line: [],
    dots: [[11, 29, 5.5], [50, 17, 6.5], [89, 29, 5.5], [34, 78.5, 2.6], [50, 78.5, 2.6], [66, 78.5, 2.6]],
  },
};

const courtArt = rank => {
  const a = COURT[rank];
  return '<svg class="court-art" viewBox="0 0 100 100" aria-hidden="true">' +
    a.gold.map(d => `<path class="gold" d="${d}"/>`).join('') +
    a.line.map(d => `<path class="line" d="${d}"/>`).join('') +
    a.dots.map(([x, y, r]) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</svg>';
};

export function makeCardEl(id) {
  const rank = ((id % 52) >> 2) + 1, suit = id & 3;
  const node = el('div', { class: 'card s' + suit + ' ' + (suit === 1 || suit === 2 ? 'red' : 'black') });
  node.dataset.id = id;
  const court = rank > 10;
  node.innerHTML =
    `<div class="card-in"><div class="face${court ? ' court' : ''}">` +
    `<span class="idx${rank === 10 ? ' ten' : ''}">${RANKS[rank]}</span>${pip(suit, 'pip-sm')}` +
    (court ? courtArt(rank) : '') + pip(suit, 'pip-lg') +
    `</div><div class="back"></div></div>`;
  return node;
}

const tr = (x, y) => `translate3d(${x}px,${y}px,0)`;
const MOVE_MS = 360;      // matches the move in cards.css
const DEAL_MS = 900;      // the longest a deal spends sending cards out

export class CardTable {
  constructor(stage, game) {
    this.stage = stage;
    this.game = game;
    this.board = el('div', { class: 'board' + (game.theme ? ' ' + game.theme : '') });
    stage.append(this.board);
    this.cards = new Map();   // id -> { el, x, y, up, pile, index, zt }
    this.slots = new Map();   // pile id -> element
    this.counts = new Map();  // pile id -> element
    this.L = null;
    this.W = 0; this.H = 0;
    this.busy = false;
    this.drag = null;
    this.gen = 0;

    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.board.addEventListener('pointerdown', this.onDown);
    this.board.addEventListener('pointermove', this.onMove);
    this.board.addEventListener('pointerup', this.onUp);
    this.board.addEventListener('pointercancel', this.onUp);
    this.board.addEventListener('contextmenu', e => e.preventDefault());
    // Keeps iOS from reading a drag that starts at the screen edge as "go back".
    this.board.addEventListener('touchstart', e => haptics.hold(e), { passive: false });

    this.ro = new ResizeObserver(() => {
      if (stage.clientWidth !== this.W || stage.clientHeight !== this.H) this.relayout();
    });
    this.ro.observe(stage);
  }

  destroy() {
    this.ro.disconnect();
    for (const c of this.cards.values()) clearTimeout(c.zt);
    this.board.remove();
  }

  // Recompute geometry. With { deal: pileId } every card starts gathered on that
  // pile and is dealt out in turn.
  relayout(opts = {}) {
    const W = this.stage.clientWidth, H = this.stage.clientHeight;
    if (!W || !H || !this.game.state) return;
    this.W = W; this.H = H;
    const L = this.L = this.game.layout(W, H);
    const s = this.board.style;
    s.setProperty('--cw', L.cw + 'px');
    s.setProperty('--ch', L.ch + 'px');
    s.setProperty('--cr', Math.max(3, Math.round(L.cw * 0.085)) + 'px');
    this.syncSlots();
    if (opts.deal && !reducedMotion()) {
      const P = L.piles[opts.deal] || { x: Math.round(W / 2 - L.cw / 2), y: -L.ch };
      this.syncCards();
      for (const c of this.cards.values()) {
        clearTimeout(c.zt);
        c.el.classList.add('no-anim', 'down');
        c.up = false; c.x = P.x; c.y = P.y;
        c.el.style.transform = tr(P.x, P.y);
        c.el.style.transitionDelay = '';
      }
      void this.board.offsetWidth;
      for (const c of this.cards.values()) c.el.classList.remove('no-anim');
      this.render({ stagger: 30 });
    } else {
      this.render({ instant: true });
    }
  }

  syncSlots() {
    const L = this.L, want = new Set();
    for (const pid in L.piles) {
      const P = L.piles[pid];
      if (P.slot) {
        want.add(pid);
        let s = this.slots.get(pid);
        if (!s) {
          s = el('div', { class: 'slot' });
          s.dataset.pile = pid;
          this.board.append(s);
          this.slots.set(pid, s);
        }
        if (s._glyph !== P.slot) { s.innerHTML = P.slot === true ? '' : P.slot; s._glyph = P.slot; }
        s.style.transform = tr(P.x, P.y);
      }
      if (P.count) {
        let n = this.counts.get(pid);
        if (!n) { n = el('div', { class: 'pile-count' }); this.board.append(n); this.counts.set(pid, n); }
        n.style.transform = tr(P.x, P.y + L.ch + 4);
      }
    }
    for (const [pid, s] of this.slots) if (!want.has(pid)) { s.remove(); this.slots.delete(pid); }
    for (const [pid, n] of this.counts) if (!L.piles[pid] || !L.piles[pid].count) { n.remove(); this.counts.delete(pid); }
  }

  syncCards() {
    const piles = this.game.state.piles, seen = new Set();
    for (const pid in piles) for (const v of piles[pid]) {
      const id = v >> 1;
      seen.add(id);
      if (!this.cards.has(id)) this.addCard(id);
    }
    for (const [id, c] of this.cards) if (!seen.has(id)) { clearTimeout(c.zt); c.el.remove(); this.cards.delete(id); }
  }

  addCard(id) {
    const node = makeCardEl(id);
    node.classList.add('no-anim');
    this.board.append(node);
    const c = { id, el: node, x: NaN, y: NaN, up: undefined, pile: null, index: 0, zt: 0 };
    this.cards.set(id, c);
    return c;
  }

  positions(P, cards) {
    const n = cards.length, out = new Array(n), L = this.L;
    if (P.fan === 'down') {
      const offs = [];
      let total = 0;
      for (let i = 0; i < n - 1; i++) { const o = isUp(cards[i]) ? P.dyUp : P.dyDown; offs.push(o); total += o; }
      const room = (P.maxH || this.H - P.y) - L.ch;
      const k = total > room && total > 0 ? Math.max(room / total, 0.3) : 1;
      let y = P.y;
      for (let i = 0; i < n; i++) { out[i] = { x: P.x, y: Math.round(y) }; if (i < n - 1) y += offs[i] * k; }
    } else if (P.fan === 'right') {
      const first = Math.max(0, n - (P.show || n));
      for (let i = 0; i < n; i++) out[i] = { x: P.x + Math.max(0, i - first) * P.dx, y: P.y };
    } else {
      for (let i = 0; i < n; i++) out[i] = { x: P.x, y: P.y };
    }
    return out;
  }

  // The turn itself is a CSS transition on the card's inner layer.
  setFace(c, up, anim = false) {
    if (c.up === up) return;
    const was = c.up;
    c.up = up;
    c.el.classList.toggle('down', !up);
    // a card turning over where it lies (not being dealt): a game's look may lift it as it turns
    if (anim && was !== undefined) {
      c.el.classList.add('turning');
      clearTimeout(c.tt);
      c.tt = setTimeout(() => c.el.classList.remove('turning'), 560);
    }
  }

  render({ instant = false, stagger = 0 } = {}) {
    const L = this.L;
    if (!L) return;
    const gen = ++this.gen;
    const piles = this.game.state.piles;
    this.syncCards();
    const jobs = [];
    let pi = 0;
    for (const pid in L.piles) {
      const P = L.piles[pid], cards = piles[pid] || [];
      const pos = this.positions(P, cards);
      for (let i = 0; i < cards.length; i++) {
        const c = this.cards.get(cards[i] >> 1);
        c.pile = pid; c.index = i;
        jobs.push({ c, x: pos[i].x, y: pos[i].y, z: (P.z || 0) + i + 1, up: isUp(cards[i]), key: i * 64 + pi });
      }
      const badge = this.counts.get(pid);
      if (badge) badge.textContent = cards.length ? cards.length : '';
      const slot = this.slots.get(pid);
      if (slot) slot.classList.toggle('filled', cards.length > 0);
      pi++;
    }
    if (stagger) {
      jobs.sort((a, b) => a.key - b.key);
      // Cards leave one after another, but a full deal never takes longer than DEAL_MS to get going.
      const moving = jobs.filter(j => j.c.x !== j.x || j.c.y !== j.y).length;
      stagger = Math.min(stagger, DEAL_MS / Math.max(1, moving));
    }
    let n = 0;
    for (const j of jobs) {
      const c = j.c, node = c.el;
      const moved = c.x !== j.x || c.y !== j.y;
      clearTimeout(c.zt);
      if (instant || node.classList.contains('no-anim') && Number.isNaN(c.x)) {
        node.classList.add('no-anim');
        this.setFace(c, j.up, false);
        c.x = j.x; c.y = j.y;
        node.style.transform = tr(j.x, j.y);
        node.style.zIndex = j.z;
        node.style.transitionDelay = '';
        continue;
      }
      const delay = stagger && moved ? n++ * stagger : 0;
      if (delay) {
        node.style.transitionDelay = delay + 'ms';
        setTimeout(() => { if (this.gen === gen) this.setFace(c, j.up, false); }, delay);
      } else {
        node.style.transitionDelay = '';
        this.setFace(c, j.up, true);
      }
      if (moved) {
        c.x = j.x; c.y = j.y;
        node.style.zIndex = 1000 + j.z;
        node.style.transform = tr(j.x, j.y);
        c.zt = setTimeout(() => { node.style.zIndex = j.z; node.style.transitionDelay = ''; }, delay + MOVE_MS + 30);
      } else {
        node.style.zIndex = j.z;
      }
    }
    void this.board.offsetWidth;
    for (const j of jobs) j.c.el.classList.remove('no-anim');
    if (this.game.rendered) this.game.rendered();
  }

  select(ids) {
    const want = new Set(ids || []);
    for (const [id, c] of this.cards) c.el.classList.toggle('sel', want.has(id));
  }

  // Shows a suggested move for a moment, or clears it (null).
  //   lift: [[pile, index], ...]  that card and any on top of it are raised
  //   aim:  [pile, ...]           the pile's top card, or its empty space, is ringed
  hint(h) {
    clearTimeout(this.hintTimer);
    this.hinted = h || null;
    for (const c of this.cards.values()) c.el.classList.remove('hint', 'aim');
    for (const s of this.slots.values()) s.classList.remove('aim');
    if (!h) { if (this.game.hintDrawn) this.game.hintDrawn(null); return; }
    const piles = this.game.state.piles;
    const mark = (v, cls) => { const c = this.cards.get(v >> 1); if (c) c.el.classList.add(cls); };
    for (const [pile, index] of h.lift || []) for (let i = Math.max(0, index); i < piles[pile].length; i++) mark(piles[pile][i], 'hint');
    for (const pile of h.aim || []) {
      const p = piles[pile];
      if (p && p.length) mark(p[p.length - 1], 'aim');
      else { const s = this.slots.get(pile); if (s) s.classList.add('aim'); }
    }
    // h.ms: how long it shows (0 = until the next move); a game may draw more (hintDrawn).
    const ms = h.ms == null ? 2800 : h.ms;
    if (ms > 0) this.hintTimer = setTimeout(() => this.hint(null), ms);
    if (this.game.hintDrawn) this.game.hintDrawn(h);
  }

  shake(pile, index) {
    sound.play('invalid');
    const cards = this.game.state.piles[pile] || [];
    for (let i = Math.max(0, index); i < cards.length; i++) {
      const c = this.cards.get(cards[i] >> 1);
      if (!c) continue;
      c.el.classList.remove('shake');
      void c.el.offsetWidth;
      c.el.classList.add('shake');
      setTimeout(() => c.el.classList.remove('shake'), 320);
    }
  }

  // ---- pointer input -------------------------------------------------------

  onDown(e) {
    if (this.busy || this.drag || this.game.locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const cardEl = e.target.closest('.card');
    const slotEl = cardEl ? null : e.target.closest('.slot');
    let pile, index;
    if (cardEl) {
      const c = this.cards.get(+cardEl.dataset.id);
      if (!c) return;
      pile = c.pile; index = c.index;
    } else if (slotEl) {
      pile = slotEl.dataset.pile; index = -1;
    } else {
      // open table: a game may do something with it (Klondike's pond takes the press,
      // and follows it until the finger lifts)
      if (this.game.openPress) this.game.openPress(e);
      return;
    }
    e.preventDefault();
    const n = index >= 0 ? this.game.grab(pile, index) : 0;
    this.drag = { id: e.pointerId, pile, index, n, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, active: false, cards: null };
    try { this.board.setPointerCapture(e.pointerId); } catch { /* older engines */ }
  }

  onMove(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.active) {
      if (!d.n || Math.hypot(dx, dy) < 7) return;
      d.active = true;
      d.cards = this.game.state.piles[d.pile].slice(d.index).map(v => this.cards.get(v >> 1));
      d.cards.forEach((c, i) => {
        clearTimeout(c.zt);
        c.el.classList.add('drag');
        c.el.style.zIndex = 5000 + i;
        c.el.style.transitionDelay = '';
      });
      if (this.game.lifted) this.game.lifted(d.cards[0]);
    }
    d.dx = dx; d.dy = dy;
    for (const c of d.cards) c.el.style.transform = tr(c.x + dx, c.y + dy);
    if (this.game.dragging) this.game.dragging(d.cards[0], dx, dy);
  }

  onUp(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    try { this.board.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (!d.active) {
      if (e.type === 'pointerup' && !this.busy) this.game.tap(d.pile, d.index);
      return;
    }
    for (const c of d.cards) { c.el.classList.remove('drag'); c.x += d.dx; c.y += d.dy; }
    if (this.game.dropped) this.game.dropped();
    const live = e.type === 'pointerup' && !this.busy;
    const to = live ? this.findDrop(d) : null;
    if (to) { this.game.drop(d.pile, d.index, to); return; }
    this.render();
    // A tap that wobbled a few pixels is still a tap.
    if (live && Math.hypot(d.dx, d.dy) < Math.max(14, this.L.cw * 0.3)) this.game.tap(d.pile, d.index);
  }

  // The pile the dragged cards overlap most, among those that will take them.
  findDrop(d) {
    const L = this.L, lead = d.cards[0];
    const piles = this.game.state.piles;
    const ax = lead.x, ay = lead.y, aw = L.cw, ah = L.ch;
    const slack = Math.round(L.cw * 0.3);
    let best = null, bestArea = 0;
    for (const pid in L.piles) {
      if (pid === d.pile) continue;
      const P = L.piles[pid], cards = piles[pid] || [];
      let bx = P.x, by = P.y, bw = L.cw, bh = L.ch;
      if (cards.length) {
        const pos = this.positions(P, cards), last = pos[pos.length - 1];
        bw = last.x - P.x + L.cw; bh = last.y - P.y + L.ch;
      }
      bx -= slack; by -= slack; bw += slack * 2; bh += slack * 2;
      const ox = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
      const oy = Math.min(ay + ah, by + bh) - Math.max(ay, by);
      if (ox <= 0 || oy <= 0) continue;
      const area = ox * oy;
      if (area > bestArea && this.game.canDrop(d.pile, d.index, pid)) { best = pid; bestArea = area; }
    }
    return best;
  }
}
