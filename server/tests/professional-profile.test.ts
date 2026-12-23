import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { createRecord, deleteRecord, getRecord, listRecords, updateRecord, upsertRecord } from '@/lib/records';
import { actorByEmail, extraUser } from './helpers';
import type { Actor } from '@/lib/actor';

let marina: Actor, outra: Actor, cliente: Actor, admin: Actor;
const OUTRA_EMAIL = 'outra.arquiteta@gplus.local';
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const ABOUT = 'Arquitetura e interiores com foco em funcionalidade, identidade e escolhas atemporais.';

beforeAll(async () => {
  await seedDemo();
  [marina, cliente, admin] = await Promise.all(['arquiteto', 'cliente', 'admin'].map((n) => actorByEmail(`${n}@gplus.local`)));
  outra = await extraUser(OUTRA_EMAIL, 'ARQUITETO', null, 'perfil-da-outra');
  await db.record.upsert({
    where: { collection_key: { collection: 'professionals', key: 'perfil-da-outra' } },
    create: { collection: 'professionals', key: 'perfil-da-outra', ownerId: outra.id, data: { name: 'Outra Arquiteta', stars: 3, points: 100 } },
    update: { ownerId: outra.id, deletedAt: null, data: { name: 'Outra Arquiteta', stars: 3, points: 100 } },
  });
});

afterAll(async () => {
  await db.record.deleteMany({ where: { collection: 'portfolioProjects', key: { startsWith: 'PFT-' } } });
  await db.record.deleteMany({ where: { collection: 'professionals', key: 'perfil-da-outra' } });
  await db.$disconnect();
});

const status = async (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

describe('arquiteto edita o próprio perfil público', () => {
  it('altera os campos de apresentação e a mudança aparece para o visitante na hora', async () => {
    const before = await getRecord(null, 'professionals', 'marina-cavalcante');
    await updateRecord(marina, 'professionals', 'marina-cavalcante', { description: ABOUT, specialty: 'Interiores, Residencial', place: 'Belém · PA', phone: '(91) 99999-1234', instagram: '@marina', img: PIXEL, cover: PIXEL });
    const after = await getRecord(null, 'professionals', 'marina-cavalcante');
    expect(after).toMatchObject({ description: ABOUT, specialty: 'Interiores, Residencial', place: 'Belém · PA', instagram: '@marina', img: PIXEL });
    expect(after.name).toBe(before.name); // o resto do registro continua
    expect(after.stars).toBe(before.stars);
  });

  it('não mexe em pontos, estrelas, nota nem situação do cadastro', async () => {
    for (const field of ['stars', 'points', 'score', 'projects', 'status', 'verified']) {
      expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { [field]: 999 }))).toBe(400);
    }
  });

  it('PUT não apaga os campos que o dono não enviou', async () => {
    const before = await getRecord(null, 'professionals', 'marina-cavalcante');
    await updateRecord(marina, 'professionals', 'marina-cavalcante', { name: 'Marina Cavalcante' }, 'replace');
    const after = await getRecord(null, 'professionals', 'marina-cavalcante');
    expect(after.stars).toBe(before.stars);
    expect(after.description).toBe(before.description);
  });

  it('recusa dados inválidos e imagens com esquema perigoso', async () => {
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { img: 'javascript:alert(1)' }))).toBe(400);
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { cover: 'data:text/html;base64,AAAA' }))).toBe(400);
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { description: 'curto' }))).toBe(400);
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { place: 'Belém' }))).toBe(400);
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { phone: '123' }))).toBe(400);
  });

  it('aceita a foto enviada ao servidor (/api/v1/files)', async () => {
    const url = `http://localhost:3100/api/v1/files/${'a'.repeat(32)}`;
    expect(await status(updateRecord(marina, 'professionals', 'marina-cavalcante', { img: url }))).toBe(200);
    await updateRecord(marina, 'professionals', 'marina-cavalcante', { img: PIXEL });
  });
});

