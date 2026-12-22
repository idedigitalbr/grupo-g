/* Conteúdo completo da ficha de um produto (modal grande e /produto/:id). Texto de demonstração por família de produto.
   Sem preço: o valor sai sempre do orçamento da loja. */

import { productOverrideFor } from './productOverrides';

export type ProductFamily = 'mobiliario' | 'planejados' | 'revestimentos' | 'iluminacao' | 'decoracao' | 'tecnico';

export type ProductContent = {
  family: ProductFamily;
  intro: string[];
  highlights: string[];
  specs: { label: string; value: string }[];
  materials: { name: string; note: string; tone: string }[];
  applications: { title: string; text: string }[];
  care: string[];
  faq: { q: string; a: string }[];
};

export function productFamilyOf(category: string, title = ''): ProductFamily {
  const key = `${category} ${title}`.toLowerCase();
  if (/planejad|marcenaria|closet|cozinha/.test(key)) return 'planejados';
  if (/revest|acabament|pedra|mármore|marmore|porcelanato|piso/.test(key)) return 'revestimentos';
  if (/ilumin|lumin|pendente|arandela/.test(key)) return 'iluminacao';
  if (/decora|cortina|tapete|quadro/.test(key)) return 'decoracao';
  if (/mobili|sofá|sofa|mesa|cadeira|cama|poltrona|estante|banqueta|colch/.test(key)) return 'mobiliario';
  return 'tecnico';
}

type Family = Omit<ProductContent, 'family' | 'intro'> & { intro: (title: string, description: string) => string[] };

