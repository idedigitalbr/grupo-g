import { expect as baseExpect, test, type Browser, type Page } from '@playwright/test';

/* O servidor de teste compila cada rota na primeira chamada: espera até 30 s em vez de 5 s. */
const expect = baseExpect.configure({ timeout: 30_000 });
test.describe.configure({ timeout: 180_000 });

/*
 * Parceiro e colaborador: cadastro próprio, passo a passo, espera da aprovação, aprovação pela administração,
 * edição dos próprios dados e persistência depois de sair e entrar (API e banco de verdade, gplus_e2e).
 */
const API = process.env.E2E_API ?? 'http://localhost:3107';
const SITE = process.env.E2E_SITE ?? 'http://localhost:3108';
const PASSWORD = 'Senha-Teste-2026';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'GPlus@Demo2026';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const TEXT = 'Texto de apresentação com bem mais de quarenta caracteres para passar na validação.';
const unique = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

async function signUp(page: Page, type: 'Parceiro' | 'Colaborador', user: string, name: string) {
  await page.goto('./cadastro');
  await expect(page.getByRole('group', { name: 'Tipo de conta' })).toBeVisible();
  await page.getByRole('button', { name: type, exact: true }).click();
  await page.getByLabel('Nome completo').fill(name);
  await page.getByLabel('E-mail ou usuário').fill(user);
  await page.getByPlaceholder('Mínimo de 8 caracteres').fill(PASSWORD);
  await page.getByRole('button', { name: /Criar conta/ }).click();
}

async function signIn(page: Page, user: string, password: string) {
  await page.goto('./entrar');
  await page.getByLabel('Usuário ou e-mail').fill(user);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: /Entrar/ }).click();
}

async function pick(page: Page, label: RegExp, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** Administração em outra janela de navegador (outra sessão), para aprovar o cadastro. */
async function adminPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await signIn(page, 'admin', DEMO_PASSWORD);
  await expect(page).toHaveURL(/\/painel\/admin/);
  return page;
}

async function approveInAdmin(admin: Page, tab: 'Parceiros' | 'Colaboradores', name: string) {
  await admin.goto('./painel/admin/aprovacoes');
  await admin.getByRole('tab', { name: tab }).click();
  const row = admin.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  await expect(row.getByText('Em análise')).toBeVisible();
  await row.getByRole('button', { name: 'Aprovar' }).click();
  await expect(admin.getByRole('row').filter({ hasText: name }).getByText(/Ativo|Aprovado/)).toBeVisible();
}

