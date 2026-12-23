import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { resetRateLimits } from '@/lib/ratelimit';
import { approvalOf } from '@/lib/approval';
import { can } from '@/lib/policy';
import { chooseAccountType, completeOnboarding, onboardingState } from '@/lib/onboarding';
import { createRecord, deleteRecord, getRecord, listRecords, updateRecord } from '@/lib/records';
import { adminUpdateUser } from '@/lib/domain';
import { GET as meRoute } from '@/app/api/v1/me/route';
import { actorByEmail, extraUser, req } from './helpers';
import type { Actor } from '@/lib/actor';

/*
 * Parceiro e colaborador: autocadastro com aprovação da equipe G+ (server/src/lib/approval.ts).
 * Prova no servidor: ninguém vira administração pelo cadastro; antes de aprovado só vê o próprio cadastro;
 * depois de aprovado usa o painel; cada um só edita os próprios dados; só a administração muda a situação.
 */

const EMAILS = ['parceiro-novo@gplus.local', 'parceiro-outro@gplus.local', 'colab-novo@gplus.local', 'colab-outro@gplus.local', 'cliente-parceria@gplus.local', 'cliente-colab@gplus.local', 'cliente-admin@gplus.local'];
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const LONG = 'Texto de apresentação com mais de quarenta caracteres para passar na validação.';

