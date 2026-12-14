// Music and Sounds: two switches in place of the volume slider (Jack, 2026-12-14, all my read).
// How loud is the iPhone's or iPad's own volume, from its buttons. This app's own file.
//   Music   the band: the Score's accompaniment, and its endings at the finish
//   Sounds  everything you cause: skis, the note at each gate, brushes, falls, taps on buttons
// With both off, the sound engine sleeps (volume 0). Vibration is its own switch and keeps
// ticking whatever these say.
//
// Built on the shared sound engine without changing it: Music off is "You and the band" turned
// all the way to you (the band then plays nothing); Sounds off skips the game's sound calls
// but still hands each one to the vibration. The volume itself stays at full.
import { sound, VOL_DEFAULT } from './sound.js';
import { haptics } from './haptics.js';
import { store } from './store.js';

const MUSIC_MOMENTS = new Set(['deal', 'win', 'clear', 'over']);    // the Score's own moments: they play while either is on
let music = store.get('opt:music', true) !== false;
let sounds = store.get('opt:sounds', true) !== false;
const BAL = 'opt:music:balance';                                    // "You and the band" as it was before Music went off

function apply() {
  sound.setVolume(music || sounds ? VOL_DEFAULT : 0);
  if (!music && sound.balance > 0) { store.set(BAL, sound.balance); sound.setBalance(0); }
  else if (music && sound.balance === 0) sound.setBalance(store.get(BAL, 50) || 50);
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
};
apply();
