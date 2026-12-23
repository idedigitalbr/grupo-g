import { useDemoStore } from '@/stores/demoStore';
import { apiFetch } from './client';
import { isApiConfigured } from './config';
import { useSession } from './session';

/* Gravação da loja no banco pelo painel "Minha vitrine". Sem API (demonstração) o painel grava só no navegador. */

/** Pessoa logada numa API de verdade: o painel grava no banco. */
export const canSaveToDatabase = (): boolean => isApiConfigured() && useSession.getState().status === 'authenticated';

/**
 * Altera a própria loja (PATCH /api/v1/stores/<id>, só os campos enviados) e atualiza a cópia que o site
 * mostra (`dbStores`), para a vitrine pública já refletir a mudança sem recarregar.
 */
export async function saveStoreProfile(storeId: string, fields: Record<string, string>): Promise<void> {
  const saved = await apiFetch<Record<string, unknown>>(`/api/v1/stores/${encodeURIComponent(storeId)}`, { method: 'PATCH', body: fields });
  const { _meta, ...record } = saved;
  void _meta;
  const store = useDemoStore.getState();
  const data = store.data;
  const list: Array<Record<string, unknown>> = Array.isArray(data.dbStores) ? data.dbStores : [];
  data.dbStores = list.map((item) => (item.id === storeId ? { ...item, ...record, verified: item.verified } : item));
  if (data.storeOverrides?.[storeId]) {
    const { [storeId]: removed, ...rest } = data.storeOverrides as Record<string, unknown>;
    void removed;
    data.storeOverrides = rest; // o banco manda: edições antigas feitas só no navegador não escondem o que foi salvo
  }
  store.commit();
}
