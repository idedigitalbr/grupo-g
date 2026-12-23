import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Prisma, Role } from '@/generated/prisma/client';
import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { COLLECTIONS, isCollection } from '@/lib/collections';
import { audit } from '@/lib/audit';

/*
 * Semente: carrega os dados de demonstração que o site já tem (server/seed-data, cópia de src/data/demo)
 * como coleções do banco e cria uma conta de demonstração por perfil. Nada é inventado: os registros
 * são os mesmos que o site mostra hoje. As contas e a senha existem só para uso local.
 */

const dataDir = resolve(process.cwd(), 'seed-data');
const read = <T>(file: string): T => JSON.parse(readFileSync(resolve(dataDir, file), 'utf8')) as T;

export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'GPlus@Demo2026';

export type DemoAccount = { email: string; name: string; role: Role; storeSlug?: string; professionalSlug?: string };

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: 'cliente@gplus.local', name: 'Mariana Costa', role: 'CLIENTE' },
  { email: 'arquiteto@gplus.local', name: 'Marina Cavalcante', role: 'ARQUITETO', professionalSlug: 'marina-cavalcante' },
  { email: 'lojista@gplus.local', name: 'Lojista Bontempo (demonstração)', role: 'LOJISTA', storeSlug: 'bontempo' },
  { email: 'parceiro@gplus.local', name: 'Parceiro Café Exemplo', role: 'PARCEIRO' },
  { email: 'colaborador@gplus.local', name: 'Colaborador G+ (demonstração)', role: 'COLABORADOR' },
  { email: 'admin@gplus.local', name: 'Equipe G+', role: 'ADMIN' },
];

/** Dono dos registros de demonstração de cada coleção privada. */
const DEMO_OWNER: Record<string, Role> = {
  projects: 'CLIENTE', quoteRequests: 'CLIENTE', conversations: 'CLIENTE', messages: 'CLIENTE',
  opportunities: 'ARQUITETO', proposals: 'ARQUITETO', portfolioProjects: 'ARQUITETO', points: 'ARQUITETO', pointRequests: 'ARQUITETO', notifications: 'ARQUITETO',
  benefits: 'PARCEIRO', redemptions: 'COLABORADOR',
};

async function ensureAccount(acc: DemoAccount): Promise<string> {
  let user = await db.user.findUnique({ where: { email: acc.email } });
  if (!user) {
    await auth.api.signUpEmail({ body: { name: acc.name, email: acc.email, password: DEMO_PASSWORD } });
    user = await db.user.findUniqueOrThrow({ where: { email: acc.email } });
  }
  await db.user.update({
    where: { id: user.id },
    data: { role: acc.role, status: 'ativo', emailVerified: true, storeSlug: acc.storeSlug ?? null, professionalSlug: acc.professionalSlug ?? null },
  });
  return user.id;
}

type Item = Record<string, unknown> & { id: string };

function collectionsFromFiles(): Record<string, Item[]> {
  const initial = read<Record<string, unknown>>('initialState.json');
  const out: Record<string, Item[]> = {};
  for (const [name, value] of Object.entries(initial)) {
    if (!isCollection(name) || !Array.isArray(value)) continue;
    out[name] = value.filter((v): v is Item => !!v && typeof v === 'object' && typeof (v as Item).id === 'string');
  }
  out.stores = read<Item[]>('stores.json');
  out.professionals = read<Item[]>('professionals.json');
  return out;
}

export type SeedResult = { users: number; collections: Record<string, number> };

export async function seedDemo(options: { withAccounts?: boolean } = {}): Promise<SeedResult> {
  const withAccounts = options.withAccounts ?? true;
  const ids: Partial<Record<Role, string>> = {};
  if (withAccounts) for (const acc of DEMO_ACCOUNTS) ids[acc.role] = await ensureAccount(acc);

  const counts: Record<string, number> = {};
  for (const [collection, items] of Object.entries(collectionsFromFiles())) {
    const def = COLLECTIONS[collection];
    const ownerRole = DEMO_OWNER[collection];
    const ownerId = ownerRole ? (ids[ownerRole] ?? null) : null;
    for (const item of items) {
      const target = def.storeField ? item[def.storeField] : undefined;
      const storeSlug = collection === 'stores' ? item.id : typeof target === 'string' ? target : null;
      const owner = collection === 'professionals' && item.id === 'marina-cavalcante' ? (ids.ARQUITETO ?? null) : ownerId;
      await db.record.upsert({
        where: { collection_key: { collection, key: item.id } },
        create: { collection, key: item.id, data: item as Prisma.InputJsonValue, ownerId: owner, storeSlug },
        update: { data: item as Prisma.InputJsonValue, ownerId: owner, storeSlug, deletedAt: null },
      });
    }
    counts[collection] = items.length;
  }
  await audit({ actor: null, via: 'sistema', action: 'seed', summary: `Carregou dados de demonstração (${Object.keys(counts).length} coleções)` });
  return { users: withAccounts ? DEMO_ACCOUNTS.length : 0, collections: counts };
}

/** Nome de usuário de uma loja ou arquiteto: "lojaactualhome" (loja) ou "marinacavalcante" (arquiteto). Entra com o usuário (o site completa @gplus.local). */
export const directoryUsername = (kind: 'store' | 'professional', slug: string): string =>
  `${kind === 'store' ? 'loja' : ''}${slug.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;

/** Uma conta por loja (LOJISTA) e por arquiteto (ARQUITETO) do diretório, cada uma ligada ao seu registro. */
export function directoryAccounts(): DemoAccount[] {
  const stores = read<Item[]>('stores.json');
  const professionals = read<Item[]>('professionals.json');
  return [
    ...stores.map((s): DemoAccount => ({
      email: `${directoryUsername('store', s.id)}@gplus.local`,
      name: `${String(s.name ?? s.id)}`,
      role: 'LOJISTA',
      storeSlug: s.id,
    })),
    ...professionals.map((p): DemoAccount => ({
      email: `${directoryUsername('professional', p.id)}@gplus.local`,
      name: `${String(p.name ?? p.id)}`,
      role: 'ARQUITETO',
      professionalSlug: p.id,
    })),
  ];
}

/** Cria (sem duplicar) as contas do diretório e passa a ser dono do registro de cada loja/arquiteto. */
export async function seedDirectoryAccounts(): Promise<{ accounts: number }> {
  const accounts = directoryAccounts();
  for (const acc of accounts) {
    const userId = await ensureAccount(acc);
    if (acc.professionalSlug) {
      await db.record.updateMany({ where: { collection: 'professionals', key: acc.professionalSlug }, data: { ownerId: userId } });
    }
  }
  await audit({ actor: null, via: 'sistema', action: 'seed', summary: `Criou ${accounts.length} contas do diretório (lojas e arquitetos)` });
  return { accounts: accounts.length };
}