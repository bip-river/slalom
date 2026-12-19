// Settings: one page for everything that is not a game (it began as the arcade's
// js/core/settings.js at 0.61.0).
// Sound (music and sounds), play, saves, and help, as grouped rows in the iPhone manner; Music
// and About are pages of their own, reached by a row and left by the link at the top.
// Music is the choice of music set (core/music.js: Snow Pop, Alpine Jet Set), Jack, 2026-12-15.

import { say } from '../games/slalomtidy.js';
import { el } from './util.js';
import * as S from './sound.js';
import { haptics } from './haptics.js';
import { switches } from './switches.js';
import { store } from './store.js';
import { meter } from './framemeter.js';
import { music, SETS } from './music.js';
import { FALLING, setFalling } from '../games/slalomlife.js';
import { hintLine } from '../games/slalomscore.js';
import { SEASON, current as seasonNow } from '../games/slalomseason.js';

const { sound } = S;

// A small picture at the head of a row, so each is known at a glance.
const ART = {
  sound: '<path d="M4 10v4h3l4 3.5v-11L7 10zM15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/>',
  music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.3"/><circle cx="16.8" cy="15.5" r="2.3"/>',
  bell: '<path d="M6.5 16.5c1-1.2 1.2-3 1.2-5a4.3 4.3 0 0 1 8.6 0c0 2 .2 3.8 1.2 5zM10.5 19h3"/>',
  buzz: '<rect x="9" y="5" width="6" height="14" rx="1.5"/><path d="M5.5 9v6M18.5 9v6"/>',
  save: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>',
  open: '<path d="M12 15V5M8 8.5l4-4 4 4M5 19h14"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
  tilt: '<rect x="8" y="4" width="8" height="16" rx="2" transform="rotate(18 12 12)"/>',
  fix: '<path d="M14.5 6.5a4 4 0 0 0-5 5L4.5 16.5l3 3 5-5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.500z"/>',
  flake: '<path d="M12 4v16M5.1 8l13.8 8M5.1 16l13.8-8"/><path d="M10 5.5 12 7.3l2-1.8M10 18.5l2-1.8 2 1.8"/>',
  gauge: '<path d="M4.5 16.5a7.5 7.5 0 1 1 15 0"/><path d="M12 16.5l4-5"/>',
  snowpop: '<path d="M12 3.5v17M4.6 7.75l14.8 8.5M4.6 16.25l14.8-8.5M9.6 5 12 7.4 14.4 5M9.6 19 12 16.6 14.4 19M4.9 11.1l3.3.9-.9 3.3M19.1 12.9l-3.3-.9.9-3.3"/>',
  jetset: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 5.8a6.2 6.2 0 0 1 6.2 6.2M12 18.2A6.2 6.2 0 0 1 5.8 12"/>',
};
export const SET_ART = ART;
const pic = name => { const i = el('i', { class: 'set-art' }); i.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[name]}</svg>`; return i; };

export function soundSummary() {
  const name = SETS[music.set].name;
  return switches.music && switches.sounds ? name : switches.music ? `${name}, sounds off` : switches.sounds ? 'Music off' : 'Sound off';
}

// ctx: { game: { name } | null, version, standalone, onChange(),
//        details(), saveBackup(), pickBackup(), season() }
// page: 'home' | 'music' | 'about', the page to open on.
export function openSettings(ctx, page = 'home') {
  const overlay = document.getElementById('overlay');
  const box = el('div', { class: 'set', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Settings' });
  const back = el('button', { class: 'set-back', type: 'button' });
  const title = el('h2', { class: 'set-title' });
  const body = el('div', { class: 'set-body' });
  // ‹ back a page on the left, ✕ straight back to the run on the right (Jack, 2026-12-14)
  const x = el('button', { class: 'set-x', type: 'button', 'aria-label': 'Close', html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>' });
  box.append(el('div', { class: 'set-nav' }, back, title, x), body);
  const close = () => { stop(); box.remove(); };
  x.addEventListener('click', () => close());
  box._back = () => back.click();      // a swipe in from the left edge
  const home = ctx.game ? ctx.game.name : 'Games';

  let marks = [];
  const redraw = () => { for (const m of marks) m(); if (ctx.onChange) ctx.onChange(); };
  // A choice is heard at once (the music carries on; a new set plays where you are).
  const hear = fn => () => { fn(); sound.unlock(); redraw(); };
  const stop = music.watch(() => { if (!box.isConnected) { stop(); return; } redraw(); });

  const group = (label, ...rows) => {
    const g = el('div', { class: 'set-group' }, rows.filter(Boolean));
    return label ? [el('h3', { class: 'set-label', text: label }), g] : [g];
  };
  const note = text => el('p', { class: 'set-note', text });
  // A row that goes somewhere or does something.
  const row = (label, hint, onTap, { chev = true, art = '' } = {}) => {
    const h = el('span', { class: 'set-hint' });
    const b = el('button', { class: 'set-row' + (chev ? ' chev' : ''), type: 'button' }, art ? pic(art) : null, el('span', { class: 'set-what', text: label }), h);
    if (typeof hint === 'function') marks.push(() => { h.textContent = hint(); }); else h.textContent = hint || '';
    b.addEventListener('click', onTap);
    return b;
  };
  const fact = (label, value) => el('div', { class: 'set-row' }, el('span', { text: label }), el('span', { class: 'set-hint', text: value }));
  const toggle = (label, small, isOn, onTap, art = '') => {
    const b = el('button', { class: 'set-row own-sound', type: 'button', role: 'switch' },
      art ? pic(art) : null, el('span', { class: 'set-what' }, label, small ? el('small', { text: small }) : null), el('span', { class: 'set-switch' }));
    marks.push(() => b.setAttribute('aria-checked', String(!!isOn())));
    b.addEventListener('click', onTap);
    return b;
  };
  // A round picture with its name under it.
  const pick = (art, name, isOn, onTap) => {
    const b = el('button', { class: 'set-pick own-sound', type: 'button', role: 'radio' });
    b.innerHTML = `<i>${art}</i>`;
    b.append(el('span', { text: name }));
    marks.push(() => b.setAttribute('aria-checked', String(!!isOn())));
    b.addEventListener('click', onTap);
    return b;
  };

  // The front page (Jack's sorting, 2026-12-10; Volume became two switches, Music and
  // Sounds, 2026-12-14, since the device's buttons set how loud): Music, Sounds, Play when
  // silenced, Vibration, Backup, About. The lead instrument, "You and the band" and
  // the single instruments are tucked into Music; the tilt test and Restart sound into
  // About, under Fixing problems. The Pond slider, the list of every game sound and the
  // list of every guide are gone.
  // (rows shared by both layouts of the front page)
  const snowRow = () => toggle('Falling snow', 'Snow that comes and goes on some courses', () => FALLING.on, () => { setFalling(!FALLING.on); store.set('opt:slalom:snowfall', FALLING.on); redraw(); }, 'flake');
  const vibeRow = () => { const b = toggle('Vibration', 'Light ticks as you steer and pass gates', () => haptics.on, () => { haptics.setOn(!haptics.on); haptics.tick(); redraw(); }, 'buzz'); haptics.cover(b); return b; };
  const silencedRow = () => toggle('Play when silenced', 'Pauses other audio, like podcasts', () => sound.playSilenced, hear(() => sound.setPlaySilenced(!sound.playSilenced)), 'bell');
  const segRow = (label, note, KEY, now, opts, cls) => {
    const seg = el('span', { class: 'set-speed' + (cls ? ' ' + cls : ''), role: 'radiogroup', 'aria-label': label }, opts.map(([v, text]) => {
      const b = el('button', { type: 'button', role: 'radio', text });
      marks.push(() => b.setAttribute('aria-checked', String(now() === v)));
      b.addEventListener('click', () => { store.set(KEY, v); redraw(); });
      return b;
    }));
    return el('div', { class: 'set-row sl-col' }, el('span', { class: 'set-what' }, label, el('small', { text: note })), seg);
  };
  const speedRow = () => segRow('Game speed', say('speedNote'), 'opt:slalom:speed', () => { const v = +store.get('opt:slalom:speed', 1); return [1, 0.9, 0.8, 0.7].includes(v) ? v : 1; }, [1, 0.9, 0.8, 0.7].map(v => [v, Math.round(v * 100) + '%']));
  const hintRow = (note = say('hintNote')) => segRow('Hint line', note, 'opt:slalom:hint', () => hintLine(), [['off', 'Off'], ['slip', 'After a slip'], ['always', 'Always']], 'set-hint');
  const pages = {
    home() {
      const state = el('p', { class: 'set-note', 'aria-live': 'polite' });
      marks.push(() => {
        state.textContent = music.failed ? (navigator.onLine === false ? 'Connect to the internet to download the music. You only need to do this once.' : 'Couldn’t download the music. It tries again by itself.') : '';
        state.hidden = !state.textContent;
      });
      // ctx.clean (Jack, 2026-12-19: "we don't need switches for music and sound under settings anymore
      // since they are already in the menu. Clean up the menu and settings and improve the layout"):
      // Play, Look and feel, Your progress, About. Music and Sounds live in the menu; one music, no picker.
      if (ctx.clean) return ['Settings', [
        ...group('Play', speedRow(), hintRow('The way through the next gates, drawn on the snow.')),
        ...group('Look and feel',
          snowRow(),
          haptics.available ? vibeRow() : null,
          sound.canPlaySilenced ? silencedRow() : null),
        state,
        ...group('Your progress',
          row('Backup', 'Save or restore', () => go('backup'), { art: 'save' }),
          SEASON.where !== 'stats' && ctx.season ? row('New season', `Now: Season ${seasonNow(localStorage).n}`, () => { close(); ctx.season(); }, { art: 'flake' }) : null),
        ...group('', row('About', ctx.version, () => go('about'), { art: 'info' })),
      ]];
      return ['Settings', [
        ...group('Sound',
          // Music and Sounds (Jack, 2026-12-14): two switches; how loud is the device's own volume.
          toggle('Music', 'Plays all the time', () => switches.music, () => { switches.setMusic(!switches.music); sound.unlock(); redraw(); }, 'music'),
          toggle('Sounds', 'Skis, gates, falls and taps', () => switches.sounds, () => { switches.setSounds(!switches.sounds); sound.unlock(); if (switches.sounds) sound.play('tap'); redraw(); }, 'sound'),
          // (ctx.oneMusic: one music only, no picker. Jack, 2026-12-19)
          ctx.oneMusic ? null : row('Music', () => SETS[music.set].name, () => go('music'), { art: 'music' }),
          // Sound through the iPhone's silent switch. Off unless chosen, since it pauses
          // whatever else is playing; offered only where Safari can do it.
          sound.canPlaySilenced ? toggle('Play when silenced', 'Pauses other audio, like podcasts', () => sound.playSilenced, hear(() => sound.setPlaySilenced(!sound.playSilenced)), 'bell') : null),
        state,
        note('How loud: the volume buttons on your iPhone or iPad.'),
        // A tick under the finger, offered only where the device can give one.
        ...(haptics.available ? group('Feel', (() => {
          const b = toggle('Vibration', 'Light ticks as you steer and pass gates', () => haptics.on, () => { haptics.setOn(!haptics.on); haptics.tick(); redraw(); }, 'buzz');
          haptics.cover(b);
          return b;
        })()) : []),
        // Falling snow (Jack's pick, 2026-12-18): on unless turned off; off by itself under Reduce Motion.
        ...group('Look',
          toggle('Falling snow', 'Snow that comes and goes on some courses', () => FALLING.on, () => { setFalling(!FALLING.on); store.set('opt:slalom:snowfall', FALLING.on); redraw(); }, 'flake')),
        // Game speed (Jack's pick, 2026-12-15, from Celeste's Assist Mode): a slower game for
        // anyone who wants it, from the next run. Diamond needs full speed.
        ...group('Play', (() => {
          const KEY = 'opt:slalom:speed', now = () => { const v = +store.get(KEY, 1); return [1, 0.9, 0.8, 0.7].includes(v) ? v : 1; };
          const seg = el('span', { class: 'set-speed', role: 'radiogroup', 'aria-label': 'Game speed' }, [1, 0.9, 0.8, 0.7].map(v => {
            const b = el('button', { type: 'button', role: 'radio', text: Math.round(v * 100) + '%' });
            marks.push(() => b.setAttribute('aria-checked', String(now() === v)));
            b.addEventListener('click', () => { store.set(KEY, v); redraw(); });
            return b;
          }));
          return el('div', { class: 'set-row sl-col' }, el('span', { class: 'set-what' }, 'Game speed', el('small', { text: say('speedNote') })), seg);
        })(), (() => {
          // Hint line (Jack, 2026-12-18): the way through the next gates, without lifting your
          // thumb to ask for it. Off: only when you press Hint. After a slip: on by itself after a
          // missed gate or a fall. Always: on the whole run.
          const KEY = 'opt:slalom:hint', now = () => hintLine();
          const seg = el('span', { class: 'set-speed set-hint', role: 'radiogroup', 'aria-label': 'Hint line' }, [['off', 'Off'], ['slip', 'After a slip'], ['always', 'Always']].map(([v, label]) => {
            const b = el('button', { type: 'button', role: 'radio', text: label });
            marks.push(() => b.setAttribute('aria-checked', String(now() === v)));
            b.addEventListener('click', () => { store.set(KEY, v); redraw(); });
            return b;
          }));
          return el('div', { class: 'set-row sl-col' }, el('span', { class: 'set-what' }, 'Hint line', el('small', { text: say('hintNote') })), seg);
        })()),
        ...group('More',
          row('Backup', 'Save or restore', () => go('backup'), { art: 'save' }),
          // a new season from here too, where the picks put it (slalomseason.js SEASON.where)
          SEASON.where !== 'stats' && ctx.season ? row('New season', `Now: Season ${seasonNow(localStorage).n}`, () => { close(); ctx.season(); }, { art: 'flake' }) : null,
          row('About', ctx.version, () => go('about'), { art: 'info' })),
      ]];
    },

    music() {
      // The music sets (Jack's pick 7a, 2026-12-15): each a whole set of tracks for every place
      // in the game. Tapping one switches at once, so you hear it where you are.
      const choice = id => {
        const X = SETS[id], small = el('small');
        const b = el('button', { class: 'set-row set-score own-sound', type: 'button', role: 'radio' });
        b.append(pic(id), el('span', { class: 'set-name' }, el('em', { text: X.name }), small), el('span', { class: 'set-check', 'aria-hidden': 'true' }));
        marks.push(() => {
          b.setAttribute('aria-checked', String(music.set === id));
          small.textContent = X.hint + (X.draft ? ' · first takes, new ones coming' : '');
        });
        b.addEventListener('click', () => { music.setSet(id); if (!switches.music) switches.setMusic(true); sound.unlock(); redraw(); });
        return b;
      };
      return ['Music', [
        note('A track for every run, the Open hill’s day and the menus. Tap one to hear it.'),
        ...group('', ...Object.keys(SETS).map(choice)),
      ]];
    },

    backup() {
      return ['Backup', [
        note('Your best times, medals, ghosts and settings are saved only in this copy of the app. A backup keeps them safe, or moves them to another phone or to Safari.'),
        ...group('',
          row('Save a backup', '', () => ctx.saveBackup(), { chev: false, art: 'save' }),
          row('Restore a backup', '', () => ctx.pickBackup(), { chev: false, art: 'open' })),
      ]];
    },

    about() {
      return ['About', [
        ...group('',
          fact('Version', ctx.version),
          fact('Works offline', navigator.serviceWorker && navigator.serviceWorker.controller ? 'Ready' : 'Not yet'),
          fact('On your Home Screen', ctx.standalone ? 'Yes' : 'No'),
          sound.trouble ? fact('Sound problem', sound.trouble) : null),
        // Fixes, not settings: for the rare time something isn't working.
        ...group('Fixing problems',
          row('Restart sound', 'If you hear nothing', hear(() => sound.restart()), { chev: false, art: 'sound' }),
          // The frame meter (cleanup, 2026-12-15): a readout of how smoothly the slope draws.
          toggle('Frame meter', 'Shows how smoothly the slope draws', () => meter.on, () => { meter.setOn(!meter.on); redraw(); }, 'gauge'),
          row('Details', 'To send along', () => ctx.details(), { art: 'fix' })),
        // Only what this app uses (Jack, 2026-12-14: no voices, frog or Orrery here; Slalom is
        // steered by touch, so no tilt test either).
        ...group('Credits',
          fact('Music', 'Snow Pop, Alpine Jet Set'),
          fact('Type', 'Jost, Libre Caslon Text')),
        note('Music: made for Slalom with Suno, then cut to loop. Tempo changes between tracks use Signalsmith Stretch by Geraint Luff (MIT License).'),
        note('Type: Jost by Owen Earl and Libre Caslon Text by Impallari Type, both under the SIL Open Font License.'),
      ]];
    },
  };

  const stack = [];
  function show() {
    const name = stack[stack.length - 1];
    marks = [];
    const [heading, nodes] = pages[name]();
    title.textContent = heading;
    back.textContent = '‹ ' + (stack.length > 1 ? pages[stack[stack.length - 2]].label : home);
    body.replaceChildren(...nodes.filter(Boolean));
    body.scrollTop = 0;
    for (const m of marks) m();
    if (name === 'music') requestAnimationFrame(() => { const on = body.querySelector('.set-score[aria-checked="true"]'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' }); });
  }
  pages.home.label = 'Settings'; pages.music.label = 'Music'; pages.about.label = 'About'; pages.backup.label = 'Backup';
  function go(name) { stack.push(name); show(); }
  back.addEventListener('click', () => { stack.pop(); if (stack.length) show(); else close(); });

  if (page !== 'home' && pages[page]) stack.push('home');
  overlay.append(box);
  go(pages[page] ? page : 'home');
  return close;
}
