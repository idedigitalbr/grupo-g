import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/appStore';
import { marketplaceService } from './marketplaceService';
import { setMockLatency } from './mockClient';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
  setMockLatency(0);
});

describe('marketplaceService', () => {
  it('mostra na vitrine só os produtos ativos', () => {
    const products = marketplaceService.listPublicProducts();

    expect(products.map((item) => item.id)).toEqual(['prod-luminaria', 'prod-poltrona']);
    expect(products.every((item) => item.status === 'ativo')).toBe(true);
  });

  it('filtra produtos por loja', () => {
    expect(marketplaceService.listByStore('store-aurora').map((item) => item.id)).toEqual(['prod-luminaria', 'prod-poltrona']);
    expect(marketplaceService.listByStore('store-inexistente')).toEqual([]);
  });

  it('cria produto válido já ativo e notifica a loja', async () => {
    const product = await marketplaceService.createProduct({ name: '  Banco Curvo  ', price: 780, storeId: 'store-aurora' });

    expect(product.name).toBe('Banco Curvo');
    expect(product.status).toBe('ativo');
    expect(useAppStore.getState().products[0].id).toBe(product.id);
    expect(useAppStore.getState().notifications[0].title).toBe('Produto publicado');
  });

  it('recusa produto sem nome, com preço inválido ou de loja inexistente', async () => {
    await expect(marketplaceService.createProduct({ name: ' ', price: 10, storeId: 'store-aurora' })).rejects.toThrow('Nome do produto é obrigatório');
    await expect(marketplaceService.createProduct({ name: 'Item', price: -1, storeId: 'store-aurora' })).rejects.toThrow('Preço inválido');
    await expect(marketplaceService.createProduct({ name: 'Item', price: 10, storeId: 'store-fantasma' })).rejects.toThrow('Loja não encontrada');
  });

  it('atualiza nome e preço de um produto existente', async () => {
    await marketplaceService.updateProduct('prod-luminaria', { name: 'Luminária Aurora II', price: 990 });

    const product = useAppStore.getState().products.find((item) => item.id === 'prod-luminaria');
    expect(product?.name).toBe('Luminária Aurora II');
    expect(product?.price).toBe(990);
  });

  it('recusa atualização inválida ou de produto inexistente', async () => {
    await expect(marketplaceService.updateProduct('prod-luminaria', { name: '' })).rejects.toThrow('Nome do produto é obrigatório');
    await expect(marketplaceService.updateProduct('prod-luminaria', { price: Number.NaN })).rejects.toThrow('Preço inválido');
    await expect(marketplaceService.updateProduct('prod-fantasma', { status: 'ativo' })).rejects.toThrow('Produto não encontrado');
  });

  it('modera produto aprovando ou arquivando', async () => {
    expect(await marketplaceService.moderate('prod-mesa', true)).toBe('ativo');
    expect(await marketplaceService.moderate('prod-mesa', false)).toBe('arquivado');
    await expect(marketplaceService.moderate('prod-fantasma', true)).rejects.toThrow('Produto não encontrado');
  });
});
