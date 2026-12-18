/** Dados de demonstração dos perfis de arquiteto: completam as listas para o "Ver mais" aparecer (18 cards de início). */

export type ProServiceSeed = { label: string; note: string };
export type ProCouponSeed = { id: string; name: string; rule: string; validity: string; code: string };

export const EXTRA_SERVICES: ProServiceSeed[] = [
  { label: 'Paisagismo Residencial', note: 'Jardins, varandas e áreas verdes integradas.' },
  { label: 'Projeto de Fachada', note: 'Volumetria, materiais e iluminação externa.' },
  { label: 'Layout de Escritórios', note: 'Fluxos, ergonomia e identidade da empresa.' },
  { label: 'Projeto de Cozinha', note: 'Bancadas, coifas e marcenaria sob medida.' },
  { label: 'Projeto de Banheiros e Lavabos', note: 'Revestimentos, louças e metais.' },
  { label: 'Projeto de Closet', note: 'Organização, iluminação e acabamentos.' },
  { label: 'Home Office', note: 'Ambiente de trabalho confortável em casa.' },
  { label: 'Quarto Infantil', note: 'Segurança, cor e espaço para brincar.' },
  { label: 'Área Gourmet', note: 'Churrasqueira, bancada e convivência.' },
  { label: 'Projeto de Piscina e Deck', note: 'Lazer integrado ao paisagismo.' },
  { label: 'Retrofit de Edifícios', note: 'Atualização de fachadas e áreas comuns.' },
  { label: 'Projeto para Lojas', note: 'Vitrine, expositores e fluxo de clientes.' },
  { label: 'Projeto para Restaurantes', note: 'Salão, cozinha e atmosfera do ambiente.' },
  { label: 'Projeto de Clínicas', note: 'Consultórios e recepção com acolhimento.' },
  { label: 'Marcenaria Planejada', note: 'Móveis sob medida desenhados com o projeto.' },
  { label: 'Curadoria de Decoração', note: 'Tapetes, obras de arte e peças de acabamento.' },
  { label: 'Regularização e Aprovação', note: 'Apoio com documentos e aprovação em órgãos.' },
  { label: 'Acompanhamento de Obra', note: 'Visitas técnicas e controle de cronograma.' },
  { label: 'Maquete 3D e Renders', note: 'Imagens realistas antes de executar.' },
  { label: 'Consultoria de Cores e Materiais', note: 'Paleta e texturas para cada ambiente.' },
];

const COUPON_SEEDS: [string, string][] = [
  ['Primeira consulta cortesia', 'Uma conversa inicial de alinhamento, sem custo.'],
  ['10% no projeto de interiores', 'Condição para contratação de projeto completo.'],
  ['Visita técnica sem custo', 'Visita para levantamento de medidas e necessidades.'],
  ['Render extra de cortesia', 'Uma imagem 3D adicional no pacote de projeto.'],
  ['Consultoria de cores', 'Sessão de paleta e materiais para um ambiente.'],
  ['15% em projeto luminotécnico', 'Desconto para plantas de iluminação.'],
  ['Pacote cozinha e sala', 'Condição especial ao contratar dois ambientes.'],
  ['Projeto de closet com bônus', 'Detalhamento de marcenaria incluso.'],
  ['Indique e ganhe', 'Benefício para quem indicar um novo cliente.'],
  ['Pacote reforma completa', 'Projeto e acompanhamento de obra combinados.'],
  ['Desconto para casais', 'Condição para primeiro imóvel do casal.'],
  ['Área gourmet com condição', 'Layout e detalhamento de bancada e churrasqueira.'],
  ['Projeto de home office', 'Valor reduzido em ambiente de trabalho em casa.'],
  ['Quarto infantil especial', 'Layout seguro com marcenaria básica.'],
  ['Revisão de projeto existente', 'Análise de um projeto de terceiros.'],
  ['Paisagismo de varanda', 'Proposta de plantas e vasos para varandas.'],
  ['Retrofit de apartamento', 'Condição para atualização de imóveis antigos.'],
  ['Projeto comercial enxuto', 'Pacote para lojas e consultórios de pequeno porte.'],
  ['Maquete eletrônica em dobro', 'Duas versões de estilo para comparar.'],
  ['Cupom de fim de ano', 'Condição de encerramento de agenda.'],
];

/** Projetos e referências ilustrativos: título e número da foto. */
export const EXTRA_PROJECTS = [
  'Varanda gourmet|05', 'Suíte master|12', 'Home office compacto|11', 'Cozinha com ilha|06',
  'Fachada comercial|17', 'Loja conceito|19', 'Lavabo com pedra natural|14', 'Sala de TV|18',
  'Quarto infantil|12', 'Closet planejado|18', 'Área de piscina|02', 'Escritório corporativo|20',
  'Cafeteria de bairro|15', 'Hall de entrada|10', 'Lavanderia funcional|07', 'Jardim de inverno|02',
  'Cobertura integrada|00', 'Consultório médico|09', 'Banheiro de suíte|08', 'Estante sob medida|13',
].map((item) => {
  const parts = item.split('|');
  return { title: parts[0], photo: parts[1] };
});

export const EXTRA_COUPONS: ProCouponSeed[] = COUPON_SEEDS.map(([name, rule], index) => ({
  id: `pro-demo-${index + 1}`,
  name,
  rule: `${rule} Consultar equipe.`,
  validity: `${String(((index * 4) % 27) + 1).padStart(2, '0')}/${String((index % 12) + 1).padStart(2, '0')}/2027`,
  code: `PRO${String(index + 1).padStart(2, '0')}G`,
}));
