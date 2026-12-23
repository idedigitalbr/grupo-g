import { setDemoRole, type DemoRole } from '@/pages/demoSession';
import { appHref } from '@/lib/routes';
import { useSession } from './session';

/* Quem está logado de verdade (API ligada) e como sair. Sem API (demonstração) nada daqui se aplica. */

export type LiveIdentity = { name: string; initials: string; email: string; storeSlug: string | null; professionalSlug: string | null; panelRole: DemoRole };

const PANEL_ROLE_OF = { CLIENTE: 'cliente', ARQUITETO: 'profissional', LOJISTA: 'lojista', PARCEIRO: 'parceiro', COLABORADOR: 'colaborador', ADMIN: 'admin' } as const;

export const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() || '?';
};

/** A conta logada na API, ou `null` no modo demonstração e para visitantes. */
export function useLiveIdentity(): LiveIdentity | null {
  const status = useSession((state) => state.status);
  const user = useSession((state) => state.user);
  if (status !== 'authenticated' || !user) return null;
  return { name: user.name, initials: initialsOf(user.name), email: user.email, storeSlug: user.storeSlug, professionalSlug: user.professionalSlug, panelRole: PANEL_ROLE_OF[user.role] };
}

/** Há uma sessão de verdade para encerrar (não é a demonstração)? */
export const hasLiveSession = (): boolean => useSession.getState().status === 'authenticated';

/**
 * Sair da conta: envia o que ficou pendente, encerra a sessão no servidor e volta ao início.
 * Antes só limpava o perfil de demonstração e a sessão continuava aberta.
 */
export async function signOut(to = '/'): Promise<void> {
  setDemoRole(null);
  try {
    await useSession.getState().logout();
  } catch {
    /* sem rede: o cookie vence sozinho; mesmo assim a pessoa sai desta tela */
  }
  window.location.assign(appHref(to));
}
