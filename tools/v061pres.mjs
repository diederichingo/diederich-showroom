// v0.6.1: Settings > Quality cycles Smooth -> Presentation -> Fast -> Smooth; Presentation forces the high level.
import { launch, bootShowroom } from './pw.mjs';
const b = await launch(); const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, hasTouch: true, isMobile: true }); const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&tier=mid');
await page.waitForFunction(() => __showroom.comp(), null, { timeout: 60000 });
const st = () => page.evaluate(() => { const t = __showroom.tier(), c = __showroom.comp(); return { q: t.quality, level: t.level, pr: t.pr, bloom: t.bloom, samples: c && c.renderTarget1.samples, label: document.getElementById('setQuality').textContent, lod: __showroom.lodInfo() && __showroom.lodInfo().items.length }; });
const out = { start: await st() };
await page.click('#btnQuality'); await page.waitForTimeout(300);
await page.click('#setQuality'); await page.waitForFunction(() => __showroom.comp() && __showroom.comp().renderTarget1.samples === 4, null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(1500); out.presentation = await st();
await page.screenshot({ path: '/workspace/diederich-showroom/screens/v061/phone_settings_presentation.png' });
await page.click('#setQuality'); await page.waitForTimeout(1500); out.fast = await st();
await page.click('#setQuality'); await page.waitForTimeout(2500); out.smooth = await st();
out.stored = await page.evaluate(() => localStorage.getItem('ds-quality'));
out.logs = logs; console.log(JSON.stringify(out, null, 1)); await b.close();
