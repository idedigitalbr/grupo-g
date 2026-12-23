/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo */
import { create } from 'zustand';
import { safeLocalStorage } from '@/lib/safeStorage';
import { toast } from '@/panels/demoEngine';
import { setDemoHooks, upgradeDemoData, useDemoStore } from '@/stores/demoStore';
import { ApiError, ApiUnavailableError, apiFetch } from './client';
import { isApiConfigured } from './config';
import { isLiveMode, onBeforeLogout, useSession } from './session';
import { applySnapshot, chunk, diffToOps, opKey, type Baseline, type SyncOp, type SyncResult } from './sync';

/*
 * Liga o `demoStore` ao banco quando existe API:
 *  - ao entrar (ou ao abrir o site com a sessão ativa) baixa tudo o que a pessoa pode ver (GET /api/v1/sync);
 *  - cada `commit()` das telas vira um envio em lote só com o que mudou (POST /api/v1/sync);
 *  - se a API cair, o envio fica numa fila guardada no navegador e é repetido sozinho.
 * Sem API, nada disto roda e o site fica 100% na demonstração.
 */

export type SyncState = 'idle' | 'syncing' | 'pending' | 'offline' | 'error';
interface SyncStatus { state: SyncState; pending: number; error: string | null }
export const useSyncStatus = create<SyncStatus>()(() => ({ state: 'idle', pending: 0, error: null }));

const BATCH = 200;
const FLUSH_DELAY_MS = 500;
const QUEUE_KEY = (userId: string) => `gplus-sync-queue-v1:${userId}`;
const LAST_USER_KEY = 'gplus-sync-last-user-v1';

let baseline: Baseline = new Map();
let queue = new Map<string, SyncOp>();
let queueUser: string | null = null;
let generation = 0;
let flushing: Promise<void> | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryStep = 0;
let started = false;

const currentUserId = () => useSession.getState().user?.id ?? null;
const setStatus = (patch: Partial<SyncStatus>) => useSyncStatus.setState({ pending: queue.size, ...patch });

function loadQueue(userId: string | null): Map<string, SyncOp> {
  if (!userId) return new Map();
  try {
    const list = JSON.parse((safeLocalStorage.getItem(QUEUE_KEY(userId)) as string | null) ?? '[]') as SyncOp[];
    return new Map(list.filter((op) => op && typeof op.id === 'string' && typeof op.collection === 'string').map((op) => [opKey(op), op]));
  } catch {
    return new Map();
  }
}

function saveQueue() {
  if (!queueUser) return;
  if (queue.size) safeLocalStorage.setItem(QUEUE_KEY(queueUser), JSON.stringify([...queue.values()]));
  else safeLocalStorage.removeItem(QUEUE_KEY(queueUser));
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  retryStep = Math.min(retryStep + 1, 5);
  retryTimer = setTimeout(() => { void flush(); }, Math.min(60_000, 2_000 * 2 ** retryStep));
}

/**
 * Avisos que o painel cria só para mostrar na tela (ex.: "Projeto criado"): a API ainda não deixa a pessoa
 * gravar notificações próprias. Ficam só no navegador, sem erro e sem recarregar os dados.
 */
const isSoftRefusal = (result: SyncResult) => result.collection === 'notifications' && result.status === 403;

/** Envia a fila. Sai quando ela esvazia, quando a API cai (tenta de novo sozinha) ou quando a API recusa. */
export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    let refused = 0;
    let lastRefusal = '';
    while (queue.size && useSession.getState().status === 'authenticated') {
      const batch = chunk([...queue.values()], BATCH)[0];
      setStatus({ state: 'syncing', error: null });
      try {
        const response = await apiFetch<{ results: SyncResult[] }>('/api/v1/sync', { method: 'POST', body: { ops: batch } });
        batch.forEach((op, index) => {
          const key = opKey(op);
          if (queue.get(key) === op) queue.delete(key); // se mudou de novo durante o envio, a versão nova continua na fila
          const result = response.results?.[index];
          if (result && !result.ok && !isSoftRefusal(result)) { refused += 1; lastRefusal = result.message ?? lastRefusal; }
        });
        saveQueue();
        retryStep = 0;
      } catch (error) {
        if (error instanceof ApiUnavailableError || (error instanceof ApiError && error.status === 429)) {
          setStatus({ state: 'offline', error: null });
          scheduleRetry();
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setStatus({ state: 'error', error: 'Sua sessão expirou. Entre de novo para salvar.' });
          void useSession.getState().init(true);
          return;
        }
        for (const op of batch) queue.delete(opKey(op));
        saveQueue();
        refused += batch.length;
        lastRefusal = error instanceof Error ? error.message : lastRefusal;
      }
    }
    setStatus({ state: queue.size ? 'pending' : 'idle', error: refused ? lastRefusal || 'O servidor não aceitou algumas alterações.' : null });
    if (refused) {
      toast(`${refused} alteração(ões) não foram aceitas pelo servidor. Os dados foram recarregados.`, 'error');
      await hydrate({ fresh: false });
    }
  })().finally(() => { flushing = null; });
  return flushing;
}

