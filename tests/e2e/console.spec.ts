import { expect, test, type ConsoleMessage } from '@playwright/test';

const publicRoutes = ['/', '/sobre', '/lojas', '/profissionais', '/catalogo', '/dicas', '/beneficios', '/eventos', '/connect', '/campanhas', '/business', '/contatos', '/ajuda', '/entrar'];
const panelRoutes = ['/cliente', '/profissional', '/lojista', '/parceiro', '/colaborador', '/admin'];

test('telas públicas e painéis não geram erros de console nem de página', async ({ page }) => {
  const problems: string[] = [];

  for (const route of [...publicRoutes, ...panelRoutes]) {
    const errors: string[] = [];
    const onPageError = (error: Error) => errors.push(`pageerror: ${error.message}`);
    const onConsole = (message: ConsoleMessage) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    };

    page.on('pageerror', onPageError);
    page.on('console', onConsole);
    await page.goto(`./#${route}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(150);
    page.off('pageerror', onPageError);
    page.off('console', onConsole);

    for (const error of errors) problems.push(`${route} -> ${error}`);
  }

  expect(problems).toEqual([]);
});
