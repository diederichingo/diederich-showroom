// v0.4.9: nursery sign "Plants for abundance"; 365 Days starts 11 Dec 2026; desktop + phone; no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = (fs.existsSync(dir) ? fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p)) : null)
  || ['/opt/google/chrome/chrome', '/opt/google/chrome-157/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!exe) throw new Error('No Chromium executable found');
const HOST = (process.env.URL || 'http://127.0.0.1:8765/index.html').replace(/\?.*$/, '');
const outd = '/workspace/diederich-showroom/screens/v049/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function boot(page, url) {
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) { const t = m.text(); if (/favicon\.ico/i.test(t) || /status of 404 \(File not found\)/i.test(t)) return; logs.push(m.type() + ': ' + t); } });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  const resp = await page.goto(url + (url.includes('?') ? '&' : '?') + '_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
  return { logs, status: resp?.status() };
}

async function copyCheck(page) {
  return page.evaluate(async () => {
    const plants = await import('./js/plants.js?v=0.4.9');
    const content = await import('./js/content.js?v=0.4.9');
    const s4 = await import('./js/stories4.js?v=0.4.9');
    const oliveHere = plants.PLANTS.find((p) => p.id === 'olive').sections[1];
    const figHere = plants.PLANTS.find((p) => p.id === 'fig').sections[1];
    const daysWhat = content.ITEMS.days.sections.find((s) => s.k === 'what');
    const daysLand = content.ITEMS.days.sections.find((s) => s.k === 'land');
    const rec = content.ITEMS.reception;
    const recEn = JSON.stringify(rec);
    const blob = JSON.stringify({
      tag: plants.NURSERY.tagline,
      short: plants.NURSERY.short,
      heading: oliveHere.h,
      olive: oliveHere.b,
      fig: figHere.b,
      cap0: s4.DAYS_CAPS[0],
      daysWhat: daysWhat && daysWhat.b,
    });
    return {
      tagline: plants.NURSERY.tagline,
      short: plants.NURSERY.short,
      heading: oliveHere.h,
      oliveHere: oliveHere.b,
      figHere: figHere.b,
      cap0: s4.DAYS_CAPS[0],
      daysStartedEn: (daysWhat.b.en || daysWhat.b) && JSON.stringify(daysWhat.b),
      landKeepsMonsanto: /Monsanto/.test(JSON.stringify(daysLand.b)),
      recCourtyard: recEn,
      noMonsantoInNurseryBrand: !/Monsanto/.test(JSON.stringify({ t: plants.NURSERY, h: oliveHere, o: oliveHere.b, f: figHere.b })),
      hasAbundance: /Plants for abundance/.test(blob) && /Plantas para a abundância/.test(blob),
      hasDec11: /11 December 2026/.test(blob) && /11 de dezembro de 2026/.test(blob),
      noSepStart: !/9 September 2026/.test(blob) && !/9 de setembro de 2026/.test(blob) && !/ninth of September/.test(blob),
    };
  });
}

// ---------- desktop ----------
const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const pageD = await ctxD.newPage();
const desk = await boot(pageD, HOST + '?lang=en&quality=fast');
const badgeD = await pageD.evaluate(() => document.getElementById('badge')?.textContent);
const copy = await copyCheck(pageD);
await pageD.evaluate(() => { const h = document.getElementById('help'); if (h) h.classList.add('hidden'); });
// story counter: start days story briefly at T=0.7 (DAY 001)
await pageD.evaluate(() => { __showroom.startStory('days'); });
await pageD.waitForTimeout(400);
await pageD.evaluate(() => { if (__showroom.SP) __showroom.SP.T = 0.8; });
await pageD.waitForTimeout(200);
await pageD.screenshot({ path: outd + 'desktop_days_counter.png', timeout: 180000 });
await pageD.evaluate(() => { if (__showroom.endStory) __showroom.endStory(true); });
await ctxD.close();

// ---------- phone: nursery sign ----------
const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageP = await ctxP.newPage();
const phone = await boot(pageP, HOST + '?lang=en&touch=1&quality=fast');
const badgeP = await pageP.evaluate(() => document.getElementById('badge')?.textContent);
await pageP.evaluate(() => {
  const h = document.getElementById('help'); if (h) h.classList.add('hidden');
  const c = __showroom.camera;
  __showroom.S.ui = 'shot';
  // in front of the courtyard nursery sign (group at -4,0,-11.2, rot.y=0.6)
  c.position.set(-2.52, 1.42, -9.20);
  c.lookAt(-4.0, 0.98, -11.2);
  c.fov = 38;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
});
await pageP.waitForTimeout(350);
await pageP.screenshot({ path: outd + 'phone_nursery_sign.png', timeout: 180000 });
await ctxP.close();

const pass = desk.status === 200 && phone.status === 200
  && !desk.logs.length && !phone.logs.length
  && String(badgeD).includes('0.4.9') && String(badgeP).includes('0.4.9')
  && copy.hasAbundance && copy.hasDec11 && copy.noSepStart && copy.noMonsantoInNurseryBrand
  && copy.landKeepsMonsanto
  && copy.tagline.en === 'Plants for abundance' && copy.tagline.pt === 'Plantas para a abundância';

console.log(JSON.stringify({ pass, badgeD, badgeP, copy, logs: { desk: desk.logs, phone: phone.logs } }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
