/* Conteúdo completo da página de um serviço (modal grande da loja). Texto de demonstração: cada família de serviço
   (projeto, consultoria, obra, reforma) tem o próprio passo a passo, o que está incluso, perguntas e referências,
   e os serviços mais pedidos ganham texto e prazo próprios. Sem preço: o valor sai sempre do orçamento da loja. */

import { MORE_SERVICE_OVERRIDES, type ServiceOverride } from './serviceOverrides';

export type ServiceFamily = 'projeto' | 'consultoria' | 'obra' | 'reforma';

export type ServiceContent = {
  family: ServiceFamily;
  familyLabel: string;
  lead: string;
  facts: { label: string; value: string }[];
  highlights: string[];
  steps: { title: string; text: string }[];
  included: string[];
  excluded: string[];
  audience: { title: string; text: string }[];
  references: { title: string; meta: string; image: string }[];
  faq: { q: string; a: string }[];
  closing: string;
};

export type ServiceInput = { title: string; eyebrow: string; description: string };

const FAMILY_LABEL: Record<ServiceFamily, string> = {
  projeto: 'Projeto',
  consultoria: 'Consultoria',
  obra: 'Obra e instalação',
  reforma: 'Reforma',
};

/* Descobre a família pelo tipo do card (Projeto, Consultoria, Obra, Reformas) e, se faltar, pelo título. */
export function serviceFamilyOf({ title, eyebrow }: Pick<ServiceInput, 'title' | 'eyebrow'>): ServiceFamily {
  const type = eyebrow.toLowerCase();
  if (type.startsWith('projeto')) return 'projeto';
  if (type.startsWith('consult')) return 'consultoria';
  if (type.startsWith('obra') || type.startsWith('instal')) return 'obra';
  if (type.startsWith('reforma')) return 'reforma';
  const name = title.toLowerCase();
  if (/projeto|aprova/.test(name)) return 'projeto';
  if (/consult|organizer|medi/.test(name)) return 'consultoria';
  if (/acompanh|instala/.test(name)) return 'obra';
  return 'reforma';
}

const STEPS: Record<ServiceFamily, { title: string; text: string }[]> = {
  projeto: [
    { title: 'Briefing e visita técnica', text: 'Uma conversa guiada sobre rotina, gostos, orçamento de referência e prazos, seguida de visita ao imóvel para medir, fotografar e entender luz, ventilação e limitações da construção.' },
    { title: 'Estudo preliminar', text: 'Primeira proposta de layout e conceito, com plantas simples e imagens de referência. É aqui que você enxerga o caminho e pede ajustes antes de qualquer detalhamento.' },
    { title: 'Desenvolvimento do projeto', text: 'O estudo aprovado vira projeto: dimensões, materiais, acabamentos, pontos elétricos e hidráulicos, marcenaria e iluminação, tudo compatibilizado entre as disciplinas.' },
    { title: 'Revisão e aprovação', text: 'Apresentação completa do material, com espaço para duas rodadas de ajustes. Cada decisão fica registrada para que ninguém dependa de memória ou de conversa por mensagem.' },
    { title: 'Entrega e orientação', text: 'Você recebe o projeto organizado, com pranchas e memorial descritivo prontos para orçar e executar, e a equipe segue disponível para tirar dúvidas com a obra.' },
  ],
  consultoria: [
    { title: 'Conversa inicial', text: 'Entendemos o que incomoda no ambiente hoje e o que você gostaria de sentir nele. Sem pressa e sem termos técnicos: o objetivo é ouvir.' },
    { title: 'Visita ao ambiente', text: 'Um profissional vai até o espaço, mede, observa a entrada de luz, a circulação e o que já existe e pode ser aproveitado.' },
    { title: 'Direção e moodboard', text: 'Montamos um painel com paleta de cores, texturas, materiais e referências de mobiliário que traduzem a atmosfera combinada.' },
    { title: 'Lista de compras e indicações', text: 'Você recebe uma lista objetiva, com o que comprar, onde encontrar nas lojas do Grupo G+ e em que ordem, para decidir sem se perder em opções.' },
    { title: 'Retorno e ajustes', text: 'Depois de colocar as ideias em prática, voltamos para revisar o resultado, ajustar detalhes e responder dúvidas que surgiram no caminho.' },
  ],
  obra: [
    { title: 'Planejamento e cronograma', text: 'Antes de começar, o escopo é lido junto com você e vira um cronograma com marcos claros: o que acontece em cada semana e o que depende de decisão sua.' },
    { title: 'Compatibilização no local', text: 'A equipe confere medidas, pontos de energia e água, nivelamento e acesso. Qualquer divergência entre projeto e obra é resolvida antes de montar ou instalar.' },
    { title: 'Execução com acompanhamento', text: 'Profissionais treinados executam o serviço, com visitas de conferência e registro do andamento para que você acompanhe sem precisar estar presente.' },
    { title: 'Relatórios e fotos', text: 'A cada etapa concluída você recebe um resumo com fotos, pendências e próximos passos, em linguagem simples.' },
    { title: 'Vistoria e entrega', text: 'Conferimos tudo item por item com você, corrigimos o que for preciso e entregamos o termo de garantia com as orientações de uso e manutenção.' },
  ],
  reforma: [
    { title: 'Vistoria e definição do escopo', text: 'Uma visita técnica avalia o estado real do espaço (instalações, umidade, estrutura) e transforma o seu desejo em uma lista clara do que será feito.' },
    { title: 'Orçamento detalhado', text: 'A loja apresenta a proposta por etapa, com materiais, mão de obra, prazo e margem para imprevistos, para você comparar propostas com o mesmo escopo.' },
    { title: 'Demolição e instalações', text: 'Remoção do que sai, proteção do que fica e refazimento de pontos elétricos, hidráulicos e de esgoto, sempre seguindo o projeto aprovado.' },
    { title: 'Acabamentos e montagem', text: 'Revestimentos, pintura, louças, metais, marcenaria e iluminação entram na ordem certa, com conferência de prumo, nível e alinhamento.' },
    { title: 'Limpeza e entrega com garantia', text: 'Limpeza fina, vistoria final com você e entrega do termo de garantia e do manual de cuidados de cada material aplicado.' },
  ],
};

