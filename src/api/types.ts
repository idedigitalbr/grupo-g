/** Perfis como a API devolve (iguais ao enum Role do servidor). */
export type ApiRole = 'CLIENTE' | 'ARQUITETO' | 'LOJISTA' | 'PARCEIRO' | 'COLABORADOR' | 'ADMIN';

/** Tipos de conta que a pessoa escolhe sozinha ao se cadastrar (a conta nasce Cliente). */
export type SelfServiceType = 'ARQUITETO' | 'LOJISTA' | 'PARCEIRO' | 'COLABORADOR';

/** Resposta de GET /api/v1/me */
export interface ApiMe {
  id: string;
  name: string;
  email: string;
  role: ApiRole;
  storeSlug: string | null;
  professionalSlug: string | null;
  partnerSlug?: string | null;
  employeeSlug?: string | null;
  via: 'site' | 'api' | 'cli' | 'mcp' | 'sistema';
  scopes: string[];
  /** Preenchido quando a administração vê o painel desta pessoa: quem está logado de verdade. */
  impersonatedBy?: { id: string; name: string; email: string } | null;
  /** Cadastro obrigatório do primeiro acesso (perfil, loja, estabelecimento ou vínculo ainda não preenchido). */
  onboarding?: { required: boolean; type: SelfServiceType | null };
  /** Parceiro e colaborador: situação do cadastro na aprovação da equipe G+. `approved` libera o painel. */
  approval?: { status: string; approved: boolean } | null;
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

/** Conta devolvida pela lista da administração (GET /api/v1/admin/users). */
export interface ApiAccount {
  id: string;
  name: string;
  email: string;
  role: ApiRole;
  status: string;
  storeSlug: string | null;
  professionalSlug: string | null;
}

/** Nome de cada perfil para mostrar na tela. */
export const ROLE_LABEL: Record<ApiRole, string> = {
  CLIENTE: 'Cliente',
  ARQUITETO: 'Arquiteto',
  LOJISTA: 'Lojista',
  PARCEIRO: 'Parceiro',
  COLABORADOR: 'Colaborador',
  ADMIN: 'Administração',
};
