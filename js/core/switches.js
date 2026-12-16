// Music and Sounds: two switches in place of the volume slider (Jack, 2026-12-14, all my read).
// How loud is the iPhone's or iPad's own volume, from its buttons. This app's own file.
//   Music   the music set's recorded tracks and medal stings (js/core/music.js reads it)
//   Sounds  everything you cause: skis, the note at each gate, brushes, falls, taps on buttons
// With both off, the sound engine sleeps (volume 0). Vibration is its own switch and keeps
// ticking whatever these say.
//
// Sounds off skips the game's sound calls but still hands each one to the vibration. The
// volume itself stays at full. (Through 0.13.0 Music off turned "You and the band" to you.)
import { sound, VOL_DEFAULT } from './sound.js';
import { haptics } from './haptics.js';
import { store } from './store.js';

const MUSIC_MOMENTS = new Set(['deal', 'win', 'clear', 'over']);    // the Score's own moments: they play while either is on
let music = store.get('opt:music', true) !== false;
let sounds = store.get('opt:sounds', true) !== false;
const watchers = new Set();

function apply() {
  sound.setVolume(music || sounds ? VOL_DEFAULT : 0);
  for (const f of watchers) { try { f(); } catch { /* a watcher's own trouble */ } }
}

const play = sound.play.bind(sound);
sound.play = (name, opts) => {
  if (!sounds && !MUSIC_MOMENTS.has(name)) { haptics.heard(name); return; }
  return play(name, opts);
};

export const switches = {
  get music() { return music; },
  get sounds() { return sounds; },
  setMusic(on) { music = !!on; store.set('opt:music', music); apply(); },
  setSounds(on) { sounds = !!on; store.set('opt:sounds', sounds); apply(); },
  watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
};
apply();
