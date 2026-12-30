// v0.9.12: writes the ten house-process stations and their tour captions into data/rooms/*.json.
// Quantities are taken from the final Roundhouse project documents (timber set, materials schedule, connections schedule, project plan).
// Only technical facts and quantities: no names, places, dates or amounts of money. Run, then node tools/build-data.mjs.
import fs from 'fs';
process.chdir(new URL('..', import.meta.url).pathname);
const rd = (id) => JSON.parse(fs.readFileSync('data/rooms/' + id + '.json', 'utf8'));
const wr = (id, o) => fs.writeFileSync('data/rooms/' + id + '.json', JSON.stringify(o, null, 2) + '\n');
const L = (en, pt) => ({ en, pt });
const pick = (v, l) => (typeof v === 'string' ? (l === 'pt' ? v.replace(/(\d)\.(\d)/g, '$1,$2') : v) : v[l]);
const both = (f) => ({ en: f('en'), pt: f('pt') });
const ul = (a) => (l) => ({ ul: a.map((v) => pick(v, l)) });
const p = (v) => (l) => pick(v, l);
const img = (k, cap) => (l) => ({ img: 'assets/chain/' + k + (k.startsWith('view') ? '' : '-' + l) + '.jpg', cap: pick(cap, l) });
const art = (k, cap) => (l) => ({ art: k, cap: pick(cap, l) });
const tbl = (head, rows) => (l) => ({ table: { head: head.map((v) => pick(v, l)), rows: rows.map((r) => r.map((v) => pick(v, l))) } });
const sec = (h, ...bs) => ({ k: 'what', h, b: both((l) => bs.map((b) => b(l))) });
const EX = L('Example from the Roundhouse project', 'Exemplo do Projeto casa redonda');
const QH = [L('Item', 'Item'), L('Specification', 'Especificação'), L('Quantity', 'Quantidade')];
const pcs = (n) => L(n + ' pcs', n + ' un.');