let admin: Actor;
beforeAll(async () => { await seedDemo(); admin = await actorByEmail('admin@gplus.local'); });
beforeEach(() => resetRateLimits());
afterAll(async () => {
  const mine = await db.user.findMany({ where: { email: { in: EMAILS } }, select: { id: true } });
  const ids = mine.map((u) => u.id);
  await db.record.deleteMany({ where: { OR: [{ ownerId: { in: ids } }, { collection: 'benefits', key: { startsWith: 'BEN-padaria' } }] } });
  await db.auditLog.deleteMany({ where: { actorId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
});

const status = async (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

const partnerBody = (over: Record<string, unknown> = {}) => ({
  name: 'Padaria Vitrine Teste', category: 'Gastronomia', description: LONG, rep: 'Ana Souza', phone: '(91) 99999-1234', contactEmail: '', instagram: '@padariateste',
  address: 'Av. Nazaré, 100', city: 'Belém', uf: 'PA', logo: PIXEL, img: PIXEL,
  offerName: 'Pão de queijo cortesia', offerRule: 'Um pão de queijo por visita, mediante o código ativo.', offerMonths: '6', ...over,
});
const employeeBody = (over: Record<string, unknown> = {}) => ({
  name: 'Beatriz Teste', company: 'Empresa Participante (teste)', jobTitle: 'Atendimento', corporateEmail: 'beatriz@empresa.test', phone: '91988887777', employeeId: 'T-1', ...over,
});

describe('escolha do tipo e cadastro obrigatório', () => {
  it('cliente novo vira parceiro ou colaborador e o cadastro fica pendente', async () => {
    const p = await extraUser('cliente-parceria@gplus.local', 'CLIENTE');
    expect(await chooseAccountType(p, { type: 'PARCEIRO' })).toMatchObject({ role: 'PARCEIRO', onboarding: { required: true, type: 'PARCEIRO' } });
    const c = await extraUser('cliente-colab@gplus.local', 'CLIENTE');
    expect(await chooseAccountType(c, { type: 'COLABORADOR' })).toMatchObject({ role: 'COLABORADOR', onboarding: { required: true, type: 'COLABORADOR' } });
  });

  it('o cadastro nunca vira administração: nem pela escolha do tipo nem com campo extra', async () => {
    const actor = await extraUser('cliente-admin@gplus.local', 'CLIENTE');
    await expect(chooseAccountType(actor, { type: 'ADMIN' })).rejects.toMatchObject({ status: 400 });
    await expect(chooseAccountType(actor, { type: 'PARCEIRO', role: 'ADMIN' })).rejects.toMatchObject({ status: 400 });
    expect((await db.user.findUniqueOrThrow({ where: { email: actor.email } })).role).toBe('CLIENTE');
    /* quem já é parceiro não troca de tipo sozinho */
    const parceiro = await actorByEmail('parceiro@gplus.local');
    await expect(chooseAccountType(parceiro, { type: 'COLABORADOR' })).rejects.toMatchObject({ status: 403 });
  });

  it('estado: demonstrações já concluíram; sem perfil precisam do passo a passo', async () => {
    expect(onboardingState(await actorByEmail('parceiro@gplus.local'))).toEqual({ required: false, type: 'PARCEIRO' });
    expect(onboardingState(await actorByEmail('colaborador@gplus.local'))).toEqual({ required: false, type: 'COLABORADOR' });
    expect(onboardingState(await extraUser('parceiro-novo@gplus.local', 'PARCEIRO'))).toEqual({ required: true, type: 'PARCEIRO' });
    expect(onboardingState(await extraUser('colab-novo@gplus.local', 'COLABORADOR'))).toEqual({ required: true, type: 'COLABORADOR' });
  });
});

describe('contas de demonstração', () => {
  it('parceiro e colaborador de demonstração têm perfil ligado, aprovado e completo', async () => {
    const parceiro = await actorByEmail('parceiro@gplus.local');
    const colab = await actorByEmail('colaborador@gplus.local');
    expect(parceiro.approval).toEqual({ status: 'Ativo', approved: true });
    expect(colab.approval).toEqual({ status: 'Aprovado', approved: true });
    const own = await getRecord(parceiro, 'partners', parceiro.partnerSlug as string);
    expect(own).toMatchObject({ name: 'Café Exemplo', status: 'Ativo' });
    expect(String(own.description).length).toBeGreaterThan(40);
    expect(own.logo).toBeTruthy();
    const employee = await getRecord(colab, 'employees', colab.employeeSlug as string);
    expect(employee).toMatchObject({ status: 'Aprovado' });
    expect(employee.company).toBeTruthy();
  });
});

describe('parceiro', () => {
  it('conclui o cadastro: cria o estabelecimento "Em análise", dele, e liga a conta', async () => {
    const actor = await extraUser('parceiro-novo@gplus.local', 'PARCEIRO');
    const done = await completeOnboarding(actor, partnerBody());
    expect(done).toMatchObject({ type: 'PARCEIRO', slug: 'padaria-vitrine-teste', status: 'Em análise', onboarding: { required: false } });
    const user = await db.user.findUniqueOrThrow({ where: { email: actor.email } });
    expect(user.partnerSlug).toBe('padaria-vitrine-teste');
    expect(user.role).toBe('PARCEIRO');
    const record = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'partners', key: 'padaria-vitrine-teste' } } });
    expect(record.ownerId).toBe(user.id);
    expect(record.data).toMatchObject({ name: 'Padaria Vitrine Teste', status: 'Em análise', origin: 'autocadastro', place: 'Belém · PA', offerName: 'Pão de queijo cortesia' });
    await expect(completeOnboarding({ ...actor, partnerSlug: user.partnerSlug }, partnerBody())).rejects.toMatchObject({ status: 409 });
    /* ninguém consegue enviar a própria situação já "Ativo" no cadastro */
    const other = await extraUser('parceiro-outro@gplus.local', 'PARCEIRO');
    await expect(completeOnboarding(other, partnerBody({ name: 'Outro Lugar', status: 'Ativo' }))).rejects.toMatchObject({ status: 400 });
  });

  it('recusa dados incompletos, categoria inventada e imagem perigosa, sem criar nada', async () => {
    const actor = await extraUser('parceiro-outro@gplus.local', 'PARCEIRO');
    const before = await db.record.count({ where: { collection: 'partners' } });
    for (const bad of [{ name: '' }, { category: 'Qualquer coisa' }, { description: 'curto' }, { phone: '1' }, { offerName: 'a' }, { offerRule: 'curta' }, { offerMonths: '99' }, { logo: 'javascript:alert(1)' }, { img: 'data:text/html;base64,PHNjcmlwdD4=' }]) {
      await expect(completeOnboarding(actor, partnerBody(bad))).rejects.toMatchObject({ status: 400 });
    }
    expect(await db.record.count({ where: { collection: 'partners' } })).toBe(before);
    expect((await db.user.findUniqueOrThrow({ where: { email: actor.email } })).partnerSlug).toBeNull();
  });

  it('em análise: só enxerga e corrige o próprio cadastro, e não publica vantagens', async () => {
    const pending = await actorByEmail('parceiro-novo@gplus.local');
    expect(pending.approval).toEqual({ status: 'Em análise', approved: false });
    expect(can(pending, 'create', 'benefits')).toBe(false);
    expect(await status(createRecord(pending, 'benefits', { name: 'Cortesia', partner: 'Padaria' }))).toBe(403);
    expect(await status(listRecords(pending, 'employeeBenefits'))).toBe(403);
    expect(await status(listRecords(pending, 'redemptions'))).toBe(403);
    expect(await status(listRecords(pending, 'users'))).toBe(403);
    /* o próprio cadastro: lê e corrige só a apresentação */
    const own = await getRecord(pending, 'partners', pending.partnerSlug as string);
    expect(own.status).toBe('Em análise');
    const saved = await updateRecord(pending, 'partners', pending.partnerSlug as string, { description: `${LONG} Atualizado.`, instagram: '@novopadaria' });
    expect(saved).toMatchObject({ instagram: '@novopadaria', name: 'Padaria Vitrine Teste', status: 'Em análise' });
  });

  it('o dono não muda a própria situação, os números nem a origem; não cria nem apaga cadastro', async () => {
    const pending = await actorByEmail('parceiro-novo@gplus.local');
    for (const field of [{ status: 'Ativo' }, { benefits: 99 }, { redemptions: 99 }, { origin: 'convite' }, { offerMonths: '99' }, { logo: 'javascript:alert(1)' }]) {
      expect(await status(updateRecord(pending, 'partners', pending.partnerSlug as string, field))).toBe(400);
    }
    expect((await getRecord(pending, 'partners', pending.partnerSlug as string)).status).toBe('Em análise');
    expect(await status(createRecord(pending, 'partners', { name: 'Clone', status: 'Ativo' }))).toBe(403);
    expect(await status(deleteRecord(pending, 'partners', pending.partnerSlug as string))).toBe(403);
  });

  it('um parceiro não vê nem edita o cadastro de outro; os outros papéis não leem cadastros de parceiros', async () => {
    const pending = await actorByEmail('parceiro-novo@gplus.local');
    const demo = await actorByEmail('parceiro@gplus.local');
    expect(await status(getRecord(pending, 'partners', demo.partnerSlug as string))).toBe(404);
    expect(await status(updateRecord(pending, 'partners', demo.partnerSlug as string, { name: 'Invadido' }))).toBe(404);
    expect(await status(updateRecord(demo, 'partners', pending.partnerSlug as string, { name: 'Invadido' }))).toBe(404);
    expect((await listRecords(pending, 'partners')).items.map((i) => i.id)).toEqual([pending.partnerSlug]);
    for (const who of ['cliente', 'arquiteto', 'lojista', 'colaborador']) expect(await status(listRecords(await actorByEmail(`${who}@gplus.local`), 'partners'))).toBe(403);
  });

  it('só a administração aprova; a aprovação publica a primeira vantagem e avisa o parceiro', async () => {
    const pending = await actorByEmail('parceiro-novo@gplus.local');
    const slug = pending.partnerSlug as string;
    expect(await status(updateRecord(admin, 'partners', slug, { status: 'Qualquer' }))).toBe(400);
    expect((await listRecords(null, 'benefits', { limit: 100 })).items.some((i) => i.id === `BEN-${slug}`)).toBe(false);
    await updateRecord(admin, 'partners', slug, { status: 'Ativo' });
    const approved = await actorByEmail('parceiro-novo@gplus.local');
    expect(approved.approval).toEqual({ status: 'Ativo', approved: true });
    /* a primeira vantagem é pública (qualquer visitante vê) e é do parceiro */
    const benefit = await getRecord(null, 'benefits', `BEN-${slug}`);
    expect(benefit).toMatchObject({ name: 'Pão de queijo cortesia', partner: 'Padaria Vitrine Teste', category: 'Gastronomia', stars: 1 });
    expect(benefit._meta.ownerId).toBe(approved.id);
    expect(await getRecord(approved, 'partners', slug)).toMatchObject({ status: 'Ativo', benefits: 1 });
    expect((await listRecords(approved, 'notifications')).items.some((n) => n.title === 'Cadastro aprovado')).toBe(true);
    /* depois de aprovado: cadastra e gerencia as próprias vantagens, mas não as de outro parceiro */
    const mine = await createRecord(approved, 'benefits', { name: 'Segunda cortesia', partner: 'Padaria Vitrine Teste', category: 'Gastronomia', stars: 1, rule: 'Regra de teste.', validity: '31/12/2027', limit: 1 });
    expect(mine._meta.ownerId).toBe(approved.id);
    await updateRecord(approved, 'benefits', mine.id, { rule: 'Regra nova.' });
    const demo = await actorByEmail('parceiro@gplus.local');
    expect(await status(updateRecord(demo, 'benefits', mine.id, { rule: 'Invadida' }))).toBe(403);
    expect(await status(updateRecord(approved, 'benefits', 'BEN-01', { rule: 'Invadida' }))).toBe(403);
    /* aprovar de novo não duplica a vantagem */
    await updateRecord(admin, 'partners', slug, { status: 'Suspenso' });
    await updateRecord(admin, 'partners', slug, { status: 'Ativo' });
    expect(await db.record.count({ where: { collection: 'benefits', key: `BEN-${slug}` } })).toBe(1);
  });

  it('suspenso volta a só enxergar o próprio cadastro, na hora', async () => {
    const slug = (await actorByEmail('parceiro-novo@gplus.local')).partnerSlug as string;
    await updateRecord(admin, 'partners', slug, { status: 'Suspenso' });
    const suspended = await actorByEmail('parceiro-novo@gplus.local');
    expect(suspended.approval).toEqual({ status: 'Suspenso', approved: false });
    expect(await status(createRecord(suspended, 'benefits', { name: 'x', partner: 'y' }))).toBe(403);
    expect(await status(getRecord(suspended, 'partners', slug))).toBe(200);
    await updateRecord(admin, 'partners', slug, { status: 'Ativo' });
    expect((await actorByEmail('parceiro-novo@gplus.local')).approval?.approved).toBe(true);
  });
});

