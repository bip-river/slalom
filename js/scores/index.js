// The Scores this app plays: Slalom's own (Crisp) first, then the five the arcade's Music
// list kept for Slalom (js/scores/fits.js, "keep"), in that order. The Score files began as
// the arcade's. To offer another Score, import it, add it to the list, and put its
// recordings in audio/ (tests/app.test.mjs checks they are there).
import { Crisp } from './crisp.js';
import { Snowfall } from './quiet.js';
import { Pastorale } from './hall.js';
import { Harbour, SilentPicture } from './roots.js';
import { Noir } from './night.js';

export const SCORES = Object.fromEntries([Crisp, Harbour, SilentPicture, Snowfall, Noir, Pastorale].map(S => [S.id, S]));
