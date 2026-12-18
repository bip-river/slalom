# Sound effects

Slalom's sound effects are real recordings from Freesound, all CC0 (see `sources.json` and
credits.html). Jack picked each by ear from an audition page (2026-12-16).

- `search.py` searches Freesound's website (CC0 only) and lists results.
- `cut.py` and `mk.py` trim, fade, level and cut the audition clips (a loop for the carve,
  peaks for the edge bite, fall and jump, the start-hut beeps split into short and long).
- The picks were then encoded to `assets/sounds/sfx/<name>.mp3` (mono, 96 kbit/s) with ffmpeg.

`js/core/sfx.js` plays them. The carve loops with `loopStart`/`loopEnd` 30 ms inside the file
so the MP3's padding never clicks.

## Sounds that follow the action (2026-12-17)

`vary.py` cuts the extra recordings that make effects follow the action (light and hard falls,
tree trunks, branches, rocks, logs, big animals, water, slush, skids) from Freesound previews into
`assets/sounds/sfx/`. `vary.json` lists each source (all CC0) and the clips cut from it. It
expects the previews as `raw/<id>.wav` (44.1 kHz mono). `js/games/slalomsfx.js` picks and layers
them per event; `VARY` in `js/core/sfx.js` sets how much they follow the action.

## Life-like sounds (2026-12-18)

`real.py` cuts the wind rushing past at speed and the finish area's crowd (a bed, cowbells, a
cheer at the line, an "ohh" at a fall) from Freesound previews into `assets/sounds/sfx/`.
`real.json` lists each source (all CC0). `REAL.rush` and `REAL.crowd` in `js/games/slalomreal.js`
turn them on; `js/core/sfx.js` plays the two loops (`rushAt`, `crowdAt`) under the ear-fatigue rules.
