// v0.6.4 — in-plaza 365 Days pages. Content is taken from the live Echo of Coherence
// 365 site (text, figures, lists, photographs) and redesigned in a warm, earthy plaza style.
// EN = source facts from the site / public snapshot. PT chrome is PT-DRAFT (native check). No prices.
import { SNAPSHOT, UI as DU, daysCard, parseDaysId, dayPillText, stLabel, catLabel, journeyByCategory, itemsIn, itemsByStatus, PILLAR_ORDER, STATUS_COL, LIVE_URL, NEEDS_URL } from './days-data.js?v=0.6.4.2';

const L = (en, pt) => ({ en, pt });
const A = (name) => 'assets/365/' + name;
const GROUPS = ['Seeds & Plants', 'Animals & Feed', 'Tools & Machinery', 'Materials & Spare Parts', 'Water & Energy', 'Skills & Knowledge'];
const GROUP_MAP = { 'Seeds and plants': 'Seeds & Plants', 'Animal systems': 'Animals & Feed', Machinery: 'Tools & Machinery', 'Land tools': 'Tools & Machinery', Haymaking: 'Tools & Machinery', 'Feed processing': 'Tools & Machinery', 'Water system': 'Water & Energy', Knowledge: 'Skills & Knowledge' };
const FREEDOM_SCORE = { 'Naturally available': 100, 'Growing naturally · brought closer': 80, Established: 60, Transforming: 30, Creating: 30, 'Local community': 30, 'Still dependent': 0 };
const TABS = [
  { id: 'home', lab: L('Overview', 'Visão geral') },
  { id: 'news', lab: L('News', 'Notícias') },
  { id: 'ladder', lab: L('Ladder', 'Escada') },
  { id: 'stations', lab: L('Farm stations', 'Estações da quinta') },
  { id: 'products', lab: L('Products', 'Produtos') },
  { id: 'plan', lab: L('Plan', 'Plano') },
  { id: 'journal', lab: L('Journal', 'Diário') },
];
const COPY = {
  close: L('Close', 'Fechar'),
  back: L('Back', 'Voltar'),
  original: L('Original 365 Days website', 'Sítio original 365 Days'),
  follow: L('Follow the Living Journey', 'Siga a jornada viva'),
  followP: L('Choose a layer to explore. The main page remains calm while every part of the journey can continue growing underneath it.', 'Escolha uma camada para explorar. A página principal permanece calma enquanto cada parte da jornada pode continuar a crescer por baixo.'),
  gateWeekS: L('Latest days', 'Últimos dias'), gateWeekT: L('This Week', 'Esta semana'), gateWeekD: L('Only the newest updates and discoveries', 'Apenas as actualizações e descobertas mais recentes'),
  gateStS: L('Whole transformation', 'Toda a transformação'), gateStT: L('Explore All Journeys', 'Explorar todas as jornadas'), gateStD: L('The full category map and long-term paths', 'O mapa completo das categorias e os caminhos a longo prazo'),
  gatePlanS: L('Participation', 'Participação'), gatePlanT: L('Resources & Exchange', 'Recursos e troca'), gatePlanD: L('Resources for the land and the community board', 'Recursos para a terra e o quadro da comunidade'),
  gateJournS: L('Living record', 'Registo vivo'), gateJournT: L('Journal', 'Diário'), gateJournD: L('Developments, learning and shared news', 'Acontecimentos, aprendizagens e notícias partilhadas'),
  gateProdS: L('Measured change', 'Mudança medida'), gateProdT: L('Transformation', 'Transformação'), gateProdD: L('Progress, dependencies and established systems', 'Progresso, dependências e sistemas estabelecidos'),
  weekH: L('This Week in the Journey', 'Esta semana na jornada'),
  discH: L('Current Discovery', 'Descoberta actual'),
  homeH: L('State of the Homestead', 'Estado da quinta'),
  seasH: L('Seasons', 'Estações'),
  explore: L('Explore the Journeys', 'Explorar as jornadas'),
  itemsTracked: L('items tracked', 'itens acompanhados'),
  viewAll: L('View all', 'Ver todos'),
  viewItems: L('View items', 'Ver itens'),
  stillDep: L('Still dependent', 'Ainda dependentes'),
  inTrans: L('In transition', 'Em transição'),
  established: L('Established', 'Estabelecidos'),
  fromDep: L('From dependence to possibility', 'Da dependência à possibilidade'),
  planHero: L('Resources for the land—and what a community can share', 'Recursos para a terra — e o que uma comunidade pode partilhar'),
  landK: L('A transparent working list', 'Uma lista de trabalho transparente'),
  landH: L('Resources for This Land', 'Recursos para esta terra'),
  landP: L('Every resource currently being sought remains visible in one organised flow.', 'Cada recurso que se procura permanece visível, organizado num só fluxo.'),
  commK: L('A forming collective', 'Um colectivo a formar-se'),
  commH: L('Community Exchange Board', 'Quadro de troca da comunidade'),
  commP: L('A moderated place for people following the journey to share what they are looking for, what they can offer and what they know.', 'Um lugar moderado para quem segue a jornada partilhar o que procura, o que pode oferecer e o que sabe.'),
  commEmpty: L('No approved community posts are here yet. This space will grow from privately reviewed contributions.', 'Ainda não há publicações aprovadas da comunidade. Este espaço crescerá com contributos revistos em privado.'),
  commBoard: L('Community board', 'Quadro da comunidade'),
  posts: (n, lang) => lang === 'pt' ? (n === 1 ? '1 publicação aprovada' : n + ' publicações aprovadas') : (n === 1 ? '1 approved post' : n + ' approved posts'),
  privacy: L('Submissions come privately for review. Names, contact details and precise locations are never published without explicit permission.', 'As propostas chegam em privado para revisão. Nomes, contactos e localizações precisas nunca são publicados sem autorização explícita.'),
  source: L('Current source', 'Origem actual'),
  next: L('Next', 'A seguir'),
  reality: L('Current reality', 'Realidade actual'),
  question: L('Question', 'Pergunta'),
  poss: L('Possibilities', 'Possibilidades'),
  path: L('Chosen path', 'Caminho escolhido'),
  now: L('Now', 'Agora'),
  aim: L('Long-term aim', 'Objectivo a longo prazo'),
  notes: L('Notes', 'Notas'),
  uses: L('Uses', 'Usos'),
  snap: L(DU.snapshot.en, DU.snapshot.pt),
  day1: L(DU.day1line.en, DU.day1line.pt),
  pathAlt: L('A path through the trees and stonework on the homestead', 'Um caminho entre árvores e pedra na quinta'),
  heroAlt: L('The land of the 365 Days journey', 'A terra da jornada 365 Days'),
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function daysSiteTab(id) {
  const { kind, key } = parseDaysId(id);
  if (kind === 'ladder') return { tab: 'ladder' };
  if (kind === 'week' || kind === 'news') return { tab: 'news', focus: kind === 'news' ? key : 'week' };
  if (kind === 'journal') return { tab: 'journal' };
  if (kind === 'pillar') return { tab: 'stations', focus: key };
  if (kind === 'overview' || kind === 'status' || kind === 'item') return { tab: 'products', focus: kind === 'item' ? 'item:' + key : (kind === 'status' ? key : 'all') };
  if (kind === 'plan' || kind === 'need') return { tab: 'plan', focus: kind === 'need' ? 'need:' + key : '' };
  return { tab: 'home' };
}

function freedomPercent(items) {
  if (!items.length) return 0;
  const tot = items.reduce((s, it) => s + (FREEDOM_SCORE[it.freedomLevel] ?? FREEDOM_SCORE[it.status] ?? 0), 0);
  return Math.round(tot / items.length);
}

export function createDaysSite({ lang, onClose }) {
  const root = document.createElement('div');
  root.id = 'daysSite';
  root.className = 'hidden';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<div class="dsDim"></div>
    <div class="dsSheet" role="document">
      <header class="dsHead">
        <button class="dsBack pill" type="button" hidden></button>
        <div class="dsBrand"><em>365 Days</em><span></span></div>
        <button class="dsClose pill" type="button"></button>
      </header>
      <nav class="dsTabs" role="tablist"></nav>
      <div class="dsBody"></div>
      <footer class="dsFoot"></footer>
    </div>`;
  document.body.appendChild(root);
  const sheet = root.querySelector('.dsSheet'), body = root.querySelector('.dsBody'), tabsEl = root.querySelector('.dsTabs'), foot = root.querySelector('.dsFoot');
  const st = { open: false, tab: 'home', focus: '', back: null, busy: false };

  const tx = (o) => (o && (o[lang()] ?? o.en)) || '';

  function labels() {
    root.querySelector('.dsClose').textContent = '✕  ' + tx(COPY.close);
    root.querySelector('.dsClose').setAttribute('aria-label', tx(COPY.close));
    root.querySelector('.dsBack').textContent = '←  ' + tx(COPY.back);
    root.querySelector('.dsBrand span').textContent = tx(DU.sectionSub);
    tabsEl.innerHTML = TABS.map((t) => `<button type="button" role="tab" data-tab="${t.id}" class="${st.tab === t.id ? 'on' : ''}" aria-selected="${st.tab === t.id}">${esc(tx(t.lab))}</button>`).join('');
    const href = st.tab === 'plan' ? NEEDS_URL : LIVE_URL;
    foot.innerHTML = `<span>❧  ${esc(tx(COPY.fromDep))}  ❧</span><a class="dsOrig" href="${esc(href)}" target="_blank" rel="noopener">${esc(tx(COPY.original))}</a><small>${esc(tx(COPY.snap))}</small>`;
  }

  function goTab(tab, focus = '', remember = true) {
    if (remember && st.tab !== tab) st.back = { tab: st.tab, focus: st.focus };
    st.tab = tab; st.focus = focus || '';
    root.querySelector('.dsBack').hidden = !st.back;
    labels();
    body.innerHTML = render();
    body.scrollTop = 0;
    bind();
  }

  function render() {
    if (st.tab === 'home') return viewHome();
    if (st.tab === 'news') return viewNews();
    if (st.tab === 'ladder') return viewLadder();
    if (st.tab === 'stations') return viewStations();
    if (st.tab === 'products') return viewProducts();
    if (st.tab === 'plan') return viewPlan();
    if (st.tab === 'journal') return viewJournal();
    return viewHome();
  }

  function gate(tab, s, t, d) {
    return `<button type="button" class="dsGate" data-go="${tab}"><small>${esc(tx(s))}</small><strong>${esc(tx(t))}</strong><span>${esc(tx(d))}</span></button>`;
  }

  function viewHome() {
    const c = SNAPSHOT.counts, j = SNAPSHOT.journey, fp = freedomPercent(SNAPSHOT.items);
    const pill = dayPillText(lang());
    return `<section class="dsHero">
        <img src="${A('365-land-path.webp')}" alt="${esc(tx(COPY.heroAlt))}">
        <div class="dsHeroCopy">
          <p class="dsKicker">${esc(tx(DU.section))}</p>
          <h1>${esc(tx(DU.title))}</h1>
          <i class="dsFlour">❧</i>
          <p class="dsLead">${esc(tx(DU.hero))}</p>
          <p class="dsPill">${esc(pill)}</p>
          <p class="dsSub">${esc(tx(DU.sub))}</p>
        </div>
      </section>
      <blockquote class="dsQuote">${esc(tx(DU.gateway))}</blockquote>
      <section class="dsMeters">
        <div><span>${esc(tx(DU.section))}</span><b>${esc(pill)}</b></div>
        <div><span>${esc(tx(DU.transform))}</span><b>${fp}%</b><i class="dsBar"><em style="width:${fp}%"></em></i></div>
      </section>
      <h2 class="dsH">${esc(tx(COPY.follow))}</h2>
      <p class="dsP">${esc(tx(COPY.followP))}</p>
      <div class="dsGates">
        ${gate('news', COPY.gateWeekS, COPY.gateWeekT, COPY.gateWeekD)}
        ${gate('stations', COPY.gateStS, COPY.gateStT, COPY.gateStD)}
        ${gate('plan', COPY.gatePlanS, COPY.gatePlanT, COPY.gatePlanD)}
        ${gate('journal', COPY.gateJournS, COPY.gateJournT, COPY.gateJournD)}
        ${gate('products', COPY.gateProdS, COPY.gateProdT, COPY.gateProdD)}
      </div>
      <div class="dsStats">
        <button type="button" data-go="products" data-focus="all"><span>${esc(tx(DU.tracked))}</span><b>${c.tracked}</b><small>${esc(tx(COPY.viewAll))} →</small></button>
        <button type="button" data-go="products" data-focus="dependent"><span>${esc(tx(COPY.stillDep))}</span><b>${c.dependent}</b><small>${esc(tx(COPY.viewItems))} →</small></button>
        <button type="button" data-go="products" data-focus="transition"><span>${esc(tx(COPY.inTrans))}</span><b>${c.transforming}</b><small>${esc(tx(COPY.viewItems))} →</small></button>
        <button type="button" data-go="products" data-focus="established"><span>${esc(tx(COPY.established))}</span><b>${c.established}</b><small>${esc(tx(COPY.viewItems))} →</small></button>
      </div>
      <p class="dsMotto">${esc(tx(DU.motto))}</p>
      <p class="dsNote">${esc(tx(COPY.day1))}</p>`;
  }

  function viewNews() {
    const w = SNAPSHOT.week;
    const cards = [
      { id: 'discovery', img: '365-card-discovery.jpg', h: COPY.discH, t: SNAPSHOT.currentDiscovery, mark: '❧' },
      { id: 'homestead', img: '365-card-homestead.jpg', h: COPY.homeH, t: w.homestead, mark: '⌂' },
      { id: 'season', img: '365-card-season.jpg', h: COPY.seasH, t: w.season, mark: '❧' },
    ];
    return `<section class="dsPageHead"><p class="dsKicker">${esc(w.label)}</p><h1>${esc(tx(COPY.weekH))}</h1><p class="dsP">${esc(w.summary)}</p></section>
      <div class="dsNews">${cards.map((c) => `<article class="dsNewsCard${st.focus === c.id ? ' on' : ''}" id="ds-${c.id}">
        <img src="${A(c.img)}" alt="">
        <div><small>${c.mark}</small><h2>${esc(tx(c.h))}</h2><p>${esc(c.t)}</p></div>
      </article>`).join('')}</div>`;
  }

  function viewLadder() {
    const rungs = DU.rungs, fp = freedomPercent(SNAPSHOT.items);
    return `<section class="dsPageHead"><h1>${esc(tx(DU.ladder))}</h1><p class="dsP">${esc(tx(DU.rungHint))}</p></section>
      <div class="dsLadderWrap">
        <ol class="dsLadder">${rungs.map((r, i) => `<li class="${i === 5 ? 'on' : ''}"><i></i><span>${esc(tx(r))}</span></li>`).join('')}</ol>
        <div class="dsMeterCard">
          <b>${fp}%</b>
          <span>${esc(tx(DU.transform))}</span>
          <i class="dsBar"><em style="width:${fp}%"></em></i>
          <small>${SNAPSHOT.counts.tracked} ${esc(tx(COPY.itemsTracked))}</small>
          <p class="dsMotto">${esc(tx(DU.mottoShort))}</p>
        </div>
      </div>`;
  }

  function viewStations() {
    const focus = st.focus && journeyByCategory(st.focus);
    if (focus) return viewJourney(st.focus, focus);
    return `<section class="dsPageHead"><h1>${esc(tx(COPY.explore))}</h1></section>
      <figure class="dsPath"><img src="${A('365-land-path.webp')}" alt="${esc(tx(COPY.pathAlt))}"><img class="dsStrip" src="${A('365-journey-strip.jpg')}" alt=""></figure>
      <div class="dsTiles">${PILLAR_ORDER.map((cat) => {
        const j = journeyByCategory(cat);
        return `<button type="button" class="dsTile" data-go="stations" data-focus="${esc(cat)}"><strong>${esc(catLabel(cat, lang()))}</strong>${j ? `<small>${esc(stLabel(j.status, lang()))}</small>` : ''}</button>`;
      }).join('')}</div>`;
  }

  function viewJourney(cat, j) {
    const fields = [['currentReality', COPY.reality], ['question', COPY.question], ['possibilities', COPY.poss], ['chosenPath', COPY.path], ['now', COPY.now], ['next', COPY.next], ['aim', COPY.aim], ['notes', COPY.notes], ['uses', COPY.uses]];
    const items = itemsIn(cat);
    return `<section class="dsPageHead"><p class="dsKicker">${esc(stLabel(j.status, lang()))}${j.level ? ' · ' + esc(j.level) : ''}</p><h1>${esc(catLabel(cat, lang()))}</h1>${j.summary ? `<p class="dsP">${esc(j.summary)}</p>` : ''}</section>
      <div class="dsStory">${fields.map(([k, lab]) => j[k] ? `<section><h2>${esc(tx(lab))}</h2><p>${esc(j[k])}</p></section>` : '').join('')}</div>
      <h2 class="dsH">${esc(tx(DU.tracked))}</h2>
      ${itemList(items)}`;
  }

  function itemList(list) {
    if (!list.length) return `<p class="dsP">${esc(tx(COPY.commEmpty))}</p>`;
    return `<ul class="dsItems">${list.map((it) => {
      const i = it.i != null ? it.i : SNAPSHOT.items.indexOf(it);
      return `<li><button type="button" data-go="products" data-focus="item:${i}"><b>${esc(it.name)}</b></button> <i class="dsBadge" style="background:${STATUS_COL[it.status] || '#6a5a3a'}">${esc(stLabel(it.status, lang()))}</i>${it.source ? `<small>${esc(it.source)}</small>` : ''}</li>`;
    }).join('')}</ul>`;
  }

  function viewProducts() {
    const focus = st.focus || 'all';
    if (String(focus).startsWith('item:')) {
      const it = SNAPSHOT.items[+focus.slice(5)];
      if (!it) return viewProductsAll('all');
      const cat = it.category === 'Skills & Creation' ? 'Skills' : it.category;
      return `<section class="dsPageHead"><p class="dsKicker">${esc(catLabel(it.category, lang()))}</p><h1>${esc(it.name)}</h1><i class="dsBadge" style="background:${STATUS_COL[it.status] || '#6a5a3a'}">${esc(stLabel(it.status, lang()))}</i></section>
        <div class="dsStory">
          <section><h2>${esc(tx(COPY.source))}</h2><p>${esc(it.source || '—')}</p></section>
          <section><h2>${esc(tx(COPY.next))}</h2><p>${esc(it.next || '—')}</p></section>
        </div>
        <p><button type="button" class="dsLink" data-go="stations" data-focus="${esc(cat)}">${esc(catLabel(it.category, lang()))} →</button></p>`;
    }
    return viewProductsAll(focus);
  }

  function viewProductsAll(filter) {
    const c = SNAPSHOT.counts, fp = freedomPercent(SNAPSHOT.items);
    const list = filter === 'all' || !filter ? SNAPSHOT.items.map((it, i) => ({ ...it, i }))
      : filter === 'transition' ? itemsByStatus('transition')
        : filter === 'dependent' ? itemsByStatus('Still dependent')
          : filter === 'established' ? itemsByStatus('Established')
            : itemsByStatus(filter);
    const title = filter === 'dependent' ? COPY.stillDep : filter === 'transition' ? COPY.inTrans : filter === 'established' ? COPY.established : DU.overview;
    return `<section class="dsPageHead"><p class="dsKicker">${fp}% ${esc(tx(DU.transform))}</p><h1>${esc(tx(title))}</h1><p class="dsPill">${esc(dayPillText(lang()))}</p></section>
      <div class="dsStats">
        <button type="button" class="${filter === 'all' ? 'on' : ''}" data-go="products" data-focus="all"><span>${esc(tx(DU.tracked))}</span><b>${c.tracked}</b></button>
        <button type="button" class="${filter === 'dependent' ? 'on' : ''}" data-go="products" data-focus="dependent"><span>${esc(tx(COPY.stillDep))}</span><b>${c.dependent}</b></button>
        <button type="button" class="${filter === 'transition' ? 'on' : ''}" data-go="products" data-focus="transition"><span>${esc(tx(COPY.inTrans))}</span><b>${c.transforming}</b></button>
        <button type="button" class="${filter === 'established' ? 'on' : ''}" data-go="products" data-focus="established"><span>${esc(tx(COPY.established))}</span><b>${c.established}</b></button>
      </div>
      <p class="dsP">${esc(tx(DU.fromDep))}</p>
      ${itemList(list)}`;
  }

  function viewPlan() {
    const focus = st.focus;
    if (String(focus).startsWith('need:')) {
      const n = SNAPSHOT.needs[+focus.slice(5)];
      if (n) return `<section class="dsPageHead"><p class="dsKicker">${esc(n.group)}${n.priority ? ' · ' + esc(n.priority) : ''}</p><h1>${esc(n.name)}</h1><i class="dsBadge" style="background:${STATUS_COL[n.status] || '#6a5a3a'}">${esc(stLabel(n.status, lang()))}</i></section>
        <p class="dsP">${esc(n.description)}</p>${n.responsePrompt ? `<p class="dsNote">${esc(n.responsePrompt)}</p>` : ''}`;
    }
    const grouped = {};
    GROUPS.forEach((g) => { grouped[g] = []; });
    SNAPSHOT.needs.forEach((n, i) => { const g = GROUP_MAP[n.group] || n.group || 'Skills & Knowledge'; (grouped[g] || (grouped[g] = [])).push({ ...n, i }); });
    const blocks = GROUPS.filter((g) => grouped[g] && grouped[g].length).map((g) => `<section class="dsNeedGroup"><h2>${esc(g)}</h2>${grouped[g].map((n) => `<article class="dsNeed">
        <button type="button" data-go="plan" data-focus="need:${n.i}"><b>${esc(n.name)}</b></button>
        <small>${esc(stLabel(n.status, lang()))}${n.priority ? ' · ' + esc(n.priority) : ''}</small>
        <p>${esc(n.description)}</p>
      </article>`).join('')}</section>`).join('');
    return `<section class="dsPageHead"><p class="dsKicker">${esc(tx(DU.title))}</p><h1>${esc(tx(DU.resources))}</h1><p class="dsP">${esc(tx(COPY.planHero))}</p></section>
      <p class="dsKicker">${esc(tx(COPY.landK))}</p>
      <h2 class="dsH">${esc(tx(COPY.landH))}</h2>
      <p class="dsP">${esc(tx(COPY.landP))}</p>
      ${blocks}
      <p class="dsKicker">${esc(tx(COPY.commK))}</p>
      <h2 class="dsH">${esc(tx(COPY.commH))}</h2>
      <p class="dsP">${esc(tx(COPY.commP))}</p>
      <div class="dsTiles">${GROUPS.map((g) => `<div class="dsTile static"><span>${esc(tx(COPY.commBoard))}</span><strong>${esc(g)}</strong><small>${esc(COPY.posts(0, lang()))}</small></div>`).join('')}</div>
      <p class="dsNote">${esc(tx(COPY.commEmpty))}</p>
      <p class="dsNote">${esc(tx(COPY.privacy))}</p>`;
  }

  function viewJournal() {
    return `<section class="dsPageHead"><h1>${esc(tx(DU.journal))}</h1></section>
      <figure class="dsPath"><img src="${A('365-land-path.webp')}" alt="${esc(tx(COPY.pathAlt))}"></figure>
      <h2 class="dsH">${esc(tx(DU.journalH))}</h2>
      <p class="dsP">${esc(tx(DU.journalB))}</p>
      <p class="dsNote">${esc(tx(DU.journalShare))}</p>`;
  }

  function bind() {
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goTab(b.dataset.go, b.dataset.focus || '', true)));
    if (st.tab === 'news' && st.focus) {
      const el = body.querySelector('#ds-' + st.focus);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    }
  }

  let ignoreDim = 0;
  function open(id, fromEl) {
    if (st.busy) return false;
    const dest = daysSiteTab(id);
    st.open = true; st.back = null; st.tab = dest.tab; st.focus = dest.focus || '';
    labels(); body.innerHTML = render(); bind();
    ignoreDim = performance.now() + 600;
    root.classList.remove('hidden', 'out'); document.body.classList.add('daysSiteOpen');
    const origin = originRect(fromEl);
    sheet.style.setProperty('--ox', origin.x + 'px');
    sheet.style.setProperty('--oy', origin.y + 'px');
    sheet.style.setProperty('--ow', origin.w + 'px');
    sheet.style.setProperty('--oh', origin.h + 'px');
    sheet.classList.remove('in');
    void sheet.offsetWidth;
    requestAnimationFrame(() => { root.classList.add('in'); sheet.classList.add('in'); });
    return true;
  }

  function originRect(el) {
    const r = el && el.getBoundingClientRect && el.getBoundingClientRect();
    if (r && r.width > 8) return { x: r.left, y: r.top, w: r.width, h: r.height };
    const p = document.getElementById('panel') || document.getElementById('card');
    const q = p && p.getBoundingClientRect();
    if (q && q.width > 8) return { x: q.left, y: q.top, w: q.width, h: q.height };
    return { x: innerWidth * 0.15, y: innerHeight * 0.2, w: innerWidth * 0.7, h: innerHeight * 0.5 };
  }

  function close() {
    if (!st.open || st.busy) return false;
    st.busy = true; root.classList.remove('in'); root.classList.add('out'); sheet.classList.remove('in');
    setTimeout(() => {
      root.classList.add('hidden'); root.classList.remove('out'); st.open = false; st.busy = false;
      document.body.classList.remove('daysSiteOpen');
      onClose && onClose();
    }, 480);
    return true;
  }

  tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { st.back = null; goTab(b.dataset.tab, '', false); } });
  root.querySelector('.dsClose').addEventListener('click', () => close());
  root.querySelector('.dsDim').addEventListener('click', () => { if (performance.now() < ignoreDim) return; close(); });
  root.querySelector('.dsBack').addEventListener('click', () => {
    if (!st.back) return;
    const b = st.back; st.back = null; goTab(b.tab, b.focus, false);
  });

  return {
    open, close, goTab, isOpen: () => st.open,
    state: () => ({ open: st.open, tab: st.tab, focus: st.focus }),
    setLang() { if (!st.open) return; labels(); body.innerHTML = render(); bind(); },
    key(e) { if (!st.open) return false; if (e.key === 'Escape') { close(); return true; } return false; },
  };
}
