import { defineConfig } from '@playwright/test';

/*
 * Testes de navegador com a API de verdade ligada (um banco descartável, gplus_e2e):
 *   npm run test:e2e:api
 * Sobe o servidor (porta 3107) e o site (porta 3108, VITE_API_URL apontando para o servidor).
 * Não entra no CI do GitHub Pages: depende do PostgreSQL local embutido da pasta server/.
 */
const API = 'http://localhost:3107';
const SITE = 'http://localhost:3108';

export default defineConfig({
  testDir: './tests/e2e-api',
  reporter: 'list',
  workers: 1,
  timeout: 60_000,
  use: { baseURL: `${SITE}/grupo-g/`, headless: true },
  webServer: [
    {
      command: 'npx tsx scripts/e2e-prepare.ts && npx next dev -p 3107',
      cwd: './server',
      url: `${API}/api/saude`,
      reuseExistingServer: false,
      timeout: 240_000,
      env: {
        DATABASE_URL: 'postgresql://gplus:gplus_local@localhost:5433/gplus_e2e',
        BETTER_AUTH_URL: API,
        BETTER_AUTH_SECRET: 'segredo-e2e-com-mais-de-trinta-e-dois-caracteres',
        CORS_ORIGINS: SITE,
      },
    },
    {
      command: 'npx vite --port 3108 --strictPort --bypass-lock',
      url: `${SITE}/grupo-g/`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { VITE_API_URL: API },
    },
  ],
});
