// v0.6.4: in-plaza 365 pages + speech toggle + journey still reaches the info point
import { launch, bootShowroom, teleport } from './pw.mjs';
const QS = process.env.QS || 'lang=en&quality=fast&nocards';
const VP = process.env.PHONE
  ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
  : { viewport: { width: 1280, height: 720 } };
const b = await launch(); const ctx = await b.newContext(VP); const page = await ctx.newPage();
const ok = [], bad = [];
const check = (name, cond, extra = '') => { (cond ? ok : bad).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const ev = (f, a) => page.evaluate(f, a);
const until = async (f, ms = 60000, a) => { try { await page.waitForFunction(f, a, { timeout: ms }); return true; } catch (e) { return false; } };
const skipTo = async (f, n = 16) => { for (let k = 0; k < n; k++) { if (await ev(f)) return true; await ev(() => __showroom.skipMotion()); await page.waitForTimeout(500); } return ev(f); };
const logs = await bootShowroom(page, QS);
check('voice defaults to off', await ev(() => __showroom.speakState().muted === true), JSON.stringify(await ev(() => __showroom.speakState())));


await ev(() => { __showroom.openPanel('days_week'); });
await page.waitForTimeout(400);
check('deep panel has in-plaza button', await ev(() => !!document.querySelector('#panelBody .daysSiteBtn[data-days-site="days_week"]')));
check('button is not an external link', await ev(() => !document.querySelector('#panelBody .daysSiteBtn[href]')));
await page.click('#panelBody .daysSiteBtn');
check('site opens', await until(() => __showroom.daysSite.isOpen(), 15000));
await page.waitForTimeout(700);
check('site stays open after the opening click', await ev(() => __showroom.daysSite.isOpen()));
check('opens on News tab', await ev(() => __showroom.daysSite.state().tab === 'news'), await ev(() => JSON.stringify(__showroom.daysSite.state())));
check('news photos present', await ev(() => document.querySelectorAll('#daysSite .dsNewsCard img').length >= 3));
await page.click('.dsTabs [data-tab="ladder"]');
check('tab Ladder', await ev(() => __showroom.daysSite.state().tab === 'ladder' && document.querySelectorAll('.dsLadder li').length === 6));
await page.click('.dsTabs [data-tab="stations"]');
check('tab Farm stations', await ev(() => __showroom.daysSite.state().tab === 'stations' && document.querySelectorAll('.dsTile').length >= 8));
await page.click('.dsTabs [data-tab="products"]');
check('tab Products lists items', await ev(() => document.querySelectorAll('.dsItems li').length > 20));
await page.click('.dsTabs [data-tab="plan"]');
check('tab Plan lists needs', await ev(() => document.querySelectorAll('.dsNeed').length >= 10));
await page.click('.dsTabs [data-tab="journal"]');
check('tab Journal', await ev(() => /journal for our shared journey/i.test(document.querySelector('#daysSite .dsBody').textContent)));
await page.click('.dsTabs [data-tab="home"]');
check('tab Overview hero image', await ev(() => !!document.querySelector('.dsHero img')));
check('footer original-site link', await ev(() => { const a = document.querySelector('#daysSite .dsOrig'); return a && a.target === '_blank' && /365-days/.test(a.href); }));
await page.keyboard.press('Escape');
check('Esc closes site, panel returns', await until(() => !__showroom.daysSite.isOpen() && __showroom.S.ui === 'panel', 10000));
await ev(() => __showroom.closePanel());

// map a few ids
const map = await ev(() => {
  const ids = ['days_hero','days_ladder','days_discovery','days_journal','days_pillar_Coffee','days_item_0','days_need_0','days_plan','days_overview'];
  return Object.fromEntries(ids.map((id) => [id, __showroom.daysSiteTab(id).tab]));
});
check('tab map', map.days_hero === 'home' && map.days_ladder === 'ladder' && map.days_discovery === 'news' && map.days_journal === 'journal' && map.days_pillar_Coffee === 'stations' && map.days_item_0 === 'products' && map.days_plan === 'plan' && map.days_need_0 === 'plan' && map.days_overview === 'products', JSON.stringify(map));

// speech toggle on cards
await ev(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {} });
await teleport(page, 'days', 400);
await ev(() => { if (!__showroom.cardsState().open) __showroom.openCards(0); });
check('cards open', await until(() => __showroom.cardsState().open && !__showroom.cardsState().busy, 20000));
check('speaker toggle on cards', await ev(() => !!document.querySelector('#daysCards .dcSpeak')));
check('cards invite Read aloud when muted', await ev(() => /Read aloud|Ler em voz alta/.test(document.querySelector('#daysCards .dcSpeak').textContent)));
check('settings has the same voice toggle', await ev(() => { const b = document.getElementById('setSpeak'); return !!(b && /Read aloud|Ler em voz alta/.test(b.textContent)); }));

