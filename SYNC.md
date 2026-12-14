# Keeping Slalom in step with the arcade

Slalom is still made in the arcade repo. This repo holds a copy of the game and of the
services it uses, plus a few files of its own.

## The app's own files (change them here)

| File | What it is |
| --- | --- |
| `index.html` | the page: one game screen, the gear for Settings, the game menu |
| `js/main.js` | the shell: began as the arcade's `js/main.js` (0.61.0) with the game list taken out |
| `js/app.js` | Slalom's entry: its name and where its code is |
| `js/scores/index.js` | the Scores this app offers: Crisp, then the five the arcade keeps for Slalom |
| `js/guides/index.js` | the guide list, Slalom only |
| `sw.js` | offline support under the app's own names (`slalom-…`), so it can share a web address with the arcade; its file list is written by the sync |
| `manifest.webmanifest`, `assets/icons/` | the app's name and icon (the icon is a placeholder: the arcade's Slalom drawing) |
| `tests/app.test.mjs`, `tools/browser/app.mjs` | checks that the app stands alone |
| `tools/sync/` | the sync itself |

## Everything else comes from the arcade (don't edit it here)

    node tools/sync/extract.mjs ../arcade      # or: npm run sync, with the arcade checked out beside this repo

The sync follows the imports from the app's own files, copies every arcade file they reach,
the styles, fonts and the Slalom tests and browser checks, and only the recordings the app's
Scores play. It deletes files the last sync brought that are no longer reached, rewrites the
offline list in `sw.js`, and records the arcade commit in `tools/sync/source.json`.

A few arcade files are changed on the way (`PATCHES` in `tools/sync/extract.mjs`): saves and
backups are kept under `slalom:` instead of `arcade:`. If the arcade changes one of those
lines, the sync stops and says which.

After a sync: `npm test`, then `node tools/browser/app.mjs`, then bump `VERSION` in
`js/main.js` and `sw.js` together for a release.
