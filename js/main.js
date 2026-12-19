// App shell for Slalom: the game screen's chrome and the controls the game uses (status
// line, toolbar, sheets, dialogs, toasts, the menu and its pages).
// It began as a copy of the arcade's js/main.js (0.61.0) with the launcher taken out: the app
// opens straight into Slalom, and the gear in the top bar opens Settings (sound, music,
// vibration, backup, About). Since 2026-12-15 it is Slalom's alone: the arcade's lessons,
// puzzles, keypad, tilt test and card pictures are gone.

import { GAME } from './app.js';
import { el } from './core/util.js';
import { store } from './core/store.js';
import { haptics } from './core/haptics.js';
import { makeBackup, backupName, readBackup, describe, restoreBackup } from './core/backup.js';
import { sound } from './core/sound.js';
import { music } from './core/music.js';
import './core/sfx.js';
import { SETS } from './core/musicsets.js';
import { openSettings, SET_ART } from './core/settings.js';
import { switches } from './core/switches.js';
import { meter, describe as frameWords } from './core/framemeter.js';
import { lowered, SHARP } from './games/slalomsharp.js';
import { loadGuide, loadHowto, isLocked } from './guides/index.js';

export const VERSION = '0.36.0';

const $ = id => document.getElementById(id);
const play = $('play'), overlay = $('overlay');
const statusEl = $('status'), toolsEl = $('tools'), stage = $('stage');

let current = null;      // { def, game }
let loadToken = 0;
let toastTimer = 0;
const toolMap = new Map();

// ---------- overlays ----------

function closeNode(node) { if (node && node.parentNode) node.remove(); }

function closeOverlays() { overlay.replaceChildren(); }
function topOverlay() { return overlay.lastElementChild; }

function scrim(center, dismissable = true) {
  const s = el('div', { class: 'scrim' + (center ? ' center' : '') });
  if (dismissable) s.addEventListener('click', e => { if (e.target === s) closeNode(s); });
  overlay.append(s);
  return s;
}

// ---------- one stack of pages (Jack, 2026-12-14: "better navigation in menus, including a back button") ----------
// The ••• menu is the top of a short stack. What it opens (How to play, Strategy, Statistics,
// Music, Courses) is a page with ‹ Menu at its top left, back to the menu, and ✕ at its top
// right, back to the run. A swipe in from the left edge goes back one step, as on iPhone.
let fromMenu = false;      // true while a menu item's tap runs: the page it opens gets ‹ Menu
function openMenu() { if (current && current.game.menu) menuSheet(titleText(), current.game.menu()); }
// Called once, at once, by whatever page a tap opens: how to get back to the menu, or null.
function takeBack() { const b = fromMenu; fromMenu = false; return b ? openMenu : null; }
const X_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
function navBar(title, { back, close, label = 'Menu' }) {
  const b = back ? el('button', { class: 'page-back', type: 'button', text: '‹ ' + label }) : el('span', { class: 'page-back', 'aria-hidden': 'true' });
  if (back) b.addEventListener('click', back);
  const x = el('button', { class: 'page-x', type: 'button', 'aria-label': 'Close', html: X_ICON });
  x.addEventListener('click', close);
  return el('div', { class: 'page-nav' }, b, el('h2', { class: 'page-title', text: title }), x);
}
// What a swipe from the left edge does now: the top layer's own back step, or closing it;
// under no layer, the game's own (the trail map). Nothing while you ski.
function backStep() {
  const top = topOverlay();
  if (top) return { node: top.firstElementChild && top.classList.contains('scrim') ? top.firstElementChild : top, go: top._back || (() => closeNode(top)) };
  const m = current && document.querySelector('.sm-map');
  return m && m._back ? { node: m, go: m._back } : null;
}
{
  let x0 = null, y0 = 0, step = null, dx = 0;
  const reset = () => { if (step) { step.node.style.transition = 'transform .18s ease-out'; step.node.style.transform = ''; } };
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    step = e.touches.length === 1 && t.clientX < 22 ? backStep() : null;
    x0 = step ? t.clientX : null; y0 = t.clientY; dx = 0;
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => {
    if (x0 == null) return;
    const t = e.touches[0];
    dx = t.clientX - x0;
    if (Math.abs(t.clientY - y0) > Math.max(30, dx)) { reset(); x0 = null; return; }       // a scroll, not a swipe
    if (dx > 8) { step.node.style.transition = 'none'; step.node.style.transform = `translateX(${Math.round(dx * 0.9)}px)`; }
  }, { capture: true, passive: true });
  const end = () => {
    if (x0 == null) return;
    x0 = null;
    if (dx > 70) { const s = step; s.node.style.transition = 'transform .16s ease-out'; s.node.style.transform = 'translateX(100%)'; setTimeout(() => { s.node.style.transform = ''; s.go(); }, 150); }
    else reset();
  };
  document.addEventListener('touchend', end, { capture: true, passive: true });
  document.addEventListener('touchcancel', () => { reset(); x0 = null; }, { capture: true, passive: true });
}