const man = await ev(async () => { const r = await fetch('assets/voice/manifest.json?v=0.6.4.1'); const j = await r.json(); return { ok: r.ok, n: j.lines.length, id: j.lines[0].id, tom: j.lines[0].tom.pt }; });
check('voice manifest 75 lines', man.ok && man.n === 75 && man.id === 'd365-card-01-hero' && /voice\/tom\/pt\//.test(man.tom), JSON.stringify(man));
const mp3 = await ev(async () => { const r = await fetch('assets/voice/pt/d365-card-01-hero.mp3?v=0.6.4.1'); return { ok: r.ok, len: +(r.headers.get('content-length') || 0) }; });
check('interim PT mp3 served', mp3.ok && mp3.len > 1000, JSON.stringify(mp3));
const dirty = await ev(async () => {
  const r = await fetch('assets/voice/manifest.json?v=0.6.4.1');
  const j = await r.json();
  const re = /[\$\{\}<>]|`|\.c\b|\bpx\b|(?:class|style)\s*=|https?:\/\/|\$\{|[A-Z]\.[A-Za-z]/;
  return j.lines.filter((L) => re.test(L.en) || re.test(L.pt)).map((L) => L.id);
});
check('manifest spoken text is clean', dirty.length === 0, JSON.stringify(dirty));

await ev(() => { __showroom.setMuted(false); __showroom.armSpeak(); });
const muted0 = await ev(() => __showroom.speakState().muted);
await page.click('#daysCards .dcSpeak');
await page.waitForTimeout(200);
const muted1 = await ev(() => __showroom.speakState().muted);
check('speaker toggles mute', muted0 !== muted1, `was ${muted0} now ${muted1}`);
await ev(() => { if (__showroom.speakState().muted) __showroom.setMuted(false); __showroom.armSpeak(); });
await ev(() => __showroom.cards.speakCard());
await page.waitForTimeout(1200);
const sp = await ev(() => __showroom.speakState());
check('card narration prefers a file', sp.source === 'file' || sp.speaking, JSON.stringify(sp));
await ev(() => __showroom.closeCards());
await until(() => __showroom.S.ui === 'free', 10000);

// journey still reaches the info point via one carpet (guide, not a two-stage fly)
await ev(() => { const H = __showroom.heroPose(); Object.assign(__showroom.walk, { x: H.x, z: H.z, yaw: H.yaw, yawT: H.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0 }); __showroom.camera.position.set(H.x, 1.75, H.z); });
await ev(() => __showroom.startJourney());
const mode = await ev(() => __showroom.S.ui);
check('start journey is a guide carpet', mode === 'guide' || mode === 'flying', 'ui=' + mode);
check('journey → info point', await skipTo(() => __showroom.S.ui === 'zoom' && __showroom.S.item === 'info', 20));

console.log('errors:', logs.length ? logs.join(' | ') : 'none');
console.log(`RESULT ${ok.length} pass, ${bad.length} fail`, bad.join('; '));
await b.close();
