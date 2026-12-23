import { expect as baseExpect, test, type Page } from '@playwright/test';

/* O servidor de teste compila cada rota na primeira chamada: espera até 30 s em vez de 5 s. */
const expect = baseExpect.configure({ timeout: 30_000 });
test.describe.configure({ timeout: 120_000 });

/*
 * Cadastro por tipo de conta e passo a passo obrigatório, com a API e o banco de verdade
 * (banco descartável gplus_e2e, veja playwright.api.config.ts).
 */
const API = process.env.E2E_API ?? 'http://localhost:3107';
const SITE = process.env.E2E_SITE ?? 'http://localhost:3108';
const PASSWORD = 'Senha-Teste-2026';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const TEXT = 'Texto de apresentação com bem mais de quarenta caracteres para passar na validação.';
const unique = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

async function signUp(page: Page, type: 'Cliente' | 'Arquiteto' | 'Lojista', user: string, name: string) {
  await page.goto('./cadastro');
  await expect(page.getByRole('group', { name: 'Tipo de conta' })).toBeVisible();
  await expect(page.getByLabel('Nome completo')).toHaveCount(0); // o formulário só aparece depois de escolher o tipo
  await page.getByRole('button', { name: type, exact: true }).click();
  await page.getByLabel('Nome completo').fill(name);
  await page.getByLabel('E-mail ou usuário').fill(user);
  await page.getByPlaceholder('Mínimo de 8 caracteres').fill(PASSWORD);
  await page.getByRole('button', { name: /Criar conta/ }).click();
}