// ---------- the top bar's name: the course you're on (Jack, 2026-12-14) ----------
// The game names what you're skiing, with its run's mark; a tap on it opens the trail map.
let titleNow = '';
const titleEl = $('play-title');
function setTitle(text, mark = '') {
  titleNow = text;
  titleEl.replaceChildren(el('button', { class: 'bar-name', type: 'button', 'aria-label': `${text}. Courses` },
    mark ? el('span', { class: 'bar-mark', html: mark }) : null, el('span', { class: 'bar-text', text })));
  document.title = `${text} · ${current ? current.def.name : 'Slalom'}`;
}
function titleText() { return titleNow || (current ? current.def.name : ''); }
titleEl.addEventListener('click', e => {
  if (!e.target.closest('.bar-name') || !current || !current.game.onTitle || topOverlay()) return;
  current.game.onTitle();
});

// items: { label, hint, checked, onTap } closes the sheet when tapped.
//        { ..., stay: true } leaves it open, for trying choices one after another;
//          its `checked` is a function so the ticks can be redrawn.
//        { label, seg: [{ label, checked, onTap }] } is a row of side-by-side choices; it also stays open.
function sheet({ title, items }) {
  const s = scrim(false);
  const box = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Options' });
  if (title) box.append(el('h2', { class: 'sheet-title', text: title }));
  const isOn = it => String(!!(typeof it.checked === 'function' ? it.checked() : it.checked));
  const marks = [];
  const redraw = () => { for (const [node, attr, item] of marks) node.setAttribute(attr, isOn(item)); };
  for (const it of items) {
    if (it.seg) {
      const row = el('div', { class: 'sheet-seg', role: 'group', 'aria-label': it.label });
      for (const o of it.seg) {
        const b = el('button', { type: 'button', text: o.label, 'aria-pressed': isOn(o) });
        marks.push([b, 'aria-pressed', o]);
        b.addEventListener('click', () => { if (o.onTap) o.onTap(); redraw(); });
        row.append(b);
      }
      box.append(row);
      continue;
    }
    const radio = it.checked != null;
    const b = el('button', {
      class: 'sheet-item' + (it.stay ? ' own-sound' : ''), type: 'button',
      role: radio ? 'menuitemradio' : 'menuitem',
      'aria-checked': radio ? isOn(it) : null,
    }, el('span', { text: it.label }), el('span', { class: 'hint', text: it.hint || '' }));
    if (radio) marks.push([b, 'aria-checked', it]);
    b.addEventListener('click', () => {
      if (!it.stay) closeNode(s);
      if (it.onTap) it.onTap();
      if (it.stay) redraw();
    });
    box.append(b);
  }
  s.append(box);
  return () => closeNode(s);
}