/** Chamado a cada `commit()`: descobre o que mudou, põe na fila e agenda o envio. */
function onCommit(data: any) {
  if (!isApiConfigured() || useSession.getState().status !== 'authenticated') return;
  const ops = diffToOps(data, baseline);
  if (!ops.length) return;
  for (const op of ops) queue.set(opKey(op), op);
  saveQueue();
  setStatus({ state: 'pending', error: null });
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => { void flush(); }, FLUSH_DELAY_MS);
}

/**
 * Baixa do banco o que a pessoa pode ver e coloca no site.
 * `fresh`: parte dos dados de exemplo (ao trocar de pessoa ou restaurar), senão mantém abas e filtros locais.
 */
export async function hydrate({ fresh }: { fresh: boolean }): Promise<void> {
  const { status } = useSession.getState();
  if (!isApiConfigured() || !isLiveMode(status)) return;
  const run = ++generation;
  const userId = currentUserId();
  const sameUser = (safeLocalStorage.getItem(LAST_USER_KEY) as string | null) === (userId ?? 'anonimo');

  queueUser = userId;
  queue = loadQueue(userId);
  baseline = new Map();
  if (userId && queue.size) {
    await flush(); // não perde o que ficou pendente de uma visita anterior
    if (queue.size) { setStatus({ state: 'offline' }); return; } // API fora do ar: fica com os dados do navegador
  }
  try {
    const response = await apiFetch<{ collections: Record<string, unknown> }>('/api/v1/sync');
    if (run !== generation) return;
    const store = useDemoStore.getState();
    const base = fresh || !sameUser ? upgradeDemoData(null) : store.data;
    const { data, baseline: next } = applySnapshot(base, response.collections);
    baseline = next;
    /* quem tem loja (lojista) trabalha sempre na própria loja: o painel não pode abrir a loja de exemplo */
    const ownStore = useSession.getState().user?.storeSlug;
    if (ownStore) data.activeStoreId = ownStore;
    safeLocalStorage.setItem(LAST_USER_KEY, userId ?? 'anonimo');
    store.hydrate(data);
    setStatus({ state: 'idle', error: null });
  } catch (error) {
    if (error instanceof ApiUnavailableError) setStatus({ state: 'offline' });
    else setStatus({ state: 'error', error: error instanceof Error ? error.message : 'Falha ao carregar os dados.' });
  }
}

function resetAfterLogout() {
  generation += 1;
  clearTimeout(flushTimer);
  clearTimeout(retryTimer);
  queue = new Map();
  queueUser = null;
  baseline = new Map();
  safeLocalStorage.removeItem(LAST_USER_KEY);
  useDemoStore.getState().resetLocal(); // nada da conta anterior fica no navegador
  setStatus({ state: 'idle', error: null });
}

/** Liga tudo. Seguro chamar várias vezes; sem `VITE_API_URL` não faz nada. */
export function startDataSync() {
  if (started || !isApiConfigured()) return;
  started = true;

  setDemoHooks({
    afterCommit: onCommit,
    onReset: () => {
      if (!isLiveMode(useSession.getState().status)) return false;
      void hydrate({ fresh: true });
      return true;
    },
  });

  onBeforeLogout(async () => { clearTimeout(flushTimer); await flush(); });

  useSession.subscribe((state, previous) => {
    if (previous.status === 'authenticated' && state.status === 'anonymous') resetAfterLogout();
    if (!isLiveMode(state.status)) return;
    if (state.status !== previous.status || state.user?.id !== previous.user?.id || state.user?.storeSlug !== previous.user?.storeSlug) void hydrate({ fresh: false });
  });

  const wake = () => {
    if (useSession.getState().status === 'offline') void useSession.getState().init(true);
    else void flush();
  };
  window.addEventListener('online', wake);
  window.addEventListener('focus', wake);

  void useSession.getState().init();
}