const INCLUDED: Record<ServiceFamily, string[]> = {
  projeto: [
    'Visita técnica e levantamento de medidas',
    'Reunião de briefing e definição de prioridades',
    'Estudo preliminar com layout e conceito',
    'Plantas, cortes e elevações do que foi contratado',
    'Especificação de materiais e acabamentos',
    'Projeto elétrico e de iluminação compatibilizado',
    'Memorial descritivo para orçamento e obra',
    'Duas rodadas de revisão e suporte de dúvidas após a entrega',
  ],
  consultoria: [
    'Conversa inicial por vídeo ou presencial',
    'Visita técnica ao ambiente com registro fotográfico',
    'Painel de conceito (moodboard) com paleta e texturas',
    'Sugestões de layout e posicionamento de móveis',
    'Lista de compras priorizada, com indicação de lojas',
    'Orientações de iluminação e decoração',
    'Encontro de retorno para ajustes finais',
  ],
  obra: [
    'Leitura do projeto e conferência das medidas no local',
    'Cronograma por etapa, combinado com você',
    'Equipe treinada e supervisão técnica',
    'Proteção de pisos, móveis e áreas de circulação',
    'Relatório com fotos a cada etapa concluída',
    'Vistoria final item por item',
    'Termo de garantia do serviço executado',
    'Limpeza pós-serviço e retirada de resíduos',
  ],
  reforma: [
    'Vistoria técnica e definição do escopo',
    'Orçamento detalhado por etapa',
    'Cronograma com marcos de entrega',
    'Equipe própria ou homologada pela loja',
    'Proteção das áreas que não fazem parte da obra',
    'Acompanhamento de um responsável técnico',
    'Limpeza final e descarte de entulho',
    'Garantia sobre a execução e orientações de manutenção',
  ],
};

const EXCLUDED: Record<ServiceFamily, string[]> = {
  projeto: ['Execução da obra', 'Móveis, revestimentos e equipamentos', 'Taxas, ARTs e RRTs de terceiros, quando exigidas'],
  consultoria: ['Projeto executivo detalhado', 'Compra e entrega dos itens indicados', 'Acompanhamento de obra'],
  obra: ['Compra de materiais não previstos no escopo', 'Reparos estruturais fora do que foi combinado', 'Projeto e detalhamento'],
  reforma: ['Móveis soltos e eletrodomésticos', 'Itens de decoração', 'Obras estruturais não previstas na vistoria'],
};

