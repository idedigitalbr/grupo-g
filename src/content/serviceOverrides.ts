/* Texto e prazo próprios dos demais serviços do catálogo de demonstração (loja e perfil do arquiteto).
   Os mais pedidos ficam em serviceContent.ts; aqui entram os que ainda usavam só o texto da família.
   Texto ilustrativo, sem preço: o valor sai sempre do orçamento. */

export type ServiceOverride = { lead: string; prazo: string; entregaveis: string; extras?: string[] };

export const MORE_SERVICE_OVERRIDES: Record<string, ServiceOverride> = {
  /* ---------- Loja ---------- */
  'Reforma de Banheiro': {
    lead: 'Troca de revestimentos, louças, metais e box, com revisão da hidráulica e da impermeabilização, para um banheiro mais bonito, fácil de limpar e sem surpresas escondidas atrás da parede.',
    prazo: '2 a 4 semanas', entregaveis: 'Banheiro pronto e entregue limpo',
    extras: ['Revisão de hidráulica e ralos', 'Impermeabilização do piso e do box'],
  },
  'Reforma de Cozinha': {
    lead: 'Nova distribuição de bancadas, pontos de água, gás e energia, com marcenaria e revestimentos escolhidos para o seu jeito de cozinhar. A obra é planejada para a casa ficar sem cozinha o menor tempo possível.',
    prazo: '4 a 8 semanas', entregaveis: 'Cozinha funcional e instalada',
    extras: ['Planejamento dos pontos para eletrodomésticos', 'Cronograma para reduzir o tempo sem cozinha'],
  },
  'Retrofit de Apartamento': {
    lead: 'Atualização completa de um apartamento antigo: instalações, esquadrias, pisos e layout, preservando o que tem valor e corrigindo o que o tempo desgastou. Ideal para imóveis com boa localização e planta ultrapassada.',
    prazo: '8 a 16 semanas', entregaveis: 'Apartamento atualizado e vistoriado',
    extras: ['Vistoria das instalações antigas', 'Compatibilização com as regras do condomínio'],
  },
  'Reforma de Fachada': {
    lead: 'Recuperação de revestimentos, pintura, esquadrias e iluminação externa, para renovar a imagem do imóvel e proteger a estrutura da chuva e do sol, com acesso e segurança planejados.',
    prazo: '3 a 8 semanas', entregaveis: 'Fachada recuperada e protegida',
    extras: ['Tratamento de fissuras e infiltrações', 'Plano de acesso e segurança da obra'],
  },
  'Reforma de Área Gourmet': {
    lead: 'Transformamos a área externa em um espaço de receber, com bancada, churrasqueira, cobertura e iluminação pensados para o clima da região e para uso o ano todo.',
    prazo: '4 a 8 semanas', entregaveis: 'Área gourmet equipada',
    extras: ['Ventilação da churrasqueira e do exaustor', 'Cobertura e piso adequados à chuva'],
  },
  'Pintura e Textura': {
    lead: 'Preparo de paredes, aplicação de tintas, texturas e efeitos decorativos, com proteção de pisos e móveis e acabamento uniforme em toda a casa.',
    prazo: '3 dias a 2 semanas', entregaveis: 'Paredes pintadas e protegidas',
    extras: ['Teste de cor no ambiente antes de pintar'],
  },
  'Reforma Completa': {
    lead: 'Da demolição ao último acabamento, com projeto, compras, mão de obra e acompanhamento sob uma só coordenação, para você acompanhar a obra sem precisar contratar cada etapa separadamente.',
    prazo: '10 a 24 semanas', entregaveis: 'Obra concluída e entrega com vistoria',
    extras: ['Coordenação única de todas as equipes', 'Relatório semanal de andamento'],
  },
  'Residencial e comercial': {
    lead: 'Projetos de casas, apartamentos, lojas e escritórios, com o mesmo cuidado em cada escala: da primeira conversa ao projeto executivo, com decisões registradas ao longo do caminho.',
    prazo: '4 a 12 semanas', entregaveis: 'Projeto completo e memorial',
  },
  'Residencial e corporativa': {
    lead: 'Reformas de casas e de espaços de trabalho, com cronograma e equipe pensados para o dia a dia de quem mora ou trabalha no local, e menos interrupções para a rotina.',
    prazo: '6 a 20 semanas', entregaveis: 'Obra entregue e vistoriada',
  },

  /* ---------- Perfil do arquiteto ---------- */
  'Paisagismo Residencial': {
    lead: 'Projeto de jardins, vasos e áreas verdes que combinam com a arquitetura da casa e com o tempo que você tem para cuidar. Escolha de espécies pelo clima, pela luz e pela manutenção.',
    prazo: '3 a 6 semanas', entregaveis: 'Planta de plantio e lista de espécies',
  },
  'Projeto de Fachada': {
    lead: 'Desenho da fachada com volumes, materiais, esquadrias e iluminação, equilibrando identidade, privacidade e a relação com a rua e com os vizinhos.',
    prazo: '3 a 6 semanas', entregaveis: 'Fachada em 3D e detalhamento',
  },
  'Layout de Escritórios': {
    lead: 'Distribuição de estações, salas de reunião e áreas de convivência a partir da forma como a equipe trabalha, com cuidado com acústica, iluminação e ergonomia.',
    prazo: '3 a 6 semanas', entregaveis: 'Planta de layout e mobiliário',
  },
  'Projeto de Cozinha': {
    lead: 'Cozinha pensada pela rotina de quem cozinha: triângulo de trabalho, alturas, armazenamento e ventilação, com marcenaria detalhada para o fabricante executar sem dúvidas.',
    prazo: '2 a 4 semanas', entregaveis: 'Projeto 3D e detalhamento de marcenaria',
  },
  'Projeto de Banheiros e Lavabos': {
    lead: 'Banheiros e lavabos com revestimentos, louças e iluminação escolhidos em conjunto, aproveitando cada centímetro e cuidando da ventilação e da impermeabilização.',
    prazo: '1 a 3 semanas', entregaveis: 'Planta, paginação e lista de louças',
  },
  'Projeto de Closet': {
    lead: 'Closet dimensionado pelo que você realmente guarda: cabides, gavetas, sapateira e espelhos, com iluminação que mostra a cor real das roupas.',
    prazo: '2 a 3 semanas', entregaveis: 'Projeto 3D e detalhamento de marcenaria',
  },
  'Home Office': {
    lead: 'Cantinho de trabalho confortável e silencioso, com bancada na altura certa, boa luz natural, tomadas bem posicionadas e fundo bonito para videochamadas.',
    prazo: '1 a 3 semanas', entregaveis: 'Projeto 3D e lista de mobiliário',
  },
  'Quarto Infantil': {
    lead: 'Quarto que acompanha a criança por anos: camas e armários que crescem junto, cantos de brincar e de estudar, materiais seguros e cores que acalmam na hora de dormir.',
    prazo: '2 a 3 semanas', entregaveis: 'Projeto 3D e lista de mobiliário',
  },
  'Área Gourmet': {
    lead: 'Projeto de varanda ou quintal para receber, com bancada, churrasqueira, cobertura e circulação, pensado para o clima local e para a conversa fluir.',
    prazo: '3 a 5 semanas', entregaveis: 'Projeto 3D e detalhamento',
  },
  'Projeto de Piscina e Deck': {
    lead: 'Piscina, deck e áreas de apoio integrados ao jardim, com atenção à segurança, à insolação e à manutenção, e com materiais que resistem à umidade.',
    prazo: '4 a 8 semanas', entregaveis: 'Projeto, cortes e memorial',
  },
  'Retrofit de Edifícios': {
    lead: 'Atualização de edifícios existentes, com diagnóstico das instalações, fachada e áreas comuns, para valorizar o imóvel sem perder o que o torna especial.',
    prazo: '8 a 20 semanas', entregaveis: 'Diagnóstico, projeto e cronograma',
  },
  'Projeto para Lojas': {
    lead: 'Loja desenhada para vender: vitrine, circulação, expositores e iluminação que valorizam o produto, com a identidade da marca em cada detalhe.',
    prazo: '3 a 8 semanas', entregaveis: 'Layout, projeto 3D e detalhamento',
  },
  'Projeto para Restaurantes': {
    lead: 'Salão, cozinha e área de serviço no mesmo fluxo, com cuidado com acústica, conforto térmico e as normas sanitárias, para atender bem e rápido.',
    prazo: '4 a 10 semanas', entregaveis: 'Layout, fluxo e projeto executivo',
  },
  'Projeto de Clínicas': {
    lead: 'Clínicas e consultórios com fluxo claro entre recepção, atendimento e apoio, materiais fáceis de higienizar e ambientes que passam tranquilidade a quem chega.',
    prazo: '4 a 10 semanas', entregaveis: 'Layout, acabamentos e projeto executivo',
  },
  'Marcenaria Planejada': {
    lead: 'Móveis planejados desenhados para o espaço, com cada módulo, gaveta e nicho no lugar certo, e ferragens de qualidade para durar anos de uso diário.',
    prazo: '3 a 6 semanas', entregaveis: 'Projeto 3D e detalhamento para fábrica',
  },
  'Curadoria de Decoração': {
    lead: 'Seleção de objetos, tapetes, quadros e iluminação que dão personalidade ao ambiente, com orientação de onde comprar e em que ordem.',
    prazo: '1 a 2 semanas', entregaveis: 'Moodboard e lista de compras',
  },
  'Regularização e Aprovação': {
    lead: 'Cuidamos da documentação, dos projetos legais e do acompanhamento nos órgãos competentes, para o seu imóvel ficar regular e sem dor de cabeça futura.',
    prazo: 'Varia por município', entregaveis: 'Projetos legais e protocolos',
  },
  'Maquete 3D e Renders': {
    lead: 'Imagens realistas e passeios virtuais do projeto antes da obra, para você enxergar materiais, cores e luz e decidir com segurança.',
    prazo: '1 a 3 semanas', entregaveis: 'Renders e passeio virtual',
  },
  'Consultoria de Cores e Materiais': {
    lead: 'Orientação para escolher paleta, revestimentos e acabamentos que combinam entre si e com a luz do seu imóvel, evitando arrependimentos na obra.',
    prazo: '1 semana', entregaveis: 'Paleta e lista de materiais',
  },
};
