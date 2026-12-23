import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { resetRateLimits } from '@/lib/ratelimit';
import { chooseAccountType, completeOnboarding, onboardingState, slugify } from '@/lib/onboarding';
import { POST as chooseRoute } from '@/app/api/v1/me/account-type/route';
import { POST as completeRoute } from '@/app/api/v1/onboarding/route';
import { actorByEmail, extraUser, req } from './helpers';
import type { Actor } from '@/lib/actor';

const EMAILS = ['arquiteta-nova@gplus.local', 'cliente-com-loja@gplus.local', 'dados-ruins@gplus.local', 'dupla-a@gplus.local', 'dupla-b@gplus.local', 'lojista-novo@gplus.local', 'novo-lojista@gplus.local', 'sem-loja@gplus.local', 'tentando-admin@gplus.local'];

beforeAll(async () => { await seedDemo(); });
beforeEach(() => resetRateLimits());
/* O banco de teste é compartilhado entre os arquivos: apaga o que este arquivo criou (lojas, perfis e contas). */
afterAll(async () => {
  const mine = await db.user.findMany({ where: { email: { in: EMAILS } }, select: { id: true } });
  await db.record.deleteMany({ where: { ownerId: { in: mine.map((u) => u.id) } } });
  await db.auditLog.deleteMany({ where: { actorId: { in: mine.map((u) => u.id) } } });
  await db.user.deleteMany({ where: { id: { in: mine.map((u) => u.id) } } });
  await db.$disconnect();
});

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const LONG = 'Texto de apresentação com mais de quarenta caracteres para passar na validação.';

const storeBody = (over: Record<string, unknown> = {}) => ({
  name: 'Casa Aurora Móveis', segment: 'Móveis e planejados', description: LONG, rep: 'Ana Souza', phone: '(91) 99999-1234',
  contactEmail: 'contato@aurora.com.br', instagram: '@casaaurora', address: 'Av. Nazaré, 100', city: 'Belém', uf: 'PA', logo: PIXEL, img: PIXEL, ...over,
});
const proBody = (over: Record<string, unknown> = {}) => ({
  name: 'Clara Nogueira', role: 'Arquiteto(a) e urbanista', registryType: 'CAU', registryNumber: 'A123456-7', specialty: 'Interiores',
  description: LONG, phone: '91988887777', contactEmail: '', instagram: '@claranog', city: 'Belém', uf: 'PA', img: PIXEL, cover: PIXEL, ...over,
});

async function newClient(email: string): Promise<Actor> {
  return extraUser(email, 'CLIENTE');
}

describe('escolha do tipo de conta', () => {
  it('cliente novo pode virar arquiteto ou lojista e o cadastro fica pendente', async () => {
    const actor = await newClient('novo-lojista@gplus.local');
    const result = await chooseAccountType(actor, { type: 'LOJISTA' });
    expect(result).toMatchObject({ role: 'LOJISTA', onboarding: { required: true, type: 'LOJISTA' } });
    expect((await db.user.findUniqueOrThrow({ where: { email: actor.email } })).role).toBe('LOJISTA');
  });

  it('nunca aceita administração nem cliente por esta rota (parceiro e colaborador só em maiúsculas exatas)', async () => {
    const actor = await newClient('tentando-admin@gplus.local');
    for (const type of ['ADMIN', 'CLIENTE', 'admin', 'parceiro', 'colaborador', '']) {
      await expect(chooseAccountType(actor, { type })).rejects.toMatchObject({ status: 400 });
    }
    await expect(chooseAccountType(actor, { type: 'LOJISTA', role: 'ADMIN' })).rejects.toMatchObject({ status: 400 });
    expect((await db.user.findUniqueOrThrow({ where: { email: actor.email } })).role).toBe('CLIENTE');
  });

  it('quem já tem papel, loja ou perfil não troca sozinho', async () => {
    const marina = await actorByEmail('arquiteto@gplus.local');
    await expect(chooseAccountType(marina, { type: 'LOJISTA' })).rejects.toMatchObject({ status: 403 });
    const admin = await actorByEmail('admin@gplus.local');
    await expect(chooseAccountType(admin, { type: 'LOJISTA' })).rejects.toMatchObject({ status: 403 });
    const comLoja = await extraUser('cliente-com-loja@gplus.local', 'CLIENTE', 'bontempo');
    await expect(chooseAccountType(comLoja, { type: 'LOJISTA' })).rejects.toMatchObject({ status: 403 });
  });

  it('as rotas exigem login', async () => {
    expect((await chooseRoute(req('/api/v1/me/account-type', { method: 'POST', body: JSON.stringify({ type: 'LOJISTA' }) }))).status).toBe(401);
    expect((await completeRoute(req('/api/v1/onboarding', { method: 'POST', body: JSON.stringify(storeBody()) }))).status).toBe(401);
  });
});