test('parceiro: cadastro em passo a passo, espera a aprovação, a equipe aprova e a vantagem entra no Clube', async ({ page, browser, baseURL }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  const user = unique('parceiro-e2e');
  const name = unique('Padaria Aurora');
  await signUp(page, 'Parceiro', user, 'Ana Souza');

  /* primeiro acesso: só o passo a passo; o painel e os outros painéis não abrem */
  await expect(page).toHaveURL(/\/painel\/parceiro/);
  await expect(page.getByText('Cadastre o seu estabelecimento')).toBeVisible();
  await expect(page.getByText(/Passo 1 de 5: Seu estabelecimento/)).toBeVisible();
  for (const blocked of ['./painel/parceiro/beneficios', './painel/lojista', './painel/admin']) {
    await page.goto(blocked);
    await expect(page.getByTestId('onboarding-gate')).toBeVisible();
  }
  const early = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(early).toMatchObject({ role: 'PARCEIRO', onboarding: { required: true, type: 'PARCEIRO' } });

  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText('Preencha o nome do estabelecimento.')).toBeVisible();
  await page.getByLabel(/Nome do estabelecimento/).fill(name);
  await pick(page, /^Categoria/, 'Gastronomia');
  await page.getByLabel(/Sobre o estabelecimento/).fill(TEXT);
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 2 de 5: Contato e endereço/)).toBeVisible();
  await page.getByLabel(/Responsável/).fill('Ana Souza');
  await page.getByLabel(/Telefone ou WhatsApp/).fill('(91) 99999-1234');
  await page.getByLabel(/Endereço/).fill('Av. Nazaré, 100, Nazaré');
  await page.getByLabel(/^Cidade/).fill('Belém');
  await pick(page, /^Estado/, 'PA');
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 3 de 5: Logo e foto/)).toBeVisible();
  await page.locator('#onb-logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#onb-img').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText(/Prévia: Logo/)).toBeVisible();
  await expect(page.getByAltText(/Prévia: Foto do estabelecimento/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 4 de 5: Sua vantagem/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText('Preencha o nome da vantagem.')).toBeVisible();
  await page.getByLabel(/Nome da vantagem/).fill('Pão de queijo cortesia');
  await page.getByLabel(/Regra de uso/).fill('Um pão de queijo por visita, mediante o código ativo.');
  await pick(page, /^Validade da vantagem/, '6 meses');
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 5 de 5: Revisão/)).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();
  await expect(page.getByText('6 meses')).toBeVisible();
  await page.getByRole('button', { name: /Enviar cadastro/ }).click();
  await expect(page.getByText('Cadastro enviado!')).toBeVisible();
  await page.getByRole('button', { name: /Ver a situação do cadastro/ }).click();

  /* em análise: o painel continua fechado e o servidor também trava */
  await expect(page.getByTestId('approval-pending')).toBeVisible();
  await expect(page.getByTestId('approval-status')).toHaveText('Em análise');
  await page.goto('./painel/parceiro/beneficios');
  await expect(page.getByTestId('approval-pending')).toBeVisible();
  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me.approval).toEqual({ status: 'Em análise', approved: false });
  expect(me.partnerSlug).toBeTruthy();
  expect((await page.request.post(`${API}/api/v1/benefits`, { data: { name: 'Furada', partner: name } })).status()).toBe(403);
  expect((await page.request.get(`${API}/api/v1/employeeBenefits`)).status()).toBe(403);
  const own = await (await page.request.get(`${API}/api/v1/partners/${me.partnerSlug}`)).json();
  expect(own).toMatchObject({ name, status: 'Em análise', origin: 'autocadastro', category: 'Gastronomia', place: 'Belém · PA' });
  /* tentar se aprovar sozinho é recusado */
  expect((await page.request.patch(`${API}/api/v1/partners/${me.partnerSlug}`, { data: { status: 'Ativo' } })).status()).toBe(400);

  /* sair e entrar de novo: continua em análise */
  const signedOut = page.waitForResponse((res) => res.url().includes('/api/auth/sign-out'));
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await signedOut;
  await signIn(page, user, PASSWORD);
  await expect(page.getByTestId('approval-status')).toHaveText('Em análise');

  /* a equipe G+ aprova em outra sessão */
  const admin = await adminPage(browser, baseURL);
  await approveInAdmin(admin, 'Parceiros', name);
  await admin.context().close();

  /* o parceiro atualiza a situação e o painel abre */
  await page.getByRole('button', { name: 'Atualizar situação' }).click();
  await expect(page.getByTestId('approval-pending')).toHaveCount(0);
  await expect(page.locator('#root main').first()).toBeVisible();
  const approved = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(approved.approval).toEqual({ status: 'Ativo', approved: true });
  /* a primeira vantagem está pública, sem login, e é do parceiro */
  const benefit = await (await fetch(`${API}/api/v1/benefits/BEN-${me.partnerSlug}`)).json();
  expect(benefit).toMatchObject({ name: 'Pão de queijo cortesia', partner: name, category: 'Gastronomia' });

  /* edita o próprio perfil no painel e confere que gravou no banco */
  await page.goto('./painel/parceiro/perfil');
  await expect(page.getByLabel('Nome do estabelecimento')).toHaveValue(name);
  await page.getByLabel('Instagram').fill('@padariaaurora');
  await page.getByRole('button', { name: /Salvar alterações/ }).click();
  await expect(page.getByText('Cadastro salvo no banco.')).toBeVisible();
  await page.request.post(`${API}/api/auth/sign-out`, { data: {}, headers: { Origin: SITE } });
  await signIn(page, user, PASSWORD);
  await expect(page).toHaveURL(/\/painel\/parceiro/);
  const after = await (await page.request.get(`${API}/api/v1/partners/${me.partnerSlug}`)).json();
  expect(after).toMatchObject({ instagram: '@padariaaurora', status: 'Ativo', name });
  await page.goto('./painel/parceiro/perfil');
  await expect(page.getByLabel('Instagram')).toHaveValue('@padariaaurora');
  expect(pageErrors).toEqual([]);
});

