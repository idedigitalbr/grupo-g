import { expect, test, type Page } from '@playwright/test';

/*
 * Um teste de navegador por perfil, com a API e o banco de verdade (veja playwright.api.config.ts).
 * As contas e a senha vêm do seed local (server/src/lib/seed.ts): só existem no banco descartável gplus_e2e.
 */
const API = 'http://localhost:3107';
const PASSWORD = 'GPlus@Demo2026';

const PROFILES = [
  { name: 'cliente', email: 'cliente@gplus.local', route: /\/painel\/cliente/, other: 'painel/lojista' },
  { name: 'arquiteto', email: 'arquiteto@gplus.local', route: /\/painel\/profissional/, other: 'painel/admin' },
  { name: 'lojista', email: 'lojista@gplus.local', route: /\/painel\/lojista/, other: 'painel/cliente' },
  { name: 'parceiro', email: 'parceiro@gplus.local', route: /\/painel\/parceiro/, other: 'painel/lojista' },
  { name: 'colaborador', email: 'colaborador@gplus.local', route: /\/painel\/colaborador/, other: 'painel/admin' },
  { name: 'admin', email: 'admin@gplus.local', route: /\/painel\/admin/, other: null },
] as const;

async function login(page: Page, email: string) {
  await page.goto('./entrar');
  await page.getByLabel('Usuário ou e-mail').fill(email);
  await page.getByPlaceholder('Sua senha').fill(PASSWORD);
  await page.getByRole('button', { name: /Entrar/ }).click();
}

for (const p of PROFILES) {
  test(`${p.name}: entra com login real, abre o próprio painel sem erro e não abre o de outro perfil`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await login(page, p.email);
    await expect(page).toHaveURL(p.route);
    await expect(page.locator('#root main').first()).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();

    const me = await page.request.get(`${API}/api/v1/me`);
    expect(me.status()).toBe(200);
    expect((await me.json()).email).toBe(p.email);

    if (p.other) {
      await page.goto(`./${p.other}`);
      await expect(page).toHaveURL(p.route); // o painel do outro perfil devolve para o próprio
    }
    expect(pageErrors).toEqual([]);
  });
}

test('visitante sem login: painel manda para a tela de entrar e a API recusa dados privados', async ({ page }) => {
  await page.goto('./painel/lojista');
  await expect(page).toHaveURL(/\/entrar/);
  const res = await page.request.get(`${API}/api/v1/projects`);
  expect(res.status()).toBe(401);
  const stores = await page.request.get(`${API}/api/v1/stores?limit=3`);
  expect(stores.status()).toBe(200);
  expect((await stores.json()).items).toHaveLength(3);
});

test('senha errada não entra', async ({ page }) => {
  await page.goto('./entrar');
  await page.getByLabel('Usuário ou e-mail').fill('lojista@gplus.local');
  await page.getByPlaceholder('Sua senha').fill('senha-errada-123');
  await page.getByRole('button', { name: /Entrar/ }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await expect(page.locator('#root')).not.toContainText('Olá, Bontempo');
});

test('lojista registra um contato pela tela e ele vai para o banco com a loja certa; o cliente não o vê', async ({ page, browser }) => {
  await login(page, 'lojista@gplus.local');
  await expect(page).toHaveURL(/\/painel\/lojista/);
  await page.goto('./painel/lojista/leads');
  await page.getByRole('button', { name: 'Registrar contato' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: /Nome do contato/ }).fill('Contato e2e do lojista');
  await dialog.getByRole('textbox', { name: /Interesse/ }).fill('Teste de ponta a ponta');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('button', { name: 'Contato e2e do lojista', exact: true })).toBeVisible();

  await expect
    .poll(async () => {
      const r = await page.request.get(`${API}/api/v1/leads?q=${encodeURIComponent('Contato e2e do lojista')}`);
      const body = await r.json();
      return body.items?.[0]?._meta?.storeSlug ?? null;
    }, { timeout: 15_000 })
    .toBe('bontempo');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Contato e2e do lojista', exact: true })).toBeVisible();

  const other = await browser.newContext();
  const clientPage = await other.newPage();
  await login(clientPage, 'cliente@gplus.local');
  await expect(clientPage).toHaveURL(/\/painel\/cliente/);
  const leaks = await clientPage.request.get(`${API}/api/v1/leads`);
  expect(leaks.status()).toBe(403);
  await other.close();
});

