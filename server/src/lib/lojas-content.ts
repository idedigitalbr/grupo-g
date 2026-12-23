import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';

/*
 * Conteúdo completo das 24 lojas do diretório (descrição, logo, fotos, contato, produtos, serviços e cupons).
 *
 * O texto e as imagens vêm de `seed-data/lojas-conteudo.json` (gerado por `tools/lojas/build.mjs`). É CONTEÚDO
 * DEMONSTRATIVO, marcado em cada registro com `demoContent: true` até o cliente confirmar os dados reais.
 *
 * Regras (para poder rodar quantas vezes quiser, também na VPS):
 *  - não cria lojas nem contas: só completa as lojas que já existem no banco;
 *  - campos que o lojista pode editar (descrição, foto, logo, contato...) só são trocados se estiverem vazios
 *    ou ainda com o texto provisório antigo ("cadastro histórico · confirmar"); o que a pessoa escreveu fica;
 *  - campos novos (slogan, história, missão, galeria, horário...) entram quando faltam;
 *  - loja que já está na versão atual do conteúdo é ignorada (use `force` para regravar);
 *  - produtos e cupons são criados se faltarem; os que já existem só ganham imagem e texto, sem mudar a situação.
 */

export type LojasContent = {
  version: string;
  stores: Record<string, Record<string, unknown>>;
  products: Array<Record<string, unknown> & { id: string; store: string }>;
  coupons: Array<Record<string, unknown> & { id: string; store: string }>;
};

export const loadLojasContent = (): LojasContent =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'seed-data', 'lojas-conteudo.json'), 'utf8')) as LojasContent;

type Json = Record<string, unknown>;

/** Campos que o lojista edita: só entram se vazios ou provisórios. */
const FILL_IF_EMPTY = ['description', 'img', 'logo', 'phone', 'contactEmail', 'address', 'segment', 'status', 'instagram', 'rep', 'city'] as const;
/** Campos novos de apresentação: entram quando faltam. */
const FILL_IF_MISSING = ['tagline', 'about', 'mission', 'vision', 'values', 'perks', 'gallery', 'hours', 'whatsapp'] as const;
/** Marcas de conteúdo provisório do cadastro antigo. */
const PLACEHOLDER = /cadastro hist[óo]rico|v[íi]nculo confirmado em pesquisa|consta na base hist[óo]rica|aparece com evid[êe]ncia p[úu]blica|a confirmar|^assets\/img\/stitch\//i;

const empty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

export function mergeStore(current: Json, fresh: Json, force = false): Json {
  const next: Json = { ...current };
  for (const key of FILL_IF_EMPTY) {
    if (empty(fresh[key])) continue;
    const cur = current[key];
    if (force || empty(cur) || (typeof cur === 'string' && PLACEHOLDER.test(cur))) next[key] = fresh[key];
  }
  for (const key of FILL_IF_MISSING) {
    if (empty(fresh[key])) continue;
    if (force || empty(current[key])) next[key] = fresh[key];
  }
  next.demoContent = true;
  next.contentVersion = fresh.contentVersion;
  next.contentNote = fresh.contentNote;
  return next;
}

export type LojasResult = { stores: number; storesSkipped: number; storesMissing: string[]; products: { created: number; updated: number }; coupons: number };

export async function applyLojasContent(options: { dryRun?: boolean; force?: boolean } = {}): Promise<LojasResult> {
  const { dryRun = false, force = false } = options;
  const content = loadLojasContent();
  const result: LojasResult = { stores: 0, storesSkipped: 0, storesMissing: [], products: { created: 0, updated: 0 }, coupons: 0 };

  for (const [slug, fresh] of Object.entries(content.stores)) {
    const row = await db.record.findUnique({ where: { collection_key: { collection: 'stores', key: slug } } });
    if (!row || row.deletedAt) { result.storesMissing.push(slug); continue; }
    const current = (row.data ?? {}) as Json;
    if (!force && current.contentVersion === content.version) { result.storesSkipped += 1; continue; }
    result.stores += 1;
    if (!dryRun) await db.record.update({ where: { id: row.id }, data: { data: mergeStore(current, fresh, force) as Prisma.InputJsonValue } });
  }

  for (const item of content.products) {
    if (result.storesMissing.includes(item.store)) continue;
    const row = await db.record.findUnique({ where: { collection_key: { collection: 'products', key: item.id } } });
    if (row && !row.deletedAt) {
      const current = (row.data ?? {}) as Json;
      if (!force && current.contentVersion === content.version) continue;
      result.products.updated += 1;
      if (!dryRun) await db.record.update({ where: { id: row.id }, data: { data: { ...current, img: item.img, description: item.description, demo: true, contentVersion: item.contentVersion } as Prisma.InputJsonValue } });
    } else {
      result.products.created += 1;
      if (!dryRun) await db.record.upsert({
        where: { collection_key: { collection: 'products', key: item.id } },
        create: { collection: 'products', key: item.id, data: item as Prisma.InputJsonValue, storeSlug: item.store },
        update: { data: item as Prisma.InputJsonValue, storeSlug: item.store, deletedAt: null },
      });
    }
  }

  for (const item of content.coupons) {
    if (result.storesMissing.includes(item.store)) continue;
    const row = await db.record.findUnique({ where: { collection_key: { collection: 'coupons', key: item.id } } });
    if (row) continue;
    result.coupons += 1;
    if (!dryRun) await db.record.create({ data: { collection: 'coupons', key: item.id, data: item as Prisma.InputJsonValue, storeSlug: item.store } });
  }

  if (!dryRun) {
    await audit({
      actor: null, via: 'sistema', action: 'seed', collection: 'stores',
      summary: `Completou o conteúdo das lojas (${result.stores} lojas, ${result.products.created} produtos novos, ${result.products.updated} atualizados, ${result.coupons} cupons)`,
      meta: { versao: content.version },
    });
  }
  return result;
}