test('colaborador: pedido de acesso, espera a aprovação, a equipe aprova e os benefícios abrem', async ({ page, browser, baseURL }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  const user = unique('colab-e2e');
  const name = unique('Beatriz Teste');
  await signUp(page, 'Colaborador', user, name);

  await expect(page).toHaveURL(/\/painel\/colaborador/);
  await expect(page.getByText('Peça o seu acesso de colaborador')).toBeVisible();
  await expect(page.getByText(/Passo 1 de 3: Você e a empresa/)).toBeVisible();
  await expect(page.getByLabel(/Nome completo/)).toHaveValue(name);
  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText('Preencha a empresa vinculada.')).toBeVisible();
  await page.getByLabel(/Empresa vinculada/).fill('Empresa Participante (teste)');
  await page.getByLabel(/Cargo ou setor/).fill('Atendimento');
  await page.getByRole('button', { name: /Continuar/ }).click();

  await expect(page.getByText(/Passo 2 de 3: Contato e vínculo/)).toBeVisible();
  await page.getByLabel(/E-mail corporativo/).fill('beatriz@empresa.test');
  await page.getByLabel(/Telefone ou WhatsApp/).fill('91988887777');
  await page.getByRole('button', { name: /Continuar/ }).click();
  await expect(page.getByText(/Passo 3 de 3: Revisão/)).toBeVisible();
  await page.getByRole('button', { name: /Enviar cadastro/ }).click();
  await expect(page.getByText('Cadastro enviado!')).toBeVisible();
  await page.getByRole('button', { name: /Ver a situação do cadastro/ }).click();

  await expect(page.getByTestId('approval-status')).toHaveText('Em análise');
  const me = await (await page.request.get(`${API}/api/v1/me`)).json();
  expect(me).toMatchObject({ role: 'COLABORADOR', approval: { status: 'Em análise', approved: false } });
  expect((await page.request.get(`${API}/api/v1/employeeBenefits`)).status()).toBe(403);
  expect((await page.request.patch(`${API}/api/v1/employees/${me.employeeSlug}`, { data: { status: 'Aprovado' } })).status()).toBe(400);

  const admin = await adminPage(browser, baseURL);
  await approveInAdmin(admin, 'Colaboradores', name);
  await admin.context().close();

  await page.getByRole('button', { name: 'Atualizar situação' }).click();
  await expect(page.getByTestId('approval-pending')).toHaveCount(0);
  expect((await page.request.get(`${API}/api/v1/employeeBenefits`)).status()).toBe(200);

  await page.goto('./painel/colaborador/perfil');
  await expect(page.getByLabel(/Empresa vinculada/)).toHaveValue('Empresa Participante (teste)');
  await page.getByLabel(/Cargo ou setor/).fill('Financeiro');
  await page.getByRole('button', { name: /Salvar cadastro/ }).click();
  await expect(page.getByText('Cadastro salvo no banco.')).toBeVisible();

  /* sair e entrar: os dados continuam */
  await page.request.post(`${API}/api/auth/sign-out`, { data: {}, headers: { Origin: SITE } });
  await signIn(page, user, PASSWORD);
  await expect(page).toHaveURL(/\/painel\/colaborador/);
  const after = await (await page.request.get(`${API}/api/v1/employees/${me.employeeSlug}`)).json();
  expect(after).toMatchObject({ jobTitle: 'Financeiro', status: 'Aprovado', company: 'Empresa Participante (teste)' });
  expect(pageErrors).toEqual([]);
});

test('segurança: parceiro e colaborador não acessam o painel nem os dados um do outro, nem viram administração', async ({ page }) => {
  const user = unique('parceiro-seg');
  await signUp(page, 'Parceiro', user, 'Pessoa Curiosa');
  await expect(page.getByText('Cadastre o seu estabelecimento')).toBeVisible();
  for (const type of ['ADMIN', 'LOJISTA', 'CLIENTE']) {
    const res = await page.request.post(`${API}/api/v1/me/account-type`, { data: { type }, headers: { Origin: SITE } });
    expect([400, 403], type).toContain(res.status());
  }
  expect((await page.request.get(`${API}/api/v1/users`)).status()).toBe(403);
  expect((await page.request.get(`${API}/api/v1/admin/users`)).status()).toBe(403);
  expect((await page.request.get(`${API}/api/v1/partners/PAR-01`)).status()).toBe(404);
  expect((await (await page.request.get(`${API}/api/v1/me`)).json()).role).toBe('PARCEIRO');
});
