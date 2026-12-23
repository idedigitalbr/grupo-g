import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Prisma } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { directoryUsername } from '@/lib/seed';

/*
 * Conteúdo completo dos 19 arquitetos do diretório (apresentação, serviços, contato, foto, capa e portfólio).
 *
 * Idempotente e sem perder edição de ninguém:
 *  - o perfil só recebe o conteúdo uma vez (marca `contentSeed`); depois disso só `force` reaplica;
 *  - foto e capa só são trocadas se ainda forem as de exemplo (assets/img/stitch/...);
 *  - projeto do portfólio que já existe (ou que o dono apagou) nunca é recriado nem sobrescrito.
 *
 * Tudo é conteúdo DEMONSTRATIVO (nomes, textos, contatos e imagens): `contentSeed.demonstrativo = true` e
 * `confirmarComCliente = true` marcam o que o cliente ainda precisa confirmar ou trocar. Os contatos usam
 * endereços reservados (example.com) e telefones de teste, nunca de pessoas reais.
 */

export const CONTENT_SEED_VERSION = 1;
const SHARED_PROFILE = 'marina-cavalcante'; // perfil que a conta arquiteto@gplus.local também usa; mantém o portfólio de exemplo PF-01..PF-20

type Item = Record<string, unknown> & { id: string };
type Content = {
  specialty: string; about: string; services: { title: string; note: string }[];
  phone: string; contactEmail: string; instagram: string; img: string; cover: string;
  projects: { id: string; title: string; category: string; year: string; description: string; image: string }[];
};

const read = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), 'seed-data', file), 'utf8')) as T;
export const loadProfessionalContent = (): Record<string, Content> => read<Record<string, Content>>('professionals-content.json');

export type ProfessionalContentPlan = { slug: string; profile: 'aplicar' | 'ja-aplicado' | 'criar'; projectsNew: number; projectsKept: number; owner: string | null };
export type ProfessionalContentResult = { dryRun: boolean; plans: ProfessionalContentPlan[]; profilesFilled: number; projectsCreated: number; projectsLinked: number };

const isSampleImage = (value: unknown) => typeof value !== 'string' || !value || value.startsWith('assets/img/stitch/');

export async function seedProfessionalContent(options: { dryRun?: boolean; force?: boolean } = {}): Promise<ProfessionalContentResult> {
  const dryRun = options.dryRun ?? false;
  const force = options.force ?? false;
  const content = loadProfessionalContent();
  const base = new Map(read<Item[]>('professionals.json').map((p) => [p.id, p]));
  const plans: ProfessionalContentPlan[] = [];
  let profilesFilled = 0;
  let projectsCreated = 0;
  let projectsLinked = 0;

  for (const [slug, c] of Object.entries(content)) {
    const owner = await db.user.findUnique({ where: { email: `${directoryUsername('professional', slug)}@gplus.local` }, select: { id: true } });
    const current = await db.record.findUnique({ where: { collection_key: { collection: 'professionals', key: slug } } });
    const data = (current && !current.deletedAt && current.data && typeof current.data === 'object' && !Array.isArray(current.data) ? current.data : null) as Record<string, unknown> | null;
    const applied = !!data && typeof data.contentSeed === 'object' && data.contentSeed !== null && Number((data.contentSeed as Record<string, unknown>).version) >= CONTENT_SEED_VERSION;
    const apply = force || !applied;
    const plan: ProfessionalContentPlan = { slug, profile: !data ? 'criar' : apply ? 'aplicar' : 'ja-aplicado', projectsNew: 0, projectsKept: 0, owner: owner?.id ?? null };

    if (apply) {
      const seedBase = data ?? base.get(slug);
      if (!seedBase) throw new Error(`Arquiteto ${slug} não existe no banco nem em seed-data/professionals.json.`);
      const next: Record<string, unknown> = {
        ...seedBase,
        specialty: c.specialty, about: c.about, services: c.services,
        phone: c.phone, contactEmail: c.contactEmail, instagram: c.instagram,
        img: isSampleImage(seedBase.img) || force ? c.img : seedBase.img,
        cover: isSampleImage(seedBase.cover) || force ? c.cover : seedBase.cover,
        contentSeed: { version: CONTENT_SEED_VERSION, demonstrativo: true, confirmarComCliente: true },
      };
      if (!dryRun) {
        await db.record.upsert({
          where: { collection_key: { collection: 'professionals', key: slug } },
          create: { collection: 'professionals', key: slug, data: next as Prisma.InputJsonValue, ownerId: owner?.id ?? null },
          update: { data: next as Prisma.InputJsonValue, deletedAt: null, ...(owner ? { ownerId: owner.id } : {}) },
        });
      }
      profilesFilled += 1;
    }

    for (const project of c.projects) {
      const exists = await db.record.findUnique({ where: { collection_key: { collection: 'portfolioProjects', key: project.id } } });
      if (exists) { plan.projectsKept += 1; continue; } // existente ou apagado pelo dono: não mexe
      plan.projectsNew += 1;
      if (!dryRun) {
        const { id, ...fields } = project;
        await db.record.create({ data: { collection: 'portfolioProjects', key: id, data: { id, ...fields, professionalId: slug } as Prisma.InputJsonValue, ownerId: owner?.id ?? null } });
      }
      projectsCreated += 1;
    }

    if (slug === SHARED_PROFILE) {
      // o portfólio de exemplo (PF-01 a PF-20) nasceu sem perfil: passa a ser da Marina de verdade, visível para as duas contas dela
      const loose = await db.record.findMany({ where: { collection: 'portfolioProjects', deletedAt: null, key: { startsWith: 'PF-' } } });
      for (const row of loose) {
        const d = (row.data && typeof row.data === 'object' && !Array.isArray(row.data) ? row.data : {}) as Record<string, unknown>;
        if (!/^PF-\d+$/.test(row.key) || d.professionalId) continue;
        projectsLinked += 1;
        if (!dryRun) await db.record.update({ where: { id: row.id }, data: { data: { ...d, professionalId: slug } as Prisma.InputJsonValue } });
      }
    }
    plans.push(plan);
  }

  if (!dryRun && (profilesFilled || projectsCreated || projectsLinked)) {
    await audit({ actor: null, via: 'sistema', action: 'seed', summary: `Conteúdo dos arquitetos: ${profilesFilled} perfis, ${projectsCreated} projetos novos, ${projectsLinked} projetos ligados ao perfil` });
  }
  return { dryRun, plans, profilesFilled, projectsCreated, projectsLinked };
}
