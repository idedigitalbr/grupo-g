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
  if ((collection === 'partners' || collection === 'employees') && actor.role === 'ADMIN') await onApprovalDecision(actor, collection, before, after);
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

/** Data de hoje mais N meses, no formato das vantagens do site (dd/mm/aaaa). */
function validityFromNow(months: number): string {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + months);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
}

/**
 * A administração mudou a situação do cadastro de um parceiro ou colaborador (aprovar, recusar ou suspender):
 *  - avisa a pessoa (notificação no painel dela);
 *  - parceiro aprovado ganha a primeira vantagem do Clube, a que ele descreveu no cadastro (só uma vez, em `BEN-<cadastro>`).
 * Só a administração chega aqui: o dono não consegue mudar o próprio status (profile.ts).
 */
async function onApprovalDecision(actor: Actor, collection: 'partners' | 'employees', before: DbRecord, after: DbRecord): Promise<void> {
  const data = asData(after.data);
  const status = typeof data.status === 'string' ? data.status : '';
  if (!status || status === asData(before.data).status || !after.ownerId) return;
  const what = collection === 'partners' ? 'cadastro de parceiro' : 'pedido de acesso de colaborador';
  const detail: Record<string, string> = {
    Ativo: 'Seu estabelecimento foi aprovado. Já dá para cadastrar e gerenciar as vantagens do Clube.',
    Aprovado: 'Seu acesso foi aprovado. Os benefícios para colaboradores já estão liberados.',
    Recusado: `A equipe G+ não aprovou o seu ${what}. Fale com a equipe para entender o motivo ou corrigir os dados.`,
    Suspenso: `O seu ${what} foi suspenso pela equipe G+. Fale com a equipe para reativar.`,
    'Em análise': `O seu ${what} voltou para análise da equipe G+.`,
  };
  const title = status === 'Ativo' || status === 'Aprovado' ? 'Cadastro aprovado' : status === 'Em análise' ? 'Cadastro em análise' : status === 'Recusado' ? 'Cadastro não aprovado' : 'Cadastro suspenso';
  const noteKey = `NT-${after.key}-${status}`.slice(0, 120);
  await db.record.upsert({
    where: { collection_key: { collection: 'notifications', key: noteKey } },
    create: { collection: 'notifications', key: noteKey, ownerId: after.ownerId, data: { id: noteKey, title, detail: detail[status] ?? `Situação do cadastro: ${status}.`, date: 'Agora', read: false } as Prisma.InputJsonValue },
    update: { data: { id: noteKey, title, detail: detail[status] ?? `Situação do cadastro: ${status}.`, date: 'Agora', read: false } as Prisma.InputJsonValue, deletedAt: null },
  });
  await audit({ actor, action: 'approval.decision', collection, recordKey: after.key, summary: `Marcou ${collection}/${after.key} como ${status}`, meta: { de: asData(before.data).status ?? null, para: status } });

  if (collection === 'partners' && status === 'Ativo') {
    const name = text(data.offerName, 80);
    const rule = text(data.offerRule, 300);
    if (!name || !rule) return;
    const key = `BEN-${after.key}`.slice(0, 120);
    const exists = await db.record.findUnique({ where: { collection_key: { collection: 'benefits', key } }, select: { id: true, deletedAt: true } });
    if (exists && !exists.deletedAt) return;
    const months = Number.parseInt(text(data.offerMonths, 3), 10);
    const benefit: Data = {
      id: key, name, partner: text(data.name, 80), category: text(data.category, 40) || 'Serviços', stars: 1, rule,
      validity: validityFromNow([3, 6, 12].includes(months) ? months : 12), img: text(data.img, 180_000), limit: 1,
    };
    await db.record.upsert({
      where: { collection_key: { collection: 'benefits', key } },
      create: { collection: 'benefits', key, ownerId: after.ownerId, data: benefit as Prisma.InputJsonValue },
      update: { data: benefit as Prisma.InputJsonValue, ownerId: after.ownerId, deletedAt: null },
    });
    await db.record.update({ where: { id: after.id }, data: { data: { ...data, benefits: 1 } as Prisma.InputJsonValue } });
    await audit({ actor, action: 'flow.partner_first_benefit', collection: 'benefits', recordKey: key, summary: `Primeira vantagem do parceiro ${after.key} publicada` });
  }
}
