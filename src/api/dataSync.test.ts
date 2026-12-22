/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, hydrate, startDataSync, useSyncStatus } from './dataSync';
import { useSession } from './session';
import { useDemoStore } from '@/stores/demoStore';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const meta = { ownerId: 'u1', storeSlug: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const ME = { id: 'u1', name: 'Mariana Costa', email: 'cliente@gplus.local', role: 'CLIENTE', storeSlug: null, professionalSlug: null, via: 'site', scopes: [], collections: {} };

let calls: Array<{ url: string; method: string; body: any }>;
let handler: (url: string, method: string, body: any) => Response | Promise<Response>;

beforeEach(() => {
  localStorage.clear();
  calls = [];
  handler = (url, method, body) => {
    if (!url.endsWith('/api/v1/sync')) return json({});
    if (method === 'POST') return json({ results: body.ops.map((op: any) => ({ collection: op.collection, id: op.id, ok: true, status: 200 })), failed: 0 });
    return json({ collections: { projects: [{ id: 'PRJ-A', name: 'Do banco', _meta: meta }] } });
  };
  vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
  vi.stubGlobal('fetch', vi.fn(async (input: URL, init?: RequestInit) => {
    const entry = { url: String(input).replace('http://localhost:3105', ''), method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(entry);
    return handler(entry.url, entry.method, entry.body);
  }));
  useSession.setState({ status: 'authenticated', user: ME as never });
  useDemoStore.getState().resetLocal();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  useSession.setState({ status: 'demo', user: null });
});

describe('sincronização com o banco', () => {
  it('ao entrar baixa os dados do banco para o site', async () => {
    await hydrate({ fresh: true });
    expect(useDemoStore.getState().data.projects).toEqual([{ id: 'PRJ-A', name: 'Do banco' }]);
    expect(useSyncStatus.getState().state).toBe('idle');
  });

  it('commit envia em lote só o que mudou (depois de um instante)', async () => {
    vi.useFakeTimers();
    try {
      startDataSync();
      await hydrate({ fresh: true });
      calls.length = 0;
      const store = useDemoStore.getState();
      store.data.projects.push({ id: 'PRJ-B', name: 'Criado no painel' });
      store.commit();
      expect(useSyncStatus.getState().state).toBe('pending');
      await vi.advanceTimersByTimeAsync(600);
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({ url: '/api/v1/sync', method: 'POST' });
      expect(calls[0].body.ops).toEqual([{ op: 'upsert', collection: 'projects', id: 'PRJ-B', data: { id: 'PRJ-B', name: 'Criado no painel' } }]);
      expect(useSyncStatus.getState()).toMatchObject({ state: 'idle', pending: 0 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('com a API fora do ar guarda na fila e envia quando voltar', async () => {
    startDataSync();
    await hydrate({ fresh: true });
    const store = useDemoStore.getState();
    store.data.projects[0].name = 'Editado offline';
    handler = () => { throw new TypeError('Failed to fetch'); };
    store.commit();
    await flush();
    expect(useSyncStatus.getState()).toMatchObject({ state: 'offline', pending: 1 });
    expect(JSON.parse(localStorage.getItem('gplus-sync-queue-v1:u1') ?? '[]')).toHaveLength(1);

    handler = () => json({ results: [{ collection: 'projects', id: 'PRJ-A', ok: true, status: 200 }], failed: 0 });
    await flush();
    expect(useSyncStatus.getState()).toMatchObject({ state: 'idle', pending: 0 });
    expect(localStorage.getItem('gplus-sync-queue-v1:u1')).toBeNull();
  });

  it('visitante sem login não envia nada', async () => {
    startDataSync();
    useSession.setState({ status: 'anonymous', user: null });
    useDemoStore.getState().data.projects.push({ id: 'X' });
    useDemoStore.getState().commit();
    await flush();
    expect(calls.filter((call) => call.method === 'POST')).toEqual([]);
  });
});
