/*
 * Rotas do site em um só lugar.
 *
 * O site usa endereços normais (sem `#`): /painel/lojista, /lojas/bontempo, /catalogo...
 * No GitHub Pages ele fica em /grupo-g/ (o BASE_URL do Vite); em outro domínio, na raiz.
 * Os painéis ficam sempre sob /painel/<perfil>, com os CRMs por baixo (ex.: /painel/lojista/leads).
 */

export const PANEL_ROLES = ['cliente', 'profissional', 'lojista', 'parceiro', 'colaborador', 'admin'] as const;
export type PanelRole = (typeof PANEL_ROLES)[number];

export const PANEL_PREFIX = '/painel';

/** Prefixo do site, sem barra no fim: '/grupo-g' no GitHub Pages, '' na raiz. */
export const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Endereço real de uma rota do app (a rota começa com '/'). Ex.: appHref('/lojas') → '/grupo-g/lojas'. */
export function appHref(path = '/'): string {
  const route = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${route}` || '/';
}

/** Rota do painel de um perfil. Ex.: panelPath('lojista', 'leads') → '/painel/lojista/leads'. */
export function panelPath(role: PanelRole, sub = ''): string {
  const rest = sub.replace(/^\/+/, '');
  return rest ? `${PANEL_PREFIX}/${role}/${rest}` : `${PANEL_PREFIX}/${role}`;
}

/** Tira o prefixo do site de um endereço real. Devolve null se o endereço não é do site. */
export function stripBase(pathname: string): string | null {
  if (!BASE) return pathname || '/';
  if (pathname === BASE) return '/';
  return pathname.startsWith(`${BASE}/`) ? pathname.slice(BASE.length) : null;
}

const LEGACY_PANEL = new RegExp(`^/(${PANEL_ROLES.join('|')})(?=/|$|\\?)`);

/** Endereços antigos dos painéis (/cliente, /lojista/leads...) viram /painel/<perfil>. As outras rotas não mudam. */
export function modernRoute(route: string): string {
  return route.replace(LEGACY_PANEL, `${PANEL_PREFIX}/$1`);
}

/** Link antigo com `#` (/#/lojista/leads, #/lojas?q=x) em rota nova. Devolve null se não for um link desses. */
export function routeFromLegacyHash(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  return modernRoute(hash.slice(1));
}
