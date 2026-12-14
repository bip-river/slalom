# Slalom

Ski a slalom course through the gates: twelve set courses, Today's course, and the open hill,
with its own Score (Crisp), medals up to Diamond, a trail map and a ghost of your best run.
An installable web app for iPhone (Share, then Add to Home Screen), plain JavaScript with no
build step. Works offline once loaded.

Slalom began as one of the games in the Arcade app (`bip-river/arcade`) and is still made
there. This repo is Slalom on its own: the game, the services it uses (sound and its Scores,
saves, vibration, settings, backup) and a small shell that opens straight into the game.
[SYNC.md](SYNC.md) says which files are this app's own and how the rest are brought over.

## Run it

    npm run serve          # http://localhost:8080
    npm test               # the rules, the Score, the shell's own checks
    node tools/browser/app.mjs   # in a browser at phone size (Playwright + Chrome; see tools/browser/lib.mjs)

## Licence

All rights reserved. See [LICENSE](LICENSE). The recordings in `audio/` and the font in
`assets/fonts/` carry their own licences (`audio/README.md`, SIL Open Font License).
