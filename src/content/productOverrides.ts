/* Texto próprio de cada produto do catálogo de demonstração. O texto por família (productContent.ts) continua valendo
   para produtos novos cadastrados pelo lojista; aqui entram só os que têm ficha própria. A chave é o nome do produto
   em minúsculas. Sem preço: o valor sai sempre do orçamento da loja. */

export type ProductOverride = {
  intro: string[];
  highlights: string[];
  specs: { label: string; value: string }[];
  faq: { q: string; a: string };
};

const spec = (rows: [string, string][]) => rows.map(([label, value]) => ({ label, value }));

const LIST: Record<string, ProductOverride> = {
  'cadeira aurora': {
    intro: [
      'A Cadeira Aurora tem assento levemente curvo e encosto baixo, desenhados para quem fica à mesa por horas sem perder a postura. A estrutura em madeira aparente recebe acabamento natural, que realça o veio e deixa o toque morno.',
      'Funciona sozinha em um canto de leitura ou em conjunto de quatro a oito ao redor da mesa. As linhas retas combinam com ambientes clássicos e contemporâneos.',
    ],
    highlights: ['Assento ergonômico', 'Madeira com acabamento natural', 'Empilhável em uso ocasional', 'Pés com protetor de piso'],
    specs: spec([['Altura total', '82 cm'], ['Altura do assento', '46 cm'], ['Estrutura', 'Madeira maciça de reflorestamento'], ['Assento', 'Madeira ou palha trançada, conforme versão'], ['Peso suportado', 'Até 120 kg'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'A cadeira vem montada?', a: 'Sim. A Aurora segue montada e conferida pela loja, pronta para uso na entrega.' },
  },
  'cozinha planejada linha studio': {
    intro: [
      'A Linha Studio é uma cozinha de marcenaria em módulos contínuos, com portas sem puxador aparente e nichos abertos para o que você usa todo dia. O projeto parte da sua rotina de preparo e da medida real do ambiente.',
      'A pesquisa de acabamentos inclui laminados lisos, lâmina natural e laca fosca, combináveis com bancada em pedra ou quartzo.',
    ],
    highlights: ['Portas com fecho por toque', 'Nichos abertos e fechados', 'Projeto 3D incluído', 'Instalação pela equipe da loja'],
    specs: spec([['Módulos', 'Aéreos, balcões e torre, conforme a planta'], ['Material', 'MDF de alta densidade'], ['Ferragens', 'Corrediças telescópicas com amortecimento'], ['Bancada', 'Pedra, quartzo ou laminado (à parte)'], ['Prazo', 'Em média 40 dias após aprovação'], ['Garantia', 'Conforme termo da loja']]),
    faq: { q: 'Preciso comprar os eletrodomésticos antes?', a: 'Ajuda muito. Com as medidas dos equipamentos, o projeto já nasce com os vãos exatos.' },
  },
  'revestimentos naturais': {
    intro: [
      'A linha de revestimentos naturais reúne pedras, texturas minerais e cerâmicas de acabamento fosco, escolhidas por trazer o ar de matéria bruta para dentro de casa. Cada placa tem variação de tom, o que dá profundidade às paredes.',
      'A loja monta painéis de amostra para você comparar combinações sob a luz do seu ambiente antes de fechar a metragem.',
    ],
    highlights: ['Variação natural de tom', 'Painel de amostra montado', 'Indicação por ambiente', 'Cálculo de metragem com perda'],
    specs: spec([['Formatos', 'Retangulares e quadrados, de pequeno a grande'], ['Acabamento', 'Fosco, escovado e texturizado'], ['Indicação', 'Paredes internas e áreas cobertas'], ['Perda sugerida', '10 a 15%'], ['Rejunte', 'Cor próxima da placa, junta fina'], ['Manutenção', 'Pano úmido e produto neutro']]),
    faq: { q: 'As placas são todas iguais?', a: 'Não. A variação faz parte do material natural; a loja separa lotes para manter uma tonalidade coerente.' },
  },
  'iluminação de interiores': {
    intro: [
      'Este é um projeto de luz completo para residências: luz geral, de tarefa e de destaque, com circuitos separados para ajustar a cena conforme o momento do dia. A equipe indica luminárias, temperatura de cor e posição.',
      'O foco é valorizar texturas, obras e marcenaria sem ofuscar, usando fontes escondidas, fitas de LED e pontos dirigidos.',
    ],
    highlights: ['Luz em três camadas', 'Cenas com dimmer', 'Fitas e spots de LED', 'Planta de pontos elétricos'],
    specs: spec([['Temperatura de cor', '2700 K a 3000 K, com opções de 4000 K'], ['IRC', 'Acima de 90'], ['Controle', 'Dimmer e cenas programáveis'], ['Fontes', 'LED integrado ou substituível'], ['Entrega', 'Planta de pontos e lista de luminárias'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Preciso trocar a fiação?', a: 'Depende da obra. Em reforma, a loja avalia se os circuitos atuais comportam os novos pontos.' },
  },
  'painéis e acabamentos de madeira': {
    intro: [
      'Painéis, forros e revestimentos de madeira para dar calor às paredes e organizar a circulação visual dos ambientes. Há opções lisas, ripadas e com frisos, em lâmina natural ou acabamento amadeirado.',
      'A equipe orienta o sentido das fibras, as juntas e o tratamento de acabamento, para o painel não desalinhar com o tempo.',
    ],
    highlights: ['Lâmina natural ou amadeirado', 'Opções lisas e ripadas', 'Fixação oculta', 'Tratamento contra umidade'],
    specs: spec([['Espessura', '6 a 18 mm, conforme o modelo'], ['Acabamento', 'Verniz fosco, óleo ou laca'], ['Base', 'MDF ou compensado naval'], ['Fixação', 'Cola, trilho oculto ou parafusos'], ['Indicação', 'Áreas internas secas'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Pode ir em parede de banheiro?', a: 'Só nas versões tratadas e longe do contato direto com água. A loja indica a linha certa.' },
  },
  'vidros e esquadrias': {
    intro: [
      'Vidros temperados e esquadrias em alumínio ou madeira, pensados para integrar sala, varanda e jardim sem barreiras visuais. As linhas finas deixam a luz natural entrar e valorizam a vista.',
      'A loja confere vãos, vedação e acústica antes da fabricação e acompanha a instalação para garantir o acabamento.',
    ],
    highlights: ['Perfis finos', 'Vidro temperado ou laminado', 'Vedação acústica', 'Instalação acompanhada'],
    specs: spec([['Vidro', 'Temperado ou laminado, 6 a 10 mm'], ['Perfil', 'Alumínio anodizado ou madeira'], ['Abertura', 'Correr, giro ou pivotante'], ['Vedação', 'Escovas e borrachas EPDM'], ['Medidas', 'Sob projeto'], ['Prazo', 'Em média 30 dias após medição']]),
    faq: { q: 'Preciso medir antes de pedir?', a: 'Sim. A loja envia um técnico para a medição, que define a fabricação.' },
  },
  'pedras ornamentais': {
    intro: [
      'Mármores, granitos e quartzitos selecionados por chapa, para bancadas, painéis, nichos e peças esculpidas. Cada chapa é fotografada para você escolher o desenho dos veios antes do corte.',
      'O corte, o polimento e a instalação são feitos pela oficina da loja, com fechamento de juntas e tratamento de impermeabilização.',
    ],
    highlights: ['Escolha por chapa', 'Corte e polimento na oficina', 'Impermeabilização', 'Fechamento de juntas'],
    specs: spec([['Tipos', 'Mármore, granito e quartzito'], ['Espessura', '2 a 3 cm'], ['Acabamento', 'Polido, escovado ou levigado'], ['Tratamento', 'Impermeabilizante incluso'], ['Instalação', 'Pela equipe da loja'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Posso ver a chapa antes do corte?', a: 'Pode. A loja envia fotos ou agenda uma visita ao estoque.' },
  },
  'mesa de jantar e cadeiras': {
    intro: [
      'Conjunto com mesa de tampo generoso e cadeiras que acompanham o desenho da base, formando uma sala de jantar harmônica. O tampo aceita acabamentos em madeira, laminado ou pedra, e as cadeiras podem ter assento estofado.',
      'A loja ajuda a definir a medida da mesa em função do espaço de circulação ao redor, para ninguém ficar apertado.',
    ],
    highlights: ['Mesa e cadeiras combinadas', 'Tampo em vários materiais', 'Assento estofado opcional', 'Orientação de circulação'],
    specs: spec([['Lugares', '4, 6 ou 8, conforme o tampo'], ['Tampo', 'Madeira, laminado ou pedra'], ['Altura da mesa', '75 cm'], ['Cadeiras', 'Madeira com assento estofado ou liso'], ['Circulação ideal', '90 cm livres ao redor'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Compro a mesa sem as cadeiras?', a: 'Sim. A loja monta o conjunto como você preferir.' },
  },
  'composição de interiores': {
    intro: [
      'A composição de interiores reúne tapetes, almofadas, quadros, objetos e plantas organizados para fechar a atmosfera de um ambiente. Em vez de escolher peça por peça, você recebe uma proposta coesa, com paleta e escala bem resolvidas.',
      'É um bom serviço de acabamento para sala e quarto prontos que ainda parecem vazios.',
    ],
    highlights: ['Paleta e escala resolvidas', 'Proposta com referências', 'Peças das lojas do G+', 'Troca possível antes da compra'],
    specs: spec([['Entrega', 'Moodboard e lista de peças'], ['Escopo', 'Um ambiente por proposta'], ['Peças', 'Tapetes, quadros, objetos e vegetação'], ['Fornecedores', 'Lojas do ecossistema G+'], ['Visita', 'Incluída, quando necessária'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Preciso comprar tudo na mesma loja?', a: 'Não. Você escolhe o que faz sentido e a equipe adapta o conjunto.' },
  },
  'painel ripado natural': {
    intro: [
      'O painel ripado natural traz ripas verticais de madeira em ritmo regular, sobre fundo escuro ou claro. Dá profundidade à parede da TV, da cabeceira ou da entrada e ajuda no conforto acústico do ambiente.',
      'Produzido sob medida, ele pode embutir iluminação em LED e portas ocultas, mantendo a continuidade do desenho.',
    ],
    highlights: ['Sob medida', 'Ripas em madeira natural', 'Pode embutir LED', 'Melhora a acústica'],
    specs: spec([['Ripas', '2 a 4 cm de largura'], ['Espaçamento', '1 a 3 cm'], ['Madeira', 'Freijó, cumaru ou lâmina natural'], ['Fundo', 'MDF pintado ou feltro acústico'], ['Fixação', 'Cola e pinos ocultos'], ['Prazo', 'Em média 20 dias']]),
    faq: { q: 'Dá para embutir a TV?', a: 'Sim. A loja prevê o vão e a passagem de fios no projeto.' },
  },
  'luminária pendente': {
    intro: [
      'A luminária pendente tem corpo escultural e luz difusa, boa para mesas de jantar, ilhas de cozinha e salas de pé-direito alto. A altura de instalação e o diâmetro são definidos em função do móvel logo abaixo.',
      'Acompanha cabo ajustável e bocal para lâmpadas de LED de baixo consumo.',
    ],
    highlights: ['Cabo ajustável', 'Luz difusa e confortável', 'Compatível com LED', 'Escala indicada pela loja'],
    specs: spec([['Diâmetro', '35 a 60 cm'], ['Altura do cabo', 'Até 1,5 m'], ['Lâmpada', 'LED E27'], ['Acabamento', 'Metal dourado, preto ou vidro fosco'], ['Voltagem', 'Bivolt'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'A que altura instalar?', a: 'Sobre a mesa, entre 70 e 85 cm do tampo; a loja confirma conforme o modelo.' },
  },
  'revestimento mineral': {
    intro: [
      'O revestimento mineral imita a aparência de concreto, argamassa e reboco fino, mas com aplicação controlada e acabamento uniforme. Cria paredes contínuas, sem juntas, de aparência artesanal.',
      'É aplicado por equipe treinada, em camadas, e recebe selador para facilitar a limpeza.',
    ],
    highlights: ['Acabamento contínuo', 'Efeito artesanal', 'Aplicação por equipe treinada', 'Selador de proteção'],
    specs: spec([['Aplicação', 'Espátula em duas a três camadas'], ['Textura', 'Lisa, mesclada ou levemente áspera'], ['Cores', 'Cartela mineral neutra e terrosa'], ['Proteção', 'Selador fosco'], ['Indicação', 'Paredes internas'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Racha com o tempo?', a: 'Com o preparo correto da base e o selador, o risco é baixo; a equipe avalia a parede antes.' },
  },
  'mármore branco polido': {
    intro: [
      'O mármore branco polido tem fundo claro e veios cinza finos, que refletem a luz e ampliam visualmente o ambiente. É uma escolha clássica para bancadas, lavatórios, mesas e painéis de destaque.',
      'Por ser uma pedra porosa, recebe tratamento de impermeabilização e orientação de uso, principalmente na cozinha.',
    ],
    highlights: ['Veios finos e claros', 'Polimento de alto brilho', 'Corte sob medida', 'Orientação de manutenção'],
    specs: spec([['Pedra', 'Mármore branco natural'], ['Espessura', '2 cm ou 3 cm'], ['Acabamento', 'Polido'], ['Tratamento', 'Impermeabilização com resina'], ['Cuidado', 'Evitar ácidos e produtos abrasivos'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Mancha com vinho ou limão?', a: 'Pode manchar se ficar parado. Limpe logo e reaplique o impermeabilizante uma vez por ano.' },
  },
  'cozinha planejada gourmet': {
    intro: [
      'Cozinha gourmet com ilha central, torre quente para forno e micro-ondas, espaço para adega e bancadas generosas. Foi pensada para receber, com circulação aberta para a sala.',
      'As ferragens têm amortecimento e as gavetas internas organizam utensílios por tipo de uso.',
    ],
    highlights: ['Ilha central com apoio', 'Torre quente', 'Ferragens com amortecimento', 'Gavetas com organizadores'],
    specs: spec([['Ilha', '1,6 a 2,8 m, com cooktop ou pia'], ['Torre', 'Para forno e micro-ondas'], ['Bancada', 'Quartzo, pedra ou laminado'], ['Ferragens', 'Corrediças e dobradiças amortecidas'], ['Iluminação', 'LED sob armários'], ['Prazo', 'Em média 45 dias']]),
    faq: { q: 'Cabe em cozinha pequena?', a: 'Pode ser adaptada em formato de península, sem ilha, mantendo o conceito.' },
  },
  'sofá modular linho': {
    intro: [
      'Módulos de assento, encosto e chaise que se combinam em L, U ou reto, forrados em linho tratado contra manchas leves. A espuma de alta densidade mantém o formato com o uso diário.',
      'Os módulos podem ser reorganizados quando você muda de casa ou de sala.',
    ],
    highlights: ['Módulos combináveis', 'Linho tratado', 'Espuma de alta densidade', 'Reorganizável'],
    specs: spec([['Módulos', 'Assento, canto, chaise e puff'], ['Tecido', 'Linho com tratamento repelente'], ['Espuma', 'D33 com manta de fibra'], ['Estrutura', 'Madeira de reflorestamento'], ['Capas', 'Removíveis, conforme versão'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Passa pela porta do prédio?', a: 'Sim. Por serem módulos, entram no elevador e se montam na sala.' },
  },
  'arandela de parede': {
    intro: [
      'Arandela de luz indireta, que lava a parede com um brilho suave e cria clima em corredores, cabeceiras e fachadas. O corpo pequeno discretamente acompanha a decoração sem competir com ela.',
      'Existem versões internas e outras com proteção para uso externo.',
    ],
    highlights: ['Luz indireta', 'Corpo compacto', 'Versão para área externa', 'LED eficiente'],
    specs: spec([['Fonte', 'LED integrado'], ['Temperatura', '2700 K quente'], ['Proteção', 'IP20 interna ou IP65 externa'], ['Fixação', 'Caixa de luz 4x2'], ['Acabamento', 'Alumínio dourado, preto ou grafite'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Dá para usar em banheiro?', a: 'Nas áreas fora do alcance de respingos, sim. Perto do box, escolha a versão com proteção.' },
  },
  'porcelanato grande formato': {
    intro: [
      'Placas de porcelanato em grande formato reduzem as juntas e dão a sensação de piso contínuo. A superfície resiste a riscos e manchas, com diversas texturas que imitam pedra, cimento e madeira.',
      'O assentamento exige mão de obra especializada e argamassa adequada, que a loja ajuda a indicar.',
    ],
    highlights: ['Poucas juntas', 'Alta resistência', 'Visual de pedra ou cimento', 'Assentamento orientado'],
    specs: spec([['Formatos', '60x120, 90x90 e 120x120 cm'], ['Absorção', 'Menos de 0,5%'], ['Acabamento', 'Polido, acetinado ou natural'], ['Junta', 'A partir de 2 mm'], ['Argamassa', 'AC-III, dupla colagem'], ['Perda sugerida', '10 a 15%']]),
    faq: { q: 'Precisa de profissional especializado?', a: 'Sim, pelo peso e pela precisão. A loja pode indicar equipe experiente.' },
  },
  'cortina de linho sob medida': {
    intro: [
      'Cortina em linho natural, que filtra a luz sem escurecer o ambiente e cai com um caimento suave. A confecção é sob medida, com altura e franzido definidos depois da visita.',
      'Pode ser instalada em trilho manual discreto ou motorizado, integrado a sistemas de automação.',
    ],
    highlights: ['Linho natural', 'Franzido sob medida', 'Trilho manual ou motorizado', 'Visita de medição'],
    specs: spec([['Tecido', 'Linho puro ou misto'], ['Franzido', 'Duplo ou wave'], ['Forro', 'Opcional blackout'], ['Trilho', 'Manual ou motorizado'], ['Medição', 'Pela equipe da loja'], ['Prazo', 'Em média 15 dias']]),
    faq: { q: 'Pode lavar na máquina?', a: 'Depende do tecido. A loja informa a lavagem recomendada na entrega.' },
  },
  'closet planejado': {
    intro: [
      'Closet com módulos abertos e fechados, gaveteiros, sapateira e espaços para bolsas e acessórios, dimensionados pelo que você guarda de verdade. A iluminação em LED acende ao abrir as portas.',
      'Pode ser feito em quarto grande ou em um canto adaptado, com cabides e prateleiras recolhíveis.',
    ],
    highlights: ['Altura de cabide por peça', 'Gavetas com divisórias', 'Iluminação LED automática', 'Espelho integrado'],
    specs: spec([['Módulos', 'Cabideiros, gaveteiros e prateleiras'], ['Material', 'MDF com acabamento interno'], ['Iluminação', 'LED com sensor de abertura'], ['Ferragens', 'Corrediças amortecidas'], ['Extras', 'Espelho, sapateira e porta-cinto'], ['Prazo', 'Em média 35 dias']]),
    faq: { q: 'Dá para organizar por estações?', a: 'Sim. O projeto separa módulos para o uso diário e para a troca de estação.' },
  },
  'colchão de molas ensacadas': {
    intro: [
      'Cada mola fica em um saquinho individual, e por isso o colchão se adapta ao corpo e reduz a transmissão de movimento entre os lados da cama. Camadas de espuma e fibra dão o conforto final.',
      'A loja ajuda a escolher a firmeza pelo peso e pela posição em que você dorme.',
    ],
    highlights: ['Molas independentes', 'Menos transmissão de movimento', 'Firmeza sob orientação', 'Tecido respirável'],
    specs: spec([['Molas', 'Ensacadas individualmente'], ['Camadas', 'Espuma, fibra e manta'], ['Tamanhos', 'Solteiro, casal, queen e king'], ['Altura', '26 a 32 cm'], ['Firmeza', 'Macia, média ou firme'], ['Garantia', 'Conforme condições da loja']]),
    faq: { q: 'Posso testar antes de comprar?', a: 'Pode. A loja disponibiliza modelos em showroom.' },
  },
  'porta pivotante de madeira': {
    intro: [
      'Porta de entrada pivotante em madeira maciça, de grande altura, que funciona como elemento de destaque da fachada. O giro sobre o eixo dá leveza mesmo em peças pesadas, e a fechadura digital libera o acesso por senha ou aproximação.',
      'A fabricação é sob medida, com batente oculto e vedação para o ruído e a chuva.',
    ],
    highlights: ['Giro por eixo pivotante', 'Fechadura digital', 'Madeira maciça tratada', 'Vedação de chuva e ruído'],
    specs: spec([['Folha', 'Madeira maciça, até 3 m de altura'], ['Eixo', 'Pivô de alta carga'], ['Fechadura', 'Digital com senha e biometria'], ['Acabamento', 'Verniz marítimo ou óleo'], ['Instalação', 'Pela equipe da loja'], ['Prazo', 'Em média 45 dias']]),
    faq: { q: 'A fechadura funciona sem energia?', a: 'Sim, com chave mecânica de emergência e bateria de longa duração.' },
  },
  'tinta acrílica premium': {
    intro: [
      'Tinta acrílica de alta cobertura com acabamento acetinado e resistência à lavagem, indicada para paredes internas de uso intenso, como salas, corredores e quartos infantis.',
      'A loja oferece teste de cor sob a luz do seu ambiente e orienta o preparo da parede e o número de demãos.',
    ],
    highlights: ['Alta cobertura', 'Acabamento acetinado', 'Lavável', 'Baixo odor'],
    specs: spec([['Acabamento', 'Acetinado'], ['Rendimento', 'Até 380 m² por galão em uma demão'], ['Demãos', 'Duas'], ['Secagem', 'Ao toque em 1 hora'], ['Embalagens', '3,6 L e 18 L'], ['Cores', 'Cartela e sistema tintométrico']]),
    faq: { q: 'Preciso de selador antes?', a: 'Em paredes novas ou muito porosas, sim. A loja orienta o preparo.' },
  },
  'box de vidro temperado': {
    intro: [
      'Box de banheiro em vidro temperado de 8 mm, com ferragens em aço inox e perfis finos, projetado para dar leveza ao ambiente e facilitar a limpeza. Pode ser de correr, de abrir ou fixo.',
      'A medição e a instalação são feitas pela equipe, com vedação para evitar vazamento.',
    ],
    highlights: ['Vidro de 8 mm', 'Ferragens em aço inox', 'Tratamento antimanchas', 'Instalação e vedação'],
    specs: spec([['Vidro', 'Temperado, incolor ou fumê'], ['Ferragens', 'Aço inox ou acabamento dourado'], ['Tipo', 'Correr, abrir ou fixo'], ['Tratamento', 'Antimanchas opcional'], ['Medição', 'No local'], ['Prazo', 'Em média 20 dias']]),
    faq: { q: 'O vidro quebra fácil?', a: 'O vidro temperado é bem mais resistente que o comum e, se quebra, se fragmenta em pedaços pequenos.' },
  },
  'porcelanato calacatta 120x120': {
    intro: [
      'Porcelanato com o desenho dos veios do mármore Calacatta, de fundo branco e traços marcantes em cinza e dourado. O formato 120x120 reduz as juntas e dá continuidade ao piso e às paredes.',
      'Ideal para salas amplas e cozinhas, combina com marcenaria clara e metais dourados.',
    ],
    highlights: ['Veios de mármore Calacatta', 'Formato 120x120 cm', 'Superfície polida', 'Baixa absorção de água'],
    specs: spec([['Formato', '120 x 120 cm'], ['Espessura', '6 a 9 mm'], ['Acabamento', 'Polido'], ['Absorção', 'Menos de 0,5%'], ['Junta', 'A partir de 2 mm'], ['Perda sugerida', '10 a 15%']]),
    faq: { q: 'Serve para área externa?', a: 'A versão polida é indicada para áreas internas; para áreas externas, consulte as linhas antiderrapantes.' },
  },
  'painel ripado amadeirado': {
    intro: [
      'Painel ripado em acabamento amadeirado, que reproduz o visual da madeira com a estabilidade do MDF. É mais econômico que a madeira maciça e chega pronto para fixar na parede.',
      'Existem versões lisas e com feltro acústico atrás das ripas, para melhorar o conforto sonoro.',
    ],
    highlights: ['Visual de madeira', 'Pronto para fixar', 'Versão com feltro acústico', 'Várias cores'],
    specs: spec([['Módulo', '2,7 m de altura por 30 cm'], ['Ripas', '2,5 cm de largura'], ['Base', 'MDF revestido'], ['Fixação', 'Cola de montagem ou parafuso'], ['Acústica', 'Feltro opcional'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Pode ser cortado em casa?', a: 'Pode, com serra de dentes finos. A equipe da loja também faz o corte sob medida.' },
  },
  'torneira monocomando dourada': {
    intro: [
      'Torneira monocomando de bica alta, com acabamento dourado escovado que resiste à oxidação. A alavanca única regula vazão e temperatura com um só gesto, e o arejador economiza água.',
      'Combina com cubas esculpidas, bancadas de pedra e metais do mesmo acabamento.',
    ],
    highlights: ['Acabamento dourado escovado', 'Monocomando', 'Arejador econômico', 'Cartucho cerâmico'],
    specs: spec([['Acabamento', 'Dourado escovado (PVD)'], ['Corpo', 'Latão maciço'], ['Cartucho', 'Cerâmico 35 mm'], ['Altura da bica', 'Alta, para cubas de apoio'], ['Instalação', 'Em bancada, com furo único'], ['Garantia', 'Conforme condições da loja']]),
    faq: { q: 'O dourado perde brilho?', a: 'O acabamento PVD é bem durável; evite apenas esponjas abrasivas.' },
  },
  'pendente circular led': {
    intro: [
      'Anel de luz LED em formato circular, com difusão uniforme e visual gráfico. Pode ser pendurado sozinho sobre uma mesa redonda ou em grupo de três em alturas diferentes.',
      'Tem driver integrado e permite o controle de intensidade, quando combinado com dimmer compatível.',
    ],
    highlights: ['Anel de luz contínuo', 'Driver integrado', 'Dimerizável', 'Combina em grupo'],
    specs: spec([['Diâmetro', '40, 60 ou 80 cm'], ['Potência', '24 a 48 W'], ['Temperatura', '3000 K'], ['Cabo', 'Ajustável até 1,5 m'], ['Dimmer', 'Compatível com dimmer de LED'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Posso trocar o LED?', a: 'O módulo é integrado e tem longa vida útil; a loja oferece suporte para a manutenção.' },
  },
  'cuba esculpida': {
    intro: [
      'Cuba esculpida em bloco único, com paredes finas e acabamento que parece uma peça de escultura sobre a bancada. É fabricada em resina mineral ou pedra, em formatos arredondados ou retos.',
      'Pede torneira de bancada alta e sifão oculto, para manter o desenho limpo.',
    ],
    highlights: ['Peça única', 'Paredes finas', 'Resina mineral ou pedra', 'Acabamento fosco ou polido'],
    specs: spec([['Material', 'Resina mineral ou pedra natural'], ['Formato', 'Oval, redondo ou retangular'], ['Instalação', 'De apoio ou semi-encaixe'], ['Acabamento', 'Fosco ou polido'], ['Ladrão', 'Com ou sem, conforme modelo'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Mancha com facilidade?', a: 'A resina mineral resiste bem a manchas; a pedra natural exige impermeabilização.' },
  },
  'piso vinílico carvalho': {
    intro: [
      'Piso vinílico com desenho de carvalho, que dá o visual da madeira com conforto térmico e acústico. É resistente à umidade, simples de limpar e sua instalação é mais rápida que a do piso de madeira.',
      'Pode ser colado ou instalado em sistema de encaixe sobre manta, conforme a base.',
    ],
    highlights: ['Visual de carvalho', 'Conforto acústico', 'Resistente à umidade', 'Instalação rápida'],
    specs: spec([['Formato', 'Réguas de 18 x 120 cm'], ['Espessura', '3 a 5 mm'], ['Instalação', 'Colado ou click'], ['Camada de uso', '0,3 a 0,5 mm'], ['Indicação', 'Áreas internas'], ['Perda sugerida', '8 a 10%']]),
    faq: { q: 'Pode ser instalado sobre o piso antigo?', a: 'Em muitos casos sim, se o piso estiver nivelado e firme. A equipe avalia no local.' },
  },
  'mesa de jantar 8 lugares': {
    intro: [
      'Mesa retangular de 2,4 m de comprimento para até oito lugares, com tampo espesso e pés robustos que dão estabilidade mesmo em jantares cheios. O tampo pode ser em madeira maciça, laminado ou pedra.',
      'Pede ambiente com pelo menos 3,5 m de comprimento livre; a loja avalia a planta antes de confirmar a medida.',
    ],
    highlights: ['Para até 8 pessoas', 'Tampo espesso', 'Estrutura reforçada', 'Medida confirmada pela planta'],
    specs: spec([['Dimensões', '240 x 100 x 75 cm'], ['Lugares', '8, com cadeiras laterais e cabeceiras'], ['Tampo', 'Madeira maciça, laminado ou pedra'], ['Pés', 'Madeira ou metal'], ['Peso', 'Entre 60 e 120 kg, conforme o tampo'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Existe versão extensível?', a: 'Em alguns modelos, sim. A loja informa as opções disponíveis.' },
  },
  'sofá modular': {
    intro: [
      'Sofá modular de assentos fundos, que permite formatos em L, U ou ilha e se adapta a salas de diferentes tamanhos. Os módulos se conectam por encaixes metálicos, para não se afastarem com o uso.',
      'A cartela de tecidos tem opções em linho, bouclê e veludo, todas com tratamento contra manchas leves.',
    ],
    highlights: ['Formatos em L, U ou ilha', 'Encaixes metálicos', 'Assento fundo', 'Cartela com tecidos tratados'],
    specs: spec([['Módulos', 'Assento, canto e chaise'], ['Profundidade', '100 a 110 cm'], ['Tecido', 'Linho, bouclê ou veludo'], ['Espuma', 'D28 a D33'], ['Estrutura', 'Madeira de reflorestamento'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Posso acrescentar módulos depois?', a: 'Sim, desde que a linha esteja ativa. A loja confirma a compatibilidade.' },
  },
  'armário de cozinha planejado': {
    intro: [
      'Armários aéreos e balcões em marcenaria, com gavetas amplas, cestos extraíveis e portas com acabamento fosco. O projeto aproveita cantos e alturas para guardar mais em menos espaço.',
      'A cartela de cores inclui tons neutros, madeirados e opções coloridas, e os puxadores podem ser embutidos ou aparentes.',
    ],
    highlights: ['Cestos extraíveis', 'Aproveitamento de cantos', 'Portas em acabamento fosco', 'Puxadores embutidos ou aparentes'],
    specs: spec([['Material', 'MDF de alta densidade'], ['Acabamento', 'Laminado fosco, lâmina ou laca'], ['Ferragens', 'Corrediças e dobradiças amortecidas'], ['Módulos', 'Aéreos e balcões'], ['Instalação', 'Pela equipe da loja'], ['Prazo', 'Em média 35 dias']]),
    faq: { q: 'Dá para aproveitar a bancada atual?', a: 'Em alguns casos sim. A medição técnica avalia as condições.' },
  },
  'kit de metais para banheiro': {
    intro: [
      'Kit com torneira, misturador de chuveiro, ducha higiênica e acessórios no mesmo acabamento, para o banheiro ficar completo e harmônico. Há opções em dourado escovado, preto fosco e cromado.',
      'O misturador e a torneira têm cartucho cerâmico e vedação duradoura, e podem ter acabamento antiaderente de calcário.',
    ],
    highlights: ['Conjunto no mesmo acabamento', 'Cartuchos cerâmicos', 'Várias cores', 'Fácil de limpar'],
    specs: spec([['Peças', 'Torneira, misturador, ducha e acessórios'], ['Acabamento', 'Dourado escovado, preto fosco ou cromado'], ['Corpo', 'Latão'], ['Cartucho', 'Cerâmico'], ['Instalação', 'Por encanador indicado pela loja'], ['Garantia', 'Conforme condições da loja']]),
    faq: { q: 'Posso comprar peças avulsas?', a: 'Pode. A loja vende os itens separados quando há estoque.' },
  },
  'cortina linho sob medida': {
    intro: [
      'Cortina em linho de trama aberta, que deixa passar a luz natural e cria uma atmosfera leve. Feita sob medida, com altura até o chão e franzido de acordo com o estilo da sala.',
      'Pode ser instalada em varão fino, em trilho suíço ou em trilho embutido no gesso.',
    ],
    highlights: ['Trama aberta', 'Medida até o chão', 'Varão ou trilho', 'Cartela em tons naturais'],
    specs: spec([['Tecido', 'Linho de trama aberta'], ['Largura do tecido', '2,8 m'], ['Franzido', 'Meio-franzido ou franzido duplo'], ['Instalação', 'Varão, trilho suíço ou embutido'], ['Medição', 'No local'], ['Prazo', 'Em média 15 dias']]),
    faq: { q: 'Precisa de forro?', a: 'Para bloquear luz sim; para um ambiente leve, o tecido sozinho já basta.' },
  },
  'tapete artesanal': {
    intro: [
      'Tapete feito à mão em lã ou fibras naturais, com desenho geométrico ou orgânico que muda de peça para peça. A trama densa dá firmeza e amortece o piso sob o sofá ou a cama.',
      'Cada tapete pode ter pequenas variações de cor e medida, que fazem parte do processo artesanal.',
    ],
    highlights: ['Feito à mão', 'Lã ou fibras naturais', 'Peça única', 'Amortece o piso'],
    specs: spec([['Fibra', 'Lã, juta ou algodão'], ['Tamanhos', '1,6 x 2,3 m a 3 x 4 m'], ['Técnica', 'Tecelagem manual'], ['Pelo', 'Baixo a médio'], ['Manutenção', 'Aspirar e lavar a seco'], ['Prazo', 'Sob consulta']]),
    faq: { q: 'Solta fiapos?', a: 'No início é comum, e diminui com aspiração suave nas primeiras semanas.' },
  },
  'bancada em quartzo': {
    intro: [
      'Bancada em quartzo engenheirado, com superfície uniforme, não porosa e resistente a manchas e riscos. É uma boa escolha para cozinhas e áreas de uso intenso.',
      'As placas têm variações que imitam mármores, concretos e tons lisos, e o corte é feito sob medida na oficina da loja.',
    ],
    highlights: ['Superfície não porosa', 'Alta resistência a manchas', 'Várias cores e veios', 'Corte sob medida'],
    specs: spec([['Material', 'Quartzo engenheirado'], ['Espessura', '2 ou 3 cm'], ['Acabamento', 'Polido ou fosco'], ['Resistência', 'Alta a manchas e riscos'], ['Calor', 'Use apoio para panelas quentes'], ['Prazo', 'Em média 15 dias após medição']]),
    faq: { q: 'Precisa impermeabilizar?', a: 'Não. O quartzo não é poroso, diferente das pedras naturais.' },
  },
  'deck de madeira tratada': {
    intro: [
      'Deck em madeira tratada contra insetos e umidade, para varandas, piscinas e jardins. As réguas têm acabamento antiderrapante e espaçamento para a drenagem da água.',
      'A estrutura de apoio é feita em madeira ou metal, nivelada à área, e recebe manutenção periódica com óleo protetor.',
    ],
    highlights: ['Madeira tratada', 'Superfície antiderrapante', 'Drenagem por juntas', 'Manutenção com óleo'],
    specs: spec([['Madeira', 'Cumaru, ipê ou eucalipto tratado'], ['Régua', '14 cm de largura, 2 cm de espessura'], ['Estrutura', 'Barrotes tratados ou metal'], ['Fixação', 'Parafusos de aço inox'], ['Manutenção', 'Óleo protetor a cada 6 a 12 meses'], ['Prazo', 'Em média 25 dias']]),
    faq: { q: 'Escurece com o tempo?', a: 'Sim, ao sol. O óleo protetor mantém o tom por mais tempo, se aplicado na frequência indicada.' },
  },
};

export function productOverrideFor(title: string): ProductOverride | undefined {
  return LIST[title.trim().toLowerCase()];
}
