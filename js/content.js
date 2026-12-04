// Content for the showroom (revised brief). EN = source, PT = PT-DRAFT (to be checked by a native speaker).
// Strings support **bold**, *italic* and [placeholders to confirm]. NO PRICES anywhere (per brief).
import { contactLine } from './config.js?v=0.6.4.1';
const L = (en, pt) => ({ en, pt });
const UL = (en, pt) => ({ en: [{ ul: en }], pt: [{ ul: pt }] });
const P = (en, pt) => ({ en: [en], pt: [pt] });

export const UI = {
  pt: {
    brand: 'Showroom de Serviços', draft: 'rascunho', open: 'Abrir detalhes', close: 'Fechar', back: 'Voltar',
    help: 'Ande, ou toque no ponto de informação. Numa sala, comece o processo para a ver explicar-se.',
    helpTouch: 'Segure o manípulo para andar e virar; no ecrã, deslize e mantenha para continuar a olhar. Toque no ponto de informação; numa sala, comece o processo.',
    walk: 'Andar', orbit: 'Orbitar', smooth: 'Suave', fast: 'Rápido', presentation: 'Apresentação', quality: 'Qualidade', settings: 'Definições', sensitivity: 'Sensibilidade', walkSpeed: 'Velocidade a pé',
    guide: 'Leve-me lá', start: 'Começar o processo', soon: 'Começar o processo · em breve', skip: 'Saltar', replay: 'Repetir', pause: 'Pausa', resume: 'Continuar',
    tapRoom: 'Toque numa sala do modelo.', infoChoose: 'Escolha uma sala', infoHint: 'Toque numa sala no modelo.', infoGo: 'Ir agora', infoWalk: 'Ir a pé', presets: { exterior: 'Exterior', reception: 'Receção', design: 'Desenho e 3D', animation: 'Animação', planning: 'Planeamento', websites: 'Sítios web', rental: 'Aluguer', abundia: 'Abundia', days: '365 Days', workshop: 'Oficina', work: 'Escavadora / Pátio' },
    // v0.6.3 guided journey + 365 cards (PT-DRAFT, native check)
    journeyQ: 'Como quer visitar?', journeySub: 'Uma viagem guiada pelas salas, ou ande à vontade. Pode mudar a qualquer momento.', journeyStart: 'Começar a viagem', journeyFree: 'Explorar livremente', jNext: 'Próxima sala', jInfo: 'Ponto de informação', jEnd: 'Terminar a viagem', jPaused: 'Viagem em pausa · ande à vontade', jOn: 'Viagem guiada', jDone: 'Voltar ao início', infoNear: 'Escolher uma sala no modelo', cards365: 'Ver os cartões 365', infoPick: 'Toque numa sala do modelo e escolha: ir agora ou ir a pé.',
    speakOn: 'Ler em voz alta', speakOff: 'Silenciar',   // v0.6.4.1 PT-DRAFT
    flow: ['Modelo 3D da casa', 'Desenhos', 'Lista de corte', 'Materiais'], hourmeter: 'Conta-horas: as horas de aluguer leem-se no conta-horas da máquina.',
  },
  en: {
    brand: 'Services Showroom', draft: 'draft', open: 'Open details', close: 'Close', back: 'Back',
    help: 'Walk, or tap the information point. In a room, start the process to see it explain itself.',
    helpTouch: 'Hold the stick to walk and turn; on the screen, slide and hold to keep looking. Tap the information point; in a room, start the process.',
    walk: 'Walk', orbit: 'Orbit', smooth: 'Smooth', fast: 'Fast', presentation: 'Presentation', quality: 'Quality', settings: 'Settings', sensitivity: 'Sensitivity', walkSpeed: 'Walking speed',
    guide: 'Guide me', start: 'Start the process', soon: 'Start the process · coming soon', skip: 'Skip', replay: 'Replay', pause: 'Pause', resume: 'Resume',
    tapRoom: 'Tap a room on the model.', infoChoose: 'Choose a room', infoHint: 'Tap a room on the model.', infoGo: 'Go there now', infoWalk: 'Walk there', presets: { exterior: 'Exterior', reception: 'Reception', design: 'Design & 3D', animation: 'Animation', planning: 'Planning', websites: 'Websites', rental: 'Digger rental', abundia: 'Abundia', days: '365 Days', workshop: 'Workshop', work: 'Digger work / Yard' },
    // v0.6.3 guided journey + 365 cards
    journeyQ: 'How would you like to visit?', journeySub: 'A guided journey through the rooms, or walk freely. You can switch at any time.', journeyStart: 'Start the journey', journeyFree: 'Explore freely', jNext: 'Next room', jInfo: 'Back to the info point', jEnd: 'End the journey', jPaused: 'Journey paused · walk freely', jOn: 'Guided journey', jDone: 'Back to the start', infoNear: 'Choose a room on the model', cards365: 'See the 365 cards', infoPick: 'Tap a room on the model, then choose: go there now or walk there.',
    speakOn: 'Read aloud', speakOff: 'Mute',
    flow: ['3D house model', 'Drawings', 'Cut list', 'Materials'], hourmeter: 'Hour meter: hire hours are read from the machine’s hour meter.',
  },
};