const AUDIENCE: Record<ServiceFamily, { title: string; text: string }[]> = {
  projeto: [
    { title: 'Quem vai construir ou reformar', text: 'Precisa de um projeto claro para comparar orçamentos e acompanhar a obra com segurança.' },
    { title: 'Quem comprou um imóvel novo', text: 'Quer aproveitar bem cada metro, definir a marcenaria e chegar à mudança com tudo decidido.' },
    { title: 'Quem já tem ideias, mas não sabe organizar', text: 'Tem referências salvas e vontade, mas precisa de um profissional para dar forma e coerência.' },
  ],
  consultoria: [
    { title: 'Quem quer mudar sem reformar', text: 'Busca renovar o ambiente com móveis, cores e luz, sem quebrar parede.' },
    { title: 'Quem está em dúvida na hora de comprar', text: 'Quer uma segunda opinião profissional antes de investir em sofá, mesa ou revestimento.' },
    { title: 'Quem tem pouco tempo', text: 'Prefere receber um caminho pronto e objetivo a passar semanas pesquisando sozinho.' },
  ],
  obra: [
    { title: 'Quem já tem projeto aprovado', text: 'Precisa de uma equipe confiável para executar exatamente o que foi desenhado.' },
    { title: 'Quem não mora perto da obra', text: 'Valoriza relatórios com fotos e um responsável que acompanha de perto.' },
    { title: 'Quem comprou os móveis na loja', text: 'Quer a montagem feita por quem conhece o produto, com garantia da própria loja.' },
  ],
  reforma: [
    { title: 'Quem quer resolver uma área específica', text: 'Cozinha, banheiro, fachada ou varanda: um escopo fechado, com começo, meio e fim.' },
    { title: 'Quem recebeu um imóvel antigo', text: 'Precisa atualizar instalações e acabamentos sem surpresas no meio do caminho.' },
    { title: 'Quem busca um único responsável', text: 'Prefere uma equipe que coordene todas as etapas, em vez de contratar cada profissional por conta.' },
  ],
};

