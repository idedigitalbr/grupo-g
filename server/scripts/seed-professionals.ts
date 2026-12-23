import { loadEnv } from './env';

loadEnv();

/*
 * Preenche os 19 perfis de arquiteto com conteúdo completo (veja src/lib/professionalContent.ts).
 *   npm run seed:professionals -- --dry-run   mostra o que seria feito, sem gravar
 *   npm run seed:professionals                aplica (só no que ainda não foi aplicado)
 *   npm run seed:professionals -- --force     reaplica o conteúdo e as imagens de exemplo por cima
 */
const args = new Set(process.argv.slice(2));
const { seedProfessionalContent } = await import('../src/lib/professionalContent');
const { dbStart } = await import('./db');
const { db } = await import('../src/lib/db');

await dbStart();
const result = await seedProfessionalContent({ dryRun: args.has('--dry-run'), force: args.has('--force') });
for (const p of result.plans) console.log(`${p.slug}\tperfil: ${p.profile}\tprojetos novos: ${p.projectsNew}\tjá existentes: ${p.projectsKept}\t${p.owner ? 'conta ligada' : 'SEM CONTA'}`);
console.log(`${result.dryRun ? '[teste, nada gravado] ' : ''}Perfis preenchidos: ${result.profilesFilled}; projetos criados: ${result.projectsCreated}; projetos ligados ao perfil: ${result.projectsLinked}.`);
await db.$disconnect();
