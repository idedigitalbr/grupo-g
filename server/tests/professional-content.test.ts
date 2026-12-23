import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { directoryAccounts, seedDemo, seedDirectoryAccounts } from '@/lib/seed';
import { loadProfessionalContent, seedProfessionalContent } from '@/lib/professionalContent';
import { getRecord, listRecords, updateRecord, deleteRecord } from '@/lib/records';
import { professionalPortfolio } from '@/lib/domain';
import { actorByEmail } from './helpers';
import type { Actor } from '@/lib/actor';

let demo: Actor, diretorio: Actor, admin: Actor;

beforeAll(async () => {
  process.env.SEED_DEMO = '1';
  await seedDemo();
  await seedDirectoryAccounts();
  [demo, diretorio, admin] = await Promise.all(['arquiteto@gplus.local', 'marinacavalcante@gplus.local', 'admin@gplus.local'].map((e) => actorByEmail(e)));
});
afterAll(async () => {
  // devolve o banco de teste ao estado de antes: os outros testes partem de "só as seis contas de demonstração"
  await db.record.deleteMany({ where: { collection: 'portfolioProjects', key: { startsWith: 'PF-' }, NOT: { key: { in: Array.from({ length: 20 }, (_, i) => `PF-${String(i + 1).padStart(2, '0')}`) } } } });
  await db.user.deleteMany({ where: { email: { in: directoryAccounts().map((a) => a.email) } } });
  await db.$disconnect();
});

const status = async (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

describe('conteúdo dos 19 arquitetos', () => {
  it('o arquivo de conteúdo cobre os 19 perfis e respeita os limites do servidor', () => {
    const content = loadProfessionalContent();
    expect(Object.keys(content)).toHaveLength(19);
    for (const [slug, c] of Object.entries(content)) {
      expect(c.specialty.length, slug).toBeLessThanOrEqual(140);
      expect(c.about.length, slug).toBeLessThanOrEqual(1500);
      expect(c.services.length, slug).toBeGreaterThanOrEqual(6);
      expect(c.contactEmail, slug).toMatch(/@example\.com$/); // nunca e-mail de pessoa real
      if (slug !== 'marina-cavalcante') expect(c.projects.length, slug).toBeGreaterThanOrEqual(6);
    }
  });

  it('teste de simulação não grava nada', async () => {
    const result = await seedProfessionalContent({ dryRun: true });
    expect(result.profilesFilled).toBe(19);
    expect(result.projectsCreated).toBe(126);
    expect((await getRecord(null, 'professionals', 'lucas-ferreira')).contentSeed).toBeUndefined();
    expect(await db.record.count({ where: { collection: 'portfolioProjects', key: { startsWith: 'PF-lucas' } } })).toBe(0);
  });

  it('preenche perfis e portfólio, e uma segunda rodada não muda nada', async () => {
    const first = await seedProfessionalContent();
    expect(first).toMatchObject({ profilesFilled: 19, projectsCreated: 126, projectsLinked: 20 });
    const lucas = await getRecord(null, 'professionals', 'lucas-ferreira');
    expect(lucas).toMatchObject({ img: 'assets/img/profissionais/lucas-ferreira/avatar.webp', cover: 'assets/img/profissionais/lucas-ferreira/capa.webp' });
    expect(lucas.about).toBeTruthy();
    expect((lucas.services as unknown[]).length).toBeGreaterThanOrEqual(6);
    expect(lucas.contentSeed).toMatchObject({ demonstrativo: true, confirmarComCliente: true });
    expect(lucas._meta.ownerId).toBeTruthy(); // conta ligada ao perfil
    const second = await seedProfessionalContent();
    expect(second).toMatchObject({ profilesFilled: 0, projectsCreated: 0, projectsLinked: 0 });
  });

  it('não sobrescreve o que o dono mudou e respeita o projeto que ele apagou', async () => {
    const lucas = await actorByEmail('lucasferreira@gplus.local');
    await updateRecord(lucas, 'professionals', 'lucas-ferreira', { description: 'Texto novo escrito pelo próprio arquiteto, com mais de quarenta caracteres.' });
    await deleteRecord(lucas, 'portfolioProjects', 'PF-lucas-ferreira-1');
    await seedProfessionalContent();
    expect((await getRecord(null, 'professionals', 'lucas-ferreira')).description).toContain('próprio arquiteto');
    expect(await db.record.count({ where: { collection: 'portfolioProjects', key: 'PF-lucas-ferreira-1', deletedAt: null } })).toBe(0);
  });

  it('o portfólio de cada perfil aparece na rota pública e só o dono edita', async () => {
    const page = await professionalPortfolio(null, 'camila-rocha', {});
    expect(page.total).toBe(7);
    expect(page.items[0]).toMatchObject({ professionalId: 'camila-rocha' });
    const camila = await actorByEmail('camilarocha@gplus.local');
    expect(await status(updateRecord(camila, 'portfolioProjects', 'PF-camila-rocha-2', { title: 'Casa familiar atualizada' }))).toBe(200);
    expect(await status(updateRecord(diretorio, 'portfolioProjects', 'PF-camila-rocha-2', { title: 'Invasão' }))).toBe(403);
  });

  it('perfil compartilhado: as duas contas da Marina enxergam e editam o mesmo portfólio', async () => {
    const pelaDemo = await listRecords(demo, 'portfolioProjects', { where: { professionalId: 'marina-cavalcante' } });
    const pelaConta = await listRecords(diretorio, 'portfolioProjects', { where: { professionalId: 'marina-cavalcante' } });
    expect(pelaDemo.total).toBe(20);
    expect(pelaConta.total).toBe(20);
    expect(await status(updateRecord(diretorio, 'portfolioProjects', 'PF-01', { title: 'Apartamento integrado (editado)' }))).toBe(200);
    expect(await status(updateRecord(demo, 'portfolioProjects', 'PF-02', { title: 'Casa contemporânea (editada)' }))).toBe(200);
    const publico = await professionalPortfolio(null, 'marina-cavalcante', { limit: 100 });
    expect(publico.total).toBe(20);
    expect(await status(updateRecord(admin, 'portfolioProjects', 'PF-03', { title: 'Interiores afetivos' }))).toBe(200);
  });

  it('o dono salva a história e os serviços pelo perfil', async () => {
    const bruno = await actorByEmail('brunocarvalho@gplus.local');
    await updateRecord(bruno, 'professionals', 'bruno-carvalho', { about: 'Nova história.', services: [{ title: 'Projeto de lojas', note: 'Vitrine e fluxo.' }] });
    const saved = await getRecord(null, 'professionals', 'bruno-carvalho');
    expect(saved.about).toBe('Nova história.');
    expect(saved.services).toEqual([{ title: 'Projeto de lojas', note: 'Vitrine e fluxo.' }]);
    expect(await status(updateRecord(bruno, 'professionals', 'bruno-carvalho', { services: [{ title: 'x', note: '', extra: 1 }] }))).toBe(400);
    expect(await status(updateRecord(bruno, 'professionals', 'bruno-carvalho', { contentSeed: { version: 0 } }))).toBe(400);
  });
});