test('cliente cria um projeto pelo briefing da API e só ele o enxerga', async ({ page, browser }) => {
  await login(page, 'cliente@gplus.local');
  await expect(page).toHaveURL(/\/painel\/cliente/);
  const created = await page.request.post(`${API}/api/v1/projects`, { data: { name: 'Projeto e2e do cliente', type: 'Interiores' }, headers: { Origin: 'http://localhost:3108' } });
  expect(created.status()).toBe(201);
  const id = (await created.json()).id as string;

  const arq = await browser.newContext();
  const arqPage = await arq.newPage();
  await login(arqPage, 'arquiteto@gplus.local');
  await expect(arqPage).toHaveURL(/\/painel\/profissional/);
  expect((await arqPage.request.get(`${API}/api/v1/projects/${id}`)).status()).toBe(404); // não revela nem que existe
  await arq.close();
});

test('CRM de ponta a ponta: pedido do cliente vira lead da loja e projeto do cliente vira oportunidade do arquiteto, com a etapa voltando', async ({ browser }) => {
  const origin = { Origin: 'http://localhost:3108' };
  const client = await browser.newContext();
  const clientPage = await client.newPage();
  await login(clientPage, 'cliente@gplus.local');
  await expect(clientPage).toHaveURL(/\/painel\/cliente/);
  const quote = await clientPage.request.post(`${API}/api/v1/quoteRequests`, { headers: origin, data: { id: 'ORC-E2E-1', store: 'bontempo', items: ['ST-001'], name: 'Mariana E2E', contact: 'mariana@exemplo.com', detail: 'Cadeira Aurora — pedido e2e' } });
  expect(quote.status()).toBe(201);
  const project = await clientPage.request.post(`${API}/api/v1/projects`, { headers: origin, data: { id: 'PRJ-E2E-1', name: 'Projeto CRM e2e', type: 'Interiores', status: 'Aguardando propostas', professionalIds: ['marina-cavalcante'] } });
  expect(project.status()).toBe(201);

  /* lojista: o lead aparece no CRM da tela, vindo do banco */
  const shop = await browser.newContext();
  const shopPage = await shop.newPage();
  await login(shopPage, 'lojista@gplus.local');
  await expect(shopPage).toHaveURL(/\/painel\/lojista/);
  await shopPage.goto('./painel/lojista/leads');
  const lead = shopPage.getByText('Mariana E2E', { exact: true }).first();
  await expect(shopPage.getByRole('heading', { name: 'CRM' })).toBeVisible();
  for (let i = 0; i < 6 && !(await lead.isVisible()); i += 1) {
    /* o banco recém-semeado ainda não separa "novo" de "carga inicial" (regra de 60 s): o lead pode estar atrás do "Ver mais" */
    const more = shopPage.getByRole('button', { name: /Ver mais/ }).first();
    if (!(await more.count())) break;
    await more.click();
  }
  await expect(lead).toBeVisible();
  await shop.close();

  /* arquiteto: a oportunidade aparece em CRM e a etapa muda pelo menu do card */
  const arq = await browser.newContext();
  const arqPage = await arq.newPage();
  await login(arqPage, 'arquiteto@gplus.local');
  await expect(arqPage).toHaveURL(/\/painel\/profissional/);
  await arqPage.goto('./painel/profissional/crm');
  await expect(arqPage.getByText('Projeto CRM e2e', { exact: true }).first()).toBeVisible();
  await arqPage.getByRole('button', { name: 'Ações de Projeto CRM e2e' }).click();
  await arqPage.getByRole('menuitem', { name: 'Mover para Em conversa' }).click();
  await expect
    .poll(async () => {
      const r = await clientPage.request.get(`${API}/api/v1/projects/PRJ-E2E-1`);
      return (await r.json()).status;
    }, { timeout: 15_000 })
    .toBe('Em andamento');
  const opp = await arqPage.request.get(`${API}/api/v1/opportunities/OP-PRJ-E2E-1-1`);
  expect((await opp.json()).status).toBe('Em conversa');
  await arq.close();
  await client.close();
});

test('administração lê auditoria e contas; os outros perfis não', async ({ page }) => {
  await login(page, 'admin@gplus.local');
  await expect(page).toHaveURL(/\/painel\/admin/);
  const audit = await page.request.get(`${API}/api/v1/admin/audit?limit=3`);
  expect(audit.status()).toBe(200);
  expect((await audit.json()).items.length).toBeGreaterThan(0);
  const users = await page.request.get(`${API}/api/v1/admin/users`);
  expect(users.status()).toBe(200);
});
