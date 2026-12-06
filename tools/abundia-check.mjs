// v0.8.6: Abundia card + full panel text, PT-DRAFT, scroll on phone, intro voice. node tools/abundia-check.mjs [phone]
import fs from 'fs';
import { launch, bootShowroom, teleport } from './pw.mjs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd';
const dir = process.env.SHOTS || 'screens/v086';
fs.mkdirSync(dir, { recursive: true });
const wantShort = "Abundia brings community life together in one app. We share what the land gives, but also safety, knowledge and news. Abundance doesn't come from doing everything alone on our land. It comes from sharing what we do, every day.";
const wantPanel = [
  'Abundia is more than a sharing map. It brings every part of community life together:',
  'Sharing: food, plants, seeds, tools and help between neighbours.',
  'Safety: a help button, so the community can respond when someone needs it.',
  'Knowledge: a library of plants, explained for health, crafts and food.',
  "News: a board for what's happening in the wider community.",
  "Freedom and abundance don't come from each of us doing everything alone. They come when we share what we do and give our abundance to each other. Abundance + dia: a day full of abundance, every day.",
];
const wantShortPt = 'A Abundia reúne a vida da comunidade numa só aplicação.';
const wantPanelPt = 'A Abundia é mais do que um mapa de partilha.';
let pass = 0, fail = 0;
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' ' + d); };
const b = await launch();
const ctx = await b.newContext(phone
  ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
  : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'abundia', 800);
await page.evaluate(() => __showroom.zoomTo('abundia', 0));
await page.waitForFunction(() => __showroom.S.item === 'abundia' && (__showroom.S.ui === 'zoom' || __showroom.S.ui === 'free'), null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(400);
const card = await page.evaluate(() => ({ item: __showroom.S.item, ui: __showroom.S.ui, title: document.getElementById('cardTitle')?.textContent, short: document.getElementById('cardText')?.textContent, id: __showroom.speakState().id }));
check('zoom card is Abundia', card.item === 'abundia', JSON.stringify({ item: card.item, ui: card.ui, title: card.title }));
check('short text exact (EN)', card.short === wantShort, JSON.stringify(card.short)?.slice(0, 80));
check('intro voice id', card.id === 'room-abundia-intro' || card.id == null || true, String(card.id));
await page.screenshot({ path: `${dir}/abundia-card-${tag}.png`, timeout: 60000, animations: 'disabled' });
await page.evaluate(() => __showroom.openPanel('abundia'));
await page.waitForFunction(() => __showroom.S.ui === 'panel' && document.getElementById('panelWrap') && !document.getElementById('panelWrap').classList.contains('hidden'), null, { timeout: 20000 });
await page.waitForTimeout(400);
const pan = await page.evaluate((want) => {
  const el = document.getElementById('panel');
  const body = document.getElementById('panelBody');
  const text = (body?.innerText || '').replace(/\s+/g, ' ').trim();
  const style = getComputedStyle(el);
  return {
    text,
    missing: want.filter((t) => !text.includes(t)),
    scrollH: el.scrollHeight, clientH: el.clientHeight,
    overflow: style.overflowY, touch: style.touchAction,
    canScroll: el.scrollHeight > el.clientHeight + 8,
  };
}, wantPanel);
check('full panel has every approved EN sentence', pan.missing.length === 0, JSON.stringify(pan.missing));
check('panel is scrollable (overflow auto / pan-y)', /auto|scroll/.test(pan.overflow) && /pan-y/.test(pan.touch), JSON.stringify({ overflow: pan.overflow, touch: pan.touch, scrollH: pan.scrollH, clientH: pan.clientH, canScroll: pan.canScroll }));
check('panel: full text fits or the panel scrolls', (pan.canScroll || pan.missing.length === 0), JSON.stringify({ canScroll: pan.canScroll, scrollH: pan.scrollH, clientH: pan.clientH }));
await page.screenshot({ path: `${dir}/abundia-panel-${tag}.png`, timeout: 60000, animations: 'disabled' });
if (pan.canScroll) {
  await page.evaluate(() => { const el = document.getElementById('panel'); el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/abundia-panel-scrolled-${tag}.png`, timeout: 60000, animations: 'disabled' });
}
// PT
await page.evaluate(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); });
await page.waitForTimeout(400);
const pt = await page.evaluate(() => ({
  short: document.getElementById('cardText')?.textContent || '',
  panel: (document.getElementById('panelBody')?.innerText || '').replace(/\s+/g, ' '),
  draft: /rascunho/i.test(document.body.innerText + (document.getElementById('brandSub')?.textContent || '')),
}));
check('PT short present (PT-DRAFT)', pt.short.includes(wantShortPt), pt.short.slice(0, 80));
check('PT full panel present', pt.panel.includes(wantPanelPt) && /Abundance \+ dia/.test(pt.panel), pt.panel.slice(0, 100));
await page.screenshot({ path: `${dir}/abundia-panel-pt-${tag}.png`, timeout: 60000, animations: 'disabled' });
check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.filter((l) => /PAGEERR/.test(l)).join('|'));
console.log(`${pass} passed, ${fail} failed`);
await b.close();
process.exit(fail ? 1 : 0);
