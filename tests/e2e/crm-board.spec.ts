import { expect, test } from '@playwright/test';

/* Quadro do CRM: colunas que crescem para baixo, rolagem lateral fixa no rodapé, novo card e etapas editáveis. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('crm-board-reset')) { localStorage.clear(); sessionStorage.setItem('crm-board-reset', '1'); } });
});

test('as colunas não têm rolagem própria e a barra lateral fica no rodapé da tela', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./painel/lojista/leads');
  await expect(page.getByRole('group', { name: 'Funil de leads' })).toBeVisible();
  const insideScroll = await page.evaluate(() => [...document.querySelectorAll('.kb-col-body')].some((el) => el.scrollHeight > el.clientHeight + 1));
  expect(insideScroll).toBe(false);
  const bar = page.locator('.kb-hscroll');
  await expect(bar).toBeVisible();
  const box = await bar.boundingBox();
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(800);
  await bar.evaluate((el) => { el.scrollLeft = 240; });
  await expect.poll(() => page.locator('.kb-board').evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  await expect(page.getByText('Cada loja deve visualizar somente seus próprios leads')).toHaveCount(0);
});

test('o + da etapa abre o novo contato já nessa etapa', async ({ page }) => {
  await page.goto('./painel/lojista/leads');
  const column = page.getByRole('region', { name: 'Etapa Em atendimento' });
  await column.hover();
  await column.getByRole('button', { name: 'Adicionar novo em Em atendimento' }).click();
  await expect(page.getByRole('dialog')).toContainText('Em atendimento');
  await page.getByLabel('Nome do contato').fill('Cliente do plus');
  await page.getByLabel('Interesse').fill('Cortinas');
  await page.getByRole('button', { name: /Salvar/ }).click();
  await expect(column.getByText('Cliente do plus')).toBeVisible();
});

test('com o mouse parado cerca de 1 s entre dois cards cresce o espaço com o esqueleto e aparece "Adicionar novo" e o card entra naquela posição', async ({ page }) => {
  await page.goto('./painel/lojista/leads');
  const column = page.getByRole('region', { name: 'Etapa Novo contato' });
  const gap = column.locator('.kb-gap').first();
  const box = await gap.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 6);
  await page.waitForTimeout(300);
  await expect(gap).not.toHaveClass(/is-open/);
  await expect(gap).toHaveClass(/is-open/, { timeout: 2500 });
  await expect(gap.locator('.kb-sk').first()).toBeVisible();
  await expect.poll(() => gap.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(90);
  await gap.getByRole('button', { name: 'Adicionar novo' }).click();
  await page.getByLabel('Nome do contato').fill('Entre dois cards');
  await page.getByLabel('Interesse').fill('Piso');
  await page.getByRole('button', { name: /Salvar/ }).click();
  const names = await column.locator('.kb-who strong').allTextContents();
  expect(names.indexOf('Entre dois cards')).toBe(1);
});

test('renomear, criar e arrastar para etapas fica salvo', async ({ page }) => {
  await page.goto('./painel/lojista/leads');
  const title = page.getByRole('region', { name: 'Etapa Em atendimento' }).locator('.kb-col-title');
  await title.hover();
  await expect(page.getByRole('button', { name: 'Renomear etapa Em atendimento' })).toHaveCSS('opacity', /0\.9/);
  await title.getByRole('button', { name: /Clique duas vezes/ }).dblclick();
  await page.getByLabel('Nome da etapa').fill('Atendimento VIP');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Etapa Atendimento VIP' })).toBeVisible();

  const between = page.locator('.kb-colgap').nth(1);
  const box = await between.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 120);
  await expect(between).toHaveClass(/is-open/, { timeout: 3000 });
  await between.getByRole('button', { name: 'Criar nova etapa aqui' }).click();
  await page.getByLabel('Nome da etapa').fill('Visita técnica');
  await page.keyboard.press('Enter');
  const created = page.getByRole('region', { name: 'Etapa Visita técnica' });
  await expect(created).toBeVisible();

  await page.mouse.move(5, 5);
  await page.locator('.kb-board').evaluate((el) => { el.scrollLeft = 0; });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(700);
  const card = page.locator('.kb-card').first();
  const from = await card.boundingBox();
  const to = await created.boundingBox();
  await page.mouse.move((from?.x ?? 0) + 60, (from?.y ?? 0) + 30);
  await page.mouse.down();
  await page.mouse.move((from?.x ?? 0) + 90, (from?.y ?? 0) + 40, { steps: 4 });
  await page.mouse.move((to?.x ?? 0) + (to?.width ?? 0) / 2, (to?.y ?? 0) + 160, { steps: 12 });
  await page.mouse.up();
  await expect(created.locator('.kb-count')).toHaveText('1');

  await page.reload();
  await expect(page.getByRole('region', { name: 'Etapa Atendimento VIP' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Etapa Visita técnica' }).locator('.kb-count')).toHaveText('1');
});

test('o CRM do arquiteto tem as mesmas opções e o topo se reorganiza no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./painel/profissional/crm');
  await expect(page.getByRole('heading', { name: 'CRM', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Etapa Em conversa' }).getByRole('button', { name: 'Adicionar novo em Em conversa' })).toHaveCount(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