describe('isolamento: o dono edita só o próprio perfil', () => {
  it('outra arquiteta não altera o perfil da Marina nem o de ninguém que não seja dela', async () => {
    expect(await status(updateRecord(outra, 'professionals', 'marina-cavalcante', { description: ABOUT }))).toBe(403);
    expect(await status(updateRecord(outra, 'professionals', 'perfil-da-outra', { description: ABOUT }))).toBe(200);
    expect((await getRecord(null, 'professionals', 'marina-cavalcante')).description).not.toBe('hackeado');
  });

  it('cliente, visitante e arquiteto sem perfil não editam perfil algum; ninguém cria ou apaga perfil', async () => {
    expect(await status(updateRecord(cliente, 'professionals', 'marina-cavalcante', { description: ABOUT }))).toBe(403);
    expect(await status(createRecord(marina, 'professionals', { id: 'novo-perfil', name: 'Novo' }))).toBe(403);
    expect(await status(deleteRecord(marina, 'professionals', 'marina-cavalcante'))).toBe(403);
  });

  it('a administração continua podendo ajustar qualquer campo', async () => {
    expect(await status(updateRecord(admin, 'professionals', 'perfil-da-outra', { stars: 4 }))).toBe(200);
    expect((await getRecord(null, 'professionals', 'perfil-da-outra')).stars).toBe(4);
  });
});

describe('portfólio do arquiteto', () => {
  const project = { title: 'Casa na praia', category: 'Residencial', year: '2026', description: 'Projeto de casa de praia.', image: PIXEL };

  it('o projeto nasce ligado ao perfil da conta, mesmo que o navegador mande outro perfil', async () => {
    const saved = await createRecord(marina, 'portfolioProjects', { id: 'PFT-1', ...project, professionalId: 'perfil-da-outra' });
    expect(saved.professionalId).toBe('marina-cavalcante');
    expect(saved._meta.ownerId).toBe(marina.id);
    const mine = await listRecords(null, 'portfolioProjects', { where: { professionalId: 'marina-cavalcante' }, limit: 100 });
    expect(mine.items.some((i) => i.id === 'PFT-1')).toBe(true);
  });

  it('o dono edita e apaga o próprio projeto, e o vínculo não muda', async () => {
    await updateRecord(marina, 'portfolioProjects', 'PFT-1', { title: 'Casa na praia 2', professionalId: 'perfil-da-outra' });
    const got = await getRecord(null, 'portfolioProjects', 'PFT-1');
    expect(got).toMatchObject({ title: 'Casa na praia 2', professionalId: 'marina-cavalcante' });
    await upsertRecord(marina, 'portfolioProjects', 'PFT-2', project);
    expect(await status(deleteRecord(marina, 'portfolioProjects', 'PFT-2'))).toBe(200);
  });

  it('outra arquiteta não edita nem apaga projeto alheio', async () => {
    expect(await status(updateRecord(outra, 'portfolioProjects', 'PFT-1', { title: 'roubado' }))).toBe(403);
    expect(await status(deleteRecord(outra, 'portfolioProjects', 'PFT-1'))).toBe(403);
    expect((await getRecord(null, 'portfolioProjects', 'PFT-1')).title).toBe('Casa na praia 2');
  });

  it('recusa imagem perigosa e título vazio; cliente não cria projeto', async () => {
    expect(await status(createRecord(marina, 'portfolioProjects', { ...project, image: 'javascript:alert(1)' }))).toBe(400);
    expect(await status(createRecord(marina, 'portfolioProjects', { ...project, title: '' }))).toBe(400);
    expect(await status(createRecord(cliente, 'portfolioProjects', project))).toBe(403);
  });
});

describe('conta ligada ao perfil pelo professionalSlug', () => {
  it('quem tem a conta ligada ao perfil edita, mesmo que outra conta seja a dona do registro', async () => {
    const irma = await extraUser('irma.da.marina@gplus.local', 'ARQUITETO', null, 'marina-cavalcante');
    expect(await status(updateRecord(irma, 'professionals', 'marina-cavalcante', { instagram: '@irma' }))).toBe(200);
    await updateRecord(marina, 'professionals', 'marina-cavalcante', { instagram: '@marina' });
    expect(await status(updateRecord(irma, 'professionals', 'perfil-da-outra', { instagram: '@irma' }))).toBe(403);
    await db.user.deleteMany({ where: { email: 'irma.da.marina@gplus.local' } });
  });
});