// rooms shown on the information point (id = preset key)
export const ROOMS = {
  design: L('House design & 3D', 'Desenho de casas e 3D'), animation: L('Animation', 'Animação'), planning: L('Project planning', 'Planeamento de projeto'),
  websites: L('Websites & Aperto', 'Sítios web e Aperto'), rental: L('Digger rental desk', 'Balcão de aluguer da escavadora'), abundia: L('Abundia (courtyard)', 'Abundia (pátio)'),
  days: L('365 Days', '365 Days'), workshop: L('Metal workshop', 'Oficina de metal'), work: L('Digger work & yard', 'Escavadora e pátio de trabalho'), reception: L('Reception', 'Receção'),
};

// Short tags for the miniature labels (the card still uses ROOMS)
export const ROOM_TAG = {
  reception: L('Reception', 'Receção'), design: L('Design & 3D', 'Desenho e 3D'), animation: L('Animation', 'Animação'),
  planning: L('Planning', 'Planeamento'), websites: L('Websites', 'Sítios web'), rental: L('Rental', 'Aluguer'),
  nursery: L('Nursery', 'Viveiro'), abundia: L('Abundia', 'Abundia'), days: L('365 Days', '365 Days'),
  workshop: L('Workshop', 'Oficina'), work: L('Yard', 'Pátio'),
};


export const ROOM_LINE = {
  reception: L('Welcome desk and the way into Aperto Plaza.', 'A receção e a entrada do Aperto Plaza.'),
  design: L('House design and 3D walkthroughs.', 'Desenho de casas e visitas virtuais 3D.'),
  animation: L('Moving pictures that explain a house.', 'Imagens em movimento que explicam uma casa.'),
  planning: L('Drawings, licences and the path to a building permit.', 'Desenhos, licenças e o caminho até ao licenciamento.'),
  websites: L('Sites and the Aperto platform.', 'Sítios web e a plataforma Aperto.'),
  rental: L('Hire the digger for a day or a job.', 'Aluguer da escavadora para um dia ou uma obra.'),
  nursery: L('Young plants in the courtyard garden.', 'Plantas jovens no jardim do pátio.'),
  abundia: L('A table-map of the land and the homestead idea.', 'Um mapa da terra e da ideia de autosuficiência.'),
  days: L('A year of food, water and simple living.', 'Um ano de comida, água e vida simples.'),
  workshop: L('Metal work, repairs and making things.', 'Trabalho em metal, reparações e fabrico.'),
  work: L('The digger at work in the yard.', 'A escavadora a trabalhar no pátio.'),
};


const OFFICIAL = (en, pt) => ({ k: 'official', h: L('Official plans', 'Projetos oficiais'), b: P(en, pt) });
const what = (en, pt) => ({ k: 'what', h: L('What I do', 'O que faço'), b: P(en, pt) });
const poss = (en, pt) => ({ k: 'poss', h: L('Possibilities', 'Possibilidades'), b: UL(en, pt) });