// A game's menu: a hand of cards (Jack's picks, 2026-12-10: the cards look, icon with its
// word, fits one screen). The game lists its items as for sheet(); here they are sorted by
// what they are, so the same kind of thing sits in the same place in every game:
//   cards  New, Restart, How to play, Strategy, Statistics, Music: a picture and a word each
//   then   who you play ("Playing"), the game's own choices, the rest, each a wide card
//   last   volume
// A set of ticked choices becomes side-by-side buttons when its words are short, under the
// heading in `group` on its first item, with the chosen one's hint as a line below. A seg
// item's `note` (text or a function) is its line. Swipe down, or tap above, to close.
const MENU_ART = {
  again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v3.4h-3.4"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.4h3.4"/>',
  stats: '<path d="M6 19v-6M12 19V5M18 19v-9"/>',
  how: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9M12 16.6v.2"/>',
  guide: '<path d="M12 6.5C10 5 7.5 4.6 4.5 5v13c3-.4 5.5 0 7.5 1.5 2-1.5 4.5-1.9 7.5-1.5V5c-3-.4-5.5 0-7.5 1.5zM12 6.5v13"/>',
  music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.3"/><circle cx="16.8" cy="15.5" r="2.3"/>',
  sound: '<path d="M4 10v4h3l4 3.5v-11L7 10zM15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/>',
  // (the pause menu's first tier: Jack, 2026-12-19)
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  hint: '<path d="M4 18.5c3-1 4-4 7-6s6-2 9-6"/><circle cx="5.5" cy="17.6" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="7.2" r="1" fill="currentColor"/>',
  courses: '<path d="M3.5 19.5l6-12 3.5 6 2-3 5.5 9z"/><path d="M9.5 7.5l1.6-3"/>',
  next: '<path d="M5.5 12h12M13 7l5 5-5 5"/>',
};
const art = name => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MENU_ART[name]}</svg>`;
const isNew = it => /^New\b/.test(it.label);
const isRestart = it => /^(Restart\b|Start (this \w+ )?again\b)/.test(it.label);
const playingName = () => SETS[music.set].name;
let refreshMenu = null;     // redraws the open menu's choices, after a question it asked

function menuSheet(title, items) {
  const s = scrim(false);
  s.classList.add('felt');
  const box = el('div', { class: 'sheet menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const close = () => { refreshMenu = null; closeNode(s); };
  s._back = close;
  // its name (the course you're on) and ✕ back to the run
  const x = el('button', { class: 'page-x', type: 'button', 'aria-label': 'Close', html: X_ICON });
  x.addEventListener('click', close);
  box.append(el('div', { class: 'grab', 'aria-hidden': 'true' }), el('div', { class: 'menu-head' }, el('h2', { class: 'sheet-title', text: title }), x));
  const isOn = it => !!(typeof it.checked === 'function' ? it.checked() : it.checked);
  const text = v => (typeof v === 'function' ? v() : v) || '';
  const marks = [];
  const redraw = () => { for (const m of marks) m(); };
  refreshMenu = redraw;
  const tap = it => () => {
    if (!it.stay) close();
    fromMenu = !it.stay;
    try { if (it.onTap) it.onTap(); } finally { fromMenu = false; }
    if (it.stay) redraw();
  };
  const card = (it, pic, label = it.label) => {
    const b = el('button', { class: 'menu-act', type: 'button', html: art(pic) });
    const small = el('small');
    b.append(el('span', { text: label }), small);
    marks.push(() => { small.textContent = text(it.hint); small.hidden = !small.textContent; });
    b.addEventListener('click', tap(it));
    return b;
  };
  const used = new Set();
  const take = test => { const it = items.find(i => !used.has(i) && !i.seg && i.checked == null && test(i)); if (it) used.add(it); return it; };

  // TIERS (Jack, 2026-12-19: the whole screen is the slope, one pause button, "the most common
  // options would show when player presses pause and the lesser common would be tiered down from
  // there"): items marked `top` are the big cards, in their order, each with its own `pic`;
  // items marked `more` fold away under More; items marked `end` sit last (Settings).
  const tiered = items.some(i => i.top);
  let hand;
  if (tiered) {
    hand = items.filter(i => i.top).map(it => {
      used.add(it);
      const b = card(it, it.pic);
      if (it.primary) b.classList.add('primary');
      return b;
    });
  } else {
    const fresh = take(isNew), again = take(isRestart);
    const how = take(i => i.label === 'How to play'), guide = take(i => i.label === 'Strategy'), stats = take(i => i.label === 'Statistics');
    const music = { label: 'Music', hint: playingName, onTap: () => musicShelf() };
    hand = [
      fresh && card(fresh, 'again'),
      again && card(again, 'restart', 'Restart'),
      how && card(how, 'how'),
      guide && card({ ...guide, hint: '' }, 'guide'),
      stats && card(stats, 'stats'),
      !sound.toy && card(music, 'music'),
    ].filter(Boolean);
  }
  box.append(el('div', { class: 'menu-hand n' + hand.length }, hand));

  // side-by-side buttons under a heading, with a line below
  const segCard = (label, opts, note) => {
    const seg = el('div', { class: 'sheet-seg', role: 'group', 'aria-label': label });
    for (const o of opts) {
      const b = el('button', { type: 'button', text: o.label });
      marks.push(() => b.setAttribute('aria-pressed', String(isOn(o))));
      b.addEventListener('click', o.close ? tap(o) : () => { if (o.onTap) o.onTap(); redraw(); });
      seg.append(b);
    }
    const line = el('small', { class: 'menu-note' });
    marks.push(() => { line.textContent = text(note); line.hidden = !line.textContent; });
    return el('div', { class: 'menu-wide col' }, el('div', { class: 'menu-row' }, el('span', { class: 'menu-name', text: label }), seg), line);
  };
  const rowCard = it => {
    const onOff = it.hint === 'On' || it.hint === 'Off';
    const sw = it.checked != null || onOff;
    const on = () => (it.checked != null ? isOn(it) : it.hint === 'On');
    const b = el('button', { class: 'menu-wide' + (it.stay ? ' own-sound' : ''), type: 'button', role: sw ? 'switch' : 'menuitem' },
      el('span', { class: 'menu-name' }, it.label, sw && it.hint && !onOff ? el('small', { text: it.hint }) : null),
      sw ? el('span', { class: 'set-switch' }) : el('span', { class: 'hint chev', text: it.hint || '' }));
    if (sw) marks.push(() => b.setAttribute('aria-checked', String(on())));
    b.addEventListener('click', tap(it));
    return b;
  };
  let wide = [];
  const playing = take(i => i.label === 'Playing');
  if (playing) wide.push(rowCard(playing));
  const left = items.filter(it => !used.has(it) && !it.end);
  const shown = wide, more = [];
  for (let i = 0; i < left.length; i++) {
    const it = left[i];
    wide = it.more ? more : shown;
    if (it.seg) { wide.push(segCard(it.label, it.seg, it.note)); continue; }
    const ticked = x => x && !x.seg && x.checked != null && x.hint !== 'On' && x.hint !== 'Off';
    if (ticked(it)) {
      // a run of ticked items is one choice; a lone one is a switch
      let j = i; while (ticked(left[j + 1])) j++;
      if (j > i) {
        const run = left.slice(i, j + 1); i = j;
        const short = run.reduce((n, r) => n + r.label.length, 0) <= 26;
        const head = run[0].group || '';
        if (short) wide.push(segCard(head, run.map(r => ({ ...r, close: true })), () => text((run.find(isOn) || {}).hint)));
        else wide.push(el('div', { class: 'menu-wide col' }, head ? el('span', { class: 'menu-name', text: head }) : null, run.map(r => {
          const b = el('button', { class: 'menu-tick', type: 'button', role: 'menuitemradio' }, el('span', {}, r.label, r.hint ? el('small', { text: r.hint }) : null));
          marks.push(() => b.setAttribute('aria-checked', String(isOn(r))));
          b.addEventListener('click', tap(r));
          return b;
        })));
        continue;
      }
    }
    wide.push(rowCard(it));
  }
  // Sound: two small switches, Music and Sounds (Jack, 2026-12-14). How loud is the device's
  // own volume buttons; everything else about sound is in Settings (the gear).
  const sw = (label, pic, isOn, flip) => {
    const b = el('button', { class: 'menu-sw own-sound', type: 'button', role: 'switch', html: art(pic) }, el('span', { class: 'menu-name', text: label }), el('span', { class: 'set-switch' }));
    marks.push(() => b.setAttribute('aria-checked', String(isOn())));
    b.addEventListener('click', () => { flip(); sound.unlock(); redraw(); });
    return b;
  };
  const sws = el('div', { class: 'menu-wide menu-sws' },
    sw('Music', 'music', () => switches.music, () => { switches.setMusic(!switches.music); if (switches.music) sound.play('deal'); }),
    sw('Sounds', 'sound', () => switches.sounds, () => { switches.setSounds(!switches.sounds); if (switches.sounds) sound.play('tap'); }));
  if (!tiered) { shown.push(sws); box.append(el('div', { class: 'menu-wides' }, shown)); }
  else {
    // the second tier: one row, More, that opens in place (and stays open next time)
    // (one music only: no Music shelf here, just the switch. Jack, 2026-12-19)
    const open = () => { try { return localStorage.getItem('slalom:menu:more') === '1'; } catch { return false; } };
    const fold = el('div', { class: 'menu-more' }, more);
    const head = el('button', { class: 'menu-wide menu-more-head', type: 'button', 'aria-expanded': String(open()) }, el('span', { class: 'menu-name', text: 'More' }), el('span', { class: 'hint chev' }));
    fold.hidden = !open();
    head.addEventListener('click', () => {
      fold.hidden = !fold.hidden; head.setAttribute('aria-expanded', String(!fold.hidden));
      try { localStorage.setItem('slalom:menu:more', fold.hidden ? '0' : '1'); } catch { /* a nicety */ }
    });
    // the third: Settings, last
    const end = items.filter(i => i.end).map(rowCard);
    // (Music and Sounds stay in sight, one row under the big cards: Jack, 2026-12-19)
    box.append(el('div', { class: 'menu-wides' }, shown, sws, head, fold, end));
  }
  redraw();
  s.append(box);
  swipeToClose(box, close);
  return close;
}

// Music inside a run: the music sets as a short shelf of pictures (Jack, 2026-12-15, "7a").
// Tapping one plays it at once, and turns Music on.
function musicShelf(changed) {
  const back = takeBack();
  const s = scrim(false);
  s.classList.add('felt');
  const box = el('div', { class: 'sheet menu shelf', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Music' });
  const close = () => { stop(); closeNode(s); };
  s._back = back ? () => { close(); back(); } : close;
  const marks = [];
  const cards = Object.keys(SETS).map(id => {
    const small = el('small');
    const pic = `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SET_ART[id]}</svg>`;
    const b = el('button', { class: 'menu-act own-sound', type: 'button', role: 'radio', html: pic });
    b.append(el('span', { text: SETS[id].name }), small);
    marks.push(() => {
      b.setAttribute('aria-checked', String(music.set === id && switches.music));
      small.textContent = SETS[id].hint;
    });
    b.addEventListener('click', () => { music.setSet(id); if (!switches.music) switches.setMusic(true); sound.unlock(); redraw(); });
    return b;
  });
  const redraw = () => { for (const m of marks) m(); if (changed) changed(); };
  const stop = music.watch(() => { if (!box.isConnected) { stop(); return; } redraw(); });
  box.append(el('div', { class: 'grab', 'aria-hidden': 'true' }), navBar('Music', { back: back && s._back, close }),
    el('div', { class: 'menu-hand n' + cards.length, role: 'radiogroup', 'aria-label': 'Music' }, cards));
  redraw();
  s.append(box);
  swipeToClose(box, close);
}

// Pull a sheet down from its top to close it, as on iPhone. Only while it is scrolled to
// the top, so a long menu still scrolls; sliders and side-by-side buttons keep their touches.
function swipeToClose(box, close) {
  let y0 = null, dy = 0;
  box.addEventListener('touchstart', e => {
    y0 = box.scrollTop <= 0 && e.touches.length === 1 && !e.target.closest('input') ? e.touches[0].clientY : null;
    dy = 0;
  }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy < 0) { y0 = null; dy = 0; box.style.transform = ''; return; }      // scrolling up: leave it be
    if (dy > 6) { e.preventDefault(); box.style.transition = 'none'; box.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  box.addEventListener('touchend', () => {
    if (y0 == null) return;
    y0 = null;
    box.style.transition = 'transform .18s ease-out';
    if (dy > 90) { box.style.transform = 'translateY(100%)'; setTimeout(close, 160); }
    else box.style.transform = '';
    if (dy > 6) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; box.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', stop, true), 400); }
  });
}

// Numbered advice: a bold lead-in, its picture if it has one, then the rest of the sentence.
function tipList(tips) {
  return el('ol', { class: 'tips' }, tips.map(t => el('li', {}, el('b', { text: t.head }), t.node ? t.node() : null, t.text ? el('span', { class: 'tip-text', text: ' ' + t.text }) : null, t.note ? el('span', { class: 'tip-note', text: ' ' + t.note }) : null)));
}

function dialog(opts) {
  const back = opts.back !== undefined ? opts.back : takeBack();
  // A page to read (only a Close button): its Close moves to a ✕ at the top, by ‹ Menu when
  // the menu opened it. A question keeps its buttons at the bottom.
  const page = (!opts.actions || (opts.actions.length === 1 && opts.actions[0].label === 'Close' && !opts.actions[0].onTap));
  const s = scrim(true, opts.dismissable !== false);
  const box = el('div', { class: 'dialog' + (page ? ' page' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title });
  if (page) {
    const shut = () => closeNode(s);
    s._back = back ? () => { shut(); back(); } : shut;
    box.append(navBar(opts.title, { back: back && s._back, close: shut }));
  } else box.append(el('h2', { text: opts.title }));
  // opts.shut: a ✕ in the corner closes it, in place of a Close button at the bottom
  if (opts.shut && !page) {
    const x = el('button', { class: 'dialog-x', type: 'button', 'aria-label': 'Close', html: X_ICON });
    x.addEventListener('click', () => closeNode(s));
    box.classList.add('has-x');
    box.append(x);
  }
  if (opts.node && opts.nodeFirst) box.append(opts.node);   // a game's own piece, ahead of the words
  // Text with line breaks is a list of short lines: each starts on its own, a blank line
  // starts a new group, and a lead-in label ("Goal:") is set in bold so lines can be told apart.
  if (opts.text && opts.text.includes('\n')) {
    const lines = el('div', { class: 'lines' + (opts.center ? ' c' : '') });
    let gap = false;
    for (const line of opts.text.split('\n')) {
      if (!line.trim()) { gap = true; continue; }
      const m = /^([A-Z][A-Za-z ]{0,20}): (.+)$/.exec(line);
      lines.append(el('p', { class: gap ? 'gap' : '' }, ...(m ? [el('b', { text: m[1] + ':' }), ' ' + m[2]] : [line])));
      gap = false;
    }
    box.append(lines);
  } else if (opts.text) box.append(el('p', { class: opts.center ? 'c' : '', text: opts.text }));
  if (opts.node && !opts.nodeFirst) box.append(opts.node);   // a game's own piece (a picture, a chart)
  const addRows = rows => {
    const dl = el('dl');
    for (const [k, v] of rows) dl.append(el('dt', { text: k }), el('dd', { text: String(v) }));
    box.append(dl);
  };
  // Pictures, each under a short heading: How to play, a rule at a time.
  if (opts.panels) box.append(el('div', { class: 'howto' }, opts.panels.flatMap(p => [el('h3', { text: p.head }), p.node()])));
  if (opts.tips) box.append(tipList(opts.tips));
  // A guide in levels: a tab for each (dots and a name), and under it that level's tips.
  // Beginner opens first.
  if (opts.levels) {
    const tabs = el('div', { class: 'levels', role: 'tablist', 'aria-label': 'Levels' });
    const pane = el('div', { class: 'level-pane', role: 'tabpanel' });
    const show = i => {
      [...tabs.children].forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      const L = opts.levels[i];
      const parts = [];
      if (L.locked) parts.push(el('p', { class: 'level-locked', text: 'This level isn’t open yet.' }));
      else parts.push(tipList(L.tips));
      pane.replaceChildren(...parts);
      if (box.scrollTop > tabs.offsetTop) box.scrollTop = tabs.offsetTop;
    };
    opts.levels.forEach((L, i) => {
      const b = el('button', { class: 'level-tab' + (L.locked ? ' locked' : ''), type: 'button', role: 'tab' },
        el('span', { class: 'level-dots', 'aria-hidden': 'true', text: L.mark || '●'.repeat(i + 1) + '○'.repeat(Math.max(0, (opts.marked || opts.levels.length) - i - 1)) }),
        el('span', { class: 'level-name', text: L.name }));
      b.addEventListener('click', () => show(i));
      tabs.append(b);
    });
    tabs.addEventListener('keydown', e => {
      const k = [...tabs.children].findIndex(b => b.getAttribute('aria-selected') === 'true');
      const to = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : -1;
      if (to >= 0 && to < tabs.children.length) { e.preventDefault(); show(to); tabs.children[to].focus(); }
    });
    box.append(tabs, pane);
    show(opts.levelAt || 0);
  }
  if (opts.rows && opts.rows.length) addRows(opts.rows);
  for (const g of opts.groups || []) { box.append(el('h3', { text: g.name })); addRows(g.rows); }
  if (opts.fine) box.append(el('p', { class: 'fine', text: opts.fine }));
  const actions = page ? [] : opts.actions || [{ label: 'Close', primary: true }];
  // Three or more buttons are stacked, the main one on top, so none of them wraps.
  // opts.stick: the buttons stay in sight at the bottom of the card while the rest scrolls
  const row = el('div', { class: 'dialog-actions' + (actions.length > 2 ? ' stack' : '') + (opts.stick ? ' stick' : '') });
  let primary = null;
  for (const a of actions) {
    const b = el('button', { class: 'btn' + (a.primary ? ' primary' : ''), type: 'button', text: a.label });
    b.addEventListener('click', () => {
      const keep = a.onTap ? a.onTap() : undefined;
      if (keep !== false) closeNode(s);
    });
    if (a.primary) primary = b;
    row.append(b);
  }
  if (actions.length) box.append(row);
  s.append(box);
  // Keys for a desktop keyboard while this dialog is on top.
  s.onKey = e => {
    if (e.key === 'Enter' && primary) { e.preventDefault(); primary.click(); }
  };
  return () => closeNode(s);
}

function toast(text) {
  clearTimeout(toastTimer);
  document.querySelectorAll('.toast').forEach(n => n.remove());
  const t = el('div', { class: 'toast', role: 'status', text });
  document.body.append(t);
  // long enough to read: a short notice for about two seconds, a sentence for longer
  toastTimer = setTimeout(() => t.remove(), 2200 + Math.max(0, text.length - 30) * 50);
}

// ---------- status line and toolbar ----------

function setStatus(items) {
  if (statusEl.children.length !== items.length) {
    statusEl.replaceChildren(...items.map(() => el('span', {}, document.createTextNode(''), el('b'))));
  }
  items.forEach(([k, v, cls], i) => {
    const span = statusEl.children[i], text = String(v);
    if (span.className !== (cls || '')) span.className = cls || '';   // a game can mark an item (Slalom's red "+3 s")
    if (span.firstChild.nodeValue !== k) span.firstChild.nodeValue = k;
    if (span.lastChild.textContent !== text) span.lastChild.textContent = text;
  });
}

function setTools(defs) {
  toolsEl.replaceChildren();
  toolMap.clear();
  for (const d of defs) {
    let node;
    if (d.seg) {
      node = el('div', { class: 'seg', role: 'group', 'aria-label': d.label });
      for (const o of d.seg) {
        const b = el('button', { type: 'button', text: o.label, 'aria-pressed': String(o.value === d.value) });
        b.dataset.value = o.value;
        b.addEventListener('click', () => { patchTool(d.id, { value: o.value }); d.onChange(o.value); });
        node.append(b);
      }
    } else {
      node = el('button', { class: 'tool' + (d.primary ? ' primary' : ''), type: 'button' },
        el('span', { class: 'tool-face', html: d.face || '' }), el('span', { class: 'lbl', text: d.label }));
      node.firstChild.hidden = !d.face;
      node.addEventListener('click', () => d.onTap());
    }
    node.hidden = !!d.hidden;
    if (d.disabled) node.disabled = true;
    node.dataset.tool = d.id;
    toolMap.set(d.id, node);
    toolsEl.append(node);
  }
}

function patchTool(id, patch) {
  const node = toolMap.get(id);
  if (!node) return;
  if ('hidden' in patch) node.hidden = !!patch.hidden;
  if ('disabled' in patch) node.disabled = !!patch.disabled;
  if ('label' in patch) node.querySelector('.lbl').textContent = patch.label;
  if ('face' in patch && node._face !== patch.face) { node._face = patch.face; const f = node.querySelector('.tool-face'); f.innerHTML = patch.face || ''; f.hidden = !patch.face; }
  if ('value' in patch) for (const b of node.children) b.setAttribute('aria-pressed', String(b.dataset.value === patch.value));
}

// Opened from the Home Screen (or, later, as an App Store app) rather than in a Safari tab.
const standalone = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
// In Safari on an iPhone or iPad, not yet on the Home Screen: the game offers the tip once, after
// its first finish (Jack, 2026-12-14), not as a toast at every launch.
const iosTab = (() => {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !standalone;
})();

// ---------- the strategy guide and How to play ----------

// The game's guide: its tips in levels (Beginner, Intermediate, Advanced, Field guide).
async function openGuide(id) {
  const back = takeBack();
  let guide = null;
  try { guide = await loadGuide(id); } catch (err) { console.error(err); }
  if (!guide) { toast('Couldn’t load this guide. Check your connection and try again.'); return; }
  dialog({
    title: guide.title,
    marked: guide.levels.filter(L => !L.mark).length,
    levels: guide.levels.map((L, i) => ({ name: L.name, mark: L.mark, tips: L.tips, locked: isLocked(id, i) })),
    fine: guide.fine,
    back,
  });
}

// How to play: in pictures where the game has them, otherwise the game's own words.
async function openHowto(id, title, text, opts) {
  const back = takeBack();
  let h = null;
  try { h = await loadHowto(id, opts); } catch (err) { console.error(err); }
  if (!h) { dialog({ title, text, back }); return; }
  dialog({ title: h.title || title, panels: h.panels, fine: h.fine, back });
}

const shell = {
  status: setStatus,
  tools: setTools,
  tool: patchTool,
  sheet, dialog, toast, iosTab,
  guide: openGuide,
  howto: openHowto,
  home: () => closeOverlays(),     // one game: there is no game list to go back to
  title: setTitle,                 // the top bar's name: (text, mark svg)
  menu: openMenu,                  // the game's menu, from its own pause button (FLOW.chrome 'full')
  settings: page => settings(page),
  back: takeBack,                  // for a page the game opens itself (the trail map): back to the menu, or null
};

// ---------- settings ----------

// Settings: sound, feel, backup and About (js/core/settings.js). Opened by the gear in the
// top bar. The game's own menu has its volume and a short shelf of music.
function settings(page) {
  // Settings covers the whole slope: hold the run first (it waits for a tap once Settings closes)
  if (current && current.game.pause) current.game.pause();
  return openSettings({
    game: current ? current.def : null,
    version: VERSION, standalone,
    clean: document.documentElement.classList.contains('sl-full'),   // (the whole screen the slope: Settings without what the menu has)
    details, saveBackup, pickBackup,
    season: () => { if (current && current.game.askSeason) current.game.askSeason(); },
  }, page);
}

// What this copy of the app can see about the device: for sorting out display problems.
function details() {
  const probe = el('div', { style: 'position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' });
  document.body.append(probe);
  const cs = getComputedStyle(probe);
  const edges = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(v => Math.round(parseFloat(v) || 0)).join(' / ');
  probe.remove();
  const d = document.documentElement, vv = window.visualViewport, box = $('app').getBoundingClientRect();
  const size = (w, h) => `${Math.round(w)} × ${Math.round(h)}`;
  dialog({
    title: 'Details',
    rows: [
      ['Version', VERSION],
      ['Sound', `${SETS[music.set].name}${music.playing ? ' playing' : ''}${music.failed ? ' (' + music.failed + ')' : ''}, volume ${sound.volume} (${sound.state})`],
      ...(sound.trouble ? [['Sound problem', sound.trouble]] : []),
      ['Window', size(window.innerWidth, window.innerHeight)],
      ['Page', size(d.clientWidth, d.clientHeight)],
      ['App area', size(box.width, box.height)],
      ['Visible area', vv ? size(vv.width, vv.height) : '–'],
      ['Screen', size(screen.width, screen.height)],
      ['Edges T / R / B / L', edges],
      ['Pixel ratio', `${window.devicePixelRatio || 1}${lowered() ? `, slope drawn at ${SHARP.low}× (runs came late)` : ''}`],
      ...(meter.on || meter.last ? [['Last run, frames', frameWords(meter.last)]] : []),
    ],
    fine: navigator.userAgent,
    actions: [{ label: 'Close', primary: true }],
  });
}

// Backup: everything this copy has saved, as a file the player keeps. Safari and the
// Home Screen app keep separate saves, and removing the icon erases its copy.
async function saveBackup() {
  const now = new Date();
  const name = backupName(now);
  const text = JSON.stringify(makeBackup(localStorage, { version: VERSION, now }), null, 1);
  const file = new File([text], name, { type: 'application/json' });
  // On iPhone the share sheet is the way to a file: "Save to Files", AirDrop, Mail.
  // (A download link in the Home Screen app opens a page with no way back.)
  const touch = navigator.maxTouchPoints > 0;
  if (touch && navigator.canShare && navigator.share) {
    let shareable = false;
    try { shareable = navigator.canShare({ files: [file] }); } catch { shareable = false; }
    if (shareable) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (err) {
        if (err && err.name === 'AbortError') return;      // closed the share sheet
      }
    }
  }
  const url = URL.createObjectURL(file);
  const a = el('a', { href: url, download: name, hidden: '' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast(`Saved ${name}`);
}

function pickBackup() {
  // No `accept` filter: iOS can grey out a .json file when one is given.
  const input = el('input', { type: 'file', hidden: '' });
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    input.remove();
    if (!f) return;
    let text = '';
    try { text = await f.text(); } catch { text = ''; }
    const got = f.size > 5e6 ? { ok: false, why: 'This file is too big to be a Slalom backup.' } : readBackup(text);
    if (!got.ok) { dialog({ title: 'Can’t restore', text: got.why, center: true }); return; }
    const d = describe(got.backup);
    dialog({
      title: 'Restore this backup?',
      text: 'This replaces everything saved here with what’s in the file. You can’t undo this.',
      rows: [
        ['Saved', d.saved],
        ['App version', d.version],
        ['Courses with a best time', d.courses],
        ['Medals', d.medals],
        ['Run part way down', d.run ? 'Yes' : 'No'],
      ],
      actions: [
        { label: 'Cancel' },
        { label: 'Restore', primary: true, onTap: () => {
          if (!restoreBackup(localStorage, got.backup)) {
            dialog({ title: 'Can’t restore', text: 'There isn’t enough room on this phone for the backup. Nothing was changed.', center: true });
            return;
          }
          // Start afresh so every game and the sound settings read the restored saves.
          location.replace(location.pathname + location.search);
        } },
      ],
    });
  });
  document.body.append(input);
  input.click();
}

// ---------- routing ----------

function closeCurrent() {
  if (current) {
    try { current.game.destroy(); } catch (err) { console.error(err); }
    current = null;
  }
  closeOverlays();
}

async function openGame(def) {
  const token = ++loadToken;
  closeCurrent();
  play.hidden = false;
  titleNow = '';
  titleEl.textContent = def.name;
  sound.setToy(!!def.toy);         // a music toy makes its own music: no Score under it
  sound.setGame(def.id);
  document.title = def.name;
  statusEl.replaceChildren();
  toolsEl.replaceChildren();
  toolMap.clear();
  stage.replaceChildren();
  try {
    const mod = await def.load();
    if (token !== loadToken) return;
    const game = new mod.default({ id: def.id, def, stage, shell });
    current = { def, game };
    game.start();
  } catch (err) {
    console.error(err);
    if (token !== loadToken) return;
    stage.replaceChildren(el('p', { class: 'stage-msg', text: 'Couldn’t load the game. Check your connection, then close the app and open it again.' }));
  }
}

// A handle for the browser console and for automated checks.
window.slalom = { get game() { return current ? current.game : null; }, version: VERSION, settings, music };

// ---------- wiring ----------

$('btn-settings').addEventListener('click', () => settings());
$('btn-menu').addEventListener('click', () => {
  if (!current || !current.game.menu) return;
  openMenu();
});

// Audio may only start from inside a touch, click or key press.
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
  document.addEventListener(type, () => sound.unlock(), { capture: true, passive: true });
}
// A quiet note for menus and dialogs. Game moves make their own
// sounds, and so do the choices in the sound sheet.
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target.closest('.sheet-item:not(.own-sound), .set-row:not(.own-sound):not(div):not(label), .set-back, .menu-act, .btn, .bar-btn, .seg button') : null;
  if (t) sound.play('tap');
}, true);

window.addEventListener('keydown', e => {
  const top = topOverlay();
  if (top) {
    if (e.key === 'Escape') closeNode(top);
    else if (top.onKey) top.onKey(e);
    return;
  }
  if (current && current.game.onKey) current.game.onKey(e);
});

// Leaving the app (another app, the Home Screen, a locked screen, another window on a
// computer) fades all sound out; coming back fades it in again (core/sound.js leave/focus).
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.leave(true);
  else if (!document.hasFocus || document.hasFocus()) sound.focus();
  if (!current) return;
  const g = current.game;
  if (document.hidden) { if (g.pause) g.pause(); } else if (g.resume) g.resume();
});
window.addEventListener('pagehide', () => { sound.leave(true); if (current && current.game.pause) current.game.pause(); });
window.addEventListener('pageshow', () => { if (!document.hidden) sound.focus(); });
window.addEventListener('blur', () => sound.leave(false));
window.addEventListener('focus', () => { if (!document.hidden) sound.focus(); });

// iOS only shows :active press states when a touch listener exists.
document.addEventListener('touchstart', () => {}, { passive: true });

// Stop Safari's pinch and double-tap zoom from fighting the games.
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());

haptics.start($('stage'));
document.documentElement.classList.toggle('standalone', standalone);
openGame(GAME);
// A new season just began, or you went back to one (slalomseason.js): say so once, so the map isn't a surprise.
try {
  const note = sessionStorage.getItem('slalom:note');
  if (note) { sessionStorage.removeItem('slalom:note'); toast(note); }
} catch { /* no session storage: no note */ }

// Music: what plays where. The game says (musicScene): its run's track, and how loud. A menu,
// Settings, a guide, stats or a shelf over the run only turns that track down: the track never
// changes for a page, only for a different course (Jack, 2026-12-15: switching tracks as you
// tap around the menus was jarring). The track that will play first is fetched now.
music.follow(() => {
  const scene = current && current.game.musicScene ? current.game.musicScene() : { track: 'lodge' };
  if (overlay.querySelector('.set, .dialog.page, .shelf, .sheet.menu')) return { ...scene, level: 'duck', moving: false };
  return scene;
});
// Until the sound-effects round, the gate notes and taps play on one instrument, in the
// track's key (music.js shifts it): the kalimba, the nearest to Crisp's xylophone.
if (sound.instrument !== 'kalimba') sound.setInstrument('kalimba');
try { music.prepare(); } catch { /* music is never worth stopping the app for */ }

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline support is unavailable:', err));
  });
}
