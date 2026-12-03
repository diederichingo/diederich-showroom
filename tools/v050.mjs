// v0.5.0: walkable 365 Days room — same content as the site; desktop + phone; no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = (fs.existsSync(dir) ? fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p)) : null)
  || ['/opt/google/chrome/chrome', '/opt/google/chrome-157/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!exe) throw new Error('No Chromium executable found');
const HOST = (process.env.URL || 'http://127.0.0.1:8765/index.html').replace(/\?.*$/, '');
const outd = '/workspace/diederich-showroom/screens/v050/';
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

async function gotoDays(page) {
  await page.evaluate(() => {
    const h = document.getElementById('help'); if (h) h.classList.add('hidden');
    __showroom.goPreset('days');
  });
  await page.waitForTimeout(1200);
  await page.waitForFunction(() => __showroom.S.ui === 'free' && Math.abs(__showroom.walk.x - 12.5) < 1.5, null, { timeout: 20000 }).catch(() => {});
}

async function contentCheck(page) {
  return page.evaluate(async () => {
    const d = await import('./js/days-data.js?v=0.5.0');
    const st = d.journeyState();
    const htmlOver = d.daysPanelHTML('days_overview', 'en');
    const htmlCoffee = d.daysPanelHTML('days_pillar_Coffee', 'en');
    const htmlNeed = d.daysPanelHTML('days_need_0', 'en');
    const htmlWeek = d.daysPanelHTML('days_week', 'en');
    const banana = d.SNAPSHOT.items.findIndex((i) => i.name === 'Banana');
    const htmlItem = d.daysPanelHTML('days_item_' + banana, 'en');
    const items = __showroom.W.items || {};
    const ids = ['days_hero', 'days_counter', 'days_ladder', 'days_meter', 'days_week', 'days_discovery', 'days_journal', 'days_plan', 'days_overview', 'days_pillar_Coffee', 'days_pillar_Herbs', 'days_pillar_Food', 'days_pillar_Water', 'days_pillar_Energy', 'days_pillar_Nature', 'days_pillar_Skills', 'days_pillar_Community', 'days_item_0', 'days_need_0'];
    const views = Object.fromEntries(ids.map((id) => [id, !!(items[id] && items[id].views && items[id].views.length)]));
    return {
      st,
      tracked: d.SNAPSHOT.items.length,
      needs: d.SNAPSHOT.needs.length,
      journeys: d.SNAPSHOT.journeys.length,
      pct: d.SNAPSHOT.journey.transformationPercent,
      day1: d.DAY1,
      pill: d.dayPillText('en'),
      pillPt: d.dayPillText('pt'),
      overviewHas99: (htmlOver.match(/days_item_/g) || []).length === 99,
      overviewHas48: htmlOver.includes('48%'),
      coffeeAim: /home-grown source for an enjoyable caffeinated drink/.test(htmlCoffee),
      needTractor: /four-wheel tractor/i.test(htmlNeed),
      weekFeed: /115 kg/.test(htmlWeek) || /115 kg/.test(d.SNAPSHOT.currentDiscovery),
      bananaDep: /Still dependent/.test(htmlItem),
      views,
      missingViews: ids.filter((id) => !views[id]),
    };
  });
}

// ---------- desktop ----------
const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const pageD = await ctxD.newPage();
const desk = await boot(pageD, HOST + '?lang=en&quality=fast');
const badgeD = await pageD.evaluate(() => document.getElementById('badge')?.textContent);
await gotoDays(pageD);
const check = await contentCheck(pageD);
// room overview shot looking east
await pageD.evaluate(() => {
  const c = __showroom.camera;
  __showroom.S.ui = 'shot';
  c.position.set(11.2, 1.75, -6.5);
  c.lookAt(18.5, 1.6, -6.2);
  c.fov = 58; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
});
await pageD.waitForTimeout(350);
await pageD.screenshot({ path: outd + 'desktop_days_room.png', timeout: 180000 });
// ladder + meter (north wall)
await pageD.evaluate(() => {
  const c = __showroom.camera;
  c.position.set(11.0, 1.7, -7.4);
  c.lookAt(10.6, 1.85, -9.7);
  c.fov = 50; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
});
await pageD.waitForTimeout(250);
await pageD.screenshot({ path: outd + 'desktop_days_ladder.png', timeout: 180000 });
// open overview panel
await pageD.evaluate(() => { __showroom.S.ui = 'free'; __showroom.openPanel('days_overview'); });
await pageD.waitForTimeout(200);
const panel = await pageD.evaluate(() => ({
  shown: !document.getElementById('panelWrap').classList.contains('hidden'),
  text: document.getElementById('panelBody')?.innerText?.slice(0, 400),
  itemLinks: document.querySelectorAll('#panelBody [data-days-open^="days_item_"]').length,
  has48: /48%/.test(document.getElementById('panelBody')?.innerText || ''),
}));
await pageD.screenshot({ path: outd + 'desktop_days_panel.png', timeout: 180000 });
await pageD.evaluate(() => __showroom.closePanel && __showroom.closePanel());
await ctxD.close();

// ---------- phone ----------
const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageP = await ctxP.newPage();
const phone = await boot(pageP, HOST + '?lang=en&touch=1&quality=fast');
const badgeP = await pageP.evaluate(() => document.getElementById('badge')?.textContent);
await gotoDays(pageP);
await pageP.evaluate(() => {
  const h = document.getElementById('help'); if (h) h.classList.add('hidden');
  const c = __showroom.camera;
  __showroom.S.ui = 'shot';
  c.position.set(11.0, 1.7, -6.5);
  c.lookAt(18.2, 1.55, -6.2);
  c.fov = 60; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
});
await pageP.waitForTimeout(350);
await pageP.screenshot({ path: outd + 'phone_days_room.png', timeout: 180000 });
// hero / day counter by the door
await pageP.evaluate(() => {
  const c = __showroom.camera;
  c.position.set(11.4, 1.7, -6.5);
  c.lookAt(9.2, 2.4, -6.0);
  c.fov = 55; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
});
await pageP.waitForTimeout(250);
await pageP.screenshot({ path: outd + 'phone_days_hero.png', timeout: 180000 });
// tap-zoom a pillar then open panel
await pageP.evaluate(() => { __showroom.S.ui = 'free'; });
const tap = await pageP.evaluate(() => {
  __showroom.zoomTo('days_pillar_Herbs', 0);
  return { item: __showroom.S.item };
});
await pageP.waitForFunction(() => __showroom.S.ui === 'zoom', null, { timeout: 15000 }).catch(() => {});
await pageP.waitForTimeout(400);
const card = await pageP.evaluate(() => ({
  shown: !document.getElementById('card').classList.contains('hidden'),
  title: document.getElementById('cardTitle')?.textContent,
  text: document.getElementById('cardText')?.textContent?.slice(0, 180),
}));
await pageP.evaluate(() => __showroom.openPanel('days_pillar_Herbs'));
await pageP.waitForTimeout(250);
const herbPanel = await pageP.evaluate(() => ({
  shown: !document.getElementById('panelWrap').classList.contains('hidden'),
  hasThyme: /Thyme/.test(document.getElementById('panelBody')?.innerText || ''),
  itemCount: document.querySelectorAll('#panelBody [data-days-open^="days_item_"]').length,
  title: document.querySelector('#panelBody h2')?.textContent,
}));
await pageP.screenshot({ path: outd + 'phone_days_panel.png', timeout: 180000 });
await ctxP.close();

const viewsOk = check.missingViews.length === 0;
const pass = desk.status === 200 && phone.status === 200
  && !desk.logs.length && !phone.logs.length
  && String(badgeD).includes('0.5.0') && String(badgeP).includes('0.5.0')
  && check.tracked === 99 && check.needs === 13 && check.journeys === 8 && check.pct === 48
  && check.day1 === '2026-12-11'
  && check.overviewHas99 && check.overviewHas48 && check.coffeeAim && check.needTractor && check.weekFeed && check.bananaDep
  && viewsOk && panel.shown && panel.itemLinks === 99 && panel.has48
  && card.shown && /Herb/i.test(card.title || '')
  && herbPanel.shown && herbPanel.hasThyme && herbPanel.itemCount === 31;

console.log(JSON.stringify({ pass, badgeD, badgeP, check, panel, tap, card, herbPanel, logs: { desk: desk.logs, phone: phone.logs } }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