export const ITEMS = {
  reception: {
    title: L('Reception', 'Receção'),
    short: L(
      `Welcome. I’m glad you’re here. This is Ingo Diederich’s workshop and office — friends call him Tom. The building itself is a 3D walkthrough, the same kind he makes for a house. The information point will show you the way: offices to one side, the workshop and yard to the other.`,
      `Bem-vindos. É um gosto tê-los aqui. Esta é a oficina e o escritório de Ingo Diederich — os amigos chamam-lhe Tom. O próprio edifício é uma visita virtual 3D, do mesmo tipo que ele faz para uma casa. O ponto de informação mostra o caminho: os escritórios de um lado, a oficina e o pátio do outro.`),
    sections: [
      { k: 'more', h: L('Welcome', 'Bem-vindos'), b: P(
        `Walk wherever you like, or tap a room on the information point and it will take you there. In the offices you’ll find design, 3D, animation, planning, websites, and digger hire. Across the courtyard are the homestead room, the metal workshop, and the yard where the machine works. Click a picture or a tool and it comes forward; click again for the full story.`,
        `Andem por onde quiserem, ou toquem numa sala no ponto de informação e ele leva-vos lá. Nos escritórios encontram o desenho, o 3D, a animação, o planeamento, os sítios web e o aluguer da escavadora. Do outro lado do pátio ficam a sala da autosuficiência, a oficina de metal e o pátio onde a máquina trabalha. Cliquem num quadro ou numa ferramenta e ele aproxima-se; cliquem outra vez para a história completa.`) },
      { k: 'contact', h: L('Contact', 'Contacto'), b: { en: [contactLine('en')], pt: [contactLine('pt')] } },
    ], visuals: [],
  },
  info: {
    title: L('Information point', 'Ponto de informação'),
    short: L(`This is a miniature of Aperto Plaza. Tap it to open the roofs and choose a room: go there at once, or walk with a guide. Offices on the left, courtyard in the middle, workshop and yard on the right.`,
      `Esta é uma miniatura do Aperto Plaza. Toquem para abrir os telhados e escolher uma sala: ir agora, ou ir a pé com um guia. Escritórios à esquerda, pátio ao meio, oficina e pátio de trabalho à direita.`),
    sections: [{ k: 'dir', h: L('Directory', 'Diretório'), b: UL(
      [`**Offices:** house design and 3D walkthroughs · animation · project planning · websites and Aperto · digger rental (machine only).`, `**Courtyard:** the garden nursery, with plants for abundance, and the Abundia corner, a community map for sharing what the land gives.`, `**Workshop wing:** 365 Days, a journey toward self-sufficiency · metal workshop (welding, blacksmithing, copper, mechanics) · digger work and the yard (earthworks with an operator).`],
      [`**Escritórios:** desenho de casas e visitas virtuais 3D · animação · planeamento de projeto · sítios web e Aperto · aluguer da escavadora (só a máquina).`, `**Pátio:** o viveiro, com plantas para a abundância, e o canto Abundia, um mapa da comunidade para partilhar o que a terra dá.`, `**Ala da oficina:** 365 Days, um caminho para a autosuficiência · oficina de metal (soldadura, forja, cobre, mecânica) · trabalho com a escavadora e o pátio (movimentação de terras com operador).`]) }], visuals: [],
  },
  design: {
    title: L('House and project design & 3D walkthroughs', 'Desenho de casas e projetos e visitas virtuais 3D'),
    short: L(`I design the project with the client, then build a full 3D model and a walkthrough you can open on a phone or a computer. You walk the rooms, check the light and the sizes, and agree the design before anyone builds.`,
      `Desenho o projeto com o cliente e depois construo um modelo 3D completo e uma visita virtual, que se abre no telemóvel ou no computador. Percorre-se as divisões, vê-se a luz e as medidas, e acorda-se o desenho antes de se começar a construir.`),
    sections: [
      what(`I take the measurements when the job needs it, listen to the client, and work the project out in detail: layout, rooms, openings, materials and how it all fits together. Then I build a 3D model to scale and a walkthrough, so the client, an advisory office and the architect all look at the same thing. I also make still views and 3D floor plans. I am not an architect and I do not sign official plans.`,
        `Faço as medições quando o trabalho o pede, oiço o cliente e desenvolvo o projeto em pormenor: organização, divisões, vãos, materiais e o modo como tudo encaixa. Depois construo um modelo 3D à escala e uma visita virtual, para que o cliente, um escritório de aconselhamento e o arquiteto vejam a mesma coisa. Faço também imagens fixas e plantas 3D. Não sou arquiteto e não assino projetos oficiais.`),
      poss([`A 3D model and walkthrough built from drawings that already exist.`, `Design, drawings and 3D for a new house or an extension.`, `A full project: visits, measurements, design, walkthrough, and detailed planning.`, `Interiors, exteriors, and 3D floor plans.`, `Design studies so a client can compare two options from the inside.`],
        [`Um modelo 3D e uma visita virtual a partir de desenhos que já existem.`, `Desenho, desenhos técnicos e 3D para uma casa nova ou uma ampliação.`, `Um projeto completo: visitas, medições, desenho, visita virtual e planeamento pormenorizado.`, `Interiores, exteriores e plantas 3D.`, `Estudos de desenho para o cliente comparar duas opções a partir do interior.`]),
      OFFICIAL(`A licensed architect reviews and signs the official project. A structural engineer is used when the project requires one. I adapt the model and the drawings if they ask for a change.`,
        `Um arquiteto habilitado revê e assina o projeto oficial. Recorre-se a um engenheiro estrutural quando o projeto o exigir. Adapto o modelo e os desenhos se pedirem uma alteração.`),
    ], visuals: ['houseExt', 'houseInt', 'housePlan', 'phoneIcon'],
  },
  animation: {
    title: L('Animation', 'Animação'),
    short: L(`I also make short 3D animations: a house turning in the light, a walk through the rooms, or a simple film of a site. It is a way to feel the project when you cannot be there.`,
      `Também faço animações 3D curtas: uma casa a girar na luz, um percurso pelas divisões, ou um pequeno filme de um terreno. É uma forma de sentir o projeto quando não se pode estar lá.`),
    sections: [
      what(`Besides the interactive walkthrough, I produce short 3D films and moving views of a house or a plot. This sits in the same skill as the walkthroughs (video and animation production). A still, a 360° view, a walkthrough or a short animation can be chosen to suit the client.`,
        `Para além da visita virtual interativa, produzo filmes 3D curtos e vistas em movimento de uma casa ou de um lote. Isto pertence à mesma competência das visitas virtuais (produção de vídeo e animação). Pode escolher-se uma imagem fixa, uma vista a 360°, uma visita virtual ou uma animação curta, conforme o cliente.`),
      { k: 'poss', h: L('Possibilities', 'Possibilidades'), b: P(`A short orbit of the house, a walk-through film, a 360° view, or a simple site animation. Useful when a client or a colleague is far away and needs to feel the place in a few minutes.`,
        `Uma órbita curta da casa, um filme do percurso, uma vista a 360°, ou uma animação simples do terreno. Útil quando um cliente ou um colega está longe e precisa de sentir o lugar em poucos minutos.`) },
    ], visuals: ['houseExt', 'houseInt'],
  },
  planning: {
    title: L('Project planning — drawings, cut lists, materials, tools', 'Planeamento de projeto — desenhos, listas de corte, materiais, ferramentas'),
    short: L(`I plan the project all the way through: detailed drawings, a cut list, and lists of materials and tools. The client, the carpenter and the architect can work from the same numbers.`,
      `Planeio o projeto de ponta a ponta: desenhos pormenorizados, lista de corte e listas de materiais e ferramentas. O cliente, o carpinteiro e o arquiteto podem trabalhar a partir dos mesmos números.`),
    sections: [
      what(`After the design is agreed, I work out the construction in detail. That can include dimensioned drawings, a timber or materials cut list, a stock order, a connections and fixings list, a bill of materials, and a tools and consumables list. The aim is a buildable package, not just a pretty picture.`,
        `Depois de acordado o desenho, desenvolvo a construção em pormenor. Isso pode incluir desenhos cotados, uma lista de corte de madeira ou de materiais, uma encomenda de stock, uma lista de ligações e fixações, uma lista de materiais e uma lista de ferramentas e consumíveis. O objetivo é um conjunto construtível, e não apenas uma imagem bonita.`),
      poss([`A complete planning package with the 3D design, so the walkthrough and the lists match.`, `Planning only, if the design already exists and needs to be turned into lists and drawings.`, `A clear file for the architect and for quotes from suppliers or builders.`, `Updates when the client or the architect changes a size or a detail.`],
        [`Um pacote completo de planeamento com o desenho 3D, para que a visita virtual e as listas coincidam.`, `Apenas o planeamento, se o desenho já existir e for preciso transformá-lo em listas e desenhos.`, `Um processo claro para o arquiteto e para orçamentos de fornecedores ou construtores.`, `Atualizações quando o cliente ou o arquiteto altera uma medida ou um pormenor.`]),
      OFFICIAL(`The architect remains responsible for the official project and for any structural calculation that the law requires.`, `O arquiteto continua responsável pelo projeto oficial e por qualquer cálculo estrutural que a lei exija.`),
    ], visuals: ['sheetPlan', 'sheetCut', 'sheetMat', 'flow'],
  },
  websites: {
    title: L('Websites and Aperto', 'Sítios web e Aperto'),
    short: L(`I design and build websites and web apps. Aperto is my platform for verified professional trades — a place to find people who actually trained for the work.`,
      `Desenho e construo sítios e aplicações web. Aperto é a minha plataforma para ofícios profissionais verificados — um sítio para encontrar pessoas que realmente se formaram para o trabalho.`),
    sections: [
      what(`I plan, design and programme websites and web apps, from a clear one-page site to a small business site or a tool that works on a phone. Aperto is a separate brand I am building: a marketplace for verified trades and services, starting in Beira Interior. The idea is trust — a listed welder, carpenter or operator should have real training, not just a claim. Aperto is in private preview and is not launched yet. It is not the same thing as Abundia, which is a community map (you will see that in the courtyard).`,
        `Planeio, desenho e programo sítios e aplicações web, desde um sítio de uma página até um sítio de pequena empresa ou uma ferramenta que funcione no telemóvel. Aperto é uma marca à parte que estou a construir: uma plataforma para ofícios e serviços verificados, a começar pela Beira Interior. A ideia é a confiança — um soldador, um carpinteiro ou um operador na lista deve ter formação real, e não apenas uma afirmação. O Aperto está em pré-visualização privada e ainda não foi lançado. Não é a mesma coisa que a Abundia, que é um mapa da comunidade (vê-se no pátio).`),
      poss([`A simple one-page site for a small office or a tradesperson, in Portuguese and English if needed.`, `A small business website with several pages and a contact form, that works well on a phone.`, `A shop or a small web app, quoted after a clear brief.`, `In time, Aperto as a way to find verified people for a job. That is a future option, not something I am offering as live today.`],
        [`Um sítio simples de uma página para um pequeno escritório ou um profissional, em português e inglês se for preciso.`, `Um sítio de pequena empresa, com várias páginas e um formulário de contacto, que funcione bem no telemóvel.`, `Uma loja ou uma pequena aplicação web, orçamentada após um briefing claro.`, `Com o tempo, o Aperto como forma de encontrar pessoas verificadas para um trabalho. É uma opção futura, não é algo que eu esteja a oferecer como já disponível.`]),
    ], visuals: ['siteMock', 'aperto'],
  },
  rental: {
    title: L('Digger rental desk (machine only)', 'Balcão de aluguer da escavadora (só a máquina)'),
    short: L(`You can hire the mini-digger and operate it yourself. Hours are read from the hour meter when you take it and when you bring it back. Fuel is on the renter.`,
      `Pode alugar-se a mini-escavadora e operá-la. As horas leem-se no conta-horas quando se leva e quando se devolve. O combustível fica a cargo de quem aluga.`),
    sections: [
      what(`I rent a new Rippa R10 mini-digger, about 1 tonne, with a Kubota diesel engine. It comes with a digging bucket, a hydraulic grapple, a cleaning bucket and a rake. It is well suited to rural land, gardens and tight sites, and it arrives on a trailer. This desk is for **hire without an operator**: the renter drives the machine. Bare hire without an operator does not need a contractor’s licence. Insurance and a short written agreement are part of doing this properly; that side is still being put in place, and I will only hire the machine out when it is covered.`,
        `Alugo uma mini-escavadora Rippa R10 nova, de cerca de 1 tonelada, com motor diesel Kubota. Vem com balde de escavação, garra hidráulica, balde de limpeza e ancinho. Serve bem terrenos rurais, jardins e espaços apertados, e chega em reboque. Este balcão é para o **aluguer sem operador**: quem aluga é quem conduz a máquina. O aluguer sem operador não exige alvará de empreiteiro. O seguro e um acordo escrito curto fazem parte de o fazer bem; esse lado está a ser regularizado, e só alugo a máquina quando estiver coberta.`),
      poss([`Hire by the hour or by the day, counted on the hour meter.`, `Delivery there and back, when agreed.`, `Attachments included as listed above.`, `If you need the work done for you, that is the digger stall in the workshop and the yard, not this desk.`],
        [`Aluguer à hora ou ao dia, contado no conta-horas.`, `Entrega, ida e volta, quando se acordar.`, `Acessórios incluídos, como acima.`, `Se precisar que o trabalho seja feito por mim, isso fica na baía da escavadora na oficina e no pátio, não neste balcão.`]),
    ], visuals: ['attach', 'hourMeter'],
  },
  abundia: {
    title: L('Abundia — community corner', 'Abundia — o canto da comunidade'),
    short: L(`Abundia is my contribution to the community: a map for sharing what the land gives. Abundance and *dia* — a day full of abundance that we create together, every day.`,
      `A Abundia é a minha contribuição para a comunidade: um mapa para partilhar o que a terra dá. Abundance e *dia* — um dia cheio de abundância que criamos juntos, todos os dias.`),
    sections: [
      { k: 'what', h: L('What it is', 'O que é'), b: P(`Abundia is a community foraging and sharing map you can use on a phone. The name joins *abundance* and the Portuguese word *dia*, a day. In my words: it is a day full of abundance, and this is what together we make happen, and together we can create this abundance every day. It is not a shop, and it is not Aperto. Aperto is for verified paid trades. Abundia is for neighbours who want to share.`,
        `A Abundia é um mapa comunitário de partilha e de descoberta de plantas, que se usa no telemóvel. O nome junta *abundance* e a palavra portuguesa *dia*. Nas minhas palavras: é um dia cheio de abundância, e é isto que juntos fazemos acontecer, e juntos podemos criar esta abundância todos os dias. Não é uma loja, e não é o Aperto. O Aperto é para ofícios pagos e verificados. A Abundia é para vizinhos que queiram partilhar.`) },
      { k: 'can', h: L('What you can do', 'O que se pode fazer'), b: UL([`Mark a wild find, and share it or keep it private.`, `Share or trade garden and homestead produce, and write to the other person inside the app.`, `Learn plants with care: take only what you need, leave plenty for the plants, the animals and the next person, and do not eat a plant if you are not sure of it.`],
        [`Marcar um achado silvestre, e partilhá-lo ou mantê-lo privado.`, `Partilhar ou trocar produtos da horta e da quinta, e escrever à outra pessoa dentro da aplicação.`, `Aprender plantas com cuidado: levar só o que se precisa, deixar bastante para as plantas, os animais e a pessoa seguinte, e não comer uma planta de que não se tenha a certeza.`]) },
      { k: 'journey', h: L('The journey', 'A jornada'), b: P(`This map sits inside a longer journey, 365 Days to Freedom and Abundance, which has its own room in the workshop wing. Some pieces of Abundia are still ahead. I will not pretend they are already here.`,
        `Este mapa faz parte de um caminho mais longo, 365 Days to Freedom and Abundance, que tem a sua própria sala na ala da oficina. Algumas partes da Abundia ainda vêm a caminho. Não vou fingir que já estão aqui.`) },
    ], visuals: ['mapPic'],
  },
  days: {
    title: L('365 Days to Freedom and Abundance', '365 Days to Freedom and Abundance'),
    short: L(`365 Days to Freedom and Abundance is my homestead journey, here as a walkable room with the same content as the website: the day counter, the Ladder of Freedom, the eight journeys, every tracked item, this week’s news, and the needs list. Day by day, the dependence fades away.`,
      `365 Days to Freedom and Abundance é a minha jornada na quinta, aqui numa sala onde se anda, com o mesmo conteúdo do sítio: o contador dos dias, a Escada da Liberdade, as oito jornadas, todos os itens acompanhados, as notícias da semana e a lista de necessidades. Dia após dia, a dependência desvanece-se.`),
    sections: [
      { k: 'what', h: L('What it is', 'O que é'), b: P(`A real journey, started on 11 December 2026, toward more independence and healthier food, not as a story of sacrifice but as a way to regain choice. The motto is: “Day by day, the dependence fades away.” I grow and make food, learn from the land, and look for genuine alternatives — home-grown and home-produced food, local organic food, other homesteaders, seasonal resources, preservation, and cooperation. Every replacement should leave life richer, not poorer.`,
        `Uma jornada real, começada a 11 de dezembro de 2026, rumo a mais independência e a uma alimentação mais saudável, não como uma história de sacrifício, mas como uma forma de recuperar a escolha. O lema é: “Day by day, the dependence fades away.” (Dia após dia, a dependência desvanece-se.) Cultivo e faço comida, aprendo com a terra, e procuro alternativas genuínas — alimentos cultivados e feitos em casa, comida biológica local, outros quintas, recursos da estação, conservação e cooperação. Cada substituição deve deixar a vida mais rica, não mais pobre.`) },
      { k: 'land', h: L('On this land', 'Nesta terra'), b: P(`The homestead in the Monsanto area is about a hectare. Trees and plants already on the land include orange, grape, apple, pear, quince, pomegranate, blackberry, prickly pear, olive and Oldham’s bamboo, with herbs such as yarrow, mugwort, thyme and lemongrass. I have been studying biogas for cooking. A separate digester, fed with manure and kitchen scraps, looks more worthwhile than converting a small septic tank — that is a plan I am working with, not something I will show as already finished.`,
        `A quinta na zona de Monsanto tem cerca de um hectare. Árvores e plantas que já estão na terra incluem laranjeira, videira, macieira, pereira, marmeleiro, romãzeira, silva, figueira-da-índia, oliveira e bambu-de-Oldham, com ervas como milefólio, artemísia, tomilho e erva-príncipe. Tenho estudado o biogás para cozinhar. Um digestor à parte, alimentado com estrume e restos de cozinha, parece mais vantajoso do que converter uma fossa pequena — é um plano com o qual estou a trabalhar, não algo que eu vá mostrar como já concluído.`) },
      { k: 'ladder', h: L('The ladder', 'A escada'), b: P(`The public Ladder of Freedom has six rungs, from Awareness at the bottom up through Self-reliance, Resilience, Skills and Options to Freedom. Beside it is the Transformation meter — 48% on the published public snapshot. The aim is not to judge anyone. The aim is to see clearly, and to take the next honest step.`,
        `A Escada da Liberdade pública tem seis degraus, da Consciência no fundo, pela Autossuficiência, a Resiliência, as Competências e as Opções, até à Liberdade. Ao lado fica o medidor de Transformação — 48% no retrato público publicado. O objectivo não é julgar ninguém. É ver com clareza e dar o próximo passo honesto.`) },
    ], visuals: [],
  },
  workshop: {
    title: L('Workshop — welding, metalwork, blacksmithing, copper, mechanics', 'Oficina — soldadura, metalurgia, forja, cobre, mecânica'),
    short: L(`A full workshop: welding, metalwork, blacksmithing, copper and mechanics. I trained as a welder and a coppersmith, and I have worked on machines all my life. What is designed in the office can also be made by hand here.`,
      `Uma oficina completa: soldadura, metalurgia, forja, cobre e mecânica. Formei-me como soldador e latoeiro de cobre, e trabalho em máquinas há toda a vida. O que se desenha no escritório também se pode fazer à mão aqui.`),
    sections: [
      what(`I am a trained welder and coppersmith, and a mechanic. In this hall I can weld and fabricate, work metal at the forge, make and repair copper work, and mend machines. That making knowledge also goes back into the way I design and plan a building. I only take work I am qualified and insured to do.`,
        `Sou soldador e latoeiro de cobre de formação, e mecânico. Nesta nave posso soldar e fabricar, trabalhar o metal na forja, fazer e reparar trabalhos em cobre, e arranjar máquinas. Esse saber de oficina também volta à forma como desenho e planeio uma construção. Só aceito trabalho para o qual esteja habilitado e segurado.`),
      poss([`Custom metal parts and repairs for a building project.`, `Blacksmithing and general metalwork.`, `Copper work.`, `Mechanical repairs on tools and machines.`, `A detail that has to be made, not only drawn — then handed to the architect if it belongs in an official project.`],
        [`Peças metálicas à medida e reparações para um projeto de construção.`, `Forja e metalurgia em geral.`, `Trabalho em cobre.`, `Reparações mecânicas de ferramentas e máquinas.`, `Um pormenor que tem de ser feito, e não apenas desenhado — e depois entregue ao arquiteto se pertencer a um projeto oficial.`]),
    ], visuals: [],
  },
  work: {
    title: L('Digger work stall and yard (with operator)', 'Baía da escavadora e pátio (com operador)'),
    short: L(`Here the digger works: earthworks and site preparation, with me on the machine. Trenches, access, gardens, moving soil, gravel or rubble, and getting a plot ready.`,
      `Aqui a escavadora trabalha: movimentação de terras e preparação de terreno, comigo à máquina. Valas, acessos, jardins, movimentação de terra, gravilha ou entulho, e preparação de um lote.`),
    sections: [
      what(`I do earthworks and site preparation with the same new Rippa R10, about 1 tonne, operating it myself (or with a trained operator). This stall and the yard are for **work done for you**, not for hiring the machine on its own — that is the rental desk in the office. The machine is suited to rural land, gardens and tight sites, and it comes on a trailer. This work is offered within the activity I have registered. Some construction work may need further licences or insurance, which I am putting in place. I will only take a job I am properly covered to do.`,
        `Faço movimentação de terras e preparação de terreno com a mesma Rippa R10 nova, de cerca de 1 tonelada, operando-a eu próprio (ou com um operador habilitado). Esta baía e o pátio são para **trabalho feito para si**, não para o aluguer da máquina sozinha — isso fica no balcão de aluguer, no escritório. A máquina serve terrenos rurais, jardins e espaços apertados, e vem em reboque. Este trabalho é oferecido no âmbito da atividade que tenho registada. Alguns trabalhos de construção podem exigir licenças ou seguros adicionais, que estou a regularizar. Só aceito um trabalho para o qual esteja devidamente coberto.`),
      poss([`Trenches, small platforms and access.`, `Gardens and tight sites.`, `Moving soil, gravel or rubble, and clearing.`, `Getting land ready for a later build, once the permits allow work on site.`],
        [`Valas, pequenas plataformas e acessos.`, `Jardins e espaços apertados.`, `Movimentação de terra, gravilha ou entulho, e limpeza.`, `Preparação do terreno para uma obra posterior, quando as licenças permitirem trabalho no local.`]),
    ], visuals: ['attach'],
  },
};