const FAQ: Record<ServiceFamily, { q: string; a: string }[]> = {
  projeto: [
    { q: 'Preciso ter o imóvel pronto para contratar?', a: 'Não. O projeto pode ser feito na planta, durante a obra ou com o imóvel já habitado. Se ainda não há medidas finais, a equipe trabalha com o projeto do construtor e confere tudo no local depois.' },
    { q: 'Quantas alterações posso pedir?', a: 'Estão previstas duas rodadas de revisão em cada etapa. Mudanças maiores de conceito depois da aprovação podem ser tratadas como um novo escopo, combinado com antecedência.' },
    { q: 'O projeto serve para pedir orçamento em outras lojas?', a: 'Sim. Você recebe o material completo e pode usá-lo para comparar propostas com o mesmo escopo, na loja ou fora dela.' },
    { q: 'Quanto tempo leva?', a: 'Depende da área e da complexidade. Em geral, um projeto leva de três a oito semanas. O prazo exato é informado na proposta, depois da visita técnica.' },
    { q: 'Como solicito o orçamento?', a: 'Pelo botão desta página. A loja recebe o seu pedido, entra em contato e combina a visita. A negociação acontece direto com a loja.' },
  ],
  consultoria: [
    { q: 'A consultoria é presencial?', a: 'A visita ao ambiente é presencial. A conversa inicial e o retorno podem ser feitos por vídeo, no horário que for melhor para você.' },
    { q: 'Vou receber um projeto completo?', a: 'Não. A consultoria entrega direção, painel de conceito e lista de compras. Se você quiser desenhos e detalhamento, a loja pode propor um projeto completo depois.' },
    { q: 'Posso contratar para um único cômodo?', a: 'Pode. Muita gente começa pela sala ou pelo quarto e amplia depois, quando percebe o resultado.' },
    { q: 'Preciso comprar os itens indicados na loja?', a: 'Não há obrigação. As indicações priorizam o que combina com o seu espaço, e você escolhe onde comprar.' },
    { q: 'Como solicito o orçamento?', a: 'Pelo botão desta página. A loja entra em contato para entender o ambiente e combinar a visita.' },
  ],
  obra: [
    { q: 'A equipe leva todo o material?', a: 'A equipe leva ferramentas e consumíveis. Os materiais seguem a lista combinada: quem compra o quê fica registrado na proposta.' },
    { q: 'Preciso estar em casa durante o serviço?', a: 'Não é obrigatório. Com acesso combinado, você acompanha pelos relatórios e fotos e só precisa estar presente na vistoria final.' },
    { q: 'Existe garantia?', a: 'Sim. A loja fornece termo de garantia do serviço executado, com as condições e os cuidados de uso descritos por escrito.' },
    { q: 'E se algo não estiver como o projeto?', a: 'A divergência é registrada na vistoria e corrigida pela equipe, sem custo adicional quando o erro for de execução.' },
    { q: 'Como solicito o orçamento?', a: 'Pelo botão desta página. A loja pede o projeto ou as medidas e retorna com uma proposta clara, com prazo e escopo.' },
  ],
  reforma: [
    { q: 'A reforma tem prazo fixo?', a: 'O prazo é combinado por etapa na proposta. Imprevistos em construções antigas existem, por isso o cronograma traz uma margem e você é avisado de qualquer mudança.' },
    { q: 'Posso morar no imóvel durante a obra?', a: 'Em reformas pequenas, sim, com proteção e horários combinados. Em reformas grandes a equipe orienta o que é viável e o que exige mudança temporária.' },
    { q: 'Quem cuida de entulho e limpeza?', a: 'A retirada de entulho e a limpeza final fazem parte do serviço e estão descritas na proposta.' },
    { q: 'Posso trocar um material no meio da obra?', a: 'Pode, desde que a equipe avalie o impacto em prazo e escopo. A alteração é registrada antes de seguir.' },
    { q: 'Como solicito o orçamento?', a: 'Pelo botão desta página. A loja agenda a vistoria e retorna com a proposta detalhada.' },
  ],
};

const REF_TITLES: Record<ServiceFamily, [string, string][]> = {
  projeto: [
    ['Apartamento de 98 m² em torno da cozinha', 'Integração de sala e cozinha, marcenaria contínua'],
    ['Casa térrea com varanda de convivência', 'Plano de luz em camadas e paleta de madeira clara'],
    ['Cobertura com home office embutido', 'Painéis ripados, nichos e iluminação indireta'],
  ],
  consultoria: [
    ['Sala renovada em um fim de semana', 'Novo layout, tapete e iluminação de apoio'],
    ['Quarto de casal com atmosfera de hotel', 'Cabeceira, cortinas e roupa de cama coordenadas'],
    ['Varanda gourmet com pouco investimento', 'Paleta quente, plantas e luz pontual'],
  ],
  obra: [
    ['Cozinha planejada montada em quatro dias', 'Ilha, torre quente e ferragens com amortecimento'],
    ['Closet instalado com iluminação em LED', 'Gaveteiros, nichos e espelho integrado'],
    ['Painel de TV com fiação oculta', 'Nichos, rack suspenso e acabamento ripado'],
  ],
  reforma: [
    ['Banheiro atualizado em três semanas', 'Revestimento grande formato e metais dourados'],
    ['Cozinha refeita com instalações novas', 'Bancada em quartzo e iluminação sob os armários'],
    ['Fachada renovada com pintura e iluminação', 'Textura mineral, nova entrada e luz de destaque'],
  ],
};

const PHOTOS = ['06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '17', '18', '19', '20', '01', '02', '03', '05'];
const photoFor = (title: string, offset: number) => {
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) % 997;
  return `assets/img/stitch/photo-${PHOTOS[(hash + offset * 5) % PHOTOS.length]}.webp`;
};