const HEAD = L('From idea to finished house: one contact all the way', 'Da ideia à casa pronta: um só contacto do início ao fim');
const S = [
  { id: 'idea', tour: 'chain-01-idea', art: 'idea', t: L('The idea', 'A ideia'),
    s: L('You come to me with an idea. From the very first contact, you talk to the person who will carry it through.', 'Chega até mim com uma ideia. Desde o primeiro contacto, fala com a pessoa que a vai levar até ao fim.'),
    say: L('From idea to finished house: one contact all the way. It all starts with your idea.', 'Da ideia à casa pronta: um só contacto do início ao fim. Tudo começa com a sua ideia.'),
    secs: [sec(EX, art('idea', L('The starting idea', 'A ideia de partida')), ul([L('A round house, 10 m across.', 'Uma casa redonda, com 10 m de diâmetro.'), L('Natural materials: timber and earth.', 'Materiais naturais: madeira e terra.'), L('One wide green roof over the house.', 'Um único telhado verde, amplo, sobre a casa.')]))] },
  { id: 'chain2', tour: 'chain-02-listen', art: 'listen', t: L('Listening', 'Ouvir'),
    s: L('I listen to what you want and write it down. Nothing is lost on the way, because I am the one who designs it.', 'Oiço o que quer e tomo nota. Nada se perde pelo caminho, porque sou eu quem desenha.'),
    say: L('Then I listen. What you want, how you live, what matters to you.', 'Depois oiço. O que quer, como vive, o que é importante para si.'),
    secs: [sec(EX, ul([L('**Light:** many windows around the circle, and wide doors to the garden.', '**Luz:** muitas janelas à volta do círculo e portas largas para o jardim.'), L('**Inside:** an open living space and a curved earth wall.', '**Interior:** uma sala aberta e uma parede curva de terra.'), L('**Natural:** an earth floor and walls finished with earth and lime.', '**Natural:** chão de terra e paredes acabadas com terra e cal.'), L('**Independent:** off-grid, with its own solar power.', '**Independente:** fora da rede, com energia solar própria.'), L('**Shelter:** a covered veranda and a small shed under the same roof.', '**Abrigo:** uma varanda coberta e um pequeno anexo sob o mesmo telhado.')]))] },
  { id: 'chain3', tour: 'chain-03-sketch', art: 'sketch', t: L('Design sketches', 'Esboços'),
    s: L('I sketch the idea until the shape is right. Quick lines, before any detail.', 'Esboço a ideia até a forma estar certa. Traços rápidos, antes de qualquer pormenor.'),
    say: L('I make the first sketches, until the shape of the house is right.', 'Faço os primeiros esboços, até a forma da casa estar certa.'),
    secs: [sec(EX, art('sketch', L('Sketch drawn from the shape of the Roundhouse project', 'Esboço feito a partir da forma do Projeto casa redonda')), ul([L('The roof stands on its own posts.', 'O telhado assenta em pilares próprios.'), L('The round wall only closes the space.', 'A parede redonda só fecha o espaço.'), L('One gentle slope, down to the south.', 'Uma só inclinação suave, a descer para sul.')]))] },
  { id: 'measure', tour: 'chain-04-measure', art: 'posts', t: L('Measuring', 'Medições'),
    s: L('I take the measurements myself. Everything after this rests on these numbers.', 'Tiro eu próprio as medidas. Tudo o que vem depois assenta nestes números.'),
    say: L('I take the measurements myself, so everything rests on real numbers.', 'Tiro eu próprio as medidas, para que tudo assente em números reais.'),
    secs: [sec(EX, img('posts', L('Setting-out plan: the circle and the post centres', 'Planta de implantação: o círculo e os centros dos pilares')), tbl([L('What', 'O quê'), L('Size', 'Medida')], [
      [L('Round wall, diameter', 'Parede redonda, diâmetro'), '10 m'], [L('Grid of the main posts', 'Malha dos pilares principais'), '5 × 5 m'], [L('Roof', 'Telhado'), '13.75 × 11.5 m'],
      [L('Roof overhang past the posts', 'Avanço do telhado além dos pilares'), '0.75 m'], [L('Roof slope', 'Inclinação do telhado'), '5°'], [L('Roof edge, south / north', 'Bordo do telhado, sul / norte'), '3.40 m / 4.40 m'],
      [L('Plinth above the floor', 'Soco acima do chão'), '0.40 m'], [L('Shed', 'Anexo'), '2.5 × 2.5 m']]))] },
  { id: 'chain5', tour: 'chain-05-3d', art: 'view-out', t: L('3D visualisation', 'Visualização 3D'),
    s: L('I build the house in 3D. You walk through it, we change what is needed, and you agree before anything is built.', 'Construo a casa em 3D. Percorre-a, mudamos o que for preciso e aprova antes de se construir.'),
    say: L('I build the 3D model. You walk through your house and agree on it before anything is built.', 'Faço o modelo 3D. Percorre a sua casa e aprova-a antes de se construir seja o que for.'),
    secs: [sec(EX, img('view-out', L('Outside: green roof and solar panels', 'Exterior: telhado verde e painéis solares')), img('view-in', L('Inside: the rooms from above', 'Interior: as divisões vistas de cima')), (l) => ({ rh: l === 'pt' ? 'Entrar no modelo 3D' : 'Enter the 3D model' }))] },
  { id: 'chain6', tour: 'chain-06-drawings', art: 'plan', t: L('Technical drawings', 'Desenhos técnicos'),
    s: L('I make the full set of technical drawings: plans, sections and details.', 'Faço o conjunto completo de desenhos técnicos: plantas, cortes e pormenores.'),
    say: L('Then I make the full technical drawings: plans, sections and every detail.', 'Depois faço todos os desenhos técnicos: plantas, cortes e cada pormenor.'),
    secs: [sec(EX, p(L('Two of the 20 sheets in the set. Tap a sheet to enlarge it.', 'Duas das 20 folhas do conjunto. Toque numa folha para a ampliar.')), img('plan', L('Floor plan', 'Planta')), img('sections', L('Sections', 'Cortes')))] },
  { id: 'chain7', tour: 'chain-07-materials', art: 'materials', t: L('Material lists', 'Listas de materiais'),
    s: L('Complete lists, fully specified and ready to hand over: wood, metal, stone and connections.', 'Listas completas, totalmente especificadas e prontas a entregar: madeira, metal, pedra e ligações.'),
    say: L('I prepare complete material lists: wood, metal, stone and every connection.', 'Preparo listas de materiais completas: madeira, metal, pedra e cada ligação.'),
    secs: [
      sec(EX, p(L('A short excerpt. The timber cut list alone has 678 pieces, each with its own number.', 'Um pequeno excerto. Só a lista de corte da madeira tem 678 peças, cada uma com o seu número.'))),
      sec(L('Wood', 'Madeira'), tbl(QH, [[L('Roof posts', 'Pilares do telhado'), L('Glulam GL24h, 200 × 200 mm', 'Lamelada GL24h, 200 × 200 mm'), pcs(12)], [L('Main beams', 'Vigas principais'), L('Glulam GL24h, 160 × 320 mm, 5.77 m', 'Lamelada GL24h, 160 × 320 mm, 5,77 m'), pcs(8)], [L('Purlins', 'Madres'), L('Glulam GL24h, 140 × 280 mm', 'Lamelada GL24h, 140 × 280 mm'), pcs(27)], [L('Knee braces', 'Escoras'), L('Glulam GL24h, 120 × 80 mm', 'Lamelada GL24h, 120 × 80 mm'), pcs(44)], [L('Rafters', 'Barrotes'), L('Glulam GL24h, 80 × 100 mm', 'Lamelada GL24h, 80 × 100 mm'), pcs(78)], [L('All glulam', 'Total de madeira lamelada'), 'GL24h', '12.5 m³']])),
      sec(L('Metal', 'Metal'), tbl(QH, [[L('Reinforcing steel', 'Aço para armaduras'), L('A500NR, Ø8 to Ø16', 'A500NR, Ø8 a Ø16'), '592 kg'], [L('of which Ø16', 'dos quais Ø16'), 'A500NR', '215 kg'], [L('Gutter', 'Caleira'), L('Galvanised, half-round, 150 mm', 'Galvanizada, meia-cana, 150 mm'), '13.75 m'], [L('Roof edge cap', 'Rufo do telhado'), L('Zinc or aluminium', 'Zinco ou alumínio'), '36.8 m']])),
      sec(L('Stone and concrete', 'Pedra e betão'), tbl(QH, [[L('Gravel under the floor', 'Gravilha sob o chão'), L('Compacted, 150 mm', 'Compactada, 150 mm'), '10.6 m³'], [L('Gravel under the shed slab', 'Gravilha sob a laje do anexo'), L('Compacted, 120 mm', 'Compactada, 120 mm'), '1.4 m³'], [L('Roof gravel border', 'Faixa de gravilha no telhado'), L('Washed round gravel 16/32', 'Godo lavado 16/32'), '2.3 t'], [L('Concrete', 'Betão'), 'C25/30', '18.7 m³'], [L('of which the ring', 'dos quais o anel'), '30 × 110 cm', '10.0 m³']])),
      sec(L('Connections', 'Ligações'), img('joints', L('Connection details: beam saddle, post base, knee brace', 'Pormenores das ligações: sela da viga, base do pilar, escora')), tbl(QH, [
        [L('Post bases', 'Bases dos pilares'), L('Welded S235 steel, galvanised', 'Aço S235 soldado, galvanizado'), pcs(15)], [L('Beam saddles', 'Selas das vigas'), L('Welded S235 steel, galvanised', 'Aço S235 soldado, galvanizado'), pcs(4)],
        [L('Brace shoes', 'Sapatas das escoras'), L('Welded S235 steel, galvanised', 'Aço S235 soldado, galvanizado'), pcs(88)], [L('Purlin splice plates', 'Chapas de emenda das madres'), '480 × 200 × 8 mm', pcs(36)],
        [L('Post anchors', 'Ancoragens dos pilares'), L('M16, stainless A4', 'M16, inox A4'), pcs(60)], [L('Wall anchors', 'Ancoragens da parede'), L('M12 × 280, stainless A4', 'M12 × 280, inox A4'), pcs(88)],
        [L('Bolts', 'Parafusos'), 'M16 × 240', pcs(78)], [L('Bolts', 'Parafusos'), 'M16 × 220', pcs(40)], [L('Bolts', 'Parafusos'), 'M16 × 200', pcs(96)], [L('Bolts', 'Parafusos'), 'M16 × 130', pcs(88)],
        [L('Rafter screws', 'Parafusos dos barrotes'), 'Ø8 × 200', pcs(288)]]))] },
  { id: 'chain8', tour: 'chain-08-plan', art: 'phases', t: L('Project plan', 'Plano do projeto'),
    s: L('I plan the whole job: every phase, in the right order, and what depends on what.', 'Planeio toda a obra: cada fase, pela ordem certa, e o que depende de quê.'),
    say: L('I make the project plan, so you see every phase and how it all fits together.', 'Faço o plano do projeto, para que veja cada fase e como tudo se encaixa.'),
    secs: [sec(EX, art('phases', L('Project plan overview', 'Visão geral do plano do projeto')), tbl([L('Phase', 'Fase'), L('When', 'Quando')], [
      [L('1. Planning and materials', '1. Planeamento e materiais'), L('First', 'Primeiro')], [L('2. Foundation and plinth', '2. Fundação e soco'), L('About 3 weeks, once the ground is dry', 'Cerca de 3 semanas, quando o terreno secar')],
      [L('3. Frame and roof structure', '3. Estrutura e armação do telhado'), L('About 4 weeks, after the concrete has cured', 'Cerca de 4 semanas, depois da cura do betão')], [L('4. Roof on', '4. Cobertura'), L('Right after the frame', 'Logo a seguir à estrutura')],
      [L('5. Insulated earth walls', '5. Paredes de terra isoladas'), L('About 2 to 3 weeks, under the roof', 'Cerca de 2 a 3 semanas, debaixo do telhado')], [L('6. Windows, earth floor, finishes', '6. Janelas, chão de terra, acabamentos'), L('After the walls have dried', 'Depois de as paredes secarem')],
      [L('7. Solar power and services', '7. Energia solar e instalações'), L('As soon as the roof is on', 'Assim que a cobertura estiver pronta')]]), p(L('The roof goes on before the walls, so the earth walls are made under cover.', 'A cobertura é feita antes das paredes, para que as paredes de terra sejam feitas ao abrigo.')))] },
  { id: 'chain9', tour: 'chain-09-manage', art: 'manage', t: L('Organising the work', 'Organização da obra'),
    s: L('I organise orders, deliveries and trades. You have one contact for everything.', 'Organizo as encomendas, as entregas e as equipas. Tem um só contacto para tudo.'),
    say: L('I organise the work: orders, deliveries and the different trades. You have one contact for everything.', 'Organizo o trabalho: encomendas, entregas e as diferentes equipas. Tem um só contacto para tudo.'),
    secs: [sec(EX, art('manage', L('Orders, deliveries and trades', 'Encomendas, entregas e equipas')), tbl([L('Task', 'Tarefa'), L('What I organise', 'O que organizo')], [
      [L('Order materials', 'Encomendar materiais'), L('Foundation materials on site before work starts', 'Materiais da fundação na obra antes de começar')],
      [L('Site power', 'Energia na obra'), L('Generator ready for the build', 'Gerador pronto para a obra')],
      [L('Timber delivery', 'Entrega da madeira'), L('Delivery planned for the start of the frame', 'Entrega prevista para o início da estrutura')],
      [L('Trades', 'Equipas'), L('Each trade scheduled in the right order', 'Cada equipa agendada pela ordem certa')]]))] },
  { id: 'built', tour: 'chain-10-build', art: 'view-frame', t: L('Supervising the build', 'Supervisão da obra'),
    s: L('As your project manager, I check that the build follows the plans and meets the agreed quality.', 'Como gestor do seu projeto, verifico se a obra segue os planos e cumpre a qualidade combinada.'),
    say: L('I can also be your project manager. During the assembly, I check that everything follows the plans and meets the agreed standards and quality.', 'Também posso ser o gestor do seu projeto. Durante a montagem, verifico se tudo segue os planos e cumpre as normas e a qualidade combinadas.'),
    secs: [sec(L('Project management', 'Gestão do projeto'), p(L('Besides the design, preparation and plans, I can also be your project manager. I keep an eye on the build to make sure everything is built as intended and meets the agreed standards and quality.', 'Além do desenho, da preparação e dos planos, também posso ser o gestor do seu projeto. Acompanho a obra para garantir que tudo é construído como previsto e cumpre as normas e a qualidade combinadas.'))), sec(EX, img('view-frame', L('The timber frame with its steel joints', 'A estrutura de madeira com as ligações de aço')), tbl([L('Stage', 'Etapa'), L('What I check', 'O que verifico')], [
      [L('Before concrete', 'Antes de betonar'), L('Depths, sizes, steel and ducts, with dated photos', 'Profundidades, medidas, aço e tubos, com fotos datadas')],
      [L('Timber', 'Madeira'), L('Sections, grade and lengths', 'Secções, classe e comprimentos')],
      [L('Before covering', 'Antes de tapar'), L('Photos of the frame, insulation, cables and pipes', 'Fotos da estrutura, isolamento, cabos e tubos')],
      [L('Earth walls', 'Paredes de terra'), L('A log of weather and drying times', 'Registo do tempo e da secagem')],
      [L('Handover', 'Entrega'), L('As-built sizes and the file of the solar system', 'Medidas finais e dossier do sistema solar')]]), ul([L('The same measurements go from the drawing to the site.', 'As mesmas medidas passam do desenho para a obra.'), L('The steel bases, saddles and brace shoes are made by hand for this house.', 'As bases, selas e sapatas de aço são feitas à mão para esta casa.'), L('On the model in the centre, tap a beam, a steel joint or the foundation.', 'No modelo ao centro, toque numa viga, numa ligação de aço ou na fundação.')]))] },
];
const item = (s, i) => ({ title: L((i + 1) + ' · ' + s.t.en, (i + 1) + ' · ' + s.t.pt), short: s.s, sections: s.secs, visuals: [], chain: i + 1 });