// ---- process animations: design office (beats from the brief, §14.2) ----
export const DESIGN_STORY = [
  { t: 2.0, en: 'I start on the land, and I measure.', pt: 'Começo na terra, e meço.' },
  { t: 7.0, en: 'The measures become ideas on paper.', pt: 'As medidas tornam-se ideias no papel.' },
  { t: 12.0, en: 'The sketches rise into a 3D model.', pt: 'Os esboços erguem-se num modelo 3D.' },
  { t: 17.0, en: 'From the model, the drawings appear.', pt: 'Do modelo, surgem os desenhos.' },
  { t: 22.0, en: 'The drawings fly out to every trade.', pt: 'Os desenhos voam para cada ofício.' },
  { t: 27.0, en: 'Foundation, frame and roof come together.', pt: 'Fundação, estrutura e telhado juntam-se.' },
  { t: 32.0, en: 'Windows, services and rooms fall into place.', pt: 'Janelas, instalações e divisões encaixam-se.' },
  { t: 37.0, en: 'And here is the house, ready to walk.', pt: 'E aqui está a casa, pronta a percorrer.' },
];


// ---------------- v0.5.1: roundhouse project (door in the Design & 3D room). No client name, no address, no prices. ----------------
ITEMS.roundhouse = {
  title: L('Roundhouse project', 'Projeto casa redonda'),
  short: L(`A round house with a wide, sloping roof, planned in Beira Baixa. Step through the door: turn it, zoom it, watch it go up piece by piece, and see how it is done.`,
    `Uma casa redonda com um telhado amplo e inclinado, planeada na Beira Baixa. Entre pela porta: rode-a, amplie-a, veja-a a crescer peça a peça e perceba como é feita.`),
  sections: [
    { k: 'what', h: L('The project', 'O projeto'), b: P(`A round house with a 10 m wall of earth on a timber frame, under a large green mono-pitch roof that stands on its own posts. It is a real design for Beira Baixa, shown here as a 3D model you can turn and walk into. It is a model for presentation, not for construction.`,
      `Uma casa redonda com uma parede de terra de 10 m sobre estrutura de madeira, sob um grande telhado verde de uma só água, assente em pilares próprios. É um projeto real para a Beira Baixa, mostrado aqui como um modelo 3D que se pode rodar e percorrer. É um modelo para apresentação, não para construção.`) },
    { k: 'poss', h: L('How it is done', 'Como é feito'), b: UL([`**Measured:** the place and the main sizes are agreed with the client.`, `**Designed:** the sizes become a timber frame, a round wall and a roof.`, `**Modelled:** a full 3D model to scale, with rooms, doors and furniture.`, `**Brought to life:** it goes up piece by piece, the sun crosses it, the doors open.`],
      [`**Medido:** o local e as medidas principais são combinados com o cliente.`, `**Desenhado:** as medidas tornam-se uma estrutura de madeira, uma parede redonda e um telhado.`, `**Modelado:** um modelo 3D completo, à escala, com divisões, portas e móveis.`, `**Posto a viver:** cresce peça a peça, o sol atravessa-o, as portas abrem-se.`]) },
  ], visuals: [],
};
ROOMS.roundhouse = L('Roundhouse project (Design & 3D)', 'Projeto casa redonda (Desenho e 3D)');
Object.assign(UI.pt, { rhOpen: 'Entrar na casa redonda', rhDetails: 'Detalhes', rhClose: 'Voltar ao Aperto Plaza', rhLoading: 'A abrir a casa redonda…' });
Object.assign(UI.en, { rhOpen: 'Enter the roundhouse', rhDetails: 'Details', rhClose: 'Back to Aperto Plaza', rhLoading: 'Opening the roundhouse…' });

