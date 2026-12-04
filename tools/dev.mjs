// usage: node tools/dev.mjs <phone|desktop> name:js ... ; each step: "name=expr" runs expr in page (awaited), waits for settle, shoots screens/dev/<vp>_<name>.png
import { launch } from './pw.mjs';
const vpn = process.argv[2]; const touch = vpn === 'phone';
const vp = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const outd = process.env.OUT || '/workspace/diederich-showroom/screens/dev/';
const browser = await launch();
const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
const page = await ctx.newPage(); const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); }); page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
await page.goto('http://127.0.0.1:8765/index.html?help=1' + (process.env.LANDING ? '' : '&lang=' + (process.env.LANG_ || 'pt')) + (touch ? '&touch=1' : '') + (process.env.Q || ''), { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__showroom, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500);
for (const st of process.argv.slice(3)) {
  const i = st.indexOf('='); const name = st.slice(0, i), expr = st.slice(i + 1);
  if (expr) await page.evaluate(expr).catch(e => logs.push('EVAL ' + e.message));
  await page.waitForTimeout(300);
  await page.waitForFunction(() => ['free', 'zoom', 'panel', 'story', 'landing'].includes(__showroom.S.ui), null, { timeout: 90000 }).catch(() => logs.push('timeout ' + name));
  await page.waitForTimeout(name.startsWith('z') ? 1200 : 500);
  if (!name.startsWith('_')) await page.screenshot({ path: `${outd}${vpn}_${name}.png`, timeout: 180000 });
}
console.log(logs.length ? logs.slice(0, 12).join('\n') : 'no console errors');
await browser.close();
