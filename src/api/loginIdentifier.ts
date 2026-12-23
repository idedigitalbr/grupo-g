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

/**
 * Atalhos de perfil na tela de entrar (modo teste): ligados por padrão.
 * Para esconder quando o site for para o público, construir com VITE_DEMO_PROFILES=0.
 */
export const showProfileShortcuts = (): boolean =>
  String((import.meta.env as { VITE_DEMO_PROFILES?: string }).VITE_DEMO_PROFILES ?? '').trim() !== '0';