describe('colaborador', () => {
  it('conclui o pedido de acesso: cria o cadastro "Em análise", dele, e liga a conta', async () => {
    const actor = await extraUser('colab-novo@gplus.local', 'COLABORADOR');
    const done = await completeOnboarding(actor, employeeBody());
    expect(done).toMatchObject({ type: 'COLABORADOR', slug: 'beatriz-teste', status: 'Em análise', onboarding: { required: false } });
    const user = await db.user.findUniqueOrThrow({ where: { email: actor.email } });
    expect(user.employeeSlug).toBe('beatriz-teste');
    const record = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'employees', key: 'beatriz-teste' } } });
    expect(record.ownerId).toBe(user.id);
    expect(record.data).toMatchObject({ company: 'Empresa Participante (teste)', status: 'Em análise', origin: 'autocadastro' });
    await expect(completeOnboarding({ ...actor, employeeSlug: 'beatriz-teste' }, employeeBody())).rejects.toMatchObject({ status: 409 });
  });

  it('recusa dados incompletos e campo de situação, sem criar nada', async () => {
    const actor = await extraUser('colab-outro@gplus.local', 'COLABORADOR');
    const before = await db.record.count({ where: { collection: 'employees' } });
    for (const bad of [{ name: '' }, { company: '' }, { jobTitle: '' }, { corporateEmail: 'sem-arroba' }, { corporateEmail: '' }, { phone: '1' }, { status: 'Aprovado' }]) {
      await expect(completeOnboarding(actor, employeeBody(bad))).rejects.toMatchObject({ status: 400 });
    }
    expect(await db.record.count({ where: { collection: 'employees' } })).toBe(before);
  });

  it('em análise: não vê os benefícios nem gera voucher; só o próprio cadastro', async () => {
    const pending = await actorByEmail('colab-novo@gplus.local');
    expect(pending.approval).toEqual({ status: 'Em análise', approved: false });
    expect(await status(listRecords(pending, 'employeeBenefits'))).toBe(403);
    expect(await status(createRecord(pending, 'redemptions', { code: 'GP-1' }))).toBe(403);
    expect(can(pending, 'read', 'employeeBenefits')).toBe(false);
    expect(await getRecord(pending, 'employees', pending.employeeSlug as string)).toMatchObject({ status: 'Em análise' });
    expect(await updateRecord(pending, 'employees', pending.employeeSlug as string, { jobTitle: 'Financeiro' })).toMatchObject({ jobTitle: 'Financeiro', company: 'Empresa Participante (teste)' });
  });

  it('o dono não muda a própria situação; um colaborador não vê o cadastro de outro', async () => {
    const pending = await actorByEmail('colab-novo@gplus.local');
    for (const field of [{ status: 'Aprovado' }, { origin: 'convite' }, { requestedAt: 'x' }, { corporateEmail: 'invalido' }]) {
      expect(await status(updateRecord(pending, 'employees', pending.employeeSlug as string, field))).toBe(400);
    }
    expect(await status(createRecord(pending, 'employees', { name: 'Clone', status: 'Aprovado' }))).toBe(403);
    const demo = await actorByEmail('colaborador@gplus.local');
    expect(await status(getRecord(pending, 'employees', demo.employeeSlug as string))).toBe(404);
    expect(await status(updateRecord(pending, 'employees', demo.employeeSlug as string, { company: 'Invadida' }))).toBe(404);
    expect((await listRecords(pending, 'employees')).items.map((i) => i.id)).toEqual([pending.employeeSlug]);
    for (const who of ['cliente', 'arquiteto', 'lojista', 'parceiro']) expect(await status(listRecords(await actorByEmail(`${who}@gplus.local`), 'employees'))).toBe(403);
  });

  it('a aprovação libera os benefícios; recusar tira de novo; tudo vale na hora', async () => {
    const pending = await actorByEmail('colab-novo@gplus.local');
    const slug = pending.employeeSlug as string;
    expect(await status(updateRecord(admin, 'employees', slug, { status: 'Ativo' }))).toBe(400); // "Ativo" é de parceiro; colaborador usa "Aprovado"
    await updateRecord(admin, 'employees', slug, { status: 'Aprovado' });
    const approved = await actorByEmail('colab-novo@gplus.local');
    expect(approved.approval).toEqual({ status: 'Aprovado', approved: true });
    expect((await listRecords(approved, 'employeeBenefits', { limit: 100 })).total).toBe(18);
    expect(await status(createRecord(approved, 'employeeBenefits', { name: 'x' }))).toBe(403);
    expect(await status(listRecords(approved, 'projects'))).toBe(403);
    expect((await listRecords(approved, 'notifications')).items.some((n) => n.title === 'Cadastro aprovado')).toBe(true);
    await updateRecord(admin, 'employees', slug, { status: 'Recusado' });
    const refused = await actorByEmail('colab-novo@gplus.local');
    expect(await status(listRecords(refused, 'employeeBenefits'))).toBe(403);
    expect((await listRecords(refused, 'notifications')).items.some((n) => n.title === 'Cadastro não aprovado')).toBe(true);
  });
});

