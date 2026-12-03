import { createRequire } from 'module';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core'); import fs from 'fs';
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const out = '/workspace/diederich-showroom/screens/dev/';
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const logs = []; p.on('pageerror', e => logs.push(e.message)); p.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
await p.goto('http://127.0.0.1:8765/index.html?touch=1&help=1'); await p.waitForFunction(() => window.__showroom, null, { timeout: 30000 }); await p.waitForTimeout(1500);
const ui = () => p.evaluate(() => __showroom.S.ui + ':' + (__showroom.S.item || '-'));
const settle = async (...ok) => { await p.waitForTimeout(300); await p.waitForFunction((ok) => ok.includes(__showroom.S.ui), ok, { timeout: 90000 }); await p.waitForTimeout(400); };
await p.evaluate(() => __showroom.goPreset('design')); await settle('free');
// screen position of the design house centre
const pt = await p.evaluate(() => { const s = __showroom, v = s.W.items.design.views[0].center.clone().project(s.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
console.log('tap at', pt.map(Math.round)); await p.touchscreen.tap(pt[0], pt[1]); await settle('zoom'); console.log('after tap1', await ui()); await p.screenshot({ path: out + 'phone_tap1.png' });
await p.touchscreen.tap(195, 250); await settle('panel'); console.log('after tap2', await ui()); await p.screenshot({ path: out + 'phone_tap2_panel.png' });
await p.tap('#panelClose'); await p.waitForTimeout(300); console.log('after close', await ui());
await p.tap('#cardBack'); await settle('free'); console.log('after back', await ui());
// language toggle
await p.tap('#lang button[data-l=en]'); await p.waitForTimeout(400); console.log('lang', await p.evaluate(() => __showroom.S.lang + ' ' + document.querySelector('#presets button').textContent));
await p.tap('#lang button[data-l=pt]');
// guide me test
await p.evaluate(() => { __showroom.goPreset('reception', true); }); await settle('free');
await p.evaluate(() => { __showroom.goPreset('reception'); }); await settle('free');
await p.evaluate(() => { __showroom.zoomTo('info', 0); }); await settle('zoom'); await p.screenshot({ path: out + 'phone_info.png' });
await p.evaluate(() => { __showroom.selectRoom('workshop'); }); await p.evaluate(() => document.getElementById('cardGuide').click()); await p.waitForTimeout(500);
console.log('guide ui', await ui()); await p.screenshot({ path: out + 'phone_guide_start.png' });
await p.waitForTimeout(25000); await p.screenshot({ path: out + 'phone_guide_mid.png' });
await settle('free'); console.log('guide done', await ui(), await p.evaluate(() => JSON.stringify([__showroom.walk.x.toFixed(1), __showroom.walk.z.toFixed(1)]))); await p.screenshot({ path: out + 'phone_guide_end.png' });
console.log(logs); await b.close();
