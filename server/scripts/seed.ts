import { loadEnv } from './env';

loadEnv();

const { seedDemo, DEMO_ACCOUNTS } = await import('../src/lib/seed');
const { dbStart } = await import('./db');
const { db } = await import('../src/lib/db');

if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO !== '1') {
  console.error('Seed de demonstração bloqueado em produção (defina SEED_DEMO=1 para forçar).');
  process.exit(1);
}

await dbStart();
const result = await seedDemo();
console.log(`Contas de demonstração: ${DEMO_ACCOUNTS.map((a) => a.email).join(', ')} (senha em DEMO_PASSWORD ou no padrão do seed).`);
console.log('Coleções carregadas:', JSON.stringify(result.collections));
await db.$disconnect();