const FAMILIES: Record<ProductFamily, Family> = {
  mobiliario: {
    intro: (title, description) => [
      `${title} reúne conforto, proporção e acabamento para o uso diário. ${description}`,
      'A peça é produzida com estrutura reforçada e acabamento revisado antes da entrega. O desenho prioriza linhas limpas, que acompanham tanto ambientes clássicos quanto contemporâneos e envelhecem bem com o tempo.',
      'A loja ajuda a conferir medidas, circulação e combinação com o que você já tem, para que a peça entre no ambiente com naturalidade.',
    ],
    highlights: ['Estrutura reforçada', 'Acabamento revisado', 'Medidas sob consulta', 'Entrega e montagem pela loja'],
    specs: [
      { label: 'Estrutura', value: 'Madeira de reflorestamento ou metal, conforme o modelo' },
      { label: 'Acabamento', value: 'Verniz fosco, laca ou tecido de alta resistência' },
      { label: 'Dimensões', value: 'Padrão da linha ou sob medida' },
      { label: 'Garantia', value: 'Conforme condições da loja' },
      { label: 'Prazo', value: 'Sob consulta' },
      { label: 'Entrega', value: 'Com montagem, quando aplicável' },
    ],
    materials: [
      { name: 'Madeira natural', note: 'Veios aparentes e toque quente', tone: '#B07A45' },
      { name: 'Linho tratado', note: 'Resistente a manchas leves', tone: '#CDBFA4' },
      { name: 'Couro curtido', note: 'Envelhece com personalidade', tone: '#6B3F26' },
      { name: 'Metal escovado', note: 'Detalhes em dourado ou grafite', tone: '#C9A24A' },
    ],
    applications: [
      { title: 'Sala de estar e jantar', text: 'Peça central de convivência, combinável com tapetes e iluminação de apoio.' },
      { title: 'Quartos e home office', text: 'Versões compactas para quem precisa de conforto em espaços menores.' },
      { title: 'Áreas comerciais', text: 'Recepções e salas de reunião que pedem acabamento resistente.' },
    ],
    care: ['Limpe com pano levemente úmido e seque em seguida', 'Evite exposição direta e prolongada ao sol', 'Use protetores sob os pés para preservar o piso', 'Para tecidos, aspire regularmente e trate manchas na hora'],
    faq: [
      { q: 'Posso escolher tecido e cor?', a: 'Sim. A loja apresenta a cartela disponível e você pode pedir amostras antes de decidir.' },
      { q: 'Vocês fazem em outra medida?', a: 'Em muitos modelos, sim. Informe o espaço disponível no pedido de orçamento e a loja avalia a adaptação.' },
      { q: 'Como funciona a entrega?', a: 'A loja combina data, acesso e montagem diretamente com você, depois do orçamento aprovado.' },
      { q: 'Posso ver a peça pessoalmente?', a: 'Pode. Peça o contato da loja e agende uma visita ao showroom.' },
    ],
  },
  planejados: {
    intro: (title, description) => [
      `${title} é um projeto de marcenaria pensado para o seu espaço, com cada módulo, gaveta e nicho definidos a partir das suas medidas e da sua rotina. ${description}`,
      'O processo começa com a medição técnica no local e segue para um projeto 3D, que permite enxergar o resultado antes da fabricação. Ferragens com amortecimento e acabamento nas faces internas e externas fazem parte do padrão.',
      'A instalação é feita por equipe treinada da loja, com conferência de nível, prumo e ajuste fino de portas e gavetas.',
    ],
    highlights: ['Medição técnica no local', 'Projeto 3D antes de produzir', 'Ferragens com amortecimento', 'Instalação com garantia'],
    specs: [
      { label: 'Material', value: 'MDF de alta densidade, MDP ou madeira maciça' },
      { label: 'Acabamentos', value: 'Laminado, lâmina natural, laca ou pintura' },
      { label: 'Ferragens', value: 'Corrediças e dobradiças com amortecimento' },
      { label: 'Projeto', value: 'Planta e imagens 3D incluídas na proposta' },
      { label: 'Prazo', value: 'Em média 30 a 60 dias após aprovação' },
      { label: 'Garantia', value: 'Conforme termo da loja' },
    ],
    materials: [
      { name: 'Lâmina de carvalho', note: 'Toque natural e veio marcante', tone: '#C29A64' },
      { name: 'Laca fosca', note: 'Superfície lisa, cores sob medida', tone: '#E8E1D4' },
      { name: 'Nogueira', note: 'Tom escuro e elegante', tone: '#5A3A24' },
      { name: 'Detalhes metálicos', note: 'Puxadores e perfis dourados', tone: '#C9A24A' },
    ],
    applications: [
      { title: 'Cozinhas e áreas gourmet', text: 'Ilhas, torres quentes e armários aéreos com o fluxo de trabalho da sua rotina.' },
      { title: 'Closets e quartos', text: 'Alturas e gavetas dimensionadas para o que você realmente guarda.' },
      { title: 'Salas e home office', text: 'Painéis, racks e bancadas com passagem de fiação oculta.' },
    ],
    care: ['Limpe com pano macio e produto neutro', 'Não ultrapasse a carga indicada nas prateleiras', 'Evite excesso de umidade próximo às bordas', 'Faça revisão de ferragens uma vez por ano'],
    faq: [
      { q: 'Quem faz a medição?', a: 'A própria loja envia um técnico. A medição é confirmada antes de começar a produção.' },
      { q: 'Posso alterar o projeto depois de aprovado?', a: 'Pequenos ajustes são possíveis até o início da produção. Depois disso, a loja avalia o impacto em prazo.' },
      { q: 'A instalação está incluída?', a: 'Normalmente sim. Os detalhes ficam descritos na proposta.' },
      { q: 'Posso combinar com outros materiais da loja?', a: 'Pode. A equipe indica revestimentos, pedras e iluminação que conversam com a marcenaria.' },
    ],
  },
  revestimentos: {
    intro: (title, description) => [
      `${title} define o caráter de uma superfície: textura, brilho, cor e resistência ao uso. ${description}`,
      'A escolha certa depende de onde o material será aplicado. Áreas molhadas, de alto tráfego ou expostas à luz pedem características diferentes de atrito, absorção e manutenção, e a equipe da loja orienta essa escolha.',
      'Peça amostras e observe sob a luz do ambiente. A cor muda bastante entre a vitrine e a sua casa.',
    ],
    highlights: ['Amostras para levar', 'Orientação de aplicação', 'Cálculo de quantidade com perda', 'Lotes uniformes'],
    specs: [
      { label: 'Formato', value: 'Várias dimensões, incluindo grande formato' },
      { label: 'Acabamento', value: 'Polido, acetinado, natural ou texturizado' },
      { label: 'Indicação', value: 'Áreas internas e externas, conforme a linha' },
      { label: 'Rejunte e juntas', value: 'Conforme recomendação do fabricante' },
      { label: 'Perda sugerida', value: 'Em geral de 10 a 15%' },
      { label: 'Manutenção', value: 'Limpeza com produtos neutros' },
    ],
    materials: [
      { name: 'Porcelanato', note: 'Baixa absorção e alta resistência', tone: '#D8D2C8' },
      { name: 'Pedra natural', note: 'Veios únicos em cada placa', tone: '#E9E4DA' },
      { name: 'Madeira vinílica', note: 'Conforto térmico e acústico', tone: '#A9794B' },
      { name: 'Textura mineral', note: 'Efeito sofisticado em paredes', tone: '#8C877D' },
    ],
    applications: [
      { title: 'Pisos de sala e cozinha', text: 'Superfícies contínuas, com poucas juntas e fácil limpeza.' },
      { title: 'Paredes de destaque', text: 'Relevo e textura para criar um ponto focal no ambiente.' },
      { title: 'Bancadas e áreas molhadas', text: 'Materiais resistentes a manchas, umidade e uso intenso.' },
    ],
    care: ['Use detergente neutro e pano macio', 'Evite ácidos e abrasivos em pedras naturais', 'Consulte a necessidade de selador ou impermeabilizante', 'Guarde algumas peças extras do mesmo lote'],
    faq: [
      { q: 'Como calcular a quantidade?', a: 'A loja calcula a metragem do ambiente e acrescenta a perda indicada para cortes e imprevistos.' },
      { q: 'Posso levar amostra?', a: 'Pode. Observe sob a luz natural e artificial do ambiente antes de fechar.' },
      { q: 'Serve para área externa?', a: 'Depende da linha. A equipe confirma o coeficiente de atrito e a indicação de uso.' },
      { q: 'A loja indica quem aplica?', a: 'Sim. A loja pode indicar equipe qualificada ou orientar o seu profissional.' },
    ],
  },
  iluminacao: {
    intro: (title, description) => [
      `${title} entrega luz bem desenhada, que valoriza o ambiente e os materiais ao redor. ${description}`,
      'Uma boa luminária combina design e função: ângulo de abertura, temperatura de cor, potência e controle de ofuscamento. A equipe ajuda a escolher a altura de instalação e a quantidade certa para cada espaço.',
      'Em projetos maiores, o ideal é pensar em camadas de luz geral, de tarefa e de destaque, com circuitos independentes.',
    ],
    highlights: ['Temperatura de cor sob escolha', 'Compatível com dimmer', 'Acabamento metálico durável', 'Orientação de altura e posição'],
    specs: [
      { label: 'Fonte de luz', value: 'LED, integrado ou substituível' },
      { label: 'Temperatura de cor', value: '2700 K a 4000 K' },
      { label: 'Controle', value: 'Dimerizável, conforme o modelo' },
      { label: 'Acabamento', value: 'Metal escovado, preto fosco ou dourado' },
      { label: 'Instalação', value: 'Teto, parede ou embutida' },
      { label: 'Garantia', value: 'Conforme condições da loja' },
    ],
    materials: [
      { name: 'Metal escovado', note: 'Brilho suave e durável', tone: '#B9B4AA' },
      { name: 'Dourado envelhecido', note: 'Toque sofisticado', tone: '#C9A24A' },
      { name: 'Preto fosco', note: 'Linhas gráficas modernas', tone: '#2B2926' },
      { name: 'Vidro opalino', note: 'Luz difusa e confortável', tone: '#F1ECE1' },
    ],
    applications: [
      { title: 'Sobre mesas e bancadas', text: 'Pendentes que marcam o centro e iluminam a tarefa.' },
      { title: 'Corredores e halls', text: 'Arandelas que guiam a circulação com luz indireta.' },
      { title: 'Salas e quartos', text: 'Luz quente e regulável para relaxar à noite.' },
    ],
    care: ['Desligue antes de limpar', 'Use pano seco ou levemente úmido', 'Evite produtos abrasivos no acabamento', 'Instale com profissional habilitado'],
    faq: [
      { q: 'Qual temperatura de cor escolher?', a: 'Luz quente, de 2700 K a 3000 K, é ideal para convivência. Áreas de trabalho pedem tons mais neutros.' },
      { q: 'Funciona com dimmer?', a: 'Depende do modelo. Informe se pretende regular a intensidade e a loja indica a versão correta.' },
      { q: 'Qual altura instalar sobre a mesa?', a: 'Em geral, de 70 a 90 cm acima do tampo, ajustando conforme a altura do pé direito.' },
      { q: 'A loja instala?', a: 'A loja pode indicar profissionais ou incluir a instalação na proposta.' },
    ],
  },
  decoracao: {
    intro: (title, description) => [
      `${title} é o detalhe que dá identidade ao ambiente. ${description}`,
      'Peças de decoração trabalham textura, cor e escala. Escolher bem significa pensar na proporção em relação aos móveis, na incidência de luz e na harmonia da paleta com o restante da casa.',
      'A equipe da loja pode sugerir combinações e enviar amostras de tecido e acabamento antes da decisão.',
    ],
    highlights: ['Sob medida, quando aplicável', 'Amostras de tecido e cor', 'Fibras naturais', 'Sugestão de combinação'],
    specs: [
      { label: 'Material', value: 'Fibras naturais, madeira, metal ou vidro' },
      { label: 'Medidas', value: 'Padrão ou sob medida' },
      { label: 'Cores', value: 'Cartela da linha' },
      { label: 'Instalação', value: 'Quando aplicável, pela loja' },
      { label: 'Manutenção', value: 'Simples, conforme o material' },
      { label: 'Prazo', value: 'Sob consulta' },
    ],
    materials: [
      { name: 'Linho natural', note: 'Leveza e filtragem suave de luz', tone: '#D8CDB5' },
      { name: 'Lã artesanal', note: 'Tecelagem manual em fios naturais', tone: '#BFAE92' },
      { name: 'Madeira clara', note: 'Molduras e detalhes leves', tone: '#CDA878' },
      { name: 'Metal dourado', note: 'Pontos de brilho discretos', tone: '#C9A24A' },
    ],
    applications: [
      { title: 'Janelas e vãos', text: 'Controle de luz e privacidade com tecido que valoriza a parede.' },
      { title: 'Salas e quartos', text: 'Camadas de textura que aquecem o ambiente.' },
      { title: 'Paredes de destaque', text: 'Composições e quadros que contam a sua história.' },
    ],
    care: ['Aspire ou sacuda regularmente', 'Lavagem conforme a etiqueta do tecido', 'Evite sol direto prolongado', 'Trate manchas imediatamente'],
    faq: [
      { q: 'Vocês fazem sob medida?', a: 'Sim, em grande parte da linha. Informe as medidas do vão ou do espaço no pedido.' },
      { q: 'Posso ver o tecido antes?', a: 'Pode. A loja envia ou disponibiliza amostras para você ver sob a luz do ambiente.' },
      { q: 'Tem opção motorizada?', a: 'Em cortinas e persianas, sim. Peça a opção na solicitação de orçamento.' },
      { q: 'Quanto tempo leva?', a: 'O prazo depende de medida e material. A loja informa na proposta.' },
    ],
  },
  tecnico: {
    intro: (title, description) => [
      `${title} é um item técnico, escolhido pela durabilidade e pelo desempenho no uso real. ${description}`,
      'Neste tipo de produto, a especificação correta importa tanto quanto a estética: espessura, certificação, ferragens compatíveis e forma de instalação precisam estar alinhadas ao projeto.',
      'A loja confere as medidas e orienta a instalação para que o resultado seja seguro e duradouro.',
    ],
    highlights: ['Especificação técnica orientada', 'Instalação por equipe qualificada', 'Garantia da loja', 'Ficha técnica sob consulta'],
    specs: [
      { label: 'Aplicação', value: 'Interna ou externa, conforme a linha' },
      { label: 'Material', value: 'Conforme especificação do modelo' },
      { label: 'Normas', value: 'Atende às normas aplicáveis' },
      { label: 'Instalação', value: 'Por equipe indicada pela loja' },
      { label: 'Garantia', value: 'Conforme condições da loja' },
      { label: 'Prazo', value: 'Sob consulta' },
    ],
    materials: [
      { name: 'Vidro temperado', note: 'Resistência e segurança', tone: '#CFE3E6' },
      { name: 'Madeira maciça', note: 'Estabilidade e acabamento', tone: '#A87B4F' },
      { name: 'Metal dourado', note: 'Ferragens e detalhes', tone: '#C9A24A' },
      { name: 'Acabamento fosco', note: 'Cor uniforme e fácil limpeza', tone: '#E4DED2' },
    ],
    applications: [
      { title: 'Banheiros e áreas molhadas', text: 'Itens resistentes à umidade e de manutenção simples.' },
      { title: 'Ambientes sociais', text: 'Peças de destaque que unem função e estética.' },
      { title: 'Projetos de reforma', text: 'Substituição com compatibilidade garantida pela loja.' },
    ],
    care: ['Siga o manual de instalação do fabricante', 'Limpe com produtos neutros', 'Evite impactos nas bordas', 'Faça revisões periódicas das ferragens'],
    faq: [
      { q: 'Preciso informar medidas?', a: 'Sim. Quanto mais precisos os dados, mais rápida e certeira é a proposta.' },
      { q: 'A loja instala?', a: 'Pode incluir ou indicar equipe, conforme combinado.' },
      { q: 'Existe ficha técnica?', a: 'A loja envia a ficha técnica do item na proposta.' },
      { q: 'Como solicito o orçamento?', a: 'Pelo botão desta página. A loja entra em contato.' },
    ],
  },
};

export function buildProductContent(input: { title: string; category: string; description: string }): ProductContent {
  const family = productFamilyOf(input.category, input.title);
  const base = FAMILIES[family];
  const description = input.description.replace(/\s*Atendimento pela loja .*$/, '').trim();
  const own = productOverrideFor(input.title);
  if (own) return { ...base, family, intro: own.intro, highlights: own.highlights, specs: own.specs, faq: [own.faq, ...base.faq.slice(0, 3)] };
  return { ...base, family, intro: base.intro(input.title, description) };
}
