# Slalom

Ski a slalom course through the gates: twelve set courses, Today's course, and the open hill,
with its own Score (Crisp), medals up to Diamond, a trail map and a ghost of your best run.
An installable web app for iPhone (Share, then Add to Home Screen), plain JavaScript with no
build step. Works offline once loaded.

Slalom began as one of the games in the Arcade app (`bip-river/arcade`) and is made here now.
It shares its services (sound and the Scores' engine, saves, vibration, settings, backup) with
the arcade's games, and copies them over from the arcade.
[SYNC.md](SYNC.md) says which files are this app's own and how the rest are brought over.

## Run it

    npm run serve          # http://localhost:8080
    npm test               # the rules, the Score, the shell's own checks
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

## Licence

All rights reserved. See [LICENSE](LICENSE). The recordings in `audio/` and the font in
`assets/fonts/` carry their own licences (`audio/README.md`, SIL Open Font License).
