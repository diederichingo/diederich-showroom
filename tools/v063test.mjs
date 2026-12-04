// v0.6.3 functional test: existing smoke (365 panel, roundhouse, basket) + guided journey + proximity prompt + 365 swipe cards
import { launch, bootShowroom, teleport } from './pw.mjs';
const QS = process.env.QS || 'lang=en&quality=fast';
const VP = process.env.PHONE ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } };
const b = await launch(); const ctx = await b.newContext(VP); const page = await ctx.newPage();
const ok = []; const bad = []; const check = (name, cond, extra = '') => { (cond ? ok : bad).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const ev = (f, a) => page.evaluate(f, a);
const until = async (f, ms = 60000, a) => { try { await page.waitForFunction(f, a, { timeout: ms }); return true; } catch (e) { return false; } };
const skipTo = async (f, n = 12) => { for (let k = 0; k < n; k++) { if (await ev(f)) return true; await ev(() => __showroom.skipMotion()); await page.waitForTimeout(600); } return ev(f); };
const logs = await bootShowroom(page, QS);
// --- existing features
await ev(() => __showroom.openPanel('days')); await page.waitForTimeout(400);
check('365 panel', await ev(() => document.getElementById('panelBody').textContent.length > 200)); await ev(() => __showroom.closePanel());
await teleport(page, 'design', 600);
await ev(() => __showroom.zoomTo('roundhouse')); await until(() => __showroom.S.ui === 'zoom');
await ev(() => __showroom.openRoundhouse());
check('roundhouse viewer', await until(() => { const f = document.getElementById('rhFrame'); return f && f.contentWindow && f.contentWindow.__rhEmbed; }, 90000));
await ev(() => __showroom.closeRoundhouse()); await ev(() => __showroom.exitZoom()); await until(() => __showroom.S.ui === 'free');
await teleport(page, 'nursery', 600);
await ev(() => { __showroom.clearBasket(); __showroom.addToBasket('plant_lavender'); __showroom.addToBasket('plant_olive'); });
await ev(() => __showroom.openBasket()); await page.waitForTimeout(300);
check('basket', await ev(() => __showroom.bCount() === 2), 'n=' + await ev(() => __showroom.bCount())); await ev(() => __showroom.closePanel());
// --- story still runs
await teleport(page, 'workshop', 600); await ev(() => __showroom.startStory('workshop')); check('story starts', await until(() => __showroom.S.ui === 'story', 10000)); await ev(() => __showroom.endStory(true)); await until(() => __showroom.S.ui === 'free', 60000);
// --- journey
await teleport(page, 'reception', 400);
await ev(() => __showroom.startJourney());
check('journey → info point', await skipTo(() => __showroom.S.ui === 'zoom' && __showroom.S.item === 'info'));
check('info prompt card', await ev(() => !document.getElementById('card').classList.contains('hidden') && document.getElementById('cardText').textContent.includes('go there')), await ev(() => document.getElementById('cardText').textContent));
await ev(() => { __showroom.selectRoom('planning'); document.getElementById('card').classList.remove('hidden'); });
check('go / walk buttons', await ev(() => document.getElementById('cardOpen').textContent === 'Go there now' && document.getElementById('cardGuide').textContent === 'Walk there'));
await page.click('#cardGuide'); check('walk there glides', await until(() => __showroom.S.ui === 'guide', 10000));
await page.waitForTimeout(800); await ev(() => __showroom.setJoy(0, -0.8)); await until(() => __showroom.S.ui === 'free', 15000); await ev(() => __showroom.clearJoy());
check('joystick pauses journey', await ev(() => __showroom.S.ui === 'free' && __showroom.J.on && __showroom.J.paused), JSON.stringify(await ev(() => ({ ui: __showroom.S.ui, J: __showroom.J }))));
await page.waitForTimeout(600);
check('journey bar shown', await ev(() => !document.getElementById('jbar').classList.contains('hidden')), await ev(() => document.getElementById('jbar').textContent));
await teleport(page, 'planning', 600); await page.waitForTimeout(1500);
const nx = await ev(() => document.getElementById('jNext').textContent); check('next room label', /Websites/.test(nx), nx);
await page.click('#jNext'); check('next room glides', await until(() => __showroom.S.ui === 'guide', 10000));
check('arrives next room', await skipTo(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'websites'));
await page.waitForTimeout(500);
await page.click('#jInfo'); check('back to info glides', await until(() => __showroom.S.ui === 'guide', 10000));
check('back at info point', await skipTo(() => __showroom.S.ui === 'zoom' && __showroom.S.item === 'info', 20));
await ev(() => { __showroom.selectRoom('rental'); document.getElementById('card').classList.remove('hidden'); });
await page.click('#cardOpen'); check('go there now teleports', await until(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'rental', 15000));
await page.waitForTimeout(500); await page.click('#jEnd'); await page.waitForTimeout(400);
check('end journey hides bar', await ev(() => !__showroom.J.on && document.getElementById('jbar').classList.contains('hidden')));
// --- proximity prompt
await teleport(page, 'reception', 300);
await ev(() => { const s = __showroom, P = s.infoStand(); Object.assign(s.walk, { x: P.cx + 0.2, z: P.cz + 4.5, yaw: 0, yawT: 0, pitch: 0, pitchT: 0, vx: 0, vz: 0 }); });
await page.waitForTimeout(500); await ev(() => __showroom.setJoy(0, -0.9));
const near = await until(() => __showroom.S.item === 'info', 30000); await ev(() => __showroom.clearJoy());
check('walking up to the model pops the prompt', near);
await until(() => __showroom.S.ui === 'zoom', 10000); await ev(() => __showroom.exitZoom()); await until(() => __showroom.S.ui === 'free', 20000);
// --- 365 cards
await ev(() => sessionStorage.removeItem('ds-cards365'));
await teleport(page, 'days', 200);
check('cards open on entering 365 room', await until(() => __showroom.cardsState().open, 20000));
await until(() => !__showroom.cardsState().busy, 20000);
check('plates left the wall', await ev(() => __showroom.W.days.list.filter((e) => e.id === 'days_week').every((e) => !e.g.visible)));
const n0 = await ev(() => __showroom.cardsState().n); check('cards count', n0 >= 15, 'n=' + n0);
await ev(() => __showroom.cardsState()); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
check('arrow key next', await ev(() => __showroom.cardsState().cur === 1));
await page.click('#daysCards .dcNext'); await page.waitForTimeout(500); check('on-screen arrow', await ev(() => __showroom.cardsState().cur === 2));
const W0 = VP.viewport.width, H0 = VP.viewport.height;
if (VP.hasTouch) {
  const cdp = await ctx.newCDPSession(page); const y = Math.round(H0 * 0.5);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: W0 * 0.75, y }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: W0 * 0.75 - i * 30, y }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
} else {
  await page.mouse.move(W0 * 0.6, H0 * 0.5); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(W0 * 0.6 - i * 30, H0 * 0.5); await page.waitForTimeout(16); } await page.mouse.up();
}
await page.waitForTimeout(600); check('swipe / drag next', await ev(() => __showroom.cardsState().cur === 3), 'cur=' + await ev(() => __showroom.cardsState().cur));
await page.click('#daysCards .dcCard.on'); await page.waitForTimeout(700);
check('tap card → deep panel', await ev(() => __showroom.S.ui === 'panel' && document.getElementById('panelBody').textContent.length > 100), await ev(() => __showroom.S.ui));
await page.keyboard.press('Escape'); await page.waitForTimeout(400); check('panel closes back to cards', await ev(() => __showroom.S.ui === 'cards'));
await page.keyboard.press('Escape'); await page.waitForTimeout(1600);
check('cards fly back + plates return', await ev(() => __showroom.S.ui === 'free' && !__showroom.cardsState().open && __showroom.W.days.list.every((e) => e.g.visible)));
check('cards button in 365 room', await until(() => !document.getElementById('btnCards').classList.contains('hidden'), 5000));
await page.click('#btnCards'); check('cards reopen from button', await until(() => __showroom.cardsState().open, 5000));
await until(() => !__showroom.cardsState().busy, 20000); await ev(() => __showroom.closeCards()); await until(() => __showroom.S.ui === 'free', 10000);
check('days story still starts', await ev(() => { __showroom.startStory('days'); return __showroom.S.ui === 'story'; })); await ev(() => __showroom.endStory(true));
console.log('errors:', logs.length ? logs.join(' | ') : 'none');
console.log(`RESULT ${ok.length} pass, ${bad.length} fail`, bad.join('; '));
await b.close();