const hall = rd('hall');
hall.line = HEAD;
hall.chain = { head: HEAD, sub: L('One contact, ten stages, from the first talk to the finished house.', 'Um só contacto, dez etapas, da primeira conversa à casa pronta.'), stages: S.map((s) => ({ id: s.id, tour: s.tour, art: s.art, t: s.t, s: s.s })) };
hall.items.hall = { title: HEAD, short: L('I design and plan your house, and I can also be your project manager during the build. Tap a station to see a real example from the Roundhouse project.', 'Desenho e planeio a sua casa, e também posso ser o gestor do projeto durante a obra. Toque numa estação para ver um exemplo real do Projeto casa redonda.'),
  sections: [sec(L('The ten stages', 'As dez etapas'), (l) => ({ ol: S.map((s) => '**' + s.t[l] + '**: ' + s.s[l]) }))], visuals: [] };
for (const k of Object.keys(hall.items)) if (k.startsWith('chain')) delete hall.items[k];
const rooms = { idea: rd('idea'), measure: rd('measure'), built: rd('built') };
S.forEach((s, i) => { (rooms[s.id] || hall).items[s.id] = item(s, i); });
const enter = hall.tourStory.find((c) => c.id === 'tour-07-enter');
hall.tourStory = [...S.map((s) => ({ id: s.tour, draftPT: true, en: s.say.en, pt: s.say.pt, t: 0, voice: false })), enter];
Object.assign(hall.voice.find((v) => v.id === 'journey-arrive-hall'), { en: 'The house process: from idea to finished house, one contact all the way.', pt: 'O processo da casa: da ideia à casa pronta, um só contacto do início ao fim.', voice: false });
wr('hall', hall);
for (const [id, r] of Object.entries(rooms)) {
  const i = S.findIndex((s) => s.id === id), s = S[i];
  r.pieces = r.pieces.filter((q) => q.type !== 'panel'); r.views = []; r.markers = [];
  r.title = s.t; r.tag = L((i + 1) + ' · ' + s.t.en, (i + 1) + ' · ' + s.t.pt); r.line = s.s;
  for (const v of r.voice) Object.assign(v, { en: s.say.en, pt: s.say.pt, voice: false });
  wr(id, r);
}
for (const [id, i] of [['design', 4], ['planning', 7]]) { const r = rd(id), s = S[i]; r.tag = L((i + 1) + ' · ' + s.t.en, (i + 1) + ' · ' + s.t.pt); r.line = s.s; for (const v of r.voice) Object.assign(v, { en: s.say.en, pt: s.say.pt, voice: false }); wr(id, r); }
console.log('chain data written');
