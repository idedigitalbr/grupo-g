import { loadEnv } from './env';

loadEnv();

const { seedDirectoryAccounts, directoryAccounts, DEMO_PASSWORD } = await import('../src/lib/seed');
const { dbStart } = await import('./db');
const { db } = await import('../src/lib/db');

if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO !== '1') {
  console.error('Contas de demonstração bloqueadas em produção (defina SEED_DEMO=1 para forçar).');
  process.exit(1);
}

await dbStart();
const result = await seedDirectoryAccounts();
console.log(`Contas do diretório: ${result.accounts} (senha: DEMO_PASSWORD${DEMO_PASSWORD ? '' : ''}).`);
console.log(directoryAccounts().map((a) => `${a.email.replace('@gplus.local', '')}\t${a.role}\t${a.storeSlug ?? a.professionalSlug}`).join('\n'));
await db.$disconnect();