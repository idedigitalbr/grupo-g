/* Conteúdo completo de um artigo de dica (estilo blog). Cada dica tem lead, três seções e uma lista própria;
   o restante (autor, tempo de leitura, destaque) é montado a partir dela. */

export type TipArticleContent = {
  author: string;
  role: string;
  readMin: number;
  date: string;
  lead: string;
  sections: { id: string; title: string; paragraphs: string[] }[];
  checklist: string[];
  callout: { title: string; text: string };
  quote: string;
};

type Seed = { lead: string; sections: [string, string][]; checklist: string[]; callout: string };

const SEEDS: Record<string, Seed> = {
  acabamentos: {
    lead: 'A cozinha é o ambiente que mais sofre com calor, gordura e umidade. Escolher o acabamento certo é equilibrar beleza, limpeza e durabilidade.',
    sections: [
      ['Resistência vem antes da cor', 'Superfícies de trabalho precisam suportar calor, cortes e produtos de limpeza. Compare porosidade e resistência a manchas antes de olhar a paleta. Pedras muito porosas pedem selagem; superfícies sintéticas pedem cuidado com panelas quentes.'],
      ['Leve as amostras para casa', 'A luz da loja engana. Coloque a amostra na bancada, observe de manhã e à noite e passe um pano úmido para ver como ela reage. Uma decisão tomada com a amostra no ambiente evita arrependimentos.'],
      ['Pense na manutenção desde o início', 'Acabamentos escuros mostram marcas de água; os muito claros destacam gordura. Escolha aquele cuja rotina de limpeza cabe na sua vida, e consulte um profissional para especificar o material adequado.'],
    ],
    checklist: ['Defina o uso da cozinha (rápido ou gourmet)', 'Compare porosidade e manutenção', 'Peça amostras de pelo menos três opções', 'Confira a luz natural do ambiente', 'Converse com a loja sobre garantia'],
    callout: 'Uma amostra de 10 cm no ambiente vale mais que dez fotos no catálogo.',
  },
  arquiteto: {
    lead: 'Contratar um arquiteto é uma decisão de confiança. Um bom checklist transforma uma escolha cheia de dúvidas em um processo claro.',
    sections: [
      ['Comece pelo seu objetivo', 'Antes de procurar profissionais, escreva o que você quer: quantos ambientes, prazo desejado, orçamento de referência e o que não pode faltar. Quanto mais claro o seu briefing, mais precisas serão as propostas.'],
      ['Analise portfólios e referências', 'Veja projetos de porte e estilo parecidos com o seu, converse com ex-clientes e confirme o registro profissional aplicável. Um portfólio coerente indica método.'],
      ['Formalize o que foi combinado', 'Contrato com escopo, entregáveis, número de revisões, prazos e forma de pagamento protege os dois lados. A negociação acontece diretamente com o profissional.'],
    ],
    checklist: ['Escreva o briefing em uma página', 'Peça portfólio e referências', 'Confirme registro profissional', 'Compare propostas com o mesmo escopo', 'Registre tudo em contrato'],
    callout: 'Propostas só são comparáveis quando partem do mesmo escopo. Peça sempre a lista do que está incluso.',
  },
  ferragens: {
    lead: 'Dobradiças, corrediças e puxadores raramente aparecem nas fotos, mas decidem se um móvel vai durar dez anos ou dois.',
    sections: [
      ['Leia a ficha técnica', 'Capacidade de carga, tipo de amortecimento e garantia estão na ficha. Compare marcas pelo conjunto, não só pelo preço, e prefira ferragens com certificação.'],
      ['Considere a umidade e o uso', 'Cozinhas e áreas de serviço pedem tratamento anticorrosivo. Peças usadas diariamente, como gavetas de talheres, exigem corrediças mais robustas.'],
      ['Mantenha com regularidade', 'Uma revisão anual para apertar parafusos, lubrificar e regular portas evita desgaste e barulhos. Siga sempre as recomendações de uso.'],
    ],
    checklist: ['Peça a ficha técnica das ferragens', 'Verifique a capacidade de carga', 'Escolha tratamento conforme a umidade', 'Planeje a revisão anual', 'Guarde o termo de garantia'],
    callout: 'Ferragem boa é invisível: abre e fecha em silêncio durante anos.',
  },
  impermeabilizacao: {
    lead: 'A maior parte dos problemas de umidade nasce antes do revestimento, na preparação da base. Um cuidado de poucos dias evita anos de dor de cabeça.',
    sections: [
      ['Prepare a base', 'A superfície deve estar firme, limpa, nivelada e seca conforme o projeto e as instruções do fabricante. Trincas e desníveis precisam ser tratados antes de qualquer aplicação.'],
      ['Impermeabilize com critério', 'Cada área pede um sistema. Mantas, membranas e argamassas poliméricas têm indicações específicas. Procure orientação técnica e faça teste de estanqueidade antes de revestir.'],
      ['Atenção às juntas e aos ralos', 'Juntas de dilatação e encontros com ralos e pilares são os pontos mais frágeis. Use materiais compatíveis e rejuntes adequados à área.'],
    ],
    checklist: ['Verifique prumo, nível e limpeza da base', 'Defina o sistema com orientação técnica', 'Faça teste de estanqueidade', 'Trate juntas e ralos', 'Guarde laudo e garantia'],
    callout: 'Revestir antes de testar a estanqueidade é o erro mais caro de uma obra.',
  },
  proporcao: {
    lead: 'Uma sala de jantar bonita é uma sala em que se circula bem. A proporção entre mesa, cadeiras e espaço livre faz toda a diferença.',
    sections: [
      ['Meça antes de escolher', 'Considere ao menos 90 cm entre a borda da mesa e a parede ou o móvel mais próximo. Essa folga permite puxar a cadeira e passar sem esbarrar.'],
      ['Ajuste o tamanho da mesa ao uso', 'Mesas redondas favorecem a conversa em espaços menores; retangulares acomodam mais gente. Pense também na frequência de visitas e na possibilidade de extensão.'],
      ['Faça um estudo de layout', 'Marque o tamanho da mesa no chão com fita adesiva e circule pelo ambiente. Um estudo simples evita compras que não cabem.'],
    ],
    checklist: ['Meça o espaço real', 'Reserve 90 cm de circulação', 'Escolha o formato conforme o uso', 'Teste com fita adesiva no piso', 'Considere a iluminação sobre a mesa'],
    callout: 'Se a cadeira não pode ser puxada sem encostar na parede, a mesa é grande demais.',
  },
  iluminacao: {
    lead: 'Boa iluminação não é uma lâmpada forte no teto. É a soma de camadas que se ajustam ao que você está fazendo.',
    sections: [
      ['Três camadas de luz', 'Luz geral para circular, luz de tarefa para ler e cozinhar, luz de destaque para valorizar texturas e objetos. Combinar as três cria profundidade e conforto.'],
      ['Temperatura de cor', 'Tons quentes, entre 2700 K e 3000 K, acolhem em salas e quartos. Tons neutros, perto de 4000 K, favorecem áreas de trabalho. Mantenha coerência dentro do mesmo ambiente.'],
      ['Circuitos independentes', 'Separe os circuitos e use dimmer onde fizer sentido. Assim você muda a atmosfera sem trocar nada.'],
    ],
    checklist: ['Liste as atividades de cada ambiente', 'Escolha as três camadas', 'Defina a temperatura de cor', 'Preveja circuitos e dimmers', 'Evite ofuscamento direto'],
    callout: 'Luz indireta valoriza qualquer ambiente, até os mais simples.',
  },
  paisagismo: {
    lead: 'Uma varanda ensolarada pede espécies resistentes e um plano simples de cuidado. O segredo está em escolher plantas que gostam do seu clima.',
    sections: [
      ['Observe sol e vento', 'Acompanhe por alguns dias quantas horas de sol direto a varanda recebe e se há vento forte. Essa informação decide quais espécies prosperam.'],
      ['Escolha espécies resistentes', 'Suculentas, lavandas, alecrim e algumas palmeiras toleram sol pleno. Misture alturas e texturas para criar volume sem aumentar a manutenção.'],
      ['Vasos, drenagem e rega', 'Vasos com furo e camada de drenagem evitam raízes encharcadas. Um cronograma simples de rega e adubação mantém tudo vivo.'],
    ],
    checklist: ['Meça as horas de sol', 'Escolha espécies para sol pleno', 'Use vasos com drenagem', 'Defina um plano de rega', 'Proteja do vento forte'],
    callout: 'Menos espécies bem escolhidas dão mais resultado que um jardim cheio de tentativas.',
  },
  sofa: {
    lead: 'O sofá é a maior peça da sala e a mais usada. Acertar o tamanho e o tecido evita arrependimentos que duram anos.',
    sections: [
      ['Meça parede e circulação', 'Deixe ao menos 80 cm de passagem livre. Marque o contorno do sofá no chão e confira se portas, escadas e elevadores comportam a entrega.'],
      ['Tecido para o dia a dia', 'Tecidos tramados e tratados escondem marcas e são fáceis de limpar. Se há crianças ou animais, prefira revestimentos laváveis.'],
      ['Conforto de verdade', 'Sente, apoie as costas e teste a altura do assento. A espuma e a estrutura importam mais que a aparência.'],
    ],
    checklist: ['Meça a parede e a passagem', 'Confira o acesso da entrega', 'Escolha tecido pelo uso', 'Teste o assento pessoalmente', 'Considere módulos combináveis'],
    callout: 'Meça também a porta de entrada: muito sofá bonito não passa por ela.',
  },
  closet: {
    lead: 'Um closet funcional parte do que você realmente guarda. Antes de desenhar, é preciso saber o que existe.',
    sections: [
      ['Liste o que será guardado', 'Conte peças penduradas, dobradas, sapatos e acessórios. A proporção entre elas define alturas, gavetas e nichos.'],
      ['Alturas e divisões', 'Cabides curtos e longos, prateleiras reguláveis e gaveteiros com divisórias aproveitam melhor o espaço. Reserve áreas de fácil acesso para o uso diário.'],
      ['Luz e ventilação', 'Iluminação interna em LED e ventilação evitam mofo e ajudam a enxergar. Sensores de presença acendem a luz ao abrir as portas.'],
    ],
    checklist: ['Faça inventário das peças', 'Defina alturas de cabide', 'Reserve gavetas para itens pequenos', 'Planeje iluminação interna', 'Preveja ventilação'],
    callout: 'Um closet bem desenhado cabe mais que um closet maior mal planejado.',
  },
  marmore: {
    lead: 'Mármore e quartzo são duas das escolhas mais comuns para bancadas, e cada uma cobra um preço diferente em manutenção.',
    sections: [
      ['Porosidade', 'O mármore é natural, poroso e pode manchar com ácidos, como limão e vinho. O quartzo é industrializado, com baixa porosidade e padrão mais uniforme.'],
      ['Aparência', 'O mármore tem veios únicos e envelhece com pátina. O quartzo oferece regularidade e variedade de cores. Escolha conforme o que você valoriza.'],
      ['Manutenção', 'Mármore pede selagem periódica e cuidado com produtos ácidos. Quartzo aceita limpeza simples, mas não gosta de panelas muito quentes.'],
    ],
    checklist: ['Defina o uso da bancada', 'Compare porosidade', 'Peça amostras de ambos', 'Pergunte sobre selagem', 'Confirme a indicação com o fornecedor'],
    callout: 'Se você aceita a patina do tempo, o mármore é maravilhoso. Se quer previsibilidade, escolha quartzo.',
  },
  banheiro: {
    lead: 'Banheiro é uma das reformas em que o planejamento mais economiza. Pontos de água e esgoto definem o que cabe.',
    sections: [
      ['Defina o layout', 'Antes de comprar qualquer coisa, decida a posição de vaso, box e bancada. Mudar pontos de esgoto é caro; aproveitar os existentes simplifica a obra.'],
      ['Louças, metais e revestimentos', 'Escolha as peças antes da obra: as medidas dos nichos e das bancadas dependem delas. Prefira acabamentos de fácil limpeza.'],
      ['Impermeabilize e ventile', 'Impermeabilização e ventilação adequadas evitam mofo e vazamentos. É o item que mais se lamenta ter feito às pressas.'],
    ],
    checklist: ['Desenhe o layout em escala', 'Confira pontos de água e esgoto', 'Escolha louças e metais antes', 'Impermeabilize com teste', 'Preveja ventilação'],
    callout: 'Escolha as peças antes de começar a obra, nunca durante.',
  },
  'home-office': {
    lead: 'Trabalhar em casa pede um canto bem pensado, mesmo em pouco espaço. Conforto e luz fazem mais diferença do que metros quadrados.',
    sections: [
      ['Luz natural e posição', 'Posicione a mesa de lado para a janela, evitando reflexo na tela. A luz natural reduz o cansaço e melhora o humor.'],
      ['Cadeira e altura', 'A cadeira ergonômica e a bancada na altura dos cotovelos poupam a coluna. Apoio para os pés ajuda quem tem estatura menor.'],
      ['Organização escondida', 'Nichos fechados guardam documentos, e canaletas organizam cabos. Visual limpo ajuda a concentração.'],
    ],
    checklist: ['Escolha o lado da janela', 'Invista em cadeira ergonômica', 'Ajuste altura da bancada', 'Organize os cabos', 'Preveja iluminação de tarefa'],
    callout: 'A melhor cadeira que você tem é a que cabe na sua coluna, não no seu orçamento de referência.',
  },
  piso: {
    lead: 'Cada área da casa pede um piso diferente. Atrito, abrasão e absorção de água definem a escolha correta.',
    sections: [
      ['Áreas molhadas', 'Piso com bom coeficiente de atrito evita escorregões. Procure a classificação indicada para áreas úmidas e externas.'],
      ['Áreas secas', 'Em salas e quartos, conforto térmico e acústico contam mais. Pisos vinílicos e madeiras funcionam bem.'],
      ['Resistência ao uso', 'Verifique a resistência à abrasão, principalmente em áreas de grande circulação e com animais.'],
    ],
    checklist: ['Classifique cada área', 'Confira o coeficiente de atrito', 'Veja a resistência à abrasão', 'Peça amostras', 'Confirme a compatibilidade com a base'],
    callout: 'Um piso lindo que escorrega não é um bom piso.',
  },
  cores: {
    lead: 'Ambientes integrados pedem uma paleta que conecte os espaços sem torná-los iguais.',
    sections: [
      ['Base neutra', 'Escolha uma cor base em paredes e superfícies grandes. Tons areia, off-white e cinza quente funcionam com quase tudo.'],
      ['Duas ou três cores de destaque', 'Repita as cores em almofadas, tapetes, quadros e objetos para criar unidade entre sala, cozinha e varanda.'],
      ['Teste na parede', 'Pinte um quadrado grande e observe em diferentes horários. A cor muda com a luz do dia.'],
    ],
    checklist: ['Defina a cor base', 'Escolha 2 ou 3 de destaque', 'Teste na parede', 'Repita cores em vários ambientes', 'Observe em diferentes horários'],
    callout: 'Regra simples: 60% base, 30% apoio, 10% destaque.',
  },
  'painel-tv': {
    lead: 'A altura e a distância certas dependem do tamanho da tela e do hábito de uso. Pequenos ajustes evitam dor no pescoço.',
    sections: [
      ['Distância do sofá', 'Em televisores 4K, multiplique a diagonal da tela por 1,2 a 1,6 para encontrar a distância confortável.'],
      ['Altura do centro da tela', 'O centro da imagem deve ficar na altura dos olhos sentado, em torno de 1,05 m do chão.'],
      ['Passagem de fiação', 'Prever tomadas e passagem de cabos dentro do painel mantém o visual limpo e evita improvisos.'],
    ],
    checklist: ['Meça a distância do sofá', 'Calcule a diagonal ideal', 'Defina a altura do centro', 'Preveja tomadas e HDMI', 'Considere ventilação dos equipamentos'],
    callout: 'Se você olha para cima para assistir, o painel está alto demais.',
  },
  'cozinha-ilha': {
    lead: 'Uma ilha transforma a cozinha em centro social, mas só funciona com espaço, circulação e infraestrutura corretos.',
    sections: [
      ['Circulação ao redor', 'Reserve ao menos 90 cm livres em todos os lados. Em cozinhas muito estreitas, uma península pode ser melhor que uma ilha.'],
      ['Infraestrutura', 'Tomadas, pontos de água e exaustão precisam ser planejados antes. Cooktop e cuba na ilha pedem projeto elétrico e hidráulico específico.'],
      ['Função da ilha', 'Defina se ela será de preparo, de refeições rápidas ou apenas de apoio. A função determina altura, material e iluminação.'],
    ],
    checklist: ['Meça a circulação', 'Defina a função da ilha', 'Planeje tomadas e água', 'Preveja exaustão', 'Escolha o material da bancada'],
    callout: 'Se a ilha não cabe com 90 cm ao redor, prefira uma bancada junto à parede.',
  },
  cortinas: {
    lead: 'Cortinas e persianas controlam luz, privacidade e acústica. Escolher bem depende de cada janela.',
    sections: [
      ['Luz e privacidade', 'Tecidos translúcidos filtram a luz; blackouts garantem escuridão total em quartos. Combine os dois para flexibilidade.'],
      ['Tipo de acionamento', 'Manual é simples e acessível; motorizado traz conforto em vãos altos ou grandes. Considere a rotina da casa.'],
      ['Facilidade de limpeza', 'Tecidos laváveis e persianas de alumínio ou PVC facilitam a manutenção em cozinhas e áreas de serviço.'],
    ],
    checklist: ['Meça largura e altura', 'Defina o nível de privacidade', 'Escolha o acionamento', 'Peça amostras de tecido', 'Considere a limpeza'],
    callout: 'Instale o trilho o mais próximo do teto: a janela parece maior.',
  },
  'orcamento-obra': {
    lead: 'Um orçamento de obra bem montado evita surpresas. A chave é separar projeto, mão de obra e materiais, e prever uma margem.',
    sections: [
      ['Separe em três blocos', 'Projeto, mão de obra e materiais devem aparecer em linhas distintas. Assim você identifica o que pode ser ajustado.'],
      ['Reserve margem para imprevistos', 'Em obras, de 10 a 20% de margem é prudente, principalmente em imóveis antigos.'],
      ['Compare com o mesmo escopo', 'Dê a todos os fornecedores a mesma lista do que será feito. Propostas diferentes demais costumam esconder escopos diferentes.'],
    ],
    checklist: ['Liste todos os serviços', 'Separe em três blocos', 'Peça pelo menos três propostas', 'Reserve margem de imprevistos', 'Registre mudanças por escrito'],
    callout: 'A proposta mais barata nem sempre é a mais econômica. Compare o que está incluso.',
  },
  retrofit: {
    lead: 'O retrofit moderniza um imóvel sem refazê-lo do zero, mas exige avaliação cuidadosa do que ainda tem vida útil.',
    sections: [
      ['Avalie as instalações', 'Elétrica, hidráulica e esgoto antigos costumam ser o maior risco. Um laudo técnico mostra o que precisa ser trocado.'],
      ['Estrutura e documentação', 'Confirme a situação estrutural e a documentação do imóvel antes de planejar demolições ou ampliações.'],
      ['Quando vale a pena', 'Se a estrutura é boa e o local é valorizado, o retrofit costuma ser melhor que construir novo.'],
    ],
    checklist: ['Contrate vistoria técnica', 'Avalie as instalações', 'Confirme a documentação', 'Defina o escopo por etapas', 'Compare com o custo de mudar'],
    callout: 'Retrofit bem feito aproveita a alma do prédio e entrega conforto contemporâneo.',
  },
  'revestimento-parede': {
    lead: 'Texturas, ripados e placas 3D transformam uma parede lisa em ponto focal, desde que a base e a fixação estejam corretas.',
    sections: [
      ['Escolha a parede certa', 'Uma única parede de destaque costuma ser suficiente. Prefira a que recebe o olhar ao entrar no ambiente.'],
      ['Base e fixação', 'A superfície precisa estar nivelada e firme. Siga o tipo de fixação recomendado pelo fabricante para cada material.'],
      ['Combine com luz', 'Iluminação rasante valoriza texturas e relevos. Prever os pontos antes da instalação faz muita diferença.'],
    ],
    checklist: ['Escolha a parede de destaque', 'Confira a base', 'Siga a fixação indicada', 'Planeje a iluminação rasante', 'Peça amostra do relevo'],
    callout: 'Luz rasante é o melhor amigo das texturas.',
  },
};

