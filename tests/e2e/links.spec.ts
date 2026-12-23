import { expect, test } from '@playwright/test';

const crawlRoutes = ['/', '/sobre', '/lojas', '/profissionais', '/catalogo', '/dicas', '/beneficios', '/eventos', '/connect', '/campanhas', '/business', '/contatos', '/ajuda'];

test('links internos das telas públicas apontam para páginas que renderizam', async ({ page }) => {
  test.setTimeout(300_000); // cada link abre a página de verdade (endereço normal), não só troca o #
  const seen = new Set<string>();
  const problems: string[] = [];

  for (const route of crawlRoutes) {
    await page.goto(`.${route}`);
    await page.waitForLoadState('networkidle');
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="/grupo-g/"]')]
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => href !== '/grupo-g/'),
    );
    hrefs.forEach((href) => seen.add(href));
  }

  for (const href of [...seen].sort()) {
    const errors: string[] = [];
    const onError = (error: Error) => errors.push(error.message);
    page.on('pageerror', onError);
    await page.goto(href);
    await page.waitForLoadState('networkidle');
    page.off('pageerror', onError);

    const text = (await page.locator('body').innerText()).trim();
    if (errors.length) problems.push(`${href}: erro de página (${errors[0]})`);
    if (text.length < 40) problems.push(`${href}: página praticamente vazia`);
    if (/não encontrad[oa]/i.test(text)) problems.push(`${href}: contém "não encontrado"`);
  }

  console.log(`Links únicos verificados: ${seen.size}`);
  expect(problems).toEqual([]);
});

test('rota desconhecida mostra a página não encontrada com caminho de volta', async ({ page }) => {
  await page.goto('./rota-que-nao-existe');
  await page.waitForLoadState('networkidle');

  await expect(page.locator('body')).toContainText('Página não encontrada');
  await expect(page.getByText('Voltar ao início')).toBeVisible();
});
