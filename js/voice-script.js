// v0.6.4 — stable IDs and texts for spoken narration.
// Interim audio lives at assets/voice/<lang>/<id>.mp3; Tom's recordings at assets/voice/tom/<lang>/<id>.mp3.
// EN = source. PT card/story chrome follows existing PT-DRAFT lines. No prices.
// Counter line is baked from 4 Dec 2026 (7 days to Day 1). Regeneration will refresh it.
const C = { tracked: 99, dependent: 9, transforming: 25, established: 65 };
const PCT = 48, NEEDS = 13;

export const CARD_LINES = [
  { id: 'd365-card-01-hero', board: 'days_hero', location: '365 Days room · swipe-card tour · hero lintel',
    en: '365 Days: one household learning, day by day, to depend less and create more.',
    pt: '365 Dias: uma casa a aprender, dia após dia, a depender menos e a criar mais.' },
  { id: 'd365-card-02-counter', board: 'days_counter', location: '365 Days room · swipe-card tour · day counter plaque',
    en: 'Starts in 7 days. Day 1 is 11 December 2026.',
    pt: 'Começa em 7 dias. O dia 1 é 11 de dezembro de 2026.' },
  { id: 'd365-card-03-overview', board: 'days_overview', location: '365 Days room · swipe-card tour · journey overview',
    en: `${C.tracked} everyday things are tracked: ${C.dependent} still dependent, ${C.transforming} in transition, ${C.established} established.`,
    pt: `${C.tracked} coisas do dia a dia são acompanhadas: ${C.dependent} ainda dependentes, ${C.transforming} em transição, ${C.established} estabelecidas.` },
  { id: 'd365-card-04-ladder', board: 'days_ladder', location: '365 Days room · swipe-card tour · ladder of freedom',
    en: `${PCT}% is already in transformation. The climb starts with awareness: seeing clearly.`,
    pt: `${PCT}% já está em transformação. A subida começa pela consciência: ver com clareza.` },
  { id: 'd365-card-05-week', board: 'days_week', location: '365 Days room · swipe-card tour · this week',
    en: 'This week: making animal-feed dependence visible — five feed purchases, logged one by one.',
    pt: 'Esta semana: tornar visível a dependência da ração — cinco compras registadas, uma a uma.' },
  { id: 'd365-card-06-discovery', board: 'days_discovery', location: '365 Days room · swipe-card tour · current discovery',
    en: 'One restock made it visible: about 115 kg of animal feed still comes from the agricultural shop.',
    pt: 'Uma reposição tornou-o visível: cerca de 115 kg de ração ainda vêm da loja agrícola.' },
  { id: 'd365-card-07-homestead', board: 'days_homestead', location: '365 Days room · swipe-card tour · homestead',
    en: 'On the land, the small cultivator proved unsafe for loaded work. A stable four-wheel tractor is the next step.',
    pt: 'No terreno, o motocultivador revelou-se instável com carga. O próximo passo é um tractor estável de quatro rodas.' },
  { id: 'd365-card-08-season', board: 'days_season', location: '365 Days room · swipe-card tour · season',
    en: 'After a 35–40°C summer, rain brings a second spring: plums, pomegranates, then oranges.',
    pt: 'Depois de um verão de 35–40°C, a chuva traz uma segunda primavera: ameixas, romãs e depois laranjas.' },
  { id: 'd365-card-09-journal', board: 'days_journal', location: '365 Days room · swipe-card tour · journal',
    en: 'A journal follows the experiments and discoveries on the land, and shares what works.',
    pt: 'Um diário acompanha as experiências e descobertas na terra, e partilha o que resulta.' },
  { id: 'd365-card-10-plan', board: 'days_plan', location: '365 Days room · swipe-card tour · plan and needs',
    en: `${NEEDS} practical needs are listed: machinery, haymaking, feed, water, seeds and know-how.`,
    pt: `${NEEDS} necessidades práticas: máquinas, feno, ração, água, sementes e saber.` },
  { id: 'd365-card-11-station-coffee', board: 'days_pillar_Coffee', location: '365 Days room · swipe-card tour · farm station · Coffee',
    en: 'Eight journeys: coffee, herbs, food, water, energy, nature, skills and community.',
    pt: 'Oito jornadas: café, ervas, comida, água, energia, natureza, saberes e comunidade.' },
  { id: 'd365-card-12-station-herbs', board: 'days_pillar_Herbs', location: '365 Days room · swipe-card tour · farm station · Herbs',
    en: 'Herbs. Established and expanding. Create an evolving plant system that supplies flavour, teas, traditional food processing and carefully documented home preparations, while replacing purchased herbs and spices wherever realistically possible.',
    pt: 'Ervas. Estabelecido e a crescer. Create an evolving plant system that supplies flavour, teas, traditional food processing and carefully documented home preparations, while replacing purchased herbs and spices wherever realistically possible.' },
  { id: 'd365-card-13-station-food', board: 'days_pillar_Food', location: '365 Days room · swipe-card tour · farm station · Food',
    en: 'Food. Established and expanding. A diverse food system in which nourishment comes first from the land, then from trusted local relationships, with outside purchases used consciously and increasingly replaced by practical skills, resilient animals, perennial plants and honest alternatives.',
    pt: 'Comida. Estabelecido e a crescer. A diverse food system in which nourishment comes first from the land, then from trusted local relationships, with outside purchases used consciously and increasingly replaced by practical skills, resilient animals, perennial plants and honest alternatives.' },
  { id: 'd365-card-14-station-water', board: 'days_pillar_Water', location: '365 Days room · swipe-card tour · farm station · Water',
    en: 'Water. Established and strengthening. A safe, resilient and largely self-reliant water system whose thoughtful automation frees attention for life on the land.',
    pt: 'Água. Estabelecido e a fortalecer-se. A safe, resilient and largely self-reliant water system whose thoughtful automation frees attention for life on the land.' },
  { id: 'd365-card-15-station-energy', board: 'days_pillar_Energy', location: '365 Days room · swipe-card tour · farm station · Energy',
    en: 'Energy. Established and strengthening. An off-grid energy system that comfortably supports the homestead through winter while preserving conscious use and freeing attention from daily power calculations.',
    pt: 'Energia. Estabelecido e a fortalecer-se. An off-grid energy system that comfortably supports the homestead through winter while preserving conscious use and freeing attention from daily power calculations.' },
  { id: 'd365-card-16-station-nature', board: 'days_pillar_Nature', location: '365 Days room · swipe-card tour · farm station · Nature',
    en: 'Nature. Naturally abundant and being brought closer. A living landscape that remains recognisably part of its natural region while bringing food, medicine, materials, shade, animal support and beauty closer to everyday life.',
    pt: 'Natureza. Naturalmente abundante, a ser aproximado. A living landscape that remains recognisably part of its natural region while bringing food, medicine, materials, shade, animal support and beauty closer to everyday life.' },
  { id: 'd365-card-17-station-skills', board: 'days_pillar_Skills', location: '365 Days room · swipe-card tour · farm station · Skills',
    en: 'Skills. Established and expanding. A safer, practical and repairable machinery and knowledge system centred on a stable four-wheel tractor and proper trailer, able to maintain the land, transport firewood, grow and preserve winter feed, and gradually replace purchased animal feed without compromising nutrition or animal health.',
    pt: 'Saberes. Estabelecido e a crescer. A safer, practical and repairable machinery and knowledge system centred on a stable four-wheel tractor and proper trailer, able to maintain the land, transport firewood, grow and preserve winter feed, and gradually replace purchased animal feed without compromising nutrition or animal health.' },
  { id: 'd365-card-18-station-community', board: 'days_pillar_Community', location: '365 Days room · swipe-card tour · farm station · Community',
    en: 'Community. Established and growing. A resilient local web in which residents, producers, craftspeople and people rebuilding life on the land support one another, bringing renewed activity into the region while respecting and strengthening the community that was already here.',
    pt: 'Comunidade. Estabelecido e a crescer. A resilient local web in which residents, producers, craftspeople and people rebuilding life on the land support one another, bringing renewed activity into the region while respecting and strengthening the community that was already here.' },
  { id: 'd365-card-19-site', board: 'days_site', location: '365 Days room · swipe-card tour · live site plaque',
    en: 'Every figure here comes from the public 365 Days site. Tap a card to go deeper.',
    pt: 'Cada número aqui vem do sítio público 365 Days. Toque num cartão para ler mais.' },
  { id: 'd365-card-20-follow', board: 'days_follow', location: '365 Days room · swipe-card tour · follow the journey (final card)',
    en: 'Follow the journey on Facebook, Instagram, YouTube, and the 365 Days website.',
    pt: 'Siga a jornada no Facebook, Instagram, YouTube e no sítio 365 Days.' },
];