// ---------------- v0.3: garden nursery, basket, landing (EN + PT-DRAFT) ----------------
import { PLANTS, NURSERY } from './plants.js?v=0.6.4.1';
PLANTS.forEach((p) => { ITEMS['plant_' + p.id] = { title: p.title, short: p.short, sections: p.sections, visuals: [], plant: p }; });
ROOMS.nursery = L('Garden nursery (courtyard)', 'Viveiro (pátio)'); ROOMS.abundia = L('Abundia corner (courtyard)', 'Canto Abundia (pátio)');
ITEMS.nursery = { title: NURSERY.title, short: NURSERY.short, sections: [], visuals: [] };
Object.assign(UI.pt, {
  addBasket: 'Adicionar ao cesto', inBasket: 'No cesto', basket: 'Cesto', basketEmpty: 'O cesto está vazio. Toque numa planta do viveiro e adicione-a.',
  remove: 'Remover', order: 'Encomendar', orderTitle: 'Pedido de encomenda', backBasket: '‹ Voltar ao cesto',
  fName: 'Nome', fContact: 'Telefone ou e-mail', fPlace: 'Localidade', fWay: 'Como prefere receber', fPick: 'Levantar no viveiro', fDeliver: 'Entrega (a combinar)', fNote: 'Nota (opcional)',
  prepare: 'Preparar pedido', summary: 'Resumo do pedido', reqNote: 'Isto é um pedido, não uma compra. Não há pagamento aqui. Confirmamos a disponibilidade por telefone ou e-mail.',
  sendMail: 'Enviar este pedido por e-mail', newOrder: 'Novo pedido', qty: 'Quantidade', need: 'Preencha o nome e um contacto, por favor.',
  welcomeQ: 'Escolha a língua', enter: 'Entrar', landingSub: 'Uma visita ao edifício: escritórios, viveiro, oficina e pátio.',
});
Object.assign(UI.en, {
  addBasket: 'Add to basket', inBasket: 'In basket', basket: 'Basket', basketEmpty: 'Your basket is empty. Tap a plant in the nursery and add it.',
  remove: 'Remove', order: 'Order', orderTitle: 'Order request', backBasket: '‹ Back to basket',
  fName: 'Name', fContact: 'Phone or e-mail', fPlace: 'Town or village', fWay: 'How would you like it', fPick: 'Collect at the nursery', fDeliver: 'Delivery (to agree)', fNote: 'Note (optional)',
  prepare: 'Prepare request', summary: 'Request summary', reqNote: 'This is a request, not a purchase. No payment is taken here. We will confirm availability by phone or e-mail.',
  sendMail: 'Send this request by e-mail', newOrder: 'New request', qty: 'Quantity', need: 'Please fill in your name and a contact.',
  welcomeQ: 'Choose your language', enter: 'Enter', landingSub: 'A walk through the building: offices, garden nursery, workshop and yard.',
});
UI.pt.presets = { exterior: 'Exterior', reception: 'Receção', design: 'Desenho e 3D', animation: 'Animação', planning: 'Planeamento', websites: 'Sítios web', rental: 'Aluguer', nursery: 'Viveiro', abundia: 'Abundia', days: '365 Days', workshop: 'Oficina', work: 'Escavadora / Pátio' };
UI.en.presets = { exterior: 'Exterior', reception: 'Reception', design: 'Design & 3D', animation: 'Animation', planning: 'Planning', websites: 'Websites', rental: 'Digger rental', nursery: 'Nursery', abundia: 'Abundia', days: '365 Days', workshop: 'Workshop', work: 'Digger work / Yard' };
