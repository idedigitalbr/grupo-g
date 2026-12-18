import { describe, expect, it } from 'vitest';
import { bannerPositions, eligibleCampaigns, isSafeDestination, type PromotionalCampaign } from './promo';

const campaign = (id: string, extra: Partial<PromotionalCampaign> = {}): PromotionalCampaign => ({
  id, type: 'promotion', name: id, desktopImage: 'a.webp', imageAlt: id, destinationUrl: '/campanhas', active: true, priority: 1, ...extra,
});

describe('bannerPositions', () => {
  /* tabela 13.1 da especificação: cards x [desktop, tablet, mobile] */
  it.each([
    [0, 0, 0, 0], [2, 0, 0, 0], [3, 0, 0, 1], [5, 0, 0, 1], [6, 0, 1, 2], [8, 0, 1, 2],
    [9, 1, 1, 3], [10, 1, 1, 3], [17, 1, 2, 5], [18, 2, 3, 6], [27, 3, 4, 9],
  ])('%i cards', (cards, desktop, tablet, mobile) => {
    expect([3, 2, 1].map((columns) => bannerPositions(cards, columns).length)).toEqual([desktop, tablet, mobile]);
  });

  it('entra depois do 9º card na grade de 3 colunas', () => {
    expect(bannerPositions(20, 3)).toEqual([8, 17]);
  });

  it('conta as células de um card grande', () => {
    expect(bannerPositions(12, 3, (index) => (index === 0 ? 4 : 1))).toEqual([5]);
  });

  it('recusa quantidade de colunas inválida', () => {
    expect(() => bannerPositions(9, 0)).toThrow();
  });
});

describe('eligibleCampaigns', () => {
  const now = new Date('2026-12-18T12:00:00-03:00');

  it('ignora inativa, vencida, futura, de outra lista e com destino inseguro', () => {
    const list = [
      campaign('ok'),
      campaign('inativa', { active: false }),
      campaign('vencida', { endsAt: '2026-01-01T00:00:00-03:00' }),
      campaign('futura', { startsAt: '2027-01-01T00:00:00-03:00' }),
      campaign('outra-lista', { placements: ['catalogo'] }),
      campaign('insegura', { destinationUrl: 'javascript:alert(1)' }),
    ];
    expect(eligibleCampaigns(list, 'lojas', now).map((item) => item.id)).toEqual(['ok']);
  });

  it('ordena por prioridade e desempata pelo identificador', () => {
    const list = [campaign('b'), campaign('c', { priority: 5 }), campaign('a')];
    expect(eligibleCampaigns(list, 'lojas', now).map((item) => item.id)).toEqual(['c', 'a', 'b']);
  });

  it('usa a institucional só quando não há campanha comercial', () => {
    const institutional = campaign('gplus', { type: 'institutional', priority: 99 });
    expect(eligibleCampaigns([institutional, campaign('ok')], 'lojas', now).map((item) => item.id)).toEqual(['ok']);
    expect(eligibleCampaigns([institutional], 'lojas', now).map((item) => item.id)).toEqual(['gplus']);
  });

  it('só aceita rota interna ou https', () => {
    expect(['/sobre', 'https://exemplo.com'].every(isSafeDestination)).toBe(true);
    expect(['//mal.com', 'http://exemplo.com', 'data:text/html,x'].some(isSafeDestination)).toBe(false);
  });
});
