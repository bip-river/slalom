# Slalom and the arcade

Slalom is made here. It left the arcade on 2026-12-14 (Jack: "Slalom is on its own"). The
arcade still holds the services Slalom shares with its other games (sound and the Scores'
engine, saves, vibration, backup, the real-time loop), and this repo keeps a copy.

## This app's own files (change them here)

| Files | What they are |
| --- | --- |
| `js/games/slalom*.js`, `css/slalom.css` | the game |
| `js/scores/crisp.js`, `tools/audition/slalom/`, `audio/own.json` with `audio/sleigh/`, `audio/xylo/` | Slalom's own Score, the tools that render it, and the recordings only it plays |
| `js/guides/slalom.js` | How to play and the strategy guide |
| `tests/slalom*.test.mjs`, `tests/crisp.test.mjs`, `tools/browser/slalom*.mjs`, `tools/browser/longslide.mjs` | the game's tests and browser checks |
| `index.html`, `js/main.js`, `js/app.js` | the page and shell: began as the arcade's `js/main.js` (0.61.0) with the game list taken out |
| `js/core/settings.js` | Settings and About: began as the arcade's (0.61.0); Slalom's own since its About and sound switches differ |
| `js/core/switches.js` | Slalom's Music and Sounds switches (2026-12-14): wraps the shared sound engine, which keeps its one volume |
| `js/scores/index.js` | the Scores this app offers: Crisp, then the five the arcade kept for Slalom |
| `js/guides/index.js` | the guide list, Slalom only |
| `sw.js` | offline support under the app's own names (`slalom-…`), so it can share a web address with the arcade; its file list is written by the sync |
| `manifest.webmanifest`, `assets/icons/` | the app's name and icon (the icon is a placeholder: the arcade's Slalom drawing) |
| `tests/app.test.mjs`, `tools/browser/app.mjs` | checks that the app stands alone |
| `tools/sync/` | the sync itself |

## The shared services come from the arcade (don't edit them here)

    node tools/sync/extract.mjs ../arcade      # or: npm run sync, with the arcade checked out beside this repo

The sync follows the imports from this app's own files, copies every arcade file they reach,
plus the shared styles and fonts, the tests and checks of what it copied, and only the
recordings this app's Scores play. It never touches this app's own files, deletes copied files
no longer reached, rewrites the offline list in `sw.js`, and records the arcade commit in
`tools/sync/source.json`.

A few arcade files are changed on the way (`PATCHES` in `tools/sync/extract.mjs`): saves and
backups are kept under `slalom:` instead of `arcade:`. If the arcade changes one of those
lines, the sync stops and says which.

Some shared arcade files still name Slalom (its vibration feels in `js/core/feel.js`, its music
rest in `js/core/sound.js`, its suggested Score and Music list in `js/scores/`). They stay in
the arcade for this app; `tests/app.test.mjs` fails if a sync brings a copy without them.

A fix to a shared service made here for Slalom belongs in the arcade first, then the sync.

After a sync: `npm test`, then `node tools/browser/app.mjs`, then bump `VERSION` in
`js/main.js` and `sw.js` together for a release.
