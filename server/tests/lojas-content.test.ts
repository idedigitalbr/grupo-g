import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { db } from '@/lib/db';
import { seedDemo } from '@/lib/seed';
import { applyLojasContent, loadLojasContent, mergeStore } from '@/lib/lojas-content';

const content = loadLojasContent();
const publicFile = (path: string) => resolve(process.cwd(), '..', 'public', path);
const data = async (collection: string, key: string) => ((await db.record.findUnique({ where: { collection_key: { collection, key } } }))?.data ?? {}) as Record<string, unknown>;

beforeAll(async () => { await seedDemo({ withAccounts: false }); });
afterAll(async () => { await db.$disconnect(); });

describe('conteúdo das 24 lojas (arquivo)', () => {
  it('cada loja tem apresentação completa e todas as imagens existem', () => {
    const stores = Object.values(content.stores);
    expect(stores).toHaveLength(24);
    for (const s of stores) {
      for (const key of ['name', 'segment', 'description', 'tagline', 'mission', 'vision', 'values', 'phone', 'whatsapp', 'contactEmail', 'address', 'city', 'instagram', 'hours', 'logo', 'img']) {
        expect(s[key], `${s.id}.${key}`).toBeTruthy();
      }
      expect(s.about as string[]).toHaveLength(2);
      expect(s.gallery as string[]).toHaveLength(3);
      expect(s.demoContent).toBe(true);
      expect(String(s.description)).not.toMatch(/cadastro hist|confirmar/i);
      expect(String(s.status)).not.toMatch(/confirmar|hist[óo]rico/i);
      for (const file of [s.logo, s.img, ...(s.gallery as string[])]) expect(existsSync(publicFile(String(file))), String(file)).toBe(true);
    }
  });

  it('cada loja tem produtos, serviços e cupons com imagens existentes', () => {
    for (const slug of Object.keys(content.stores)) {
      const mine = content.products.filter((p) => p.store === slug);
      expect(mine.filter((p) => p.status === 'Publicado' && p.category !== 'Serviço').length, `${slug} produtos`).toBeGreaterThanOrEqual(3);
      expect(mine.filter((p) => p.category === 'Serviço').length, `${slug} serviços`).toBeGreaterThanOrEqual(2);
      expect(content.coupons.filter((c) => c.store === slug).length, `${slug} cupons`).toBe(2);
    }
    for (const p of content.products) expect(existsSync(publicFile(String(p.img))), String(p.img)).toBe(true);
    expect(new Set(content.products.map((p) => p.id)).size).toBe(content.products.length);
  });
});

describe('mergeStore', () => {
  it('troca só o que está vazio ou provisório e preserva o que a loja escreveu', () => {
    const fresh = content.stores.breton;
    const merged = mergeStore({ description: 'Texto que a própria loja escreveu com mais de quarenta caracteres.', img: 'assets/img/stitch/photo-02.webp', phone: '', status: 'Cadastro histórico · confirmar' }, fresh);
    expect(merged.description).toBe('Texto que a própria loja escreveu com mais de quarenta caracteres.');
    expect(merged.img).toBe(fresh.img);
    expect(merged.phone).toBe(fresh.phone);
    expect(merged.status).toBe(fresh.status);
    expect(merged.tagline).toBe(fresh.tagline);
  });
});

describe('applyLojasContent no banco', () => {
  it('completa as lojas, não duplica ao rodar de novo e respeita edição da loja', async () => {
    // volta duas lojas ao estado antigo do cadastro
    const old = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'stores', key: 'breton' } } });
    await db.record.update({ where: { id: old.id }, data: { data: { id: 'breton', name: 'Breton', segment: 'Mobiliário', instagram: '@bretonbelem', city: 'Belém · PA', img: 'assets/img/stitch/photo-02.webp', status: 'Cadastro histórico · confirmar', description: 'Breton consta na base histórica do documento do cliente. Confirmar.' } } });
    const edited = await db.record.findUniqueOrThrow({ where: { collection_key: { collection: 'stores', key: 'starflex' } } });
    await db.record.update({ where: { id: edited.id }, data: { data: { id: 'starflex', name: 'Starflex', segment: 'Mobiliário', instagram: '@starflex_oficial', city: 'Belém · PA', img: 'assets/img/stitch/photo-02.webp', status: 'Cadastro histórico · confirmar', description: 'Descrição escrita pela própria loja, com mais de quarenta caracteres.' } } });
    await db.record.deleteMany({ where: { collection: 'products', key: { startsWith: 'breton-' } } });

    const dry = await applyLojasContent({ dryRun: true });
    expect(dry.stores).toBe(2);
    expect((await data('stores', 'breton')).tagline).toBeUndefined(); // dry-run não grava

    const first = await applyLojasContent();
    expect(first.stores).toBe(2);
    expect(first.products.created).toBeGreaterThan(0);

    const breton = await data('stores', 'breton');
    expect(breton.description).toMatch(/^Breton é uma loja de móveis/);
    expect(breton.logo).toBe('assets/img/lojas/breton/logo.webp');
    expect((breton.gallery as string[]).length).toBe(3);
    expect(breton.contentVersion).toBe(content.version);
    expect((await data('stores', 'starflex')).description).toBe('Descrição escrita pela própria loja, com mais de quarenta caracteres.');

    const second = await applyLojasContent();
    expect(second.stores).toBe(0);
    expect(second.products).toEqual({ created: 0, updated: 0 });
    expect(await db.record.count({ where: { collection: 'products', key: { startsWith: 'breton-' } } })).toBe(content.products.filter((p) => p.id.startsWith('breton-')).length);
    expect(await db.record.count({ where: { collection: 'coupons', key: { startsWith: 'CUP-breton' } } })).toBe(2);
  });
});
