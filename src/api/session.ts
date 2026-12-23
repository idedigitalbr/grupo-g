import { create } from 'zustand';
import { apiFetch, ApiError, ApiUnavailableError } from './client';
import { isApiConfigured } from './config';
import type { ApiMe, SelfServiceType } from './types';

/**
 * Sessão do site.
 *  - `demo`: sem API configurada (modo demonstração, como o GitHub Pages).
 *  - `checking`: a API está configurada e estamos perguntando quem é a pessoa.
 *  - `anonymous` / `authenticated`: API ligada, com ou sem login.
 *  - `offline`: a API está configurada, mas não respondeu. O site cai para a demonstração.
 */
export type SessionStatus = 'demo' | 'checking' | 'anonymous' | 'authenticated' | 'offline';

interface SessionState {
  status: SessionStatus;
  user: ApiMe | null;
  /** Descobre o modo e quem está logado. Seguro chamar várias vezes. */
  init: (force?: boolean) => Promise<void>;
  login: (email: string, password: string) => Promise<ApiMe>;
  /** `type` só vale ARQUITETO, LOJISTA, PARCEIRO ou COLABORADOR; sem ele a conta é de Cliente. */
  register: (name: string, email: string, password: string, type?: SelfServiceType) => Promise<ApiMe>;
  /** Envia o cadastro obrigatório (loja ou perfil). Depois, `refreshUser` libera o painel. */
  completeOnboarding: (data: Record<string, unknown>) => Promise<{ type: string; slug: string }>;
  /** Pergunta de novo quem sou eu (usado ao concluir o cadastro). */
  refreshUser: () => Promise<ApiMe>;
  logout: () => Promise<void>;
  /** Só administração: entra no painel de outra pessoa (o servidor decide e registra na auditoria). */
  startImpersonation: (userId: string) => Promise<ApiMe>;
  /** Volta para a conta da administração. */
  stopImpersonation: () => Promise<ApiMe>;
}

const initialStatus = (): SessionStatus => (isApiConfigured() ? 'checking' : 'demo');

let inflight: Promise<void> | null = null;
const beforeLogout = new Set<() => Promise<void>>();
/** A sincronização registra aqui o envio final antes de sair da conta. */
export const onBeforeLogout = (run: () => Promise<void>) => { beforeLogout.add(run); return () => { beforeLogout.delete(run); }; };

/** Envia o que ficou pendente antes de trocar de pessoa ou sair (no máximo 3 segundos), para nada ir parar na conta errada. */
async function flushPending() {
  await Promise.race([
    Promise.allSettled([...beforeLogout].map((run) => run())),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
}

async function fetchMe(): Promise<ApiMe> {
  return apiFetch<ApiMe>('/api/v1/me');
}

export const useSession = create<SessionState>()((set, get) => ({
  status: initialStatus(),
  user: null,

  init: (force = false) => {
    if (!isApiConfigured()) {
      set({ status: 'demo', user: null });
      return Promise.resolve();
    }
    const { status } = get();
    if (!force && (status === 'authenticated' || status === 'anonymous')) return Promise.resolve();
    if (inflight) return inflight;
    set({ status: 'checking' });
    inflight = (async () => {
      try {
        /* Visitante sem login: o Better Auth responde 200 com `null`. Perguntar direto ao /me daria 401, que o navegador
           mostra como erro vermelho no console de toda página pública. */
        const hasSession = (await apiFetch<unknown>('/api/auth/get-session')) !== null;
        if (!hasSession) set({ status: 'anonymous', user: null });
        else set({ status: 'authenticated', user: await fetchMe() });
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) set({ status: 'anonymous', user: null });
        else set({ status: 'offline', user: null });
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  },

  login: async (email, password) => {
    try {
      await apiFetch('/api/auth/sign-in/email', { method: 'POST', body: { email: email.trim(), password } });
      const user = await fetchMe();
      set({ status: 'authenticated', user });
      return user;
    } catch (error) {
      if (error instanceof ApiUnavailableError) set({ status: 'offline', user: null });
      throw error;
    }
  },

  register: async (name, email, password, type) => {
    try {
      await apiFetch('/api/auth/sign-up/email', { method: 'POST', body: { name: name.trim(), email: email.trim(), password } });
      /* A conta nasce Cliente; o servidor só deixa virar Arquiteto, Lojista, Parceiro ou Colaborador (nunca administração). */
      if (type) {
        const choose = () => apiFetch('/api/v1/me/account-type', { method: 'POST', body: { type } });
        try { await choose(); } catch (error) {
          if (error instanceof ApiError && error.status !== 429 && error.status < 500) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1200));
          await choose(); // uma segunda tentativa, para não deixar a conta criada como Cliente por um tropeço de rede
        }
      }
      const user = await fetchMe();
      set({ status: 'authenticated', user });
      return user;
    } catch (error) {
      if (error instanceof ApiUnavailableError) set({ status: 'offline', user: null });
      throw error;
    }
  },

  completeOnboarding: async (data) => apiFetch<{ type: string; slug: string }>('/api/v1/onboarding', { method: 'POST', body: data, timeoutMs: 30_000 }),

  refreshUser: async () => {
    const user = await fetchMe();
    set({ user });
    return user;
  },

  logout: async () => {
    /* deixa a sincronização enviar o que faltar antes de sair (no máximo 3 segundos) */
    await flushPending();
    try {
      await apiFetch('/api/auth/sign-out', { method: 'POST', body: {} });
    } catch {
      /* sem API ou já deslogado: o resultado para a pessoa é o mesmo */
    }
    set({ status: isApiConfigured() ? 'anonymous' : 'demo', user: null });
  },

  startImpersonation: async (userId) => {
    await flushPending();
    await apiFetch('/api/v1/admin/impersonate', { method: 'POST', body: { userId } });
    const user = await fetchMe();
    set({ user });
    return user;
  },

  stopImpersonation: async () => {
    await flushPending();
    await apiFetch('/api/v1/admin/impersonate/stop', { method: 'POST', body: {} });
    const user = await fetchMe();
    set({ user });
    return user;
  },
}));

/**
 * Quem pode trocar de perfil: só a administração.
 *  - `live`: administração de verdade (API ligada) escolhe uma pessoa real e entra no painel dela;
 *  - `demo`: sem API, só o perfil admin da demonstração vê o seletor de perfis de exemplo;
 *  - `back`: a administração já está no painel de outra pessoa e pode voltar;
 *  - `null`: ninguém mais vê esta opção.
 */
export type SwitchMode = 'live' | 'demo' | 'back' | null;
export function switchModeFor(status: SessionStatus, user: ApiMe | null, demoRole: string | null): SwitchMode {
  if (status === 'authenticated' && user) {
    if (user.impersonatedBy) return 'back';
    return user.role === 'ADMIN' ? 'live' : null;
  }
  if (!isLiveMode(status) && status !== 'checking') return demoRole === 'admin' ? 'demo' : null;
  return null;
}

/** A API está ligada e respondendo? Se não, tudo continua nos dados de demonstração. */
export const isLiveMode = (status: SessionStatus): boolean => status === 'anonymous' || status === 'authenticated';
