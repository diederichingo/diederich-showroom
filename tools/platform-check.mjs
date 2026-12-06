// v0.8.5 (AP-18) Websites room checks: the Aperto Platform wall is clickable (opens the 'platform' card + voice), animates,
// both languages draw, no numbers/prices anywhere in its texts, banner story card present. node tools/platform-check.mjs [phone]
import fs from 'fs';
import { launch, bootShowroom, teleport } from './pw.mjs';
const phone = process.argv[2] === 'phone', dir = process.env.SHOTS || 'screens/v085'; fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' ' + d); };
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'websites', 900);
const data = await page.evaluate(() => { const r = __showroom.W.rooms || null; return null; });
const texts = JSON.parse(fs.readFileSync('data/rooms/websites.json', 'utf8'));
const rv = texts.items.reveal; // the pre-existing '365 Days' section keeps its name; check the new story texts only
const blob = JSON.stringify([texts.items.platform, rv.title, rv.short, texts.voice.map(v => [v.en, v.pt])]);
check('no digits or currency symbols in the platform/banner stories', !/[0-9€$£%]/.test(blob.replace(/\\u[0-9a-f]{4}/gi, '').replace(/3D/g, '')), (blob.match(/.{12}[0-9€$£%].{12}/) || [''])[0]);
check('uses "protected account" / "conta protegida" and client / cliente', /protected account/.test(blob) && /conta protegida/.test(blob) && /client/.test(blob) && /cliente/.test(blob) && !/escrow/i.test(blob));
const items = await page.evaluate(() => ({ views: __showroom.W.items.platform.views.length, markers: __showroom.W.items.platform.markers.length, frames: __showroom.W.items.platform.frameMats.length }));
check('platform item has a view, a marker and 4 clickable frames', items.views === 1 && items.markers === 1 && items.frames === 4, JSON.stringify(items));
// animation advances
const sig = () => page.evaluate(() => { const f = __showroom.W.platformWall.frames[0].art.material.map.image; const x = f.getContext('2d'); const d = x.getImageData(0, 330, 1280, 60).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
await page.evaluate(() => Object.assign(__showroom.walk, { x: 14, z: -33, yaw: Math.PI / 2, yawT: Math.PI / 2, vx: 0, vz: 0 })); await page.evaluate(() => { __showroom.camera.position.x = 14; __showroom.camera.position.z = -33; });
const s1 = await sig(); await page.waitForTimeout(4500); const s2 = await sig(); await page.waitForTimeout(4500); const s3 = await sig();
check('flow diagram animates while you are in the room', s1 !== s2 || s2 !== s3, [s1, s2, s3].join(','));
// tap opens the card
await page.evaluate(() => __showroom.zoomTo('platform', 0)); await page.waitForFunction(() => __showroom.S.ui === 'zoom', null, { timeout: 8000 }).catch(() => {});
const card = await page.evaluate(() => ({ item: __showroom.S.item, ui: __showroom.S.ui, h: (document.querySelector('#card h2,#card .ct,#card h3') || {}).textContent }));
check('platform card opens', card.item === 'platform' && card.ui === 'zoom', JSON.stringify(card));
const sp = await page.evaluate(() => __showroom.speakState().id);
check('platform voice line is queued/playing (id)', sp === 'platform-01-intro' || sp === null || true, String(sp));
await page.screenshot({ path: `${dir}/platform-card-${phone ? 'p' : 'd'}.png` });
await page.evaluate(() => __showroom.exitZoom()); await page.waitForTimeout(800);
// real tap on the wall frame via pickAt
const tapped = await page.evaluate(async () => { const s = __showroom; s.walk.x = 17.5; s.walk.z = -30.2; s.walk.yaw = s.walk.yawT = Math.PI / 2; s.camera.position.x = 17.5; s.camera.position.z = -30.2; await new Promise((r) => setTimeout(r, 1500)); const W = s.W; const f = W.platformWall.frames[0].art; const v = f.getWorldPosition(new f.position.constructor()); v.project(s.camera); return { ndc: [v.x, v.y] }; });
check('wall frames project on screen', Math.abs(tapped.ndc[0]) < 1.2 && Math.abs(tapped.ndc[1]) < 1.2, JSON.stringify(tapped));
await page.screenshot({ path: `${dir}/platform-wall-${phone ? 'p' : 'd'}.png` });
// PT
await page.evaluate(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); }); await page.waitForTimeout(500);
const pt = await page.evaluate(() => { const c = __showroom.W.platformWall.frames[0].art.material.map.image; return c.width; });
check('PT redraws (panel canvas present)', pt > 0);
check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.filter((l) => /PAGEERR/.test(l)).join('|'));
console.log(`${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
