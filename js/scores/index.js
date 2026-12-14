// The Scores this app plays: Slalom's own (Crisp) first, then the five the arcade's Music
// list keeps for Slalom (js/scores/fits.js, "keep"), in that order. This file is the app's
// own (the arcade's names all of them); the Score files themselves come from the arcade.
// To offer another Score, import it and add it to the list, then run the sync so its
// recordings come over too.
import { Crisp } from './crisp.js';
import { Snowfall } from './quiet.js';
import { Pastorale } from './hall.js';
import { Harbour, SilentPicture } from './roots.js';
import { Noir } from './night.js';

export const SCORES = Object.fromEntries([Crisp, Harbour, SilentPicture, Snowfall, Noir, Pastorale].map(S => [S.id, S]));
