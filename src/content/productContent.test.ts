import { describe, expect, it } from 'vitest';
import state from '../data/demo/initialState.json';
import { buildProductContent } from './productContent';
import { productOverrideFor } from './productOverrides';

const products = state.products as { id: string; name: string; category: string; description: string }[];
/* Os produtos das 24 lojas (ids <loja>-NN) usam o texto da família; só o catálogo original (ST-/SKU-) tem ficha própria. */
const catalogoOriginal = products.filter((item) => /^(ST|SKU)-\d+$/.test(item.id));

describe('ficha de produto', () => {
  it('todo produto do catálogo de demonstração tem texto próprio', () => {
    const semTexto = catalogoOriginal.filter((item) => !productOverrideFor(item.name)).map((item) => item.id);
    expect(semTexto).toEqual([]);
  });

  it('cada produto tem introdução e características diferentes dos outros', () => {
    const nomes = new Set(products.map((item) => item.name));
    const intros = new Set([...nomes].map((name) => {
      const item = products.find((p) => p.name === name)!;
      return buildProductContent({ title: item.name, category: item.category, description: item.description }).intro[0];
    }));
    expect(intros.size).toBe(nomes.size);
  });

  it('produto novo, sem texto próprio, usa o texto da família', () => {
    const content = buildProductContent({ title: 'Poltrona Lume', category: 'Mobiliário', description: 'Poltrona de leitura.' });
    expect(content.family).toBe('mobiliario');
    expect(content.intro[0]).toContain('Poltrona Lume');
  });
});
