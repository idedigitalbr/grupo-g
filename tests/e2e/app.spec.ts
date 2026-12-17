import { expect, test } from '@playwright/test';

test('carrega a experiência legada pelo shell React', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('./');
  await expect(page.locator('#app')).not.toBeEmpty();
  await expect(page.locator('#toast-root')).toBeAttached();
  expect(pageErrors).toEqual([]);
});

test('mantém acesso às rotas hash internas', async ({ page }) => {
  await page.goto('./#/lojas');
  await expect(page).toHaveURL(/#\/lojas$/);
  await expect(page.locator('#app')).not.toBeEmpty();
  expect((await page.locator('#app').innerText()).length).toBeGreaterThan(20);
});

test('abre uma página migrada para React e volta ao legado', async ({ page }) => {
  await page.goto('./#/sobre');
  await expect(page.getByRole('heading', { name: 'Sobre o G+' })).toBeVisible();
  await expect(page.locator('#app')).toBeHidden();
  await page.getByRole('link', { name: 'Explorar lojas e profissionais' }).click();
  await expect(page).toHaveURL(/#\/lojas$/);
  await expect(page.locator('#app')).not.toBeEmpty();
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
  await expect(page.locator('#app')).not.toBeEmpty();
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(375);
  expect(failedAssets).toEqual([]);
});
