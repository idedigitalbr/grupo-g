import type { PromotionalCampaign } from '../lib/promo';

/*
 * Fonte única das campanhas. Tudo aqui é demonstração (sem anunciantes reais)
 * até existir o cadastro de campanhas. Imagens já usadas pelo próprio site.
 */
const photo = (number: string) => `assets/img/stitch/photo-${number}.webp`;

const demo = { active: true, sponsored: true, demo: true } as const;

export const campaigns: PromotionalCampaign[] = [
  {
    ...demo, id: 'demo-revestimentos', type: 'promotion', name: 'Semana dos revestimentos', priority: 30,
    title: 'Semana dos revestimentos', description: 'Condições especiais em pisos e paredes nas lojas participantes.',
    desktopImage: photo('05'), imageAlt: 'Sala com painel de revestimento em madeira', ctaLabel: 'Ver ofertas', destinationUrl: '/campanhas',
  },
  {
    ...demo, id: 'demo-profissionais', type: 'architect', name: 'Destaque de arquitetura', priority: 20,
    title: 'Design que transforma espaços', description: 'Conheça profissionais e projetos selecionados.',
    desktopImage: photo('03'), imageAlt: 'Ambiente contemporâneo planejado', ctaLabel: 'Conhecer profissionais', destinationUrl: '/profissionais',
  },
  {
    ...demo, id: 'demo-iluminacao', type: 'category', name: 'Seleção de iluminação', priority: 10,
    title: 'Luz que valoriza', description: 'Seleção de referências para renovar os ambientes.',
    desktopImage: photo('14'), imageAlt: 'Ambiente com iluminação de destaque', ctaLabel: 'Explorar catálogo', destinationUrl: '/catalogo',
  },
  {
    id: 'gplus-institucional', type: 'institutional', name: 'Conheça o G+', priority: 0, active: true,
    title: 'Conheça o G+', description: 'A rede que aproxima clientes, profissionais e lojas.',
    desktopImage: photo('09'), imageAlt: 'Projeto de interiores', ctaLabel: 'Saiba mais', destinationUrl: '/sobre',
  },
];
