/** Perfis como a API devolve (iguais ao enum Role do servidor). */
export type ApiRole = 'CLIENTE' | 'ARQUITETO' | 'LOJISTA' | 'PARCEIRO' | 'COLABORADOR' | 'ADMIN';

/** Resposta de GET /api/v1/me */
export interface ApiMe {
  id: string;
  name: string;
  email: string;
  role: ApiRole;
  storeSlug: string | null;
  professionalSlug: string | null;
  via: 'site' | 'api' | 'cli' | 'mcp' | 'sistema';
  scopes: string[];
  /** Cadastro obrigatório do primeiro acesso (arquiteto sem perfil, lojista sem loja). */
  onboarding?: { required: boolean; type: 'ARQUITETO' | 'LOJISTA' | null };
  collections: Record<string, { label: string; create: boolean; update: boolean; delete: boolean }>;
}

/** Rota do painel de cada perfil (as mesmas que a tela de entrar de demonstração já usa). */
export const PANEL_ROUTE: Record<ApiRole, string> = {
  CLIENTE: '/painel/cliente',
  ARQUITETO: '/painel/profissional',
  LOJISTA: '/painel/lojista',
  PARCEIRO: '/painel/parceiro',
  COLABORADOR: '/painel/colaborador',
  ADMIN: '/painel/admin',
};

export const panelRouteFor = (role: ApiRole | undefined | null): string => (role ? PANEL_ROUTE[role] ?? '/painel/cliente' : '/painel/cliente');
