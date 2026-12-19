// Offline support. Every file the app needs is stored on first load.
// Online, each request checks the network first so a new release shows up
// straight away; offline or on a slow connection, the stored copy is used.
// Everything is stored under this app's own names (slalom-…), so it can share a web address
// (bip-river.github.io) with the arcade without clearing the arcade's stored files.
//
// FILES is written by tools/offline.mjs; bump VERSION with each release.
// The recordings (audio/) are kept apart: each is stored the first time the app asks for it,
// and they stay through new releases. Change AUDIO only when the recordings change.

const VERSION = '0.36.0';
const CACHE = 'slalom-' + VERSION;
const AUDIO = 'slalom.audio.music-1';
const WAIT_MS = 2500;

const FILES = [
  // FILES:start (written by tools/offline.mjs)
  './',
  'assets/fonts/OFL-Jost.txt',
  'assets/fonts/OFL-title.txt',
  'assets/fonts/OFL.txt',
  'assets/fonts/fraunces-latin-600-normal.woff2',
  'assets/fonts/gloock-latin-400-normal.woff2',
  'assets/fonts/jost-latin-400-normal.woff2',
  'assets/fonts/jost-latin-500-normal.woff2',
  'assets/fonts/jost-latin-700-normal.woff2',
  'assets/fonts/libre-caslon-text-latin-700-normal.woff2',
  'assets/fonts/playfair-display-latin-700-italic.woff2',
  'assets/fonts/young-serif-latin-400-normal.woff2',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon.svg',
  'assets/sounds/frog.mp3',
  'assets/sounds/sfx/beep.mp3',
  'assets/sounds/sfx/body1.mp3',
  'assets/sounds/sfx/body2.mp3',
  'assets/sounds/sfx/body3.mp3',
  'assets/sounds/sfx/carve.mp3',
  'assets/sounds/sfx/carveice.mp3',
  'assets/sounds/sfx/carveslush.mp3',
  'assets/sounds/sfx/carvewater.mp3',
  'assets/sounds/sfx/cheer.mp3',
  'assets/sounds/sfx/clatter1.mp3',
  'assets/sounds/sfx/clatter2.mp3',
  'assets/sounds/sfx/cowbell.mp3',
  'assets/sounds/sfx/crowd.mp3',
  'assets/sounds/sfx/edge.mp3',
  'assets/sounds/sfx/fall.mp3',
  'assets/sounds/sfx/finish.mp3',
  'assets/sounds/sfx/go.mp3',
  'assets/sounds/sfx/grunt.mp3',
  'assets/sounds/sfx/hooves.mp3',
  'assets/sounds/sfx/jump.mp3',
  'assets/sounds/sfx/land.mp3',
  'assets/sounds/sfx/log1.mp3',
  'assets/sounds/sfx/log2.mp3',
  'assets/sounds/sfx/miss.mp3',
  'assets/sounds/sfx/needles.mp3',
  'assets/sounds/sfx/ohh.mp3',
  'assets/sounds/sfx/plop1.mp3',
  'assets/sounds/sfx/plop2.mp3',
  'assets/sounds/sfx/plunge1.mp3',
  'assets/sounds/sfx/plunge2.mp3',
  'assets/sounds/sfx/poletick.mp3',
  'assets/sounds/sfx/rock1.mp3',
  'assets/sounds/sfx/rock2.mp3',
  'assets/sounds/sfx/rush.mp3',
  'assets/sounds/sfx/scrape.mp3',
  'assets/sounds/sfx/shake.mp3',
  'assets/sounds/sfx/skid.mp3',
  'assets/sounds/sfx/slide.mp3',
  'assets/sounds/sfx/slush.mp3',
  'assets/sounds/sfx/snap.mp3',
  'assets/sounds/sfx/splash1.mp3',
  'assets/sounds/sfx/swish.mp3',
  'assets/sounds/sfx/thud1.mp3',
  'assets/sounds/sfx/thud2.mp3',
  'assets/sounds/sfx/thud3.mp3',
  'assets/sounds/sfx/thwack.mp3',
  'assets/sounds/sfx/tick.mp3',
  'assets/sounds/sfx/treehit.mp3',
  'assets/sounds/sfx/trunk1.mp3',
  'assets/sounds/sfx/trunk2.mp3',
  'assets/sounds/sfx/trunk3.mp3',
  'assets/sounds/sfx/tumble.mp3',
  'assets/sounds/sfx/twigs.mp3',
  'assets/sounds/wild/birds.mp3',
  'assets/sounds/wild/burst.mp3',
  'assets/sounds/wild/cat.mp3',
  'assets/sounds/wild/elk.mp3',
  'assets/sounds/wild/growl.mp3',
  'assets/sounds/wild/knock.mp3',
  'assets/sounds/wild/lift.mp3',
  'assets/sounds/wild/lunge.mp3',
  'assets/sounds/wild/miss.mp3',
  'assets/sounds/wild/moose.mp3',
  'assets/sounds/wild/roar.mp3',
  'assets/sounds/wild/stash.mp3',
  'assets/sounds/wild/wind.mp3',
  'assets/worklets/LICENSE-signalsmith-stretch.txt',
  'assets/worklets/signalsmith-worklet.js',
  'css/app.css',
  'css/slalom.css',
  'css/theme.css',
  'index.html',
  'js/app.js',
  'js/core/backup.js',
  'js/core/dragtick.js',
  'js/core/feel.js',
  'js/core/framemeter.js',
  'js/core/haptics.js',
  'js/core/instruments.js',
  'js/core/music.js',
  'js/core/musicsets.js',
  'js/core/realtime.js',
  'js/core/recordings.js',
  'js/core/score.js',
  'js/core/scoresound.js',
  'js/core/settings.js',
  'js/core/sfx.js',
  'js/core/sound.js',
  'js/core/store.js',
  'js/core/stretch/signalsmith.mjs',
  'js/core/switches.js',
  'js/core/util.js',
  'js/core/voices.js',
  'js/core/water.js',
  'js/games/slalom.js',
  'js/games/slalomart.js',
  'js/games/slalombeast.js',
  'js/games/slalomcards.js',
  'js/games/slalomcompany.js',
  'js/games/slalomcrest.js',
  'js/games/slalomdecor.js',
  'js/games/slalomedges.js',
  'js/games/slalomfauna.js',
  'js/games/slalomflow.js',
  'js/games/slalomhill.js',
  'js/games/slalomimpact.js',
  'js/games/slalomkit.js',
  'js/games/slalomlife.js',
  'js/games/slalomlift.js',
  'js/games/slalomline.js',
  'js/games/slalomlines.js',
  'js/games/slalommap.js',
  'js/games/slalommusic.js',
  'js/games/slalomnature.js',
  'js/games/slalompaper.js',
  'js/games/slalompoints.js',
  'js/games/slalompractice.js',
  'js/games/slalomquick.js',
  'js/games/slalomquickart.js',
  'js/games/slalomquicks.js',
  'js/games/slalomreal.js',
  'js/games/slalomrealart.js',
  'js/games/slalomscore.js',
  'js/games/slalomseason.js',
  'js/games/slalomsfx.js',
  'js/games/slalomsharp.js',
  'js/games/slalomski.js',
  'js/games/slalomskier.js',
  'js/games/slalomsnow.js',
  'js/games/slalomterrain.js',
  'js/games/slalomthings.js',
  'js/games/slalomtidy.js',
  'js/games/slalomtitle.js',
  'js/games/slalomtrees.js',
  'js/games/slalomvisitart.js',
  'js/games/slalomvisits.js',
  'js/games/slalomwild.js',
  'js/games/slalomwildart.js',
  'js/games/slalomwildlife.js',
  'js/games/slalomwildsound.js',
  'js/games/slalomwork.js',
  'js/main.js',
  'js/scores/endings.js',
  'js/scores/fits.js',
  'js/scores/index.js',
  'js/scores/shared.js',
  'js/scores/suggested.js',
  'manifest.webmanifest',
  // FILES:end
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('slalom-') && k !== CACHE) || (k.startsWith('slalom.audio.') && k !== AUDIO)).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function fromNetwork(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (res.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(url, res.clone());
  }
  return res;
}

async function respond(request) {
  const url = request.url.split('#')[0];
  const net = fromNetwork(url);
  net.catch(() => {});
  const cache = await caches.open(CACHE);
  const stored = await cache.match(url, { ignoreSearch: true });
  if (!stored) return net;
  try {
    const res = await Promise.race([net, new Promise(resolve => setTimeout(resolve, WAIT_MS, null))]);
    if (res && res.ok) return res;
  } catch { /* offline: fall through to the stored copy */ }
  return stored;
}

// A recording: the stored copy if there is one, else from the network, and stored.
async function recording(request) {
  const cache = await caches.open(AUDIO);
  const stored = await cache.match(request.url);
  if (stored) return stored;
  const res = await fetch(request.url);
  if (res.status === 200) await cache.put(request.url, res.clone());
  return res;
}

self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(/\/audio\/.+\.(m4a|mp4)$/.test(url.pathname) ? recording(req) : respond(req));
});
