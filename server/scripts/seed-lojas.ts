import { loadEnv } from './env';

loadEnv();

/*
 * Completa as 24 lojas do diretório (descrição, logo, galeria, contato, produtos, serviços e cupons).
 *
 *   npm run seed:lojas -- --dry-run     só mostra o que seria feito
 *   npm run seed:lojas                  grava (pode rodar de novo: não duplica nem apaga o que a loja editou)
 *   npm run seed:lojas -- --force       regrava os campos mesmo se a loja já editou (use com cuidado)
 *
 * Na VPS: `docker compose exec -T api npm run seed:lojas` (o deploy.sh já faz isso sozinho depois de subir a API).
 */
const { applyLojasContent } = await import('../src/lib/lojas-content');
const { dbStart } = await import('./db');
const { db } = await import('../src/lib/db');

const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

await dbStart();
const result = await applyLojasContent({ dryRun, force });
console.log(`${dryRun ? '[dry-run] ' : ''}Lojas completadas: ${result.stores} (já na versão atual: ${result.storesSkipped}).`);
console.log(`Produtos/serviços: ${result.products.created} novos, ${result.products.updated} atualizados. Cupons novos: ${result.coupons}.`);
if (result.storesMissing.length) console.log(`Lojas que não existem no banco (ignoradas): ${result.storesMissing.join(', ')}`);
await db.$disconnect();
