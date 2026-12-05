import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/');
export const { chromium } = require('playwright-core');
export const exe = ['/opt/google/chrome/chrome','/opt/google/chrome-157/chrome','/usr/bin/google-chrome'].find(p=>fs.existsSync(p));
export const launch = (opts = {}) => chromium.launch({ executablePath: exe, ...opts, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist', ...(opts.args || [])] });

export async function bootShowroom(page, qs = 'lang=en') {
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) { const t = m.text(); if (/favicon\.ico/i.test(t) || /status of 404/i.test(t)) return; logs.push(m.type() + ': ' + t); } });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  await page.goto((process.env.BASE || 'http://127.0.0.1:8765/') + 'index.html?' + qs + '&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
  await page.evaluate(() => document.getElementById('help')?.classList.add('hidden'));
  return logs;
}
export async function teleport(page, room, ms = 1800) {
  await page.evaluate((r) => __showroom.teleportTo(r), room);
  await page.waitForFunction((r) => __showroom.S.preset === r && __showroom.S.ui === 'free', room, { timeout: 120000 });
  await page.waitForTimeout(ms);
}