/* Texto e prazo próprios dos serviços mais pedidos; os demais usam o texto da família. */
const OVERRIDES: Record<string, ServiceOverride> = {
  ...MORE_SERVICE_OVERRIDES,
  'Projeto Arquitetônico': {
    lead: 'Do terreno ou do imóvel existente ao projeto completo: estudo de implantação, plantas, cortes, fachadas e memorial, pensados para o seu jeito de viver e para caber no seu orçamento de referência.',
    prazo: '6 a 12 semanas', entregaveis: 'Pranchas e memorial',
    extras: ['Estudo de insolação e ventilação do terreno'],
  },
  'Projeto Luminotécnico': {
    lead: 'A luz decide como um ambiente é percebido. Este serviço desenha cenas de iluminação para cada momento do dia, escolhe luminárias, temperaturas de cor e circuitos, e evita ofuscamento e pontos sem uso.',
    prazo: '2 a 4 semanas', entregaveis: 'Planta de luz e lista de luminárias',
    extras: ['Cenas de luz para dia, noite e convivência', 'Cálculo de temperatura de cor e índice de reprodução'],
  },
  'Projeto de Paisagismo': {
    lead: 'Jardins, varandas e áreas externas planejados com espécies adequadas ao sol, ao vento e à sua rotina de cuidado, para um espaço bonito que continue bonito depois do primeiro ano.',
    prazo: '3 a 6 semanas', entregaveis: 'Planta de plantio e guia de manutenção',
    extras: ['Lista de espécies com necessidade de rega e luz', 'Plano de manutenção sazonal'],
  },
  'Projeto de Interiores Completo': {
    lead: 'Layout, marcenaria, iluminação, revestimentos e decoração desenhados em conjunto, para que cada escolha converse com as demais e o ambiente final tenha unidade.',
    prazo: '6 a 10 semanas', entregaveis: 'Projeto completo e imagens 3D',
    extras: ['Imagens realistas dos ambientes principais'],
  },
  'Projeto Executivo de Arquitetura': {
    lead: 'O nível de detalhe que a obra precisa para ser executada sem dúvidas: plantas, cortes, detalhamentos construtivos e compatibilização entre estrutura, elétrica, hidráulica e acabamentos.',
    prazo: '4 a 8 semanas', entregaveis: 'Pranchas executivas e detalhamentos',
    extras: ['Detalhamento de esquadrias, escadas e áreas molhadas'],
  },
  'Aprovação na Prefeitura': {
    lead: 'Cuidamos da documentação e do protocolo do seu projeto na prefeitura, acompanhando exigências e prazos, para que a obra comece dentro da lei e sem retrabalho.',
    prazo: 'Varia por município', entregaveis: 'Protocolo e alvará',
    extras: ['Acompanhamento das exigências do órgão'],
  },
  'Consultoria de Interiores': {
    lead: 'Uma visita técnica, um moodboard sob medida e uma lista de compras objetiva. Ideal para quem quer renovar o ambiente com segurança e sem reformar.',
    prazo: '1 a 2 semanas', entregaveis: 'Moodboard e lista de compras',
  },
  'Personal Organizer': {
    lead: 'Organização de closets, cozinhas e mudanças com método: separar, categorizar, definir lugares e criar rotinas simples para que a ordem se mantenha depois que a equipe vai embora.',
    prazo: '1 a 3 dias', entregaveis: 'Ambiente organizado e guia de manutenção',
  },
  'Medição e Levantamento': {
    lead: 'Levantamento técnico do imóvel com medições precisas e planta digital atualizada. A base de que qualquer projeto sério precisa antes de começar.',
    prazo: '2 a 5 dias', entregaveis: 'Planta digital cotada',
    extras: ['Fotografias e registro de pontos de infraestrutura'],
  },
  'Acompanhamento de Obra': {
    lead: 'Visitas técnicas regulares, conferência do que foi executado contra o projeto e relatório de andamento com fotos. A tranquilidade de ter alguém que entende de obra olhando por você.',
    prazo: 'Durante toda a obra', entregaveis: 'Relatórios com fotos',
    extras: ['Conferência de qualidade por etapa'],
  },
  'Instalação de Planejados': {
    lead: 'Montagem de cozinhas, closets e painéis por equipe treinada, com conferência de medidas, nivelamento, ajuste de portas e ferragens e entrega com garantia.',
    prazo: '2 a 7 dias', entregaveis: 'Móveis montados e termo de garantia',
  },
  'Instalação Elétrica Completa': {
    lead: 'Quadros, circuitos e pontos de energia instalados conforme o projeto e as normas, com identificação clara de cada circuito e testes antes da entrega.',
    prazo: '1 a 4 semanas', entregaveis: 'Instalação testada e quadro identificado',
    extras: ['Teste de cada circuito e diagrama do quadro'],
  },
  'Impermeabilização de Lajes': {
    lead: 'Sistemas de manta e membranas aplicados conforme a indicação técnica para lajes, terraços e áreas molhadas, com teste de estanqueidade antes de qualquer revestimento.',
    prazo: '3 a 10 dias, mais cura', entregaveis: 'Laje impermeabilizada e laudo',
    extras: ['Teste de estanqueidade com lâmina d’água'],
  },
  'Gesso e Forro Rebaixado': {
    lead: 'Sancas, cortineiros e forros rebaixados com acabamento liso e iluminação embutida, que escondem fiação e dão mais profundidade e conforto visual ao ambiente.',
    prazo: '1 a 2 semanas', entregaveis: 'Forro finalizado e pronto para pintura',
  },
};

