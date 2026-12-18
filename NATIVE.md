# Slalom as an App Store app: what changes

Slalom is a web app today: GitHub Pages serves it, and people can add it to the iPhone's
Home Screen. The plan (Dec 10 and Dec 14) is to wrap the same code with Capacitor and ship it
as its own App Store app, once the Apple Developer account (an organisation) is ready. This
list says what has to change when that happens. It describes the work; nothing on it is built
yet.

Each item names the file that is the one place to change, so the web build keeps working
alongside the native one.

## 1. Sound starts without a tap
- **Today:** iOS Safari plays nothing until the first touch. `js/core/sound.js` waits for that touch (`sound.unlock()`), and the start card's tap brings the music in.
- **Native:**
  - Set `WKWebView`'s media types that need a user action to none, in the Capacitor iOS config.
  - Then check on a real iPhone that **Web Audio** also starts without a tap. The setting is written for `<audio>`/`<video>`, so Web Audio is not certain to follow.
  - If it doesn't, play the music through a native audio plugin and keep Web Audio for the gate sounds.
- **Silent switch:**
  - Today: "Play when silenced" in Settings › Sound uses a Safari-only workaround.
  - Native: set the app's audio session category to `playback`, natively. The toggle either becomes the real setting or goes away.

## 2. Vibration
- **Today:**
  - `js/core/haptics.js` and `js/core/dragtick.js` get one light tick on an iPhone, through the switch-checkbox workaround, while the thumb steers.
  - `navigator.vibrate` covers Android.
- **Native:**
  - Use `@capacitor/haptics`.
  - `js/core/feel.js` already names each feel (light, medium, heavy, rigid, soft, success, warning, select). These map onto the plugin's impact, notification and selection calls.
  - `feelsOf()` in `js/games/slalomscore.js` stays as it is.

## 3. Saves
- **Today:**
  - Everything is kept in `localStorage` under `slalom:` through `js/core/store.js`: stats, ghosts, options and the run in progress.
  - `SAVES_V` and `upgradeSaves()` in `js/games/slalomscore.js` bring older saves up to date when the app starts.
- **Native:**
  - iOS may clear a web view's storage when the phone runs short of space. Capacitor says to keep anything that must last in `@capacitor/preferences` (UserDefaults on iOS).
  - `store.js` is the one door to change. Preferences is asynchronous and the game reads synchronously, so:
    - read every `slalom:` key into memory before the game starts
    - write through to Preferences on each `set`
  - The first native launch copies whatever `localStorage` holds into Preferences, as an upgrade step (raise `SAVES_V`).
- This is cleanup item d3, picked as Later.

## 4. The offline worker
- **Today:** `sw.js` caches every file the app loads, so it works offline. `node tools/offline.mjs` keeps its list up to date.
- **Native:**
  - The files ship inside the app, so the worker isn't needed.
  - `WKWebView` runs service workers only with App-Bound Domains, which would also limit what the page can reach.
  - Skip registering the worker when `window.Capacitor` is present (in `js/main.js`).
  - About › "Works offline" becomes always yes, or goes away.

## 5. Backup and restore
- **Today:** Settings › Backup downloads a file and reads one back through a file picker (`js/core/backup.js`, `js/main.js`).
- **Native:**
  - Save the file through `@capacitor/filesystem`.
  - Offer it through the share sheet (`@capacitor/share`), so it can go to Files, iCloud Drive or Mail.
  - Restore through the document picker.
  - The backup format stays the same, so a web backup restores in the app.

## 6. Things only Safari needs
- **The Home Screen tip** (`HOME_TIP`, shown once after the first finish in Safari): never shown in the app. `ctx.standalone` is already true there.
- **Safe areas and the status bar:**
  - `viewport-fit=cover` and the `env(safe-area-inset-*)` paddings already handle the notch.
  - Add `@capacitor/status-bar` with light text on the dark night frame (`html.sl-night`).
- **Links out of the app:** none today. Keep it that way, or open them in the system browser.

## 7. The store listing and the account
- **Icon:** "Carve" (Jack's pick, Dec 18): two ski tracks on racing red. `tools/icon/make.mjs` draws it; `tools/icon/appstore/README.md` has the Icon Composer steps (layer, colours, dark and tinted).
- **Credits:** `credits.html` lists every recording and font with its licence. The listing can link to it once it is served from the company site. The in-app About › Credits says the same.
- **Privacy:** Slalom collects nothing and sends nothing; everything stays on the phone. The App Store privacy label is "Data Not Collected".
- **Support and marketing URLs:** need the company website, which the organisation enrolment needs anyway.
- **Versions:** `VERSION` in `js/main.js` becomes the app's version (`CFBundleShortVersionString`). The build number counts up separately.

## 8. When the App Store build is ready (Jack's rules)
- Make the repository private and retire the GitHub Pages site (Dec 8: "repo stays public until the App Store build is ready").
- Music:
  - If the recorded (Suno) music has shipped by then, its tracks and their terms go in `credits.html`.
  - The Scores, recordings, `sound.js` leftovers, `fits.js`, `suggested.js`, `water.js` and `frog.mp3` are removed with the music swap, not before.

## 9. Checks for the first TestFlight build
- Music starts on the start card with no tap; it is still heard with the silent switch on, if that is what Jack picks.
- A tick under the thumb while steering, and a stronger one at each gate and fall.
- Stats, ghosts and options survive:
  - quitting the app
  - a phone restart
  - an app update that raises `SAVES_V`
- Backup to Files and restore from it.
- The frame meter (Settings › About › Fixing problems) reads near the screen's rate on the night courses (Moonless, The Summit).
- `npm test`, `npm run golden` (no changes) and `npm run check` still pass on the web build.
