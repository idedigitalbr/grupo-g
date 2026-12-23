import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createRecord, deleteRecord, getRecord, listRecords, updateRecord } from '@/lib/records';
import { can, readFilter } from '@/lib/policy';
import { COLLECTIONS } from '@/lib/collections';
import { actorByEmail, extraUser } from './helpers';
import type { Actor } from '@/lib/actor';

let cliente: Actor, arquiteto: Actor, lojista: Actor, parceiro: Actor, colaborador: Actor, admin: Actor, outroCliente: Actor, outraLoja: Actor;

beforeAll(async () => {
  await seedDemo();
  [cliente, arquiteto, lojista, parceiro, colaborador, admin] = await Promise.all(
    ['cliente', 'arquiteto', 'lojista', 'parceiro', 'colaborador', 'admin'].map((n) => actorByEmail(`${n}@gplus.local`)),
  );
  outroCliente = await extraUser('outro.cliente@gplus.local', 'CLIENTE');
  outraLoja = await extraUser('outra.loja@gplus.local', 'LOJISTA', 'breton');
});

afterAll(async () => { await db.$disconnect(); });

const status = async (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

describe('visitante sem login', () => {
  it('lê coleções públicas e nada de privado', async () => {
    expect((await listRecords(null, 'stores')).total).toBe(24);
    expect((await listRecords(null, 'professionals')).total).toBe(19);
    expect(await status(listRecords(null, 'projects'))).toBe(401);
    expect(await status(listRecords(null, 'users'))).toBe(401);
    expect(can(null, 'create', 'stores')).toBe(false);
  });
});

describe('isolamento entre clientes', () => {
  it('cliente vê só os próprios projetos', async () => {
    expect((await listRecords(cliente, 'projects', { limit: 100 })).total).toBeGreaterThanOrEqual(19);
    expect((await listRecords(outroCliente, 'projects')).total).toBe(0);
  });
  it('outro cliente não lê, não edita e não apaga projeto alheio (e nem sabe que existe)', async () => {
    expect(await status(getRecord(outroCliente, 'projects', 'PRJ-0248'))).toBe(404);
    expect(await status(updateRecord(outroCliente, 'projects', 'PRJ-0248', { name: 'invadido' }))).toBe(404);
    expect(await status(deleteRecord(outroCliente, 'projects', 'PRJ-0248'))).toBe(404);
    const intact = await getRecord(cliente, 'projects', 'PRJ-0248');
    expect(intact.name).not.toBe('invadido');
  });
  it('cliente cria projeto e vira dono', async () => {
    const r = await createRecord(cliente, 'projects', { name: 'Novo projeto', type: 'Interiores' });
    expect(r._meta.ownerId).toBe(cliente.id);
    expect(await status(getRecord(outroCliente, 'projects', r.id))).toBe(404);
  });
});

describe('isolamento entre lojas', () => {
  it('lojista vê só leads da própria loja', async () => {
    const leads = await listRecords(lojista, 'leads', { limit: 100 });
    expect(leads.items.length).toBeGreaterThan(0);
    expect(leads.items.every((l) => l._meta.storeSlug === 'bontempo')).toBe(true);
    expect((await listRecords(outraLoja, 'leads', { limit: 100 })).items.every((l) => l._meta.storeSlug === 'breton')).toBe(true);
  });
  it('lojista não altera produto ou loja de outra loja', async () => {
    const alheio = (await listRecords(null, 'products', { limit: 100 })).items.find((p) => p._meta.storeSlug === 'breton');
    expect(alheio).toBeTruthy();
    expect(await status(updateRecord(lojista, 'products', alheio!.id, { name: 'trocado' }))).toBe(403);
    expect(await status(updateRecord(lojista, 'stores', 'breton', { name: 'trocado' }))).toBe(403);
    expect(await status(updateRecord(lojista, 'stores', 'bontempo', { description: 'Texto novo da loja, com mais de quarenta caracteres para passar na validação.' }))).toBe(200);
  });
  it('produto criado por lojista nasce na loja dele, mesmo que o corpo diga outra', async () => {
    const r = await createRecord(lojista, 'products', { name: 'Poltrona', store: 'breton' });
    expect(r._meta.storeSlug).toBe('bontempo');
    expect(r.store).toBe('bontempo');
  });
  it('ninguém muda a loja de um registro existente', async () => {
    const mine = (await listRecords(lojista, 'products', { limit: 100 })).items.find((p) => p._meta.storeSlug === 'bontempo')!;
    const r = await updateRecord(lojista, 'products', mine.id, { store: 'breton' });
    expect(r.store).toBe('bontempo');
  });
  it('orçamento do cliente chega só na loja de destino', async () => {
    const q = await createRecord(cliente, 'quoteRequests', { store: 'bontempo', note: 'Quero orçamento' });
    expect(q._meta.storeSlug).toBe('bontempo');
    expect((await getRecord(lojista, 'quoteRequests', q.id)).note).toBe('Quero orçamento');
    expect(await status(getRecord(outraLoja, 'quoteRequests', q.id))).toBe(404);
    expect(await status(getRecord(outroCliente, 'quoteRequests', q.id))).toBe(404);
  });
});

describe('limites por perfil', () => {
  it('arquiteto não lê leads de loja nem edita lojas', async () => {
    expect(await status(listRecords(arquiteto, 'leads'))).toBe(403);
    expect(await status(updateRecord(arquiteto, 'stores', 'bontempo', { name: 'x' }))).toBe(403);
    expect(await status(updateRecord(arquiteto, 'professionals', 'marina-cavalcante', { specialty: 'Interiores' }))).toBe(200);
    expect(await status(updateRecord(arquiteto, 'professionals', 'outro-slug', { specialty: 'x' }))).toBe(404);
  });
  it('parceiro e colaborador só mexem no que é deles', async () => {
    expect((await listRecords(parceiro, 'benefits', { limit: 100 })).total).toBeGreaterThan(0);
    expect(await status(listRecords(parceiro, 'users'))).toBe(403);
    expect((await listRecords(colaborador, 'employeeBenefits', { limit: 100 })).total).toBe(18);
    expect(await status(createRecord(colaborador, 'employeeBenefits', { name: 'x' }))).toBe(403);
    expect(await status(listRecords(colaborador, 'projects'))).toBe(403);
  });
  it('administração lê e escreve tudo', async () => {
    for (const c of Object.keys(COLLECTIONS)) expect(readFilter(admin, c)).toEqual({});
    expect((await listRecords(admin, 'users', { limit: 100 })).total).toBe(18);
    expect(await status(createRecord(admin, 'events', { id: 'EVT-TESTE', name: 'Evento' }))).toBe(200);
  });
  it('ninguém além da administração cria evento, banner ou usuário', async () => {
    for (const a of [cliente, arquiteto, lojista, parceiro, colaborador]) {
      expect(can(a, 'create', 'events')).toBe(false);
      expect(can(a, 'create', 'banners')).toBe(false);
      expect(can(a, 'read', 'users')).toBe(false);
    }
  });
});

describe('CRM: agenda de contatos e pós-venda', () => {
  it('arquiteto e lojista guardam o que é deles; os outros perfis não entram', async () => {
    for (const c of ['crmContacts', 'afterSales']) {
      expect(can(arquiteto, 'create', c)).toBe(true);
      expect(can(lojista, 'create', c)).toBe(true);
      expect(can(cliente, 'read', c)).toBe(false);
      expect(can(parceiro, 'create', c)).toBe(false);
    }
    const mine = await createRecord(arquiteto, 'crmContacts', { id: 'CT-TESTE1', name: 'Fulano', kind: 'pessoa', scope: 'profissional' });
    expect(mine._meta.ownerId).toBe(arquiteto.id);
    expect((await listRecords(lojista, 'crmContacts', { limit: 100 })).items.some((item) => item.id === 'CT-TESTE1')).toBe(false);
    const shop = await createRecord(lojista, 'crmContacts', { id: 'CT-TESTE2', name: 'Contato da loja', kind: 'pessoa', store: 'qualquer' });
    expect(shop._meta.storeSlug).toBe('bontempo');
    expect(shop.store).toBe('bontempo');
    expect(await status(updateRecord(outraLoja, 'crmContacts', 'CT-TESTE2', { name: 'x' }))).toBe(404);
    expect(await status(createRecord(lojista, 'afterSales', { id: 'AS-OP-TESTE', refId: 'OP-TESTE', status: 'A contatar', rating: 0 }))).toBe(200);
  });
});

describe('escopos de chave', () => {
  it('chave com escopo de leitura não escreve', async () => {
    const ro = { ...lojista, scopes: ['products:read'], keyId: 'k1' };
    expect(can(ro, 'read', 'products')).toBe(true);
    expect(can(ro, 'create', 'products')).toBe(false);
    expect(can(ro, 'read', 'leads')).toBe(false);
    expect(readFilter(ro, 'leads')).toBeNull();
    const wr = { ...lojista, scopes: ['products:write'], keyId: 'k2' };
    expect(can(wr, 'update', 'products', { ownerId: null, storeSlug: 'bontempo' })).toBe(true);
    expect(can(wr, 'read', 'leads')).toBe(false);
  });
});

describe('notificações pessoais', () => {
  it('cada pessoa cria as próprias e só ela as vê', async () => {
    for (const a of [cliente, arquiteto, lojista, parceiro, colaborador]) {
      const n = await createRecord(a, 'notifications', { title: 'Projeto criado', read: false });
      expect(n._meta.ownerId).toBe(a.id);
      expect(await status(getRecord(outroCliente, 'notifications', n.id))).toBe(404);
      expect(await status(updateRecord(outroCliente, 'notifications', n.id, { read: true }))).toBe(404);
      expect(await status(deleteRecord(outroCliente, 'notifications', n.id))).toBe(404);
    }
    expect((await listRecords(outroCliente, 'notifications', { limit: 100 })).total).toBe(0);
  });
  it('visitante não cria notificação', () => {
    expect(can(null, 'create', 'notifications')).toBe(false);
  });
});

describe('auditoria', () => {
  it('toda escrita deixa rastro com quem e por qual meio', async () => {
    const r = await createRecord(cliente, 'projects', { name: 'Para auditar' });
    const log = await db.auditLog.findFirst({ where: { action: 'create', recordKey: r.id }, orderBy: { at: 'desc' } });
    expect(log?.actorId).toBe(cliente.id);
    expect(log?.actorRole).toBe('CLIENTE');
    expect(log?.via).toBe('api');
  });
});