function steps(room, loc, rows) {
  return rows.map((r, i) => ({ id: `story-${room}-${String(i + 1).padStart(2, '0')}`, location: loc + ' · step ' + (i + 1), room, i, en: r.en, pt: r.pt }));
}

export const STORY_LINES = [
  ...steps('design', 'Design & 3D room · Start the process', [
    { en: 'I start on the land, and I measure.', pt: 'Começo na terra, e meço.' },
    { en: 'The measures become ideas on paper.', pt: 'As medidas tornam-se ideias no papel.' },
    { en: 'The sketches rise into a 3D model.', pt: 'Os esboços erguem-se num modelo 3D.' },
    { en: 'From the model, the drawings appear.', pt: 'Do modelo, surgem os desenhos.' },
    { en: 'The drawings fly out to every trade.', pt: 'Os desenhos voam para cada ofício.' },
    { en: 'Foundation, frame and roof come together.', pt: 'Fundação, estrutura e telhado juntam-se.' },
    { en: 'Windows, services and rooms fall into place.', pt: 'Janelas, instalações e divisões encaixam-se.' },
    { en: 'And here is the house, ready to walk.', pt: 'E aqui está a casa, pronta a percorrer.' },
  ]),
  ...steps('animation', 'Animation room · Start the process', [
    { en: 'It begins with a still picture.', pt: 'Começa com uma imagem parada.' },
    { en: 'I set a path for the camera.', pt: 'Defino um caminho para a câmara.' },
    { en: 'Day turns to dusk, then to night.', pt: 'O dia passa a crepúsculo, depois à noite.' },
    { en: 'The stills begin to move.', pt: 'As imagens começam a mover-se.' },
    { en: 'Light, time and space tell the story.', pt: 'A luz, o tempo e o espaço contam.' },
    { en: 'A short film you can feel from far away.', pt: 'Um filme curto que se sente à distância.' },
  ]),
  ...steps('planning', 'Planning room · Start the process', [
    { en: 'The design is agreed. Now I count.', pt: 'O desenho está acordado. Agora conto.' },
    { en: 'Every piece gets a length and a name.', pt: 'Cada peça ganha um comprimento e um nome.' },
    { en: 'A cut list, materials, tools — all in order.', pt: 'Lista de corte, materiais, ferramentas — em ordem.' },
    { en: 'The lists go out to the people who build.', pt: 'As listas vão para quem constrói.' },
    { en: 'Timber, fixings and glass arrive as planned.', pt: 'Madeira, fixações e vidro chegam como previsto.' },
    { en: 'Nothing is missing. The numbers all fit.', pt: 'Não falta nada. Os números encaixam.' },
  ]),
  ...steps('websites', 'Websites room · Start the process', [
    { en: 'We start with a blank page.', pt: 'Começamos com uma página em branco.' },
    { en: 'Structure first, then colour and words.', pt: 'Primeiro a estrutura, depois cor e palavras.' },
    { en: 'It opens clearly on a phone.', pt: 'Abre-se com clareza num telemóvel.' },
    { en: 'Aperto is for people who trained for the work.', pt: 'O Aperto é para quem se formou para o trabalho.' },
    { en: 'A handshake: trust you can see.', pt: 'Um aperto de mão: confiança que se vê.' },
    { en: 'The platform is growing, not yet open.', pt: 'A plataforma está a crescer, ainda não abriu.' },
  ]),
  ...steps('rental', 'Digger rental room · Start the process', [   // v0.9.3 (AP-30): by the day, a delivery simulation
    { en: 'The digger arrives on a trailer, at your place.', pt: 'A escavadora chega num reboque, ao seu terreno.' },
    { en: 'You rent it by the day. It is yours for the whole day.', pt: 'Aluga-se ao dia. É sua durante o dia todo.' },
    { en: 'Two hours or ten, the machine is away all day. So the day is what counts.', pt: 'Duas horas ou dez, a máquina está fora o dia todo. Por isso conta o dia.' },
    { en: 'The days go by, and the trench grows.', pt: 'Os dias passam, e a vala cresce.' },
    { en: 'A longer rental, like a week, gets a better daily rate.', pt: 'Um aluguer mais longo, como uma semana, tem uma tarifa diária melhor.' },
    { en: 'Then we collect it. Hourly hire is possible too.', pt: 'Depois vamos buscá-la. O aluguer à hora também é possível.' },
  ]),
  ...steps('abundia', 'Abundia room · Start the process', [
    { en: 'I find something good on the land.', pt: 'Encontro algo bom na terra.' },
    { en: 'A small pin on the map — a gift.', pt: 'Um alfinete no mapa — um presente.' },
    { en: 'Keep it private, or share it.', pt: 'Mantenha-o privado, ou partilhe.' },
    { en: 'Extra fruit, a message, a neighbour.', pt: 'Fruta a mais, uma mensagem, um vizinho.' },
    { en: 'Community is abundance. Community is freedom.', pt: 'Comunidade é abundância. Comunidade é liberdade.' },
    { en: 'A day full of abundance, made together.', pt: 'Um dia cheio de abundância, feito juntos.' },
  ]),
  ...steps('days', '365 Days room · Start the process', [
    { en: 'Most of what we need still comes through shops.', pt: 'A maior parte do que precisamos ainda vem das lojas.' },
    { en: 'Day one begins on the eleventh of December.', pt: 'O dia um começa a onze de dezembro.' },
    { en: 'Day by day, the dependence fades away.', pt: 'Dia após dia, a dependência desvanece-se.' },
    { en: 'We grow food, keep animals, and tend this land.', pt: 'Cultivamos comida, criamos animais e cuidamos desta terra.' },
    { en: 'Known food and simple living bring better health.', pt: 'Comida conhecida e vida simples trazem melhor saúde.' },
    { en: 'Freedom is having choices. Abundance is creating possibilities.', pt: 'Liberdade é ter escolhas. Abundância é criar possibilidades.' },
  ]),
  ...steps('workshop', 'Workshop room · Start the process', [
    { en: 'Fire first. The metal begins to listen.', pt: 'Primeiro o fogo. O metal começa a ouvir.' },
    { en: 'I heat it, hammer it, give it form.', pt: 'Aqueço, martelo, e dou-lhe forma.' },
    { en: 'Copper, weld, or a piece from the forge.', pt: 'Cobre, solda, ou uma peça da forja.' },
    { en: 'Separate parts fold into one thing.', pt: 'Peças soltas dobram-se numa só coisa.' },
    { en: 'A detail made by hand, not only drawn.', pt: 'Um pormenor feito à mão, não só desenhado.' },
    { en: 'What the office imagines, this workshop can make.', pt: 'O que o escritório imagina, a oficina faz.' },
  ]),
  ...steps('work', 'Digger work / yard · Start the process', [
    { en: 'I come to the land and I look.', pt: 'Venho à terra e olho.' },
    { en: 'The machine comes with me, and I drive.', pt: 'A máquina vem comigo, e eu conduzo.' },
    { en: 'We open a trench, or level a place.', pt: 'Abrimos uma vala, ou nivelamos um sítio.' },
    { en: 'Soil, gravel and rubble move aside.', pt: 'Terra, gravilha e entulho saem do caminho.' },
    { en: 'The plot is ready for what comes next.', pt: 'O terreno fica pronto para o que vem.' },
    { en: 'This is the work, with me on the machine.', pt: 'Este é o trabalho, comigo à máquina.' },
  ]),
];

export const VOICE_LINES = [...CARD_LINES, ...STORY_LINES];
export const CARD_BY_BOARD = Object.fromEntries(CARD_LINES.map((l) => [l.board, l]));
export function storyLine(room, index) { return STORY_LINES.find((l) => l.room === room && l.i === index) || null; }
export const VOICE_FILE = (id, lang, tom = false) => `assets/voice/${tom ? 'tom/' : ''}${lang}/${id}.mp3`;
export const VOICE_META = {
  engine: 'edge-tts',
  ptVoice: 'pt-PT-DuarteNeural',
  enVoice: 'en-GB-RyanNeural',
  rate: '-8%',
  pitch: '-4Hz',
  format: 'mp3 48kbps mono',
  note: "To replace a line with Tom's recording, save it as assets/voice/tom/<lang>/<id>.mp3 (same id). No code change needed.",
};
