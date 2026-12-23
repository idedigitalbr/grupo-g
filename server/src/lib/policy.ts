import type { Prisma } from '@/generated/prisma/client';
import { scopeAllows } from '@/lib/apikeys';
import { COLLECTIONS, isCollection, type Action, type Rule } from '@/lib/collections';
import type { Actor } from '@/lib/actor';
import { PENDING_ALLOWED } from '@/lib/approval';

type RecordOwnership = { ownerId: string | null; storeSlug: string | null; key?: string; data?: unknown };

/** Perfil do arquiteto a que um projeto do portfólio pertence (campo `professionalId` do registro). */
const portfolioProfile = (data: unknown): string | null =>
  data && typeof data === 'object' && !Array.isArray(data) && typeof (data as Record<string, unknown>).professionalId === 'string' ? ((data as Record<string, unknown>).professionalId as string) : null;

function ruleFor(rules: Rule[], actor: Actor): Rule | null {
  return rules.find((r) => r.roles.includes(actor.role)) ?? null;
}

function matches(rule: Rule, actor: Actor, rec: RecordOwnership | null, collection = ''): boolean {
  if (rule.scope === 'any') return true;
  if (!rec) return true; // criação: o registro nasce do próprio ator
  // o perfil público do arquiteto também é de quem tem conta ligada a ele (professionalSlug), não só de quem o criou
  // o portfólio também é de quem tem conta ligada ao perfil: duas contas no mesmo perfil (ex.: a de demonstração e a do diretório) enxergam os mesmos projetos
  const isOwn = rec.ownerId === actor.id
    || (collection === 'professionals' && !!rec.key && !!actor.professionalSlug && rec.key === actor.professionalSlug)
    || (collection === 'portfolioProjects' && !!actor.professionalSlug && portfolioProfile(rec.data) === actor.professionalSlug);
  const isStore = !!actor.storeSlug && rec.storeSlug === actor.storeSlug;
  if (rule.scope === 'own') return isOwn;
  if (rule.scope === 'store') return isStore;
  return isOwn || isStore;
}

/**
 * Parceiro ou colaborador cujo cadastro ainda não foi aprovado (em análise, recusado, suspenso ou sem cadastro):
 * só usa o próprio cadastro e as coleções pessoais. `approval` ausente = ator montado à mão (testes, scripts).
 */
function awaitingApproval(actor: Actor, collection: string): boolean {
  return actor.approval !== undefined && !actor.approval?.approved && (actor.role === 'PARCEIRO' || actor.role === 'COLABORADOR') && !PENDING_ALLOWED.has(collection);
}

/**
 * Única função de autorização da plataforma: pode(ator, ação, coleção, registro).
 * `actor === null` é visitante sem login (só lê coleções públicas).
 */
export function can(actor: Actor | null, action: Action, collection: string, record: RecordOwnership | null = null): boolean {
  if (!isCollection(collection)) return false;
  const def = COLLECTIONS[collection];
  if (actor && !scopeAllows(actor.scopes, collection, action)) return false;
  if (action === 'read' && def.read === 'public') return true;
  if (!actor) return false;
  if (actor.role === 'ADMIN') return true;
  if (awaitingApproval(actor, collection)) return false;
  const rules = action === 'read' ? (def.read === 'public' ? [] : def.read) : def[action];
  const rule = ruleFor(rules, actor);
  return !!rule && matches(rule, actor, record, collection);
}

/** Filtro de listagem: só devolve o que o ator pode ler. `null` = sem acesso à coleção. */
export function readFilter(actor: Actor | null, collection: string): Prisma.RecordWhereInput | null {
  if (!isCollection(collection)) return null;
  const def = COLLECTIONS[collection];
  if (actor && !scopeAllows(actor.scopes, collection, 'read')) return null;
  if (def.read === 'public') return {};
  if (!actor) return null;
  if (actor.role === 'ADMIN') return {};
  if (awaitingApproval(actor, collection)) return null;
  const rule = ruleFor(def.read, actor);
  if (!rule) return null;
  const own: Prisma.RecordWhereInput = collection === 'portfolioProjects' && actor.professionalSlug
    ? { OR: [{ ownerId: actor.id }, { data: { path: ['professionalId'], equals: actor.professionalSlug } }] }
    : { ownerId: actor.id };
  const store: Prisma.RecordWhereInput | null = actor.storeSlug ? { storeSlug: actor.storeSlug } : null;
  if (rule.scope === 'any') return {};
  if (rule.scope === 'own') return own;
  if (rule.scope === 'store') return store;
  return store ? { OR: [own, store] } : own;
}

/** Coleções que o ator consegue ler (usado por /me, CLI e MCP). */
export function readableCollections(actor: Actor | null): string[] {
  return Object.keys(COLLECTIONS).filter((c) => readFilter(actor, c) !== null);
}
