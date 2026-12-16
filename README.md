# Slalom

Ski a slalom course through the gates: 32 set courses in six runs, Today's course, and the Open
hill, with its own recorded music (Snow Pop and Alpine Jet Set, a track for each run), medals up to Diamond, a trail map and a ghost of your best run.
An installable web app for iPhone (Share, then Add to Home Screen), plain JavaScript with no
build step. Works offline once loaded.

Slalom began as one of the games in the Arcade app (`bip-river/arcade`). Since 0.7.0 every
file here is Slalom's own: nothing is copied over from the arcade any more, and the arcade's
leftovers (its launcher, lessons, puzzles, other games' pictures and fonts) are gone.
`tests/app.test.mjs` fails if a js file is never imported, so unused code can't pile up again.
After adding or removing a file, run `node tools/offline.mjs` to rewrite the offline list in
`sw.js`.

## Run it

    npm run serve          # http://localhost:8080
    npm test               # the rules, the music sets, the shell's own checks
    node tools/browser/app.mjs   # in a browser at phone size (Playwright + Chrome; see tools/browser/lib.mjs)
    npm run check          # every browser check, with the app served (tools/browser/all.mjs)

### Plays the same, looks the same

`tests/golden.test.mjs` skis every course, a week of Today's course and the open hill with four
made-up players (the hint line, a smooth human, a wobbly thumb, no steering) and checks that the
times, gates, falls, touches, medals, paths and course layouts match `tests/golden/runs.json`.
`tools/browser/frames.mjs` draws three frames of every course and checks them against
`tools/golden/frames.json`. A cleanup changes neither. A change that is meant to change play or
the look records them again (`npm run golden`, `node tools/browser/frames.mjs --write`) and says
in its pull request which runs or frames changed and why.

### How fast it draws

`node tools/browser/speed.mjs` skis courses in real time and reports how long each frame takes
to draw. On a phone, turn on Settings › About › Fixing problems › Frame meter; after a run,
Details (in About) shows the numbers.

## The App Store app

[NATIVE.md](NATIVE.md) lists what changes when Slalom is wrapped as an App Store app (sound,
vibration, saves, the offline worker, backup). [credits.html](credits.html) lists every
recording and font with its licence, for the store listing.

## Licence

All rights reserved. See [LICENSE](LICENSE). The music in `audio/` and the fonts in
`assets/fonts/` carry their own licences (`audio/README.md`, SIL Open Font License); all are
gathered in [credits.html](credits.html).