describe('cadastro obrigatório', () => {
  it('estado: demonstrações com loja/perfil não precisam; sem vínculo precisam', async () => {
    expect(onboardingState(await actorByEmail('lojista@gplus.local'))).toEqual({ required: false, type: 'LOJISTA' });
    expect(onboardingState(await actorByEmail('arquiteto@gplus.local'))).toEqual({ required: false, type: 'ARQUITETO' });
    expect(onboardingState(await actorByEmail('cliente@gplus.local'))).toEqual({ required: false, type: null });
    expect(onboardingState(await actorByEmail('admin@gplus.local'))).toEqual({ required: false, type: null });
    expect(onboardingState(await extraUser('sem-loja@gplus.local', 'LOJISTA'))).toEqual({ required: true, type: 'LOJISTA' });
  });

  it('lojista conclui: cria a loja dele, liga a conta e a loja nasce verificada', async () => {
    const actor = await extraUser('lojista-novo@gplus.local', 'LOJISTA');
    const done = await completeOnboarding(actor, storeBody());
    expect(done).toMatchObject({ type: 'LOJISTA', slug: 'casa-aurora-moveis', onboarding: { required: false } });
    const user = await db.user.findUniqueOrThrow({ where: { email: actor.email } });
    expect(user.storeSlug).toBe('casa-aurora-moveis');
    const record = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'stores', key: 'casa-aurora-moveis' } } });
    expect(record).toMatchObject({ ownerId: user.id, storeSlug: 'casa-aurora-moveis' });
    expect(record.data).toMatchObject({ name: 'Casa Aurora Móveis', segment: 'Móveis e planejados', city: 'Belém · PA', phone: '(91) 99999-1234' });
    /* segunda vez: já concluído */
    await expect(completeOnboarding({ ...actor, storeSlug: 'casa-aurora-moveis' }, storeBody())).rejects.toMatchObject({ status: 409 });
  });

  it('arquiteto conclui: cria o perfil dele e liga a conta', async () => {
    const actor = await extraUser('arquiteta-nova@gplus.local', 'ARQUITETO');
    const done = await completeOnboarding(actor, proBody());
    expect(done).toMatchObject({ type: 'ARQUITETO', slug: 'clara-nogueira' });
    const user = await db.user.findUniqueOrThrow({ where: { email: actor.email } });
    expect(user.professionalSlug).toBe('clara-nogueira');
    const record = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'professionals', key: 'clara-nogueira' } } });
    expect(record.ownerId).toBe(user.id);
    expect(record.data).toMatchObject({ role: 'Arquiteto(a) e urbanista', cau: 'CAU A123456-7', place: 'Belém · PA' });
  });

  it('nome repetido ganha outro endereço (-2) sem sobrescrever o de ninguém', async () => {
    const a = await extraUser('dupla-a@gplus.local', 'LOJISTA');
    const b = await extraUser('dupla-b@gplus.local', 'LOJISTA');
    const first = await completeOnboarding(a, storeBody({ name: 'Loja Repetida' }));
    const second = await completeOnboarding(b, storeBody({ name: 'Loja Repetida' }));
    expect(first.slug).toBe('loja-repetida');
    expect(second.slug).toBe('loja-repetida-2');
  });

  it('recusa dados incompletos, imagem perigosa e campo desconhecido, sem criar nada', async () => {
    const actor = await extraUser('dados-ruins@gplus.local', 'LOJISTA');
    const before = await db.record.count({ where: { collection: 'stores' } });
    await expect(completeOnboarding(actor, storeBody({ name: '' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ description: 'curto' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ segment: 'Qualquer coisa' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ phone: '123' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ logo: 'javascript:alert(1)' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ img: 'data:text/html;base64,PHNjcmlwdD4=' }))).rejects.toMatchObject({ status: 400 });
    await expect(completeOnboarding(actor, storeBody({ role: 'ADMIN' }))).rejects.toMatchObject({ status: 400 });
    expect(await db.record.count({ where: { collection: 'stores' } })).toBe(before);
    expect((await db.user.findUniqueOrThrow({ where: { email: actor.email } })).storeSlug).toBeNull();
  });

  it('cliente e admin não têm cadastro de perfil; parceiro e colaborador de demonstração já concluíram', async () => {
    for (const email of ['cliente@gplus.local', 'admin@gplus.local']) {
      await expect(completeOnboarding(await actorByEmail(email), storeBody())).rejects.toMatchObject({ status: 403 });
    }
    for (const email of ['parceiro@gplus.local', 'colaborador@gplus.local']) {
      await expect(completeOnboarding(await actorByEmail(email), storeBody())).rejects.toMatchObject({ status: 409 });
    }
  });
});

describe('slugify', () => {
  it('tira acento e símbolos', () => {
    expect(slugify('Casa Aurora Móveis & Cia.')).toBe('casa-aurora-moveis-cia');
    expect(slugify('!!!')).toBe('perfil');
  });
});
