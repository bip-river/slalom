// Settings: one page for everything that is not a game (it began as the arcade's
// js/core/settings.js at 0.61.0).
// Sound (volume, music, lead,
// ambience), saves, and help, as grouped rows in the iPhone manner; Music and About
// are pages of their own, reached by a row and left by the link at the top.
// (The layout Jack chose: direction B, list of Scores, icons with words under them.)

import { el } from './util.js';
import * as S from './sound.js';
import { ICONS, EMBLEMS, svg } from './soundart.js';
import { PLAY_SUGGESTED } from '../scores/suggested.js';
import { fitsOf, tierOf } from '../scores/fits.js';
import { haptics } from './haptics.js';
import { switches } from './switches.js';
import { store } from './store.js';
import { meter } from './framemeter.js';

const { sound, LEVEL_NAMES, INSTRUMENTS, SCORES, LEADS } = S;
// The single instruments the menu offers: a chosen few where sound.js names them.
const strip = () => S.STRIP || Object.keys(INSTRUMENTS);
const leadIcon = v => ICONS[(LEADS[v] && LEADS[v].icon) || v];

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
  gauge: '<path d="M4.5 16.5a7.5 7.5 0 1 1 15 0"/><path d="M12 16.5l4-5"/>',
};
const pic = name => { const i = el('i', { class: 'set-art' }); i.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[name]}</svg>`; return i; };

export function soundSummary() {
  const name = sound.score ? SCORES[sound.score].name : INSTRUMENTS[sound.instrument].name;
  return switches.music && switches.sounds ? name : switches.music ? `${name}, sounds off` : switches.sounds ? 'Music off' : 'Sound off';
}

// ctx: { game: { name } | null, version, standalone, onChange(),
//        details(), saveBackup(), pickBackup() }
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
  // A choice is heard at once: its opening plays. A Score whose recordings are still on
  // their way plays its opening when they arrive.
  let awaited = '';
  const hear = fn => () => { fn(); sound.unlock(); if (sound.waiting) awaited = sound.waiting.id; else { awaited = ''; sound.play('deal'); } redraw(); };
  const stop = sound.watch(() => {
    if (!box.isConnected) { stop(); return; }
    if (awaited && !sound.waiting) { const id = awaited; awaited = ''; if (sound.score === id && sound.playing) sound.play('deal'); }
    redraw();
  });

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
  const pages = {
    home() {
      const state = el('p', { class: 'set-note', 'aria-live': 'polite' });
      marks.push(() => {
        const w = sound.waiting;
        state.textContent = w ? `Downloading ${SCORES[w.id].name}…${w.total ? ` ${w.done} of ${w.total}` : ''}`
          : sound.failed ? (navigator.onLine === false ? `Connect to the internet to download ${SCORES[sound.failed].name}. You only need to do this once.` : `Couldn’t download ${SCORES[sound.failed].name}. Choose it again in Music to retry.`) : '';
        state.hidden = !state.textContent;
      });
      return ['Settings', [
        ...group('Sound',
          // Music and Sounds (Jack, 2026-12-14): two switches; how loud is the device's own volume.
          toggle('Music', 'Plays under every run', () => switches.music, hear(() => switches.setMusic(!switches.music)), 'music'),
          toggle('Sounds', 'Skis, gates and the notes you play', () => switches.sounds, () => { switches.setSounds(!switches.sounds); sound.unlock(); if (switches.sounds) sound.play('tap'); redraw(); }, 'sound'),
          row(ctx.game ? `Music for ${ctx.game.name}` : 'Choose the music', () => (sound.score ? SCORES[sound.score].name : INSTRUMENTS[sound.instrument].name), () => go('music'), { art: 'music' }),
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
          return el('div', { class: 'set-row sl-col' }, el('span', { class: 'set-what' }, 'Game speed', el('small', { text: 'Slower, from your next run. Diamond needs 100%.' })), seg);
        })()),
        ...group('More',
          row('Backup', 'Save or restore', () => go('backup'), { art: 'save' }),
          row('About', ctx.version, () => go('about'), { art: 'info' })),
      ]];
    },

    music() {
      const tip = ctx.game ? sound.suggested : '';
      const score = (Sc, tag) => {
        const small = el('small');
        const b = el('button', { class: 'set-row set-score own-sound', type: 'button', role: 'radio' });
        b.innerHTML = svg(EMBLEMS[Sc.id], 40);
        b.append(el('span', { class: 'set-name' }, el('em', { text: Sc.name }), tag ? el('b', { class: 'set-tag', text: tag }) : null, small), el('span', { class: 'set-check', 'aria-hidden': 'true' }));
        marks.push(() => {
          const w = sound.waiting;
          b.setAttribute('aria-checked', String(sound.score === Sc.id));
          small.textContent = w && w.id === Sc.id ? `Downloading…${w.total ? ` ${w.done} of ${w.total}` : ''}`
            : sound.failed === Sc.id ? (navigator.onLine === false ? 'Connect to the internet, then tap again' : 'Couldn’t download. Tap to try again.') : Sc.players;
        });
        b.addEventListener('click', hear(() => sound.setScore(Sc.id)));
        return b;
      };
      // Fine-tuning for the Score that plays: its lead instrument and the ones it can be
      // swapped for (the first is the one it was written for), and the balance between your
      // notes and the band. Shown only while a Score plays.
      const leadTitle = el('span'), leads = el('div', { class: 'set-picks', role: 'radiogroup', 'aria-label': 'Lead instrument' });
      const lead = el('div', { class: 'set-row set-tall' }, leadTitle, leads);
      let leadFor = null;
      marks.push(() => {
        const id = sound.score;
        if (!id || leadFor === id) return;
        leadFor = id;
        const Sc = SCORES[id];
        leadTitle.textContent = 'Lead instrument';
        const own = marks.length;
        leads.replaceChildren(...['', ...sound.leads].map(v => pick(
          svg(v ? leadIcon(v) : Sc.leadIcon ? ICONS[Sc.leadIcon] : EMBLEMS[id], 28), v ? LEADS[v].name : Sc.leadName,
          () => sound.score === id && sound.lead === v,
          () => { sound.setLead(v); sound.unlock(); sound.demo('card'); setTimeout(() => sound.demo('card'), 380); setTimeout(() => sound.demo('card'), 760); redraw(); })));
        for (const m of marks.slice(own)) m();
      });
      const range = el('input', { type: 'range', min: '0', max: '100', step: '5', 'aria-label': 'You and the band' });
      range.value = String(sound.balance);
      range.addEventListener('input', () => { sound.unlock(); sound.setBalance(range.value); });
      const band = el('label', { class: 'set-row' }, el('span', { class: 'set-what' }, 'You and the band', el('small', { text: 'Left: you. Right: the band.' })), range);
      const tuneLabel = el('h3', { class: 'set-label' }), tune = el('div', { class: 'set-group' }, lead, band);
      marks.push(() => { const id = sound.score; tuneLabel.hidden = tune.hidden = !id; band.hidden = !switches.music; if (id) tuneLabel.textContent = `Fine-tune ${SCORES[id].name}`; });

      // In a game: its keepers first, the rest behind a "More" row, and the Scores that work
      // against the game (scores/fits.js) not offered at all. From the game list, every
      // Score, shelved by collection.
      const where = ctx.game ? sound.game : '';
      const keepers = where ? fitsOf(where).keep.filter(id => id !== tip && SCORES[id] && S.playsIn(id, where)) : [];
      const shelves = new Map();
      for (const Sc of Object.values(SCORES)) {
        if (Sc.id === tip || (Sc.game && Sc.game !== sound.game)) continue;      // a game's own Score is offered only in its game
        if (where && tierOf(Sc.id, where) !== 'more') continue;
        const k = Sc.collection || 'Scores';
        if (!shelves.has(k)) shelves.set(k, []);
        shelves.get(k).push(score(Sc));
      }
      const shelved = [...shelves].flatMap(([name, rows]) => group(name, ...rows));
      let more = shelved;
      if (where && shelved.length) {
        const count = [...shelves.values()].reduce((a, r) => a + r.length, 0);
        const box2 = el('div', { class: 'set-more' }, shelved);
        box2.hidden = !(sound.score && tierOf(sound.score, where) === 'more');   // open when what plays is in it
        const b = row('More Scores', () => (box2.hidden ? String(count) : 'Show less'), () => { box2.hidden = !box2.hidden; b.setAttribute('aria-expanded', String(!box2.hidden)); redraw(); });
        b.setAttribute('aria-expanded', String(!box2.hidden));
        more = [...group('', b), box2];
      }
      // A single instrument and no Score: tucked behind a row at the foot of the page.
      const one = el('div', { class: 'set-picks set-grid', role: 'radiogroup', 'aria-label': 'One instrument' }, strip().map(k => pick(
        svg(ICONS[k], 30), INSTRUMENTS[k].name, () => !sound.score && sound.instrument === k, hear(() => { sound.setScore(''); sound.setInstrument(k); }))));
      const oneBox = el('div', { class: 'set-group' }, el('div', { class: 'set-row set-tall' }, one));
      oneBox.hidden = !!sound.score;                                            // open when one is what plays
      const oneRow = row('One instrument, no Score', () => (oneBox.hidden ? '' : 'Show less'), () => { oneBox.hidden = !oneBox.hidden; oneRow.setAttribute('aria-expanded', String(!oneBox.hidden)); redraw(); });
      oneRow.setAttribute('aria-expanded', String(!oneBox.hidden));
      return ['Music', [
        ctx.game ? null : note(PLAY_SUGGESTED === 'all' ? 'Music for this screen. Each game keeps its own.' : 'Music for every game you haven’t set.'),
        tuneLabel, tune,
        ...(tip ? group(`For ${ctx.game.name}`, score(SCORES[tip], 'Suggested'), ...keepers.map(id => score(SCORES[id]))) : keepers.length ? group(`For ${ctx.game.name}`, ...keepers.map(id => score(SCORES[id]))) : []),
        ...more,
        ...group('', oneRow), oneBox,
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
          fact('Recorded instruments', 'Versilian Studios, public domain'),
          fact('Type', 'Jost, Libre Caslon Text')),
        note('Instruments: VSCO 2 Community Edition and the Versilian Community Sample Library, released into the public domain (CC0). Notes were cut, shortened and blended.'),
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
