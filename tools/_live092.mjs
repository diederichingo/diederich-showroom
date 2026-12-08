// temporary v0.9.2 live shots. BASE=<url> node tools/_live092.mjs
import fs from 'fs';
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/', OUT = process.env.OUT || 'screens/v092', P = process.env.PREFIX || 'live-'; fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector('#landing button[data-l="en"]'); await page.click('#landing button[data-l="en"]');
await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
console.log('version', await page.evaluate(() => fetch('version.json?_=' + Date.now()).then((r) => r.json()).then((j) => j.version)));
await page.click('#jFree'); await page.waitForTimeout(600);
await page.evaluate(() => { __showroom.setMuted(true); __showroom.teleportPose({ x: -12.6, z: -22.5, yaw: -Math.PI / 2, pitch: 0.06 }, 'design'); });
await page.waitForTimeout(3500);
await page.evaluate(() => { const h = document.getElementById('help'); if (h) h.style.display = 'none'; });
const st = async (u, name) => { await page.evaluate((u) => __showroom.W.anim.screen.setStory({ u, cam: 'orbit', t: 2.5 }), u); await page.waitForTimeout(2200); await page.screenshot({ path: `${OUT}/${P}${name}.png` }); };
await st(0.3, 'housewall-p'); await st(0.585, 'housewall-dusk-p'); await st(0.78, 'housewall-night-p');
await page.evaluate(() => __showroom.W.anim.screen.setStory(null));
// thumbnails close-up
await page.evaluate(() => __showroom.teleportPose({ x: -14.6, z: -22.5, yaw: -Math.PI / 2, pitch: -0.3 }, 'design')); await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/${P}thumbs-p.png` });
// the camera-path step of "show an example"
await page.evaluate(() => __showroom.teleportPose({ x: -13.0, z: -22.5, yaw: -Math.PI / 2, pitch: 0.05 }, 'design')); await page.waitForTimeout(2000);
await page.evaluate(() => __showroom.startStory('animation')); await page.waitForTimeout(1200);
await page.evaluate(() => { __showroom.SP.T = 7.2; }); await page.waitForTimeout(2500);
console.log('cap', await page.evaluate(() => (document.getElementById('caption') || {}).textContent || ''), JSON.stringify(await page.evaluate(() => __showroom.animScreen())));
await page.screenshot({ path: `${OUT}/${P}camerapath-p.png` });
console.log('errs', errs.join(' | '));
await b.close();
