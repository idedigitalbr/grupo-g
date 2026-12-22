#!/usr/bin/env node
/*
 * Ponto de entrada do `gplus`: carrega o TypeScript da CLI com o tsx (já é dependência do servidor)
 * e chama o main. Assim funciona por `node cli/bin/gplus.mjs ...`, `npm run gplus -- ...` ou `npm link`.
 */
import { register } from 'tsx/esm/api';

register();
const { run } = await import('../main.ts');
process.exitCode = await run(process.argv.slice(2));
