import { useEffect, useState } from 'react';

/* Sessão de demonstração: guarda qual perfil "fez login". O perfil é lembrado quando
   a pessoa entra num painel (#/cliente, #/profissional, #/lojista...) e esquecido no Sair. */

export type DemoRole = 'cliente' | 'profissional' | 'lojista' | 'parceiro' | 'colaborador' | 'admin';

const KEY = 'gplus:demo-role';
const EVENT = 'gplus:demo-role-change';
const ROLE_PATH = /^#\/(cliente|profissional|lojista|parceiro|colaborador|admin)(?:\/|$)/;

export function readDemoRole(): DemoRole | null {
  try {
    const value = localStorage.getItem(KEY);
    return value && ROLE_PATH.test(`#/${value}`) ? value as DemoRole : null;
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

function rememberFromHash() {
  const match = window.location.hash.match(ROLE_PATH);
  if (match && match[1] !== readDemoRole()) setDemoRole(match[1] as DemoRole);
}

if (typeof window !== 'undefined') {
  rememberFromHash();
  window.addEventListener('hashchange', rememberFromHash);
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
