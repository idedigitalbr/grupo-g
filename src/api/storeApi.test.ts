/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrate } from './dataSync';
import { useSession } from './session';
import { canSaveToDatabase, saveStoreProfile } from './storeApi';
import { useDemoStore } from '@/stores/demoStore';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const meta = { ownerId: 'u1', storeSlug: 'minha-loja', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', verified: true };
const ME = { id: 'u1', name: 'Dona', email: 'dona@gplus.local', role: 'LOJISTA', storeSlug: 'minha-loja', professionalSlug: null, via: 'site', scopes: [], collections: {} };

let calls: Array<{ url: string; method: string; body: any }>;

beforeEach(() => {
  localStorage.clear();
  calls = [];
  vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
  vi.stubGlobal('fetch', vi.fn(async (input: URL, init?: RequestInit) => {
    const url = String(input).replace('http://localhost:3105', '');
    const entry = { url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(entry);
    if (url.endsWith('/api/v1/sync')) return json({ collections: { stores: [{ id: 'minha-loja', name: 'Minha Loja', segment: 'Decoração', _meta: meta }, { id: 'outra', name: 'Outra', _meta: { ...meta, verified: false } }] } });
    if (url === '/api/v1/stores/minha-loja' && entry.method === 'PATCH') return json({ id: 'minha-loja', name: 'Minha Loja', segment: 'Decoração', ...entry.body, _meta: meta });
    return json({}, 404);
  }));
  useSession.setState({ status: 'authenticated', user: ME as never });
  useDemoStore.getState().resetLocal();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  useSession.setState({ status: 'demo', user: null });
});

describe('painel da loja gravando no banco', () => {
  it('só grava no banco com API e pessoa logada', () => {
    expect(canSaveToDatabase()).toBe(true);
    useSession.setState({ status: 'anonymous', user: null });
    expect(canSaveToDatabase()).toBe(false);
    vi.stubEnv('VITE_API_URL', '');
    useSession.setState({ status: 'authenticated', user: ME as never });
    expect(canSaveToDatabase()).toBe(false);
  });

  it('ao entrar, o painel abre a loja da própria conta (não a de exemplo)', async () => {
    await hydrate({ fresh: true });
    expect((useDemoStore.getState().data as any).activeStoreId).toBe('minha-loja');
  });

  it('salvar a vitrine envia só o que mudou e a vitrine pública já mostra o novo valor', async () => {
    await hydrate({ fresh: true });
    const store = useDemoStore.getState();
    store.data.storeOverrides = { 'minha-loja': { name: 'Nome antigo só no navegador' } };
    await saveStoreProfile('minha-loja', { name: 'Minha Loja Nova', logo: 'http://localhost:3105/api/v1/files/' + 'a'.repeat(32) });

    const patch = calls.find((call) => call.method === 'PATCH');
    expect(patch?.url).toBe('/api/v1/stores/minha-loja');
    expect(patch?.body).toEqual({ name: 'Minha Loja Nova', logo: 'http://localhost:3105/api/v1/files/' + 'a'.repeat(32) });

    const shown = (useDemoStore.getState().data as any).dbStores.find((item: any) => item.id === 'minha-loja');
    expect(shown.name).toBe('Minha Loja Nova');
    expect(shown.logo).toContain('/api/v1/files/');
    expect(shown.verified).toBe(true); // o selo continua
    expect((useDemoStore.getState().data as any).storeOverrides['minha-loja']).toBeUndefined();
    expect((useDemoStore.getState().data as any).dbStores.find((item: any) => item.id === 'outra').name).toBe('Outra');
  });

  it('se o servidor recusar, o erro sobe e nada muda na vitrine', async () => {
    await hydrate({ fresh: true });
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'requisicao_invalida', message: 'O texto sobre a loja precisa ter pelo menos 40 caracteres.' } }, 400)));
    await expect(saveStoreProfile('minha-loja', { description: 'curto' })).rejects.toThrow('40 caracteres');
    expect((useDemoStore.getState().data as any).dbStores.find((item: any) => item.id === 'minha-loja').description).toBeUndefined();
  });
});
