import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createRecord, getRecord, listRecords, updateRecord } from '@/lib/records';
import { actorByEmail, extraUser } from './helpers';
import type { Actor } from '@/lib/actor';

let cliente: Actor, arquiteto: Actor, lojista: Actor, admin: Actor, outraLoja: Actor, outroCliente: Actor, outroArquiteto: Actor;

beforeAll(async () => {
  await seedDemo();
  [cliente, arquiteto, lojista, admin] = await Promise.all(['cliente', 'arquiteto', 'lojista', 'admin'].map((n) => actorByEmail(`${n}@gplus.local`)));
  outraLoja = await extraUser('flow.loja.breton@gplus.local', 'LOJISTA', 'breton');
  outroCliente = await extraUser('flow.cliente@gplus.local', 'CLIENTE');
  outroArquiteto = await extraUser('flow.arq@gplus.local', 'ARQUITETO', null, 'outro-profissional');
});
afterAll(async () => { await db.$disconnect(); });

const status = async (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

describe('pedido de orçamento do cliente chega ao CRM da loja', () => {
  it('vira lead só na loja de destino, e a etapa volta para o cliente', async () => {
    const quote = await createRecord(cliente, 'quoteRequests', { id: 'ORC-FLOW-1', store: 'bontempo', items: ['ST-001', 'ST-002'], name: 'Mariana Costa', contact: 'mariana@exemplo.com', detail: 'Cadeira Aurora — quero uma cotação' });
    const lead = await getRecord(lojista, 'leads', quote.id);
    expect(lead.stage).toBe('Novo contato');
    expect(lead.name).toBe('Mariana Costa');
    expect(lead.detail).toContain('Cadeira Aurora');
    expect(lead._meta.storeSlug).toBe('bontempo');

    expect(await status(getRecord(outraLoja, 'leads', quote.id))).toBe(404);
    expect(await status(listRecords(cliente, 'leads'))).toBe(403);
    expect(await status(getRecord(outroCliente, 'quoteRequests', quote.id))).toBe(404);

    await updateRecord(lojista, 'leads', quote.id, { stage: 'Em atendimento' });
    expect((await getRecord(cliente, 'quoteRequests', quote.id)).stage).toBe('Em atendimento');
    expect((await getRecord(lojista, 'quoteRequests', quote.id)).stage).toBe('Em atendimento');
  });
  it('sem nome no pedido usa os dados da conta; loja inexistente não gera lead', async () => {
    const q = await createRecord(cliente, 'quoteRequests', { id: 'ORC-FLOW-2', store: 'bontempo', items: [] });
    const lead = await getRecord(lojista, 'leads', q.id);
    expect(lead.name).toBe(cliente.name);
    expect(lead.contact).toBe(cliente.email);
    const ghost = await createRecord(cliente, 'quoteRequests', { id: 'ORC-FLOW-3', store: 'loja-que-nao-existe', items: [] });
    expect(await db.record.count({ where: { collection: 'leads', key: ghost.id } })).toBe(0);
  });
  it('o lojista de outra loja não mexe na etapa de um pedido que não é dele', async () => {
    expect(await status(updateRecord(outraLoja, 'leads', 'ORC-FLOW-1', { stage: 'Concluído' }))).toBe(404);
    expect((await getRecord(cliente, 'quoteRequests', 'ORC-FLOW-1')).stage).toBe('Em atendimento');
  });
});

describe('projeto do cliente chega ao CRM dos arquitetos escolhidos', () => {
  it('cria uma oportunidade para cada arquiteto escolhido, só visível a ele', async () => {
    const project = await createRecord(cliente, 'projects', {
      id: 'PRJ-FLOW-1', name: 'Reforma da sala', type: 'Interiores', status: 'Aguardando propostas', location: 'Umarizal', budget: 'R$ 30 mil',
      description: 'Sala integrada', professionalIds: ['marina-cavalcante', 'outro-profissional', 'nao-existe'],
    });
    const op = await getRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1');
    expect(op).toMatchObject({ title: 'Reforma da sala', projectId: project.id, status: 'Nova', professionalId: 'marina-cavalcante' });
    expect(op.client).toBe(cliente.name);
    expect(await status(getRecord(outroArquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1'))).toBe(404);
    // 'outro-profissional' não existe no cadastro de profissionais, então não vira oportunidade; 'nao-existe' também não
    expect(await db.record.count({ where: { collection: 'opportunities', key: { startsWith: 'OP-PRJ-FLOW-1' } } })).toBe(1);
    expect(await status(listRecords(cliente, 'opportunities'))).toBe(403);
  });
  it('a etapa que o arquiteto muda volta para o projeto do cliente', async () => {
    await updateRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1', { status: 'Em conversa' });
    expect((await getRecord(cliente, 'projects', 'PRJ-FLOW-1')).status).toBe('Em andamento');
    await updateRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1', { status: 'Proposta enviada' });
    expect((await getRecord(cliente, 'projects', 'PRJ-FLOW-1')).status).toBe('Proposta recebida');
    await updateRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1', { status: 'Recusada' });
    expect((await getRecord(cliente, 'projects', 'PRJ-FLOW-1')).status).toBe('Proposta recebida'); // sem mapeamento, não mexe
  });
  it('arquiteto não altera projeto de cliente que não o escolheu, mesmo forjando o projectId', async () => {
    const alheio = await createRecord(outroCliente, 'projects', { id: 'PRJ-FLOW-2', name: 'Casa de campo', status: 'Aguardando propostas', professionalIds: [] });
    await updateRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1', { status: 'Nova' });
    await updateRecord(arquiteto, 'opportunities', 'OP-PRJ-FLOW-1-1', { projectId: alheio.id, status: 'Concluída' });
    expect((await getRecord(outroCliente, 'projects', alheio.id)).status).toBe('Aguardando propostas');
    await updateRecord(admin, 'projects', 'PRJ-FLOW-1', { status: 'Em andamento' }); // administração segue podendo tudo
  });
  it('arquiteto não cria oportunidade por conta própria', async () => {
    expect(await status(createRecord(arquiteto, 'opportunities', { id: 'OP-FORJADA', title: 'x' }))).toBe(403);
  });
});
