// Slalom on its own, in the browser at phone size: it opens straight into the game, the gear
// opens Settings with Slalom's music, the game menu and its Music shelf work, a run starts and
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
ok(await G(() => document.title === 'Slalom' && document.querySelector('#play-title').textContent === 'Slalom'), 'opens straight into Slalom');
ok(await G(() => !document.querySelector('#home') && !document.querySelector('#btn-back')), 'no game list and no back button');

// the gear: Settings, with Slalom's music
await page.click('#btn-settings');
await page.waitForTimeout(300);
const settingsText = await G(() => document.querySelector('#overlay').innerText);
ok(/settings/i.test(settingsText) && /Music for Slalom/.test(settingsText), 'the gear opens Settings with "Music for Slalom"');
await page.screenshot({ path: `${SHOTS}/app-settings.png` });
await page.locator('text=Music for Slalom').first().click();
await page.waitForTimeout(300);
const music = await G(() => document.querySelector('#overlay').innerText);
ok(/Crisp/.test(music), 'the Music page offers Crisp');
for (const name of ['Harbour', 'Silent Picture', 'Snowfall', 'Noir', 'Pastorale']) ok(music.includes(name), 'the Music page offers ' + name);
await page.screenshot({ path: `${SHOTS}/app-music.png`, fullPage: true });
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await G(() => document.querySelector('#overlay').replaceChildren());

// the game's own menu and its Music shelf
await page.click('#btn-menu');
await page.waitForTimeout(300);
ok(await G(() => !!document.querySelector('.sheet.menu')), 'the game menu opens');
await page.screenshot({ path: `${SHOTS}/app-menu.png` });
await page.locator('.menu-act >> text=Music').click();
await page.waitForTimeout(300);
const shelf = await G(() => document.querySelector('.shelf') && document.querySelector('.shelf').innerText);
ok(shelf && /Crisp/.test(shelf) && /Suggested/.test(shelf), 'the Music shelf has Crisp, suggested');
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

// the gear holds the run while Settings covers the slope
await page.click('#btn-settings');
await page.waitForTimeout(300);
const y0 = await G(() => window.slalom.game.S.y);
await page.waitForTimeout(600);
ok(await G(() => window.slalom.game.loop.held) && (await G(() => window.slalom.game.S.y)) === y0, 'the gear holds the run');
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
