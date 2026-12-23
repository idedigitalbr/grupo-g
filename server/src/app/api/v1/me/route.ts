import { ApiError } from '@/lib/errors';
import { preflight, route } from '@/lib/http';
import { COLLECTIONS } from '@/lib/collections';
import { can, readableCollections } from '@/lib/policy';
import { onboardingState } from '@/lib/onboarding';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ actor }) => {
  if (!actor) throw new ApiError(401, 'nao_autenticado', 'Entre com sua conta ou envie uma chave de acesso.');
  return {
    id: actor.id,
    name: actor.name,
    email: actor.email,
    role: actor.role,
    storeSlug: actor.storeSlug,
    professionalSlug: actor.professionalSlug,
    partnerSlug: actor.partnerSlug ?? null,
    employeeSlug: actor.employeeSlug ?? null,
    /** Parceiro e colaborador: situação do cadastro na aprovação da equipe G+ (`approved` libera o painel). */
    approval: actor.approval ?? null,
    via: actor.via,
    /** Quem está logado de verdade quando a administração vê o painel desta pessoa; senão null. */
    impersonatedBy: actor.impersonatedBy ? { id: actor.impersonatedBy.id, name: actor.impersonatedBy.name, email: actor.impersonatedBy.email } : null,
    scopes: actor.scopes,
    onboarding: onboardingState(actor),
    collections: Object.fromEntries(
      readableCollections(actor).map((c) => [c, { label: COLLECTIONS[c].label, create: can(actor, 'create', c), update: can(actor, 'update', c), delete: can(actor, 'delete', c) }]),
    ),
  };
});

export const OPTIONS = preflight;
