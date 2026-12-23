import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/* VITE_BASE troca o prefixo na publicacao (na VPS: VITE_BASE=/). Padrao: /grupo-g/ (dev, testes e CI). */
const BASE = (process.env.VITE_BASE ?? '/grupo-g/').replace(/\/*$/, '/');

/**
 * Endereços normais (/painel/lojista) em hospedagem estática:
 * - No GitHub Pages, um endereço que não é arquivo cai no 404.html. Ele é uma cópia do index.html:
 *   o app abre e o React Router lê o caminho, então /grupo-g/painel/lojista funciona direto.
 * - No Vite local, quem digita /painel/lojista (sem /grupo-g) é levado para /grupo-g/painel/lojista.
 */
function spaRoutes(): Plugin {
  const redirectToBase = (req: { url?: string; headers: Record<string, string | string[] | undefined> }, res: { statusCode: number; setHeader(name: string, value: string): void; end(): void }, next: () => void) => {
    const url = req.url ?? '/';
    const wantsPage = String(req.headers.accept ?? '').includes('text/html');
    if (!wantsPage || url.startsWith(BASE) || url === BASE.slice(0, -1) || /^\/(@|node_modules|src|__)/.test(url)) return next();
    res.statusCode = 302;
    res.setHeader('Location', `${BASE.slice(0, -1)}${url}`);
    res.end();
  };
  let outDir = 'dist';
  return {
    name: 'grupo-g-spa-routes',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    configureServer(server) { server.middlewares.use(redirectToBase); },
    configurePreviewServer(server) { server.middlewares.use(redirectToBase); },
    closeBundle() {
      const index = resolve(outDir, 'index.html');
      if (existsSync(index)) copyFileSync(index, resolve(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [react(), tailwindcss(), spaRoutes()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  publicDir: 'public',
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