async function pick(page: Page, label: RegExp, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('lojista: escolhe o tipo, preenche o passo a passo, o painel só abre no fim e a loja nasce verificada', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  const user = unique('lojista-e2e');
  await signUp(page, 'Lojista', user, 'Ana Souza');

  /* primeiro acesso: só o modal, o resto do painel não abre */
  await expect(page).toHaveURL(/\/painel\/lojista/);
  await expect(page.getByText('Complete o cadastro da sua loja')).toBeVisible();
  await expect(page.getByText(/Passo 1 de 4: Sua loja/)).toBeVisible();
  for (const blocked of ['./painel/lojista/leads', './painel/lojista/produtos', './painel/profissional', './painel/cliente']) {
    await page.goto(blocked);
    await expect(page.getByTestId('onboarding-gate')).toBeVisible();
    await expect(page).toHaveURL(/\/painel\/lojista/);
  }
  const pending = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(pending.role).toBe('LOJISTA');
  expect(pending.onboarding).toEqual({ required: true, type: 'LOJISTA' });

  /* passo 1: o botão não avança com campos vazios */
  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText('Preencha o nome da loja.')).toBeVisible();
  const storeName = unique('Casa Aurora');
  await page.getByLabel(/Nome da loja/).fill(storeName);
  await pick(page, /^Categoria/, 'Decoração');
  await page.getByLabel(/Sobre a loja/).fill(TEXT);
  await page.getByRole('button', { name: /Continuar/ }).click();

  /* passo 2 */
  await expect(page.getByText(/Passo 2 de 4: Contato e endereço/)).toBeVisible();
  await page.getByLabel(/Responsável/).fill('Ana Souza');
  await page.getByLabel(/Telefone ou WhatsApp/).fill('(91) 99999-1234');
  await page.getByLabel(/Endereço/).fill('Av. Nazaré, 100, Nazaré');
  await page.getByLabel(/^Cidade/).fill('Belém');
  await pick(page, /^Estado/, 'PA');
  await page.getByRole('button', { name: /Continuar/ }).click();

  /* passo 3: logo e foto (a imagem é reduzida no navegador) */
  await expect(page.getByText(/Passo 3 de 4: Logo e foto/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText('Preencha o logo.')).toBeVisible();
  await page.locator('#onb-logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#onb-img').setInputFiles({ name: 'loja.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText(/Prévia: Logo da loja/)).toBeVisible();
  await expect(page.getByAltText(/Prévia: Foto da loja/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();

  /* revisão e conclusão */
  await expect(page.getByText(/Passo 4 de 4: Revisão/)).toBeVisible();
  await expect(page.getByText(storeName)).toBeVisible();
  await page.getByRole('button', { name: /Concluir cadastro/ }).click();
  await expect(page.getByText('Cadastro concluído!')).toBeVisible();
  await page.getByRole('button', { name: /Ir para o meu painel/ }).click();
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);
  await expect(page.locator('#root main').first()).toBeVisible();

  /* no banco: loja da própria conta, com o selo Verificado */
  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me.onboarding.required).toBe(false);
  expect(me.storeSlug).toBeTruthy();
  const store = await (await page.request.get(`${API}/api/v1/stores/${me.storeSlug}`)).json();
  expect(store).toMatchObject({ name: storeName, segment: 'Decoração', city: 'Belém · PA', phone: '(91) 99999-1234' });
  expect(store._meta.verified).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('arquiteto: passo a passo com os dados do perfil e o perfil entra na vitrine com o selo', async ({ page }) => {
  const user = unique('arq-e2e');
  await signUp(page, 'Arquiteto', user, 'Clara Nogueira');
  await expect(page).toHaveURL(/\/painel\/profissional/);
  await expect(page.getByText('Complete o seu perfil profissional')).toBeVisible();
  await expect(page.getByLabel(/Nome profissional/)).toHaveValue('Clara Nogueira');
  await page.goto('./painel/profissional/crm');
  await expect(page.getByTestId('onboarding-gate')).toBeVisible();

  await pick(page, /^Formação/, 'Designer de interiores');
  await pick(page, /^Conselho/, 'CAU');
  await page.getByLabel(/Número do registro/).fill('A123456-7');
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 2 de 4: Atuação/)).toBeVisible();
  await pick(page, /^Especialidade/, 'Interiores');
  await page.getByLabel(/^Cidade/).fill('Belém');
  await pick(page, /^Estado/, 'PA');
  await page.getByLabel(/Sobre você/).fill(TEXT);
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 3 de 4: Contato e fotos/)).toBeVisible();
  await page.getByLabel(/Telefone ou WhatsApp/).fill('91988887777');
  await page.locator('#onb-img').setInputFiles({ name: 'eu.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#onb-cover').setInputFiles({ name: 'capa.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText(/Prévia: Foto de capa/)).toBeVisible();
  await expect(page.getByAltText(/Prévia: Sua foto/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByRole('button', { name: /Concluir cadastro/ }).click();
  await expect(page.getByText('Cadastro concluído!')).toBeVisible();
  await page.getByRole('button', { name: /Ir para o meu painel/ }).click();
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);

  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me.professionalSlug).toBeTruthy();
  const pro = await (await page.request.get(`${API}/api/v1/professionals/${me.professionalSlug}`)).json();
  expect(pro).toMatchObject({ name: 'Clara Nogueira', role: 'Designer de interiores', cau: 'CAU A123456-7', place: 'Belém · PA' });
  expect(pro._meta.verified).toBe(true);
});

test('cliente: cria a conta e entra direto no painel, sem passo a passo', async ({ page }) => {
  await signUp(page, 'Cliente', unique('cli-e2e'), 'Mariana Costa');
  await expect(page).toHaveURL(/\/painel\/cliente/);
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);
  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me.role).toBe('CLIENTE');
  expect(me.onboarding).toEqual({ required: false, type: null });
});

test('segurança: ninguém vira administração, colaborador ou parceiro pelo cadastro', async ({ page }) => {
  await signUp(page, 'Cliente', unique('seg-e2e'), 'Pessoa Curiosa');
  await expect(page).toHaveURL(/\/painel\/cliente/);
  for (const type of ['ADMIN', 'COLABORADOR', 'PARCEIRO']) {
    const res = await page.request.post(`${API}/api/v1/me/account-type`, { data: { type }, headers: { Origin: SITE } });
    expect(res.status(), type).toBe(400);
  }
  const forced = await page.request.post(`${API}/api/auth/sign-up/email`, { data: { name: 'X', email: `${unique('forca')}@gplus.local`, password: PASSWORD, role: 'ADMIN' }, headers: { Origin: SITE } });
  if (forced.ok()) expect((await (await page.request.get(`${API}/api/v1/me`)).json()).role).not.toBe('ADMIN');
  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me.role).toBe('CLIENTE');
});
