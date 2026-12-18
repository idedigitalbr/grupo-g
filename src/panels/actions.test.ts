import { describe, expect, it, vi } from 'vitest';
import { runAction, toCsv } from './actions';
import type { Engine } from './engine';
import { modalConfig } from './modals';

const fake = (state: Record<string, unknown>) => ({
  state, stores: [], professionals: [{ name: 'Marina', stars: 3 }], images: {},
  addAudit: vi.fn(), addNotification: vi.fn(), commit: vi.fn(), toast: vi.fn(),
  storeName: () => 'Loja', currentStoreName: () => 'Loja',
}) as unknown as Engine;

describe('ações dos painéis', () => {
  it('ignora nomes desconhecidos', () => {
    expect(runAction(fake({}), 'nao-existe', '', vi.fn())).toBe(false);
  });

  it('não ativa benefício acima do nível do profissional', () => {
    const engine = fake({ benefits: [{ id: 'B1', stars: 5 }], redemptions: [] });
    const go = vi.fn();
    runAction(engine, 'activate-benefit', 'B1', go);
    expect(go).not.toHaveBeenCalled();
    expect(engine.toast).toHaveBeenCalledWith(expect.stringContaining('nível'), 'error');
  });

  it('gera CSV com aspas protegidas', () => {
    expect(toCsv([['a "b"', 1]])).toBe('"a ""b""";"1"');
  });

  it('cupom inválido mantém a janela aberta e válido conta o uso', () => {
    const coupon = { code: 'G10', store: 's1', status: 'Ativo', uses: 0, limit: 1 };
    const config = modalConfig(fake({ coupons: [coupon], activeStoreId: 's1' }), 'validate-store-coupon', '')!;
    expect(config.submit({ code: 'x' })).toBe(false);
    expect(config.submit({ code: 'g10' })).toBe(true);
    expect(coupon.uses).toBe(1);
    expect(config.submit({ code: 'g10' })).toBe(false);
  });
});