const FAMILY_PRAZO: Record<ServiceFamily, string> = {
  projeto: '3 a 8 semanas',
  consultoria: '1 a 2 semanas',
  obra: '1 a 4 semanas',
  reforma: '2 a 12 semanas',
};

const FAMILY_ENTREGA: Record<ServiceFamily, string> = {
  projeto: 'Pranchas e memorial',
  consultoria: 'Moodboard e lista de compras',
  obra: 'Serviço executado e garantia',
  reforma: 'Obra entregue e garantia',
};

const FAMILY_LEAD: Record<ServiceFamily, (title: string) => string> = {
  projeto: (title) => `${title}: um trabalho que transforma o seu briefing em desenhos, especificações e decisões claras, para que a obra comece sem improviso e o resultado seja o combinado.`,
  consultoria: (title) => `${title}: um olhar profissional, direto e prático sobre o seu espaço, que organiza as ideias e indica o caminho sem a complexidade de um projeto completo.`,
  obra: (title) => `${title}: execução cuidadosa, com equipe treinada, cronograma claro e acompanhamento, para que o que foi projetado seja construído exatamente como combinado.`,
  reforma: (title) => `${title}: uma reforma conduzida por etapas, com escopo fechado, proposta detalhada e um responsável técnico que cuida do caminho até a entrega.`,
};

const CLOSING: Record<ServiceFamily, string> = {
  projeto: 'Conte o que você imagina para o espaço e receba uma proposta com escopo, prazo e etapas combinadas.',
  consultoria: 'Descreva o ambiente e a loja retorna para combinar a visita e o melhor formato para você.',
  obra: 'Envie o projeto ou as medidas e receba uma proposta clara, com prazo, equipe e garantia.',
  reforma: 'Conte o que precisa mudar e a loja agenda a vistoria para montar uma proposta detalhada.',
};

export function buildServiceContent(input: ServiceInput): ServiceContent {
  const family = serviceFamilyOf(input);
  const own = OVERRIDES[input.title];
  const shortDescription = input.description.replace(/\s*Atendimento pela loja .*$/, '').trim();

  const highlights = [
    own?.entregaveis ?? FAMILY_ENTREGA[family],
    'Orçamento sem compromisso',
    'Atendimento direto pela loja',
  ];

  const included = [...(own?.extras ?? []), ...INCLUDED[family]].slice(0, 9);

  return {
    family,
    familyLabel: FAMILY_LABEL[family],
    lead: own?.lead ?? `${FAMILY_LEAD[family](input.title)} ${shortDescription ? shortDescription.replace(/\.?$/, '.') : ''}`.trim(),
    facts: [
      { label: 'Prazo estimado', value: own?.prazo ?? FAMILY_PRAZO[family] },
      { label: 'Atendimento', value: family === 'consultoria' ? 'Visita e vídeo' : 'Presencial e online' },
      { label: 'Você recebe', value: own?.entregaveis ?? FAMILY_ENTREGA[family] },
      { label: 'Orçamento', value: 'Sob consulta' },
    ],
    highlights,
    steps: STEPS[family],
    included,
    excluded: EXCLUDED[family],
    audience: AUDIENCE[family],
    references: REF_TITLES[family].map(([title, meta], index) => ({ title, meta, image: photoFor(input.title, index) })),
    faq: FAQ[family],
    closing: CLOSING[family],
  };
}