const AUTHORS = [
  { author: 'Equipe editorial G+', role: 'Curadoria de conteúdo' },
  { author: 'Marina Cavalcante', role: 'Arquiteta parceira' },
  { author: 'Rafael Antunes', role: 'Consultor de interiores' },
];

export function buildTipArticle(tip: { id: string; title: string; text: string }): TipArticleContent {
  const seed = SEEDS[tip.id];
  const index = Math.abs([...tip.id].reduce((total, char) => total + char.charCodeAt(0), 0));
  const who = AUTHORS[index % AUTHORS.length];
  const sections = (seed?.sections ?? [
    ['O que considerar primeiro', tip.text],
    ['Como decidir com segurança', 'Compare opções com calma, peça amostras e converse com a loja ou com um profissional antes de fechar.'],
    ['Cuidados depois da escolha', 'Siga as orientações de uso e manutenção do fabricante para que o resultado dure.'],
  ]).map(([title, body], at) => ({ id: `secao-${at + 1}`, title, paragraphs: [body] }));
  const words = (seed?.lead ?? tip.text).split(' ').length + sections.reduce((total, item) => total + item.paragraphs.join(' ').split(' ').length, 0);
  return {
    ...who,
    readMin: Math.max(3, Math.round(words / 70) + 2),
    date: `${10 + (index % 18)} de dezembro de 2026`,
    lead: seed?.lead ?? tip.text,
    sections,
    checklist: seed?.checklist ?? ['Meça o espaço', 'Compare opções', 'Peça amostras', 'Consulte um profissional', 'Registre o combinado'],
    callout: { title: 'Dica de ouro', text: seed?.callout ?? 'Decida com calma e com o ambiente à vista.' },
    quote: seed?.callout ?? tip.text,
  };
}
