import { useAppStore } from '../stores/appStore';
import type { ProductInput, ProductRecord, ProductStatus } from '../types/domain';
import { assertText, withLatency } from './mockClient';

export const marketplaceService = {
  listPublicProducts: (): ProductRecord[] =>
    useAppStore.getState().products.filter((item) => item.status === 'ativo'),

  listByStore: (storeId: string) =>
    useAppStore.getState().products.filter((item) => item.storeId === storeId),

  async createProduct(input: ProductInput): Promise<ProductRecord> {
    assertText(input.name, 'Nome do produto');
    if (!Number.isFinite(input.price) || input.price < 0) throw new Error('Preço inválido.');
    if (!useAppStore.getState().stores.some((item) => item.id === input.storeId)) {
      throw new Error('Loja não encontrada.');
    }
    return withLatency(() => useAppStore.getState().createProduct(input));
  },

  async updateProduct(
    id: string,
    patch: Partial<Pick<ProductRecord, 'name' | 'price' | 'status'>>,
  ): Promise<void> {
    if (patch.name !== undefined) assertText(patch.name, 'Nome do produto');
    if (patch.price !== undefined && (!Number.isFinite(patch.price) || patch.price < 0)) {
      throw new Error('Preço inválido.');
    }
    return withLatency(() => {
      if (!useAppStore.getState().products.some((item) => item.id === id)) {
        throw new Error('Produto não encontrado.');
      }
      useAppStore.getState().updateProduct(id, patch);
    });
  },

  async moderate(id: string, approved: boolean): Promise<ProductStatus> {
    return withLatency(() => {
      useAppStore.getState().moderateProduct(id, approved);
      const product = useAppStore.getState().products.find((item) => item.id === id);
      if (!product) throw new Error('Produto não encontrado.');
      return product.status;
    });
  },
};
