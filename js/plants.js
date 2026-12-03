// v0.3 Courtyard garden nursery (viveiro). EN = source, PT = PT-DRAFT (native check). No prices anywhere.
// Plants chosen for the Beira Baixa (granite hillside, hot dry summers, cold nights in winter).
const L = (en, pt) => ({ en, pt });
const S = (h, en, pt) => ({ h, b: { en: [en], pt: [pt] } });
const H = { about: L('The plant', 'A planta'), here: L('For your homestead', 'Para a sua quinta'), care: L('Care', 'Cuidados') };

const plant = (id, kind, latin, title, short, about, here, care) => ({ id, kind, latin, title, short, sections: [S(H.about, ...about), S(H.here, ...here), S(H.care, ...care)], visuals: [] });

export const PLANTS = [
  plant('olive', 'olive', 'Olea europaea', L('Olive tree', 'Oliveira'),
    L('The tree of this landscape. Silver leaves, olives in autumn, and it lives for centuries.', 'A árvore desta paisagem. Folhas prateadas, azeitonas no outono, e vive séculos.'),
    ['An evergreen tree with silver-green leaves. It gives olives for the table and for oil, and it gives shade all year.', 'Uma árvore de folha persistente, verde-prateada. Dá azeitona para a mesa e para azeite, e dá sombra o ano inteiro.'],
    ['It loves the granite slopes, the sun and the dry summers of the Beira Baixa. Once rooted, it needs very little water.', 'Gosta das encostas de granito, do sol e dos verões secos da Beira Baixa. Depois de enraizada, precisa de muito pouca água.'],
    ['Full sun, soil that drains well. Water it in the first two summers. Prune lightly at the end of winter.', 'Sol pleno, solo que drene bem. Regar nos dois primeiros verões. Podar ligeiramente no fim do inverno.']),
  plant('lavender', 'lavender', 'Lavandula stoechas', L('Lavender (rosmaninho)', 'Rosmaninho (lavanda)'),
    L('Wild lavender of the Beira hills: purple flowers in spring, loved by bees.', 'A lavanda brava dos montes da Beira: flores roxas na primavera, adorada pelas abelhas.'),
    ['A small, scented shrub with purple flower heads and little “ears” on top. It flowers from early spring.', 'Um arbusto pequeno e perfumado, com espigas roxas e pequenas “orelhas” no topo. Floresce desde o início da primavera.'],
    ['It grows wild on the poor, stony soils of the region. It likes heat and dry ground.', 'Cresce espontâneo nos solos pobres e pedregosos da região. Gosta de calor e de terra seca.'],
    ['Sun, poor soil, little water. Trim after flowering to keep it compact.', 'Sol, solo pobre, pouca água. Aparar depois da floração para se manter compacto.']),
  plant('fig', 'fig', 'Ficus carica', L('Fig tree', 'Figueira'),
    L('Big leaves, deep shade and sweet figs at the end of summer.', 'Folhas grandes, sombra fresca e figos doces no fim do verão.'),
    ['A generous, fast-growing tree. Many varieties give a small early crop and a main crop in late summer.', 'Uma árvore generosa e de crescimento rápido. Muitas variedades dão uma primeira colheita pequena e a principal no fim do verão.'],
    ['Figs have grown by homestead houses here for generations. It takes the summer heat well.', 'As figueiras crescem junto às casas da quinta, aqui, há gerações. Aguenta bem o calor do verão.'],
    ['Sun and a little shelter. Deep watering in the first summers. Give it room: the roots travel.', 'Sol e algum abrigo. Rega profunda nos primeiros verões. Dar-lhe espaço: as raízes vão longe.']),
  plant('rosemary', 'rosemary', 'Salvia rosmarinus', L('Rosemary', 'Alecrim'),
    L('The kitchen herb that also makes a tough, evergreen hedge.', 'A erva da cozinha que também faz uma sebe resistente e sempre verde.'),
    ['An evergreen herb with needle leaves and pale blue flowers in winter and spring.', 'Uma erva aromática de folha persistente, em agulha, com flores azul-claras no inverno e na primavera.'],
    ['It loves the sun and the dry summers here, and it handles the cold nights.', 'Gosta do sol e dos verões secos daqui, e aguenta as noites frias.'],
    ['Full sun, well-drained soil, very little water once established. Cut sprigs often.', 'Sol pleno, solo bem drenado, muito pouca água depois de instalado. Cortar raminhos com frequência.']),
  plant('pomegranate', 'pomegranate', 'Punica granatum', L('Pomegranate', 'Romãzeira'),
    L('Red flowers in early summer, then red fruit full of seeds in autumn.', 'Flores vermelhas no início do verão e, no outono, romãs cheias de bagos.'),
    ['A small tree or large shrub with glossy leaves, bright red-orange flowers and round fruit.', 'Uma árvore pequena ou arbusto grande, de folhas brilhantes, flores vermelho-alaranjadas e frutos redondos.'],
    ['It likes hot summers and does well in the dry interior. Leaves turn yellow in autumn.', 'Gosta de verões quentes e dá-se bem no interior seco. As folhas ficam amarelas no outono.'],
    ['Sun. Regular water while the fruit grows helps it not to split. Remove suckers at the base.', 'Sol. Rega regular enquanto o fruto cresce, para não rachar. Tirar os rebentos da base.']),
  plant('thyme', 'thyme', 'Thymus mastichina', L('Thyme (bela-luz)', 'Tomilho (bela-luz)'),
    L('A small native thyme with a fresh, lemony scent. Good for the kitchen and for bees.', 'Um tomilho nativo, pequeno, de cheiro fresco a limão. Bom para a cozinha e para as abelhas.'),
    ['A low, woody herb with tiny grey-green leaves and small white flower heads in late spring.', 'Uma erva baixa e lenhosa, com folhas miúdas verde-acinzentadas e pequenas flores brancas no fim da primavera.'],
    ['It grows wild in the granite and scrub of the Beira Interior.', 'Cresce espontâneo no granito e no mato da Beira Interior.'],
    ['Sun, stony soil, almost no water. Do not over-feed it.', 'Sol, solo pedregoso, quase sem água. Não adubar em excesso.']),
  plant('loquat', 'loquat', 'Eriobotrya japonica', L('Loquat', 'Nespereira'),
    L('Evergreen, big leathery leaves, and the first fresh fruit of spring.', 'Sempre verde, de folhas grandes e coriáceas, e a primeira fruta fresca da primavera.'),
    ['A handsome small tree. It flowers in autumn and winter and gives orange fruit in spring.', 'Uma árvore pequena e bonita. Floresce no outono e no inverno e dá frutos cor de laranja na primavera.'],
    ['Common in Portuguese gardens. Plant it in a sunny spot sheltered from hard frost.', 'Comum nos quintais portugueses. Plantar num sítio soalheiro e abrigado das geadas fortes.'],
    ['Sun, some shelter, regular water in the dry months. Thin the fruit for bigger loquats.', 'Sol, algum abrigo, rega regular nos meses secos. Desbastar os frutos para nêsperas maiores.']),
  plant('yarrow', 'yarrow', 'Achillea millefolium', L('Yarrow', 'Milefólio (mil-folhas)'),
    L('Feathery leaves and flat flower heads that bring in the useful insects.', 'Folhas rendilhadas e flores em prato que atraem os insetos úteis.'),
    ['A tough perennial with fine, fern-like leaves and flat clusters of small flowers in summer.', 'Uma vivaz resistente, de folhas finas como fetos e cachos achatados de pequenas flores no verão.'],
    ['It handles drought and poor soil, and it fills gaps in dry beds and meadows.', 'Aguenta a seca e o solo pobre, e preenche espaços em canteiros secos e prados.'],
    ['Sun, little water. Cut the old flower stems to get more flowers.', 'Sol, pouca água. Cortar as hastes velhas para dar mais flores.']),
  plant('bamboo', 'bamboo', 'Fargesia / Phyllostachys', L('Bamboo', 'Bambu'),
    L('Fast green screens and canes for the garden. We suggest clumping kinds.', 'Ecrãs verdes rápidos e canas para a horta. Sugerimos variedades que não alastram.'),
    ['Tall, evergreen grass with hollow canes. Clumping kinds stay where you plant them; running kinds spread.', 'Uma gramínea alta e sempre verde, de canas ocas. As variedades de touceira ficam onde se plantam; as alastrantes espalham-se.'],
    ['It needs water in the summer here. Good for shade, a wind screen, or canes for beans and tomatoes.', 'Aqui precisa de água no verão. Bom para sombra, quebra-vento, ou canas para feijão e tomate.'],
    ['Part shade to sun, regular water. Running kinds only with a root barrier.', 'Meia-sombra a sol, rega regular. As alastrantes só com barreira de raízes.']),
  plant('lemongrass', 'lemongrass', 'Cymbopogon citratus', L('Lemongrass', 'Erva-príncipe'),
    L('A fountain of fresh, lemon-scented leaves for tea and cooking.', 'Uma fonte de folhas frescas a cheirar a limão, para chá e cozinha.'),
    ['A clumping grass with long, scented leaves. Cut the leaves for tea or the base for cooking.', 'Uma gramínea em touceira de folhas longas e perfumadas. Cortam-se as folhas para chá ou a base para cozinhar.'],
    ['It loves the summer heat but not the frost: grow it in a big pot and shelter it in winter.', 'Adora o calor do verão mas não a geada: cultivar num vaso grande e abrigar no inverno.'],
    ['Sun, regular water in summer, a dry rest in winter.', 'Sol, rega regular no verão, descanso seco no inverno.']),
];

export const NURSERY = {
  title: L('Garden nursery', 'Viveiro'),
  tagline: L('Plants for abundance', 'Plantas para a abundância'),
  short: L('Plants chosen and grown by a trained gardener for your homestead. Tap a plant to see it closer.', 'Plantas escolhidas e criadas com formação em jardinagem, para a sua quinta. Toque numa planta para a ver de perto.'),
};
