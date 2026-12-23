import { useEffect, useState } from 'react';
import { PANEL_ROLES } from '@/lib/routes';

/* Sessão de demonstração: guarda qual perfil "fez login". O perfil é lembrado quando
   a pessoa entra num painel (/painel/cliente, /painel/lojista...) e esquecido no Sair. */

export type DemoRole = 'cliente' | 'profissional' | 'lojista' | 'parceiro' | 'colaborador' | 'admin';

const KEY = 'gplus:demo-role';
const EVENT = 'gplus:demo-role-change';
const ROLE_PATH = new RegExp(`^/painel/(${PANEL_ROLES.join('|')})(?:/|$)`);

export function readDemoRole(): DemoRole | null {
  try {
    const value = localStorage.getItem(KEY);
    return value && (PANEL_ROLES as readonly string[]).includes(value) ? value as DemoRole : null;
  } catch {
    return null;
  }
}

export function setDemoRole(role: DemoRole | null) {
  try {
    if (role) localStorage.setItem(KEY, role);
    else localStorage.removeItem(KEY);
  } catch { /* sem armazenamento: segue só nesta tela */ }
  window.dispatchEvent(new Event(EVENT));
}

/** Chamada a cada mudança de rota (o app usa endereços normais, sem #): lembra o perfil do painel aberto. */
export function rememberRoleFromPath(pathname: string) {
  const match = pathname.match(ROLE_PATH);
  if (match && match[1] !== readDemoRole()) setDemoRole(match[1] as DemoRole);
}

export function useDemoRole(): DemoRole | null {
  const [role, setRole] = useState(readDemoRole);
  useEffect(() => {
    const sync = () => setRole(readDemoRole());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return role;
}
