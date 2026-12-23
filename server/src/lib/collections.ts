import type { Role } from '@/generated/prisma/client';

/**
 * Registro das coleções e das regras de acesso por perfil.
 * Esta é a única fonte da verdade: API, CLI e MCP passam por `can()` e `readFilter()` (policy.ts).
 *
 * Escopos:
 *  - any: qualquer registro da coleção
 *  - own: só registros do próprio usuário (ownerId)
 *  - store: só registros da loja do usuário (storeSlug)
 *  - own_or_store: os dois
 * A administração (ADMIN) pode tudo em toda coleção.
 */
export type Scope = 'any' | 'own' | 'store' | 'own_or_store';
export type Rule = { roles: Role[]; scope: Scope };
export type Action = 'read' | 'create' | 'update' | 'delete';

export type CollectionDef = {
  label: string;
  /** `public` = qualquer pessoa lê, inclusive sem login */
  read: 'public' | Rule[];
  create: Rule[];
  update: Rule[];
  delete: Rule[];
  /** campo do registro que indica a loja de destino (ex.: orçamento enviado para uma loja) */
  storeField?: string;
};

const C: Role = 'CLIENTE';
const A: Role = 'ARQUITETO';
const L: Role = 'LOJISTA';
const P: Role = 'PARCEIRO';
const K: Role = 'COLABORADOR';
const SIGNED: Role[] = ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'];

const own = (...roles: Role[]): Rule[] => [{ roles, scope: 'own' }];
const store = (...roles: Role[]): Rule[] => [{ roles, scope: 'store' }];
const adminOnly: Rule[] = [];
/** CRM: o arquiteto mexe no que é dele; o lojista, no que é da loja. */
const crmOwner: Rule[] = [{ roles: [A], scope: 'own' }, { roles: [L], scope: 'store' }];
const crudOwn = (...roles: Role[]) => ({ create: own(...roles), update: own(...roles), delete: own(...roles) });

export const COLLECTIONS: Record<string, CollectionDef> = {
  /* vitrines públicas, editadas pelo dono */
  stores: { label: 'Lojas', read: 'public', create: adminOnly, update: store(L), delete: adminOnly },
  professionals: { label: 'Arquitetos e profissionais', read: 'public', create: adminOnly, update: own(A), delete: adminOnly },
  products: { label: 'Produtos', read: 'public', create: store(L), update: store(L), delete: store(L), storeField: 'store' },
  coupons: { label: 'Cupons', read: 'public', create: store(L), update: store(L), delete: store(L), storeField: 'store' },
  campaigns: { label: 'Campanhas', read: 'public', create: store(L), update: store(L), delete: store(L), storeField: 'store' },
  benefits: { label: 'Benefícios do Clube', read: 'public', ...crudOwn(P) },
  portfolioProjects: { label: 'Portfólio', read: 'public', ...crudOwn(A) },
  events: { label: 'Eventos', read: 'public', create: adminOnly, update: adminOnly, delete: adminOnly },
  contents: { label: 'Conteúdos e dicas', read: 'public', create: adminOnly, update: adminOnly, delete: adminOnly },
  banners: { label: 'Banners', read: 'public', create: adminOnly, update: adminOnly, delete: adminOnly },
  missions: { label: 'Missões', read: 'public', create: adminOnly, update: adminOnly, delete: adminOnly },

  /* dados privados do cliente */
  projects: { label: 'Projetos do cliente', read: own(C), ...crudOwn(C) },
  quoteRequests: {
    label: 'Pedidos de orçamento',
    read: [{ roles: [C], scope: 'own' }, { roles: [L], scope: 'store' }],
    create: own(C),
    update: [{ roles: [C], scope: 'own' }, { roles: [L], scope: 'store' }],
    delete: own(C),
    storeField: 'store',
  },

  /* dados do arquiteto */
  opportunities: { label: 'Oportunidades', read: own(A), create: adminOnly, update: own(A), delete: adminOnly },
  proposals: { label: 'Propostas', read: own(A), ...crudOwn(A) },
  points: { label: 'Pontos', read: [{ roles: [A], scope: 'own' }, { roles: [L], scope: 'store' }], create: store(L), update: store(L), delete: adminOnly, storeField: 'store' },
  pointRequests: {
    label: 'Comprovantes de pontos',
    read: [{ roles: [A], scope: 'own' }, { roles: [L], scope: 'store' }],
    create: own(A),
    update: [{ roles: [A], scope: 'own' }, { roles: [L], scope: 'store' }],
    delete: own(A),
    storeField: 'store',
  },

  /* lojista */
  leads: { label: 'Leads do CRM', read: store(L), create: store(L), update: store(L), delete: store(L), storeField: 'store' },
  /* agenda de empresas e contatos e pós-venda: do arquiteto (próprios) e da loja (da loja) */
  crmContacts: { label: 'Empresas e contatos do CRM', read: crmOwner, create: crmOwner, update: crmOwner, delete: crmOwner, storeField: 'store' },
  afterSales: { label: 'Pós-venda do CRM', read: crmOwner, create: crmOwner, update: crmOwner, delete: crmOwner, storeField: 'store' },
  crmCampaigns: { label: 'Campanhas de CRM', read: store(L), create: store(L), update: store(L), delete: store(L), storeField: 'store' },

  /* colaborador e parceiro */
  employeeBenefits: { label: 'Benefícios do colaborador', read: [{ roles: [K, P], scope: 'any' }], create: adminOnly, update: adminOnly, delete: adminOnly },
  redemptions: { label: 'Resgates', read: own(K, P), create: own(K, P), update: own(K, P), delete: adminOnly },

  /* de todo usuário logado, só os próprios */
  conversations: { label: 'Conversas', read: own(C, A, L), ...crudOwn(C, A, L) },
  messages: { label: 'Mensagens', read: own(C, A, L), ...crudOwn(C, A, L) },
  notifications: { label: 'Notificações', read: own(...SIGNED), ...crudOwn(...SIGNED) },
  supportRequests: { label: 'Solicitações de suporte', read: own(...SIGNED), ...crudOwn(...SIGNED) },
  privacyRequests: { label: 'Pedidos de privacidade (LGPD)', read: own(...SIGNED), ...crudOwn(...SIGNED) },
  corrections: { label: 'Correções de cadastro', read: own(...SIGNED), ...crudOwn(...SIGNED) },
  _state: { label: 'Estado pessoal do painel', read: own(...SIGNED), ...crudOwn(...SIGNED) },

  /* só administração */
  users: { label: 'Usuários (cadastro de demonstração)', read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  /* cadastro do parceiro e do colaborador: criado pelo servidor no passo a passo do primeiro acesso; o dono lê e corrige só o que é de apresentação (profile.ts); a situação (status) é só da administração */
  partners: { label: 'Parceiros', read: own(P), create: adminOnly, update: own(P), delete: adminOnly },
  employees: { label: 'Colaboradores (cadastro e vínculo)', read: own(K), create: adminOnly, update: own(K), delete: adminOnly },
  surveys: { label: 'Pesquisas', read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  audit: { label: 'Auditoria (lista de demonstração)', read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
};

export const COLLECTION_NAMES = Object.keys(COLLECTIONS);

export function isCollection(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(COLLECTIONS, name);
}
