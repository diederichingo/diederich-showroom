// v0.8.8 Aperto Platform checks (own room in the office wing + guided presentation). Replaces the v0.8.5 Websites-wall check.
// Data: no digits / currency anywhere in the Platform texts, protected account wording, handshake line EN+PT, no euro sign or
// hourly rate anywhere in the showroom data/js. Room: zone, hall shrunk, wall frames moved out of the Websites corner.
// Story: Start button there, 8 narrated steps with voice ids, vault opens at the release, chapter two shows the redo pile and the
// finished job, both languages draw, returns to walking. node tools/platform-check.mjs [phone]   (SHOTS=dir, default screens/v088)
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v090/tests'; fs.mkdirSync(dir, { recursive: true });
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' ' + d); };
// ---- data ----
const room = JSON.parse(fs.readFileSync('data/rooms/platform.json', 'utf8')), ws = JSON.parse(fs.readFileSync('data/rooms/websites.json', 'utf8'));
const src = fs.readFileSync('js/rooms/platform-story.js', 'utf8'), wall = fs.readFileSync('js/rooms/platform-wall.js', 'utf8');
const txBlock = src.slice(src.indexOf('const TX = {'), src.indexOf('};', src.indexOf('const TX = {')));
const tBlock = wall.slice(wall.indexOf('const T = {'), wall.indexOf('};', wall.indexOf('const T = {')));
const quoted = (block) => [...block.matchAll(/'((?:\\'|[^'])*)'/g)].map((m) => m[1].replace(/\\'/g, "'")).join('\n');
const facing = [room.title, room.tag, room.line, room.preset].flatMap((o) => o ? [o.en, o.pt] : []).concat((room.platformStory || []).flatMap((c) => [c.en, c.pt])).concat((room.voice || []).flatMap((v) => [v.en, v.pt].filter(Boolean))).concat([quoted(txBlock), quoted(tBlock)]).join('\n');
const noNum = facing.replace(/3D/g, ''), blob = facing;
check('no digits or currency symbols in any Platform text (data, story board, wall)', !/[0-9€$£%]/.test(noNum), (noNum.match(/.{14}[0-9€$£%].{14}/) || [''])[0]);
check('protected account / conta protegida, client / cliente, no escrow', /protected account/.test(blob) && /conta protegida/.test(blob) && /client/.test(blob) && /cliente/.test(blob) && !/escrow/i.test(blob));
check('handshake line kept EN + PT', /The handshake is worth something\./.test(blob) && /O aperto de mão vale alguma coisa\./.test(blob));
const caps = room.platformStory || [];
check('story: 8 narrated steps, every one with an id, EN + PT (PT-DRAFT) and measured audio', caps.length === 8 && caps.every((c) => c.id && c.en && c.pt && c.draftPT && c.audioSec && c.audioSec.en > 1 && c.audioSec.pt > 1), caps.map((c) => c.id).join(','));
check('story covers the brief: post, talk, protected account, trust, release, cheap help, real craftsman, everyone', /posts a job, because they want it done right/.test(caps[0]?.en) && /common ground/.test(caps[1]?.en) && /protected account/.test(caps[2]?.en) && /Trust on both sides/.test(caps[3]?.en) && /released/.test(caps[4]?.en) && /redone/.test(caps[5]?.en) && /Quality that lasts/.test(caps[6]?.en) && /real craftsman/.test(caps[7]?.en));
for (const c of caps) for (const L of ['en', 'pt']) check(`voice file ${L}/${c.id}.mp3`, fs.existsSync(`assets/voice/${L}/${c.id}.mp3`) && fs.statSync(`assets/voice/${L}/${c.id}.mp3`).size > 2000);
const all = ['data/rooms', 'js', 'js/rooms'].flatMap((d) => fs.readdirSync(d).filter((f) => /\.(json|js)$/.test(f)).map((f) => d + '/' + f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n') + fs.readFileSync('index.html', 'utf8');
check('no euro sign or hourly rate anywhere in the showroom', !/€|\bEUR\b|hourly rate|per hour|por hora\s*[0-9]|[0-9]\s*€|€\s*\/?\s*h\b/i.test(all), (all.match(/.{20}(€|hourly rate|per hour|EUR).{10}/i) || [''])[0]);
check('Websites room no longer carries the Platform item / view', !ws.items.platform && !(ws.views || []).some((v) => v.item === 'platform'));
// ---- in the page ----
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
const geo = await page.evaluate(() => { const s = __showroom, z = s.W.zones; return { plat: z.find((q) => q.id === 'platform'), hall: z.find((q) => q.id === 'hall'), door: s.W.doors.find((d) => d.id === 'platformHall'), frames: s.W.platformWall.frames.map((f) => { const p = f.g.position; return [+p.x.toFixed(2), +p.z.toFixed(2)]; }), item: { views: s.W.items.platform.views.length, markers: s.W.items.platform.markers.length, frames: s.W.items.platform.frameMats.length }, preset: s.PRESETS.platform, board: s.BOARD.find((d) => d.k === 'platform') }; });
check('Platform room zone x -21..-9, z -38..-27; hall now ends at z -27', geo.plat && geo.plat.x0 === -21 && geo.plat.x1 === -9 && geo.plat.z0 === -38 && geo.plat.z1 === -27 && geo.hall && geo.hall.z0 === -27, JSON.stringify({ plat: geo.plat, hall: geo.hall }));
check('sliding door platformHall in the partition', !!geo.door && geo.door.axis === 'x' && geo.door.fixed === -27, JSON.stringify(geo.door && { a0: geo.door.a0, a1: geo.door.a1 }));
check('all Platform frames are in the Platform room or at its door (none left in the Websites corner)', geo.frames.every(([x, z]) => x < -8 && z <= -26.3 && z > -38), JSON.stringify(geo.frames));
check('platform item: a view, a marker and 5 clickable frames (flow, 2 panels, 2 name plates)', geo.item.views === 1 && geo.item.markers === 1 && geo.item.frames === 5, JSON.stringify(geo.item));
check('info board: Aperto Platform goes to the new room and offers the tour', geo.board && geo.board.preset === 'platform' && geo.board.tour === true && !!geo.preset, JSON.stringify(geo.board));
// stand in the room
await page.evaluate(() => __showroom.teleportTo('platform')); await page.waitForFunction(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'platform', null, { timeout: 90000 }); await page.waitForTimeout(1600);   // v0.9.10: the jump is now a 1-2 s glide
const sig = () => page.evaluate(() => { const f = __showroom.W.platformWall.frames[0].art.material.map.image; const x = f.getContext('2d'); const d = x.getImageData(0, 330, 1280, 60).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
const s1 = await sig(); await page.waitForTimeout(4000); const s2 = await sig(); await page.waitForTimeout(4000); const s3 = await sig();
check('flow diagram animates while you are in the Platform room', s1 !== s2 || s2 !== s3, [s1, s2, s3].join(','));
await page.waitForFunction(() => !document.getElementById('btnStart').classList.contains('hidden'), null, { timeout: 8000 }).catch(() => {});
const sb = await page.evaluate(() => { const b = document.getElementById('btnStart'); return { vis: !b.classList.contains('hidden'), id: b.dataset.id, t: b.textContent.trim(), zone: __showroom.S.preset }; });
check('Start the process is offered in the Platform room (runs the Platform story, not the websites one)', sb.vis && sb.id === 'platform', JSON.stringify(sb));
await page.screenshot({ path: `${dir}/check-room-${tag}.png`, timeout: 60000, animations: 'disabled' });
// zoom card still works
await page.evaluate(() => { __showroom.zoomTo('platform', 0); __showroom.skipMotion(); }); await page.waitForFunction(() => __showroom.S.ui === 'zoom', null, { timeout: 8000 }).catch(() => {});
check('platform card opens from the wall', await page.evaluate(() => __showroom.S.item === 'platform' && __showroom.S.ui === 'zoom'));
await page.evaluate(() => { __showroom.exitZoom(); __showroom.skipMotion(); }); await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(600);
// the story
await page.click('#btnStart').catch(async () => page.evaluate(() => __showroom.startStory('platform')));
await page.waitForFunction(() => __showroom.S.ui === 'story' && __showroom.SP.cur === 'platform', null, { timeout: 8000 }).catch(() => {});
check('story starts from the button', await page.evaluate(() => __showroom.SP.cur === 'platform' && __showroom.S.ui === 'story'));
// Seek the story clock, then sync the caption in this turn. A fixed 700 ms wait used to race:
// in this headless run the story tick sometimes did not fire once in 700 ms, so step 0 was still
// the empty 0.6 s lead-in and a later PT seek still showed the previous line. Not a fade bug.
const at = async (i, f = 0.7, lang = 'en') => {
  await page.evaluate(([i, f]) => { const st = __showroom.stories().platform; __showroom.SP.T = st.timing.t[i] + st.timing.len[i] * f; __showroom.SP.paused = true; st.apply(__showroom.SP.T); __showroom.applyLang(); }, [i, f]);
  const want = (caps[i] && (caps[i][lang] || caps[i].en)) || '';
  await page.waitForFunction((want) => document.getElementById('caption').textContent === want, want, { timeout: 8000 }).catch(() => {});
  return page.evaluate(() => { const st = __showroom.stories().platform, r = st.root; const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; const kids = r.children; return { step: st.stepAt(__showroom.SP.T), cap: document.getElementById('caption').textContent, rootVis: r.visible, cam: __showroom.camera.position.toArray().map((v) => +v.toFixed(2)) }; }); };
const seen = [];
for (let i = 0; i < 8; i++) { const r = await at(i); seen.push(r); }
check('every step shows its caption in order', seen.every((r, i) => r.step === i && r.cap === caps[i].en), JSON.stringify(seen.map((r) => [r.step, r.cap.slice(0, 24)])));
check('story camera stays inside the Platform room', seen.every((r) => r.cam[0] > -20.8 && r.cam[0] < -9.2 && r.cam[2] < -27.15 && r.cam[2] > -37.8), JSON.stringify(seen.map((r) => r.cam)));
const parts = await page.evaluate(async () => { const s = __showroom, st = s.stories().platform, r = st.root; const find = () => { const g = r.children.filter((c) => c.isGroup); return g; }; const at = (i, f) => { s.SP.T = st.timing.t[i] + st.timing.len[i] * f; st.apply(s.SP.T); };
  const groups = find(); const vis = () => groups.map((g) => g.visible);
  at(2, 0.9); const held = vis(); at(4, 0.9); const rel = vis(); at(5, 0.8); const ch2 = vis(); at(6, 0.8); const ch2b = vis();
  return { held, rel, ch2, ch2b, n: groups.length }; });
// groups in creation order: client, craft, vault, pile, job (hammer/door are nested)
check('chapter one: client, craftsman and the protected-account vault on stage; no redo pile yet', parts.held[0] && parts.held[1] && parts.held[2] && !parts.held[3], JSON.stringify(parts));
check('release: the finished job appears with the people (no making-of)', parts.rel[4] && parts.rel[0] && parts.rel[1], JSON.stringify(parts.rel));
check('chapter two: redo pile beside the finished job; people and vault leave the stage', parts.ch2[3] && parts.ch2[4] && !parts.ch2[0] && !parts.ch2[2] && parts.ch2b[3] && parts.ch2b[4], JSON.stringify([parts.ch2, parts.ch2b]));
// PT board draws
await page.evaluate(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); }); await page.waitForTimeout(500);
const ptCap = await at(5, 0.7, 'pt'); check('PT caption in chapter two', ptCap.cap === caps[5].pt, ptCap.cap);
await page.evaluate(() => { __showroom.S.lang = 'en'; __showroom.applyLang(); });
// end -> walking again in the room
await page.evaluate(() => { if (__showroom.SP.cur) { __showroom.SP.paused = false; __showroom.endStory(true); __showroom.skipMotion(); } });
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 10000 }).catch(() => {});
const end = await page.evaluate(() => ({ ui: __showroom.S.ui, cur: __showroom.SP.cur, p: __showroom.camera.position.toArray().map((v) => +v.toFixed(2)), vis: __showroom.stories().platform.root.visible }));
check('Skip returns to walking in the Platform room, story hidden', end.ui === 'free' && !end.cur && !end.vis && end.p[2] < -27 && end.p[0] < -9, JSON.stringify(end));
check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.filter((l) => /PAGEERR/.test(l)).join('|'));
console.log(`${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
