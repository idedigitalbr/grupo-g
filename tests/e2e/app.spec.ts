import { expect, test } from '@playwright/test';

test('carrega a aplicação React', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('./');
  await expect(page.locator('#root main').first()).toBeVisible();
  await expect(page.locator('#toast-root')).toBeAttached();
  expect(pageErrors).toEqual([]);
});

test('abre as rotas internas pelo endereço normal (sem #)', async ({ page }) => {
  await page.goto('./lojas');
  await expect(page).toHaveURL(/\/lojas$/);
  await expect(page.locator('#root main').first()).toBeVisible();
});
test('os painéis ficam em /painel/<perfil> e abrem direto pelo endereço', async ({ page }) => {
  for (const role of ['cliente', 'profissional', 'lojista', 'parceiro', 'colaborador', 'admin']) {
    await page.goto(`./painel/${role}`);
    await expect(page).toHaveURL(new RegExp(`/grupo-g/painel/${role}$`));
    await expect(page.locator('.dashboard-shell')).toBeVisible();
  }
  await page.goto('./painel/lojista/leads');
  await expect(page).toHaveURL(/\/grupo-g\/painel\/lojista\/leads$/);
  await expect(page.locator('.dashboard-shell')).toBeVisible();
});

test('links antigos continuam funcionando: /#/lojista e /lojista/leads levam a /painel/...', async ({ page }) => {
  await page.goto('./#/lojista');
  await expect(page).toHaveURL(/\/grupo-g\/painel\/lojista$/);
  await expect(page.locator('.dashboard-shell')).toBeVisible();

  await page.goto('./#/lojas?q=sofa');
  await expect(page).toHaveURL(/\/grupo-g\/lojas\?q=sofa$/);

  await page.goto('./cliente/projetos');
  await expect(page).toHaveURL(/\/grupo-g\/painel\/cliente\/projetos$/);
  await expect(page.locator('.dashboard-shell')).toBeVisible();
});

test('o menu lateral do painel usa endereços /painel/<perfil>/...', async ({ page }) => {
  await page.goto('./painel/lojista');
  const link = page.locator('.sidebar-nav a', { hasText: 'Leads' }).first();
  await expect(link).toHaveAttribute('href', '/grupo-g/painel/lojista/leads');
  await link.click();
  await expect(page).toHaveURL(/\/grupo-g\/painel\/lojista\/leads$/);
});
test('abre uma página migrada para React e segue para outra', async ({ page }) => {
  await page.goto('./sobre');
  await expect(page.getByRole('heading', { name: 'Sobre o G+' })).toBeVisible();
  await page.getByRole('link', { name: 'Explorar lojas e profissionais' }).click();
  await expect(page).toHaveURL(/\/lojas$/);
  await expect(page.locator('#root main').first()).toBeVisible();
});

test('carrega ativos pela base do Pages sem overflow no celular', async ({ page }) => {
  const failedAssets: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400 && new URL(response.url()).origin === 'http://127.0.0.1:4173') {
      failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto('./');
  await expect(page.locator('#root main').first()).toBeVisible();
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(375);
  expect(failedAssets).toEqual([]);
});
