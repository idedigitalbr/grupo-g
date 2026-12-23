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

/** Senha das contas de demonstração (só usada pelos botões de entrada rápida). */
export const DEMO_PASSWORD = '12345678';

/** Entrada rápida de demonstração: ligada só com VITE_DEMO_LOGIN=1 no build. */
export const isDemoLoginEnabled = (): boolean =>
  String((import.meta.env as { VITE_DEMO_LOGIN?: string }).VITE_DEMO_LOGIN ?? '').trim() === '1';
