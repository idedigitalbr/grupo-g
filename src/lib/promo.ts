/* Regra dos banners promocionais: grade, seleção de campanhas e validação de destino. */

/** Frequência única da plataforma: um banner a cada 3 linhas completas de cards. */
export const ROWS_PER_BANNER = 3;

export type CampaignType =
  | 'store' | 'architect' | 'professional' | 'product'
  | 'collection' | 'category' | 'partner' | 'promotion'
  | 'institutional';

export type PromotionalCampaign = {
  id: string;
  type: CampaignType;
  name: string;
  title?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  imageAlt: string;
  ctaLabel?: string;
  destinationUrl: string;
  active: boolean;
  priority: number;
  startsAt?: string;
  endsAt?: string;
  /** vazio ou ausente = todas as listas */
  placements?: string[];
  sponsored?: boolean;
  /** conteúdo de demonstração, sem anunciante real */
  demo?: boolean;
};

/**
 * Posições (índice do card) depois das quais entra um banner.
 * `spanOf` informa quantas células o card ocupa (mosaicos); o padrão é 1.
 */
export function bannerPositions(count: number, columns: number, spanOf: (index: number) => number = () => 1): number[] {
  if (!Number.isInteger(columns) || columns < 1) throw new Error('Quantidade de colunas inválida');
  const block = ROWS_PER_BANNER * columns;
  const positions: number[] = [];
  let cells = 0;
  for (let index = 0; index < count; index += 1) {
    cells += spanOf(index);
    if (cells >= block) {
      positions.push(index);
      cells = 0;
    }
  }
  return positions;
}

/** Aceita só rotas internas ("/...") e links https. */
export function isSafeDestination(url: string): boolean {
  return /^\/(?![/\\])/.test(url) || /^https:\/\//i.test(url);
}

/**
 * Campanhas que podem aparecer em uma lista, já na ordem de exibição.
 * Sem campanha comercial válida, sobram as institucionais.
 */
export function eligibleCampaigns(campaigns: readonly PromotionalCampaign[], placement: string, now = new Date()): PromotionalCampaign[] {
  const time = now.getTime();
  const valid = campaigns.filter((campaign) => campaign.active
    && isSafeDestination(campaign.destinationUrl)
    && (!campaign.startsAt || Date.parse(campaign.startsAt) <= time)
    && (!campaign.endsAt || Date.parse(campaign.endsAt) >= time)
    && (!campaign.placements?.length || campaign.placements.includes(placement)));
  const commercial = valid.filter((campaign) => campaign.type !== 'institutional');
  return (commercial.length ? commercial : valid)
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
}
