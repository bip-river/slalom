// Slalom on its own, in the browser at phone size: it opens straight into the game, the gear
// opens Settings with the music sets, the game menu and its Music shelf work, a track plays, a run starts and
// steers, saves are kept under 'slalom:', and once loaded it works offline.
// Run with the app served on port 8080 (npm run serve).
import { launch, phone, BASE, SHOTS } from './lib.mjs';
const browser = await launch();
const { ctx, page, errors } = await phone(browser);
const fail = [];
const ok = (cond, what) => { if (!cond) fail.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); };
const G = fn => page.evaluate(fn);

await page.goto(BASE);
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${SHOTS}/app-open.png` });
ok(await G(() => /Slalom$/.test(document.title) && !!window.slalom.game.S), 'opens straight into Slalom');
// the top bar names the course you're on, with its run's mark (Jack, 2026-12-14)
const named = await G(() => { const b = document.querySelector('#play-title .bar-name'); return b && b.querySelector('.bar-mark svg') ? b.innerText.trim() : ''; });
ok(named && named.toLowerCase() !== 'slalom', 'the top bar names the course: ' + named);
ok(await G(() => !document.querySelector('#home') && !document.querySelector('#btn-back')), 'no game list and no back button');

// the gear: Settings, with Slalom's music
await page.click('#btn-settings');
await page.waitForTimeout(300);
const settingsText = await G(() => document.querySelector('#overlay').innerText);
ok(/settings/i.test(settingsText) && /Snow Pop/.test(settingsText), 'the gear opens Settings, Music shows Snow Pop');
await page.screenshot({ path: `${SHOTS}/app-settings.png` });
await page.locator('.set-row >> text=Snow Pop').first().click();
await page.waitForTimeout(300);
const music = await G(() => document.querySelector('#overlay').innerText);
ok(/Snow Pop/.test(music) && /Alpine Jet Set/.test(music) && !/Crisp|Harbour|Noir/.test(music), 'the Music page offers the two music sets, and no old Scores');
// as the app opens, before any run, the course on screen plays its run's track, not the Lodge
// (Jack, 2026-12-16: no switch at the first GO), here under Settings
await page.waitForFunction(() => window.slalom.music.playing && window.slalom.music.playing.track === 'green', null, { timeout: 15000 }).then(() => ok(true, 'the first course\'s run track plays as the app opens'), () => ok(false, 'the first course\'s run track plays as the app opens'));
await page.locator('.set [role=radio] >> text=Alpine Jet Set').first().click();
await page.waitForFunction(() => window.slalom.music.playing && window.slalom.music.playing.set === 'jetset', null, { timeout: 15000 }).then(() => ok(true, 'choosing Alpine Jet Set plays it'), () => ok(false, 'choosing Alpine Jet Set plays it'));
await page.locator('.set [role=radio] >> text=Snow Pop').first().click();
await page.screenshot({ path: `${SHOTS}/app-music.png`, fullPage: true });
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await G(() => document.querySelector('#overlay').replaceChildren());

// the game's own menu and its Music shelf
await page.click('#btn-menu');
await page.waitForTimeout(300);
ok(await G(() => !!document.querySelector('.sheet.menu')), 'the game menu opens');
await page.screenshot({ path: `${SHOTS}/app-menu.png` });
ok(await G(() => document.querySelector('.menu-head .sheet-title').textContent.trim().length > 0 && !!document.querySelector('.menu-head .page-x')), 'the menu has its name and ✕');
ok(await G(() => document.querySelectorAll('.menu-sws [role=switch]').length === 2 && !document.querySelector('.menu-vol')), 'the menu has two sound switches, Music and Sounds, and no slider');
await page.locator('.menu-act >> text=Music').click();
await page.waitForTimeout(300);
const shelf = await G(() => document.querySelector('.shelf') && document.querySelector('.shelf').innerText);
ok(shelf && /Snow Pop/.test(shelf) && /Alpine Jet Set/.test(shelf), 'the Music shelf has the two music sets');
// one stack: ‹ Menu goes back to the menu, ✕ back to the run
await page.locator('.shelf .page-back').click();
await page.waitForTimeout(300);
ok(await G(() => !!document.querySelector('.sheet.menu') && !document.querySelector('.shelf')), '‹ Menu on the Music shelf goes back to the menu');
await page.locator('.menu-act >> text=How to play').click();
await page.waitForTimeout(600);
ok(await G(() => { const d = document.querySelector('.dialog.page'); return d && d.querySelector('.page-back') && d.querySelector('.page-x') && !d.querySelector('.dialog-actions'); }), 'How to play is a page: ‹ Menu, ✕, no Close at the bottom');
await page.locator('.dialog.page .page-x').click();
await page.waitForTimeout(200);
ok(await G(() => !document.querySelector('#overlay').children.length), '✕ goes back to the run');
await page.click('#btn-menu');
await page.waitForTimeout(300);
await page.locator('.menu-act >> text=Statistics').click();
await page.waitForTimeout(300);
await page.locator('.dialog.page .page-back').click();
await page.waitForTimeout(300);
ok(await G(() => !!document.querySelector('.sheet.menu')), '‹ Menu on Statistics goes back to the menu');
await page.locator('.menu-wide >> text=Courses').click();
await page.waitForTimeout(400);
ok(await G(() => !!document.querySelector('.sm-map .sm-back')), 'Courses from the menu has ‹ Menu');
await page.locator('.sm-map .sm-back').click();
await page.waitForTimeout(300);
ok(await G(() => !document.querySelector('.sm-map') && !!document.querySelector('.sheet.menu')), '‹ Menu on the map goes back to the menu');
await G(() => document.querySelector('#overlay').replaceChildren());
await page.waitForTimeout(200);
await page.click('#play-title .bar-name');
await page.waitForTimeout(400);
ok(await G(() => !!document.querySelector('.sm-map') && !document.querySelector('.sm-map .sm-back')), 'the course name opens the map (✕ only)');
await page.locator('.sm-map .sm-close').click();
await page.waitForTimeout(300);
// the two switches: Music off quiets the band; Sounds off quiets the rest
await page.click('#btn-menu');
await page.waitForTimeout(300);
await page.locator('.menu-sw >> text=Music').click();
ok(await G(() => window.slalom.game && document.querySelector('.menu-sw').getAttribute('aria-checked') === 'false' && localStorage.getItem('slalom:opt:music') === 'false'), 'Music switches off');
await page.locator('.menu-sw >> text=Music').click();
await G(() => document.querySelector('#overlay').replaceChildren());
await page.waitForTimeout(200);

// a run: tap to go, slide to steer
await page.locator('.rt-banner').click();
await page.waitForTimeout(500);
const box = await page.locator('.sl-wrap').boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height * 0.8;
await page.mouse.move(cx, cy); await page.mouse.down();
await page.mouse.move(cx + 80, cy, { steps: 6 });
await page.waitForTimeout(500);
const x1 = await G(() => window.slalom.game.S.x);
await page.mouse.up();
ok(await G(() => window.slalom.game.S.y > 10 && !window.slalom.game.loop.held), 'a run starts and the skier moves');
await page.screenshot({ path: `${SHOTS}/app-run.png` });
ok(x1 > 55, 'sliding right steers right: ' + x1.toFixed(1));
await page.waitForFunction(() => { const p = window.slalom.music.playing; return p && p.track !== 'lodge'; }, null, { timeout: 15000 }).then(() => ok(true, 'the run plays its own track'), () => ok(false, 'the run plays its own track'));
// a page over the run only turns its track down: the track stays (Jack, 2026-12-15)
{
  const runTrack = await G(() => window.slalom.music.playing.track);
  await page.click('#btn-menu'); await page.waitForTimeout(400);
  await page.locator('.menu-act >> text=How to play').click(); await page.waitForTimeout(1500);
  ok((await G(() => window.slalom.music.playing.track)) === runTrack, 'a page over the run keeps its track: ' + runTrack);
  await G(() => document.querySelector('#overlay').replaceChildren());
  await page.waitForTimeout(300);
}

// the gear holds the run while Settings covers the slope
await page.click('#btn-settings');
await page.waitForTimeout(300);
const y0 = await G(() => window.slalom.game.S.y);
await page.waitForTimeout(600);
ok(await G(() => window.slalom.game.loop.held) && (await G(() => window.slalom.game.S.y)) === y0, 'the gear holds the run');
ok(await G(() => !!document.querySelector('.set-nav .set-x') && [...document.querySelectorAll('.set [role=switch] .set-what')].map(n => n.firstChild.textContent).join() .startsWith('Music,Sounds') && !document.querySelector('.set input[aria-label=Volume]')), 'Settings has ✕ and the Music and Sounds switches, no volume slider');
await G(() => document.querySelector('#overlay').replaceChildren());

// saves under the app's own name
await G(() => window.slalom.game.pause && window.slalom.game.pause());
await page.waitForTimeout(200);
const keys = await G(() => Object.keys(localStorage));
ok(keys.length > 0 && keys.every(k => k.startsWith('slalom:')), 'every save is under slalom: ' + JSON.stringify(keys.slice(0, 6)));

// offline: the service worker has stored the app
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller || false, null, { timeout: 20000 }).catch(() => {});
if (!(await G(() => !!navigator.serviceWorker.controller))) { await page.reload(); await page.waitForTimeout(2000); }
const cached = await G(async () => { const k = await caches.keys(); return k; });
ok(cached.some(k => k.startsWith('slalom-')) && !cached.some(k => k.startsWith('arcade')), 'stores its files under its own name: ' + cached.join(', '));
await ctx.setOffline(true);
await page.reload();
await page.waitForFunction(() => window.slalom && window.slalom.game && window.slalom.game.S, null, { timeout: 15000 }).then(() => ok(true, 'opens offline'), () => ok(false, 'opens offline'));
await ctx.setOffline(false);

const real = errors.filter(e => !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|AudioContext/.test(e));
ok(real.length === 0, 'no errors in the console' + (real.length ? ': ' + real.slice(0, 4).join(' | ') : ''));
await browser.close();
if (fail.length) { console.log(`\n${fail.length} failed`); process.exit(1); }
console.log('\nall passed');