describe('administração e /me', () => {
  it('situação do cadastro: só parceiro e colaborador com perfil têm; /me exige login', async () => {
    expect(await approvalOf({ role: 'CLIENTE' })).toBeNull();
    expect(await approvalOf({ role: 'PARCEIRO', partnerSlug: null })).toBeNull();
    expect(await approvalOf({ role: 'PARCEIRO', partnerSlug: 'nao-existe' })).toEqual({ status: 'Sem cadastro', approved: false });
    expect((await meRoute(req('/api/v1/me'))).status).toBe(401);
  });

  it('a administração vê todos os cadastros; só ela troca o vínculo da conta, e só com cadastro que existe', async () => {
    expect((await listRecords(admin, 'partners', { limit: 100 })).total).toBeGreaterThanOrEqual(18);
    expect((await listRecords(admin, 'employees', { limit: 100 })).total).toBeGreaterThanOrEqual(2);
    const user = await db.user.findUniqueOrThrow({ where: { email: 'colab-outro@gplus.local' } });
    expect(await status(adminUpdateUser(admin, user.id, { employeeSlug: 'nao-existe' }))).toBe(400);
    expect(await status(adminUpdateUser(admin, user.id, { partnerSlug: 'nao-existe' }))).toBe(400);
    const notAdmin = await actorByEmail('parceiro@gplus.local');
    expect(await status(adminUpdateUser(notAdmin, user.id, { employeeSlug: 'beatriz-teste' }))).toBe(403);
  });
});
