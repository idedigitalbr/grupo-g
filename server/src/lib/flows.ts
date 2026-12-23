import type { Prisma, Record as DbRecord } from '@/generated/prisma/client';
import type { Actor } from '@/lib/actor';
import { audit } from '@/lib/audit';
import { db } from '@/lib/db';

/*
 * Entregas entre perfis. As telas do site gravam cada coisa na coleção de quem a criou; estas regras fazem o
 * servidor entregar o resultado a quem precisa, sem dar ao autor permissão sobre dados dos outros:
 *  - pedido de orçamento do cliente -> lead no CRM da loja de destino (e a etapa do lead volta para o pedido);
 *  - projeto do cliente com profissionais escolhidos -> oportunidade no CRM de cada arquiteto (e a etapa volta para o projeto).
 * Todas rodam com o banco direto (não com as permissões do autor) e só no que está descrito aqui.
 */

type Data = Record<string, unknown>;
const asData = (value: unknown): Data => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Data) : {});
const text = (value: unknown, max = 500): string => (typeof value === 'string' ? value.slice(0, max) : '');

/** Etapa da oportunidade (arquiteto) -> situação do projeto (cliente), como as telas já faziam no navegador. */
const PROJECT_STATUS: Record<string, string> = { Concluída: 'Concluído', 'Em conversa': 'Em andamento', 'Proposta enviada': 'Proposta recebida' };

export async function afterCreate(actor: Actor, collection: string, record: DbRecord): Promise<void> {
  if (collection === 'quoteRequests' && actor.role === 'CLIENTE') await deliverQuoteToStore(actor, record);
  if (collection === 'projects' && actor.role === 'CLIENTE') await deliverProjectToArchitects(actor, record);
}

export async function afterUpdate(actor: Actor, collection: string, before: DbRecord, after: DbRecord): Promise<void> {
  if (collection === 'leads') await mirrorLeadStage(before, after);
  if (collection === 'opportunities') await mirrorOpportunityStatus(actor, before, after);
}

async function deliverQuoteToStore(actor: Actor, quote: DbRecord): Promise<void> {
  const data = asData(quote.data);
  const store = text(data.store, 80);
  if (!store || !(await db.record.findFirst({ where: { collection: 'stores', key: store, deletedAt: null }, select: { id: true } }))) return;
  const items = Array.isArray(data.items) ? data.items.length : 0;
  const lead: Data = {
    id: quote.key,
    name: text(data.name, 120) || actor.name,
    contact: text(data.contact, 120) || actor.email,
    detail: text(data.detail) || `Pedido de orçamento (${items} item(ns))`,
    value: '—',
    stage: 'Novo contato',
    store,
  };
  const exists = await db.record.findUnique({ where: { collection_key: { collection: 'leads', key: quote.key } } });
  if (exists && !exists.deletedAt) return;
  await db.record.upsert({
    where: { collection_key: { collection: 'leads', key: quote.key } },
    create: { collection: 'leads', key: quote.key, data: lead as Prisma.InputJsonValue, storeSlug: store },
    update: { data: lead as Prisma.InputJsonValue, storeSlug: store, ownerId: null, deletedAt: null },
  });
  await audit({ actor, action: 'flow.quote_to_lead', collection: 'leads', recordKey: quote.key, summary: `Pedido ${quote.key} entregue ao CRM da loja ${store}` });
}

async function mirrorLeadStage(before: DbRecord, after: DbRecord): Promise<void> {
  const stage = asData(after.data).stage;
  if (typeof stage !== 'string' || stage === asData(before.data).stage) return;
  const quote = await db.record.findUnique({ where: { collection_key: { collection: 'quoteRequests', key: after.key } } });
  if (!quote || quote.deletedAt || quote.storeSlug !== after.storeSlug) return;
  await db.record.update({ where: { id: quote.id }, data: { data: { ...asData(quote.data), stage } as Prisma.InputJsonValue } });
}

async function deliverProjectToArchitects(actor: Actor, project: DbRecord): Promise<void> {
  const data = asData(project.data);
  const ids = Array.isArray(data.professionalIds) ? [...new Set(data.professionalIds.filter((v): v is string => typeof v === 'string'))].slice(0, 20) : [];
  let index = 0;
  for (const professionalId of ids) {
    index += 1;
    const professional = await db.record.findFirst({ where: { collection: 'professionals', key: professionalId, deletedAt: null } });
    if (!professional) continue;
    const owner = await db.user.findFirst({ where: { professionalSlug: professionalId, role: 'ARQUITETO', status: 'ativo' }, select: { id: true } });
    const key = `OP-${project.key}-${index}`;
    const opportunity: Data = {
      id: key,
      title: text(data.name, 160) || 'Novo projeto',
      client: actor.name,
      location: text(data.location, 120) || 'Belém · PA',
      budget: text(data.budget, 80) || 'A definir',
      date: 'Agora',
      status: 'Nova',
      detail: text(data.description) || 'Solicitação enviada pelo Meu Projeto G+.',
      professional: text(asData(professional.data).name, 120) || 'Profissional',
      projectId: project.key,
      professionalId,
    };
    await db.record.upsert({
      where: { collection_key: { collection: 'opportunities', key } },
      create: { collection: 'opportunities', key, data: opportunity as Prisma.InputJsonValue, ownerId: owner?.id ?? null },
      update: { data: opportunity as Prisma.InputJsonValue, ownerId: owner?.id ?? null, deletedAt: null },
    });
    await audit({ actor, action: 'flow.project_to_architect', collection: 'opportunities', recordKey: key, summary: `Projeto ${project.key} entregue ao arquiteto ${professionalId}` });
  }
}

async function mirrorOpportunityStatus(actor: Actor, before: DbRecord, after: DbRecord): Promise<void> {
  const data = asData(after.data);
  if (data.status === asData(before.data).status || actor.role !== 'ARQUITETO' || !actor.professionalSlug) return;
  const mapped = typeof data.status === 'string' ? PROJECT_STATUS[data.status] : undefined;
  const projectId = text(data.projectId, 120);
  if (!mapped || !projectId) return;
  const project = await db.record.findUnique({ where: { collection_key: { collection: 'projects', key: projectId } } });
  if (!project || project.deletedAt) return;
  /* só vale se o cliente escolheu este arquiteto (campo do projeto, que só o cliente escreve): impede mexer em projeto alheio */
  const chosen = asData(project.data).professionalIds;
  if (!Array.isArray(chosen) || !chosen.includes(actor.professionalSlug)) return;
  await db.record.update({ where: { id: project.id }, data: { data: { ...asData(project.data), status: mapped } as Prisma.InputJsonValue } });
}
