/*
 * Login por usuário simples. A conta continua sendo identificada pelo e-mail no servidor:
 * quem digita só "lojista" entra como "lojista@gplus.local" (domínio das contas de demonstração).
 * A conversão é feita aqui no navegador; o servidor não muda e continua exigindo e-mail + senha.
 */
export const DEMO_EMAIL_DOMAIN = 'gplus.local';

/** Se o texto não tem "@", completa com o domínio das contas de demonstração. */
export function toLoginEmail(raw: string): string {
  const value = raw.trim();
  if (!value || value.includes('@')) return value;
  return `${value.toLowerCase()}@${DEMO_EMAIL_DOMAIN}`;
}

interface DemoEnv { VITE_DEMO_LOGIN?: string; VITE_DEMO_PASSWORD?: string }
const demoEnv = (): DemoEnv => import.meta.env as DemoEnv;

/**
 * Entrada rápida de demonstração: só existe se o site foi construído com VITE_DEMO_LOGIN=1
 * e VITE_DEMO_PASSWORD (a senha das contas de demonstração). A senha nunca fica no repositório.
 */
export function demoLogin(): { password: string } | null {
  const env = demoEnv();
  const password = String(env.VITE_DEMO_PASSWORD ?? '');
  if (String(env.VITE_DEMO_LOGIN ?? '').trim() !== '1' || !password) return null;
  return { password };
}
