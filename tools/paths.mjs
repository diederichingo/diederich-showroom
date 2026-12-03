import { createRequire } from 'module';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core'); import fs from 'fs';
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const logs = []; p.on('pageerror', e => logs.push(e.message));
await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForFunction(() => window.__showroom, null, { timeout: 30000 });
const r = await p.evaluate(() => { const s = __showroom, o = {}; const from = [0, 13.5];
  for (const k in s.PRESETS) { const P = s.PRESETS[k]; if (!P) continue; const t0 = performance.now(); const path = s.findPath(from[0], from[1], P.x, P.z); let len = 0; if (path) for (let i = 1; i < path.length; i++) len += path[i].distanceTo(path[i - 1]); const d = Math.hypot(P.x - from[0], P.z - from[1]); const c = s.collide(P.x, P.z); o[k] = path ? `len ${len.toFixed(1)} direct ${d.toFixed(1)} pts ${path.length} inside:${Math.hypot(c[0]-P.x,c[1]-P.z)<0.01}` : 'NO PATH'; }
  // each room -> each next room
  const ks = Object.keys(s.PRESETS).filter(k => s.PRESETS[k]); for (let i = 0; i < ks.length - 1; i++) { const a = s.PRESETS[ks[i]], c = s.PRESETS[ks[i + 1]]; const path = s.findPath(a.x, a.z, c.x, c.z); let len = 0; if (path) for (let j = 1; j < path.length; j++) len += path[j].distanceTo(path[j - 1]); o[ks[i] + '>' + ks[i + 1]] = path ? len.toFixed(1) + ' / direct ' + Math.hypot(a.x - c.x, a.z - c.z).toFixed(1) : 'NO PATH'; }
  return o; });
console.log(r, logs); await b.close();
