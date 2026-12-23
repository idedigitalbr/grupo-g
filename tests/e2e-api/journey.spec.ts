import { expect as baseExpect, test, type APIRequestContext, type Page } from '@playwright/test';

/*
 * Jornada completa com API e banco de verdade (banco descartável, veja playwright.api.config.ts):
 * cadastro → passo a passo → painel → edição → envio de imagem → vitrine pública → sair e entrar de novo → isolamento.
 * Para apontar para um servidor já ligado: E2E_API e E2E_SITE (use só um banco descartável, nunca produção).
 */
const expect = baseExpect.configure({ timeout: 30_000 });
test.describe.configure({ timeout: 180_000 });

const API = process.env.E2E_API ?? 'http://localhost:3107';
const SITE = process.env.E2E_SITE ?? 'http://localhost:3108';
const PASSWORD = 'Senha-Teste-2026';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const TEXT = 'Texto de apresentação com bem mais de quarenta caracteres para passar na validação.';
const unique = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
const ORIGIN = { Origin: SITE };

async function signUp(page: Page, type: 'Arquiteto' | 'Lojista', user: string, name: string) {
  await page.goto('./cadastro');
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

async function login(page: Page, user: string) {
  await page.goto('./entrar');
  await page.getByLabel('Usuário ou e-mail').fill(user);
  await page.getByPlaceholder('Sua senha').fill(PASSWORD);
  await page.getByRole('button', { name: /Entrar/ }).click();
}

/** Sai de verdade: encerra a sessão no servidor e apaga o que o navegador guarda. */
async function logout(page: Page) {
  const res = await page.request.post(`${API}/api/auth/sign-out`, { headers: ORIGIN, data: {} });
  expect(res.ok()).toBe(true);
  await page.context().clearCookies();
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
}

async function onboardStore(page: Page, storeName: string, owner: string) {
  await expect(page.getByText('Complete o cadastro da sua loja')).toBeVisible();
  await page.getByLabel(/Nome da loja/).fill(storeName);
  await pick(page, /^Categoria/, 'Decoração');
  await page.getByLabel(/Sobre a loja/).fill(TEXT);
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByLabel(/Responsável/).fill(owner);
  await page.getByLabel(/Telefone ou WhatsApp/).fill('(91) 99999-1234');
  await page.getByLabel(/Endereço/).fill('Av. Nazaré, 100, Nazaré');
  await page.getByLabel(/^Cidade/).fill('Belém');
  await pick(page, /^Estado/, 'PA');
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.locator('#onb-logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#onb-img').setInputFiles({ name: 'loja.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText(/Prévia: Foto da loja/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByRole('button', { name: /Concluir cadastro/ }).click();
  await expect(page.getByText('Cadastro concluído!')).toBeVisible();
  await page.getByRole('button', { name: /Ir para o meu painel/ }).click();
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);
}

async function onboardArchitect(page: Page) {
  await expect(page.getByText('Complete o seu perfil profissional')).toBeVisible();
  await pick(page, /^Formação/, 'Designer de interiores');
  await pick(page, /^Conselho/, 'CAU');
  await page.getByLabel(/Número do registro/).fill('A123456-7');
  await page.getByRole('button', { name: /Continuar/ }).click();
  await pick(page, /^Especialidade/, 'Interiores');
  await page.getByLabel(/^Cidade/).fill('Belém');
  await pick(page, /^Estado/, 'PA');
  await page.getByLabel(/Sobre você/).fill(TEXT);
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByLabel(/Telefone ou WhatsApp/).fill('91988887777');
  await page.locator('#onb-img').setInputFiles({ name: 'eu.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#onb-cover').setInputFiles({ name: 'capa.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByAltText(/Prévia: Sua foto/)).toBeVisible();
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByRole('button', { name: /Concluir cadastro/ }).click();
  await expect(page.getByText('Cadastro concluído!')).toBeVisible();
  await page.getByRole('button', { name: /Ir para o meu painel/ }).click();
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);
}

const get = async (request: APIRequestContext, path: string) => (await request.get(`${API}${path}`)).json();

test('lojista: edita a vitrine pelo painel, envia imagem, aparece na vitrine pública, persiste ao sair e entrar e ninguém mais consegue alterar', async ({ page, browser }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  const user = unique('lojista-jor');
  const storeName = unique('Casa Jornada');
  await signUp(page, 'Lojista', user, 'Ana Souza');
  await onboardStore(page, storeName, 'Ana Souza');

  const me = await get(page.request, '/api/v1/me');
  const slug = me.storeSlug as string;
  expect(slug).toBeTruthy();

  /* edição pelo painel "Minha vitrine" */
  const newName = `${storeName} Atelier`;
  const newText = 'Nova apresentação da loja, escrita pelo painel, com mais de quarenta caracteres para valer.';
  await page.goto('./painel/lojista/vitrine');
  await expect(page.getByRole('heading', { name: 'Minha vitrine' })).toBeVisible();
  await page.getByLabel('Nome público').fill(newName);
  await page.getByLabel('Sobre a loja').fill(newText);
  await page.getByLabel('Instagram').fill('@casajornada');
  const photo = page.locator('form input[type=file]').last();
  await photo.setInputFiles({ name: 'nova-foto.png', mimeType: 'image/png', buffer: PNG });
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText(/Vitrine salva/)).toBeVisible();

  const saved = await get(page.request, `/api/v1/stores/${slug}`);
  expect(saved).toMatchObject({ name: newName, description: newText, instagram: '@casajornada' });
  expect(String(saved.img)).toContain('/api/v1/files/'); // a foto nova foi para o servidor, não ficou só no navegador
  expect(saved._meta.verified).toBe(true);

  /* visitante anônimo: a página pública e o diretório mostram os dados do banco */
  const guest = await browser.newContext({ baseURL: `${SITE}/grupo-g/` });
  const visitor = await guest.newPage();
  const visitorErrors: string[] = [];
  visitor.on('pageerror', (e) => visitorErrors.push(e.message));
  const visitorConsole: string[] = [];
  visitor.on('console', (m) => { if (m.type() === 'error') visitorConsole.push(m.text()); });
  await visitor.goto(`./lojas/${slug}`);
  await expect(visitor.getByRole('heading', { name: newName }).first()).toBeVisible();
  /* contato e endereço são os da própria loja (do cadastro), nunca os exemplos fixos de outras lojas */
  const sidebar = visitor.getByRole('complementary', { name: /localização e contato/ });
  await expect(sidebar).toContainText('(91) 99999-1234');
  await expect(sidebar).toContainText('Av. Nazaré, 100, Nazaré, Belém');
  /* nada de vitrine de exemplo numa loja do banco: sem produtos, cupons, tour nem avaliações inventados */
  const main = visitor.locator('#root');
  for (const demo of ['Porcelanato Marmorizado', 'Tour pela', 'GPLUS5OFF', 'avaliações', 'Consultoria de Interiores']) {
    await expect(main).not.toContainText(demo);
  }
  for (const demo of ['99123-4567', '3344-7788', 'Umarizal', 'Ananindeua', 'Batista Campos', `contato@${slug}.com.br`, 'Diferenciais da loja']) {
    await expect(sidebar).not.toContainText(demo);
  }
  const listing = await get(visitor.request, '/api/v1/stores?limit=100');
  expect(listing.items.some((s: { id: string }) => s.id === slug)).toBe(true);
  const img = await visitor.request.get(String(saved.img).startsWith('http') ? String(saved.img) : `${API}${saved.img}`);
  expect(img.status()).toBe(200); // imagem pública, sem login
  expect(img.headers()['content-type']).toMatch(/image\//);
  expect(visitorErrors).toEqual([]);
  expect(visitorConsole, 'visitante não deve ter erro no console (nem 401 do /me)').toEqual([]);

  /* sair e entrar de novo: tudo continua no banco e na tela */
  await logout(page);
  expect((await page.request.get(`${API}/api/v1/me`)).status()).toBe(401);
  await page.goto('./painel/lojista/vitrine');
  await expect(page).toHaveURL(/\/entrar/);
  await login(page, user);
  await expect(page).toHaveURL(/\/painel\/lojista/);
  await expect(page.getByTestId('onboarding-gate')).toHaveCount(0);
  await page.goto('./painel/lojista/vitrine');
  await expect(page.getByLabel('Nome público')).toHaveValue(newName);
  await expect(page.getByLabel('Sobre a loja')).toHaveValue(newText);

  /* isolamento: outro lojista, um arquiteto, um cliente e um visitante não alteram esta loja */
  const other = await browser.newContext({ baseURL: `${SITE}/grupo-g/` });
  const otherPage = await other.newPage();
  await signUp(otherPage, 'Lojista', unique('lojista-outro'), 'Outro Lojista');
  await onboardStore(otherPage, unique('Outra Loja'), 'Outro Lojista');
  const hijack = await otherPage.request.patch(`${API}/api/v1/stores/${slug}`, { headers: ORIGIN, data: { name: 'Invadida' } });
  expect([403, 404]).toContain(hijack.status());
  const remove = await otherPage.request.delete(`${API}/api/v1/stores/${slug}`, { headers: ORIGIN });
  expect([403, 404]).toContain(remove.status());
  const anon = await visitor.request.patch(`${API}/api/v1/stores/${slug}`, { headers: ORIGIN, data: { name: 'Invadida' } });
  expect(anon.status()).toBe(401);
  const protectedField = await page.request.patch(`${API}/api/v1/stores/${slug}`, { headers: ORIGIN, data: { points: 99999 } });
  expect(protectedField.status()).toBe(400); // o lojista não dá pontos a si mesmo
  expect((await get(visitor.request, `/api/v1/stores/${slug}`)).name).toBe(newName);
  await other.close();
  await guest.close();
  expect(pageErrors).toEqual([]);
});

test('arquiteto: edita o perfil, publica projeto com foto no portfólio, aparece na vitrine pública, persiste ao sair e entrar e é isolado dos outros', async ({ page, browser }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  const user = unique('arq-jor');
  const name = `Clara ${unique('Nogueira')}`;
  await signUp(page, 'Arquiteto', user, name);
  await onboardArchitect(page);
  const me = await get(page.request, '/api/v1/me');
  const slug = me.professionalSlug as string;
  expect(slug).toBeTruthy();

  /* perfil */
  const newText = 'Atelier de arquitetura e interiores em Belém, com foco em projetos residenciais autorais.';
  await page.goto('./painel/profissional/perfil');
  await expect(page.getByTestId('professional-profile-editor')).toBeVisible();
  await page.getByLabel('Sobre você').fill(newText);
  await page.getByLabel('Instagram').fill('@claranogueira');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect.poll(async () => (await get(page.request, `/api/v1/professionals/${slug}`)).description).toBe(newText);

  /* portfólio */
  const projectTitle = unique('Casa Mangueiras');
  await page.goto('./painel/profissional/portfolio');
  await page.getByRole('button', { name: /Adicionar projeto/ }).first().click();
  await expect(page.getByTestId('portfolio-dialog')).toBeVisible();
  await page.locator('#pf-image').setInputFiles({ name: 'projeto.png', mimeType: 'image/png', buffer: PNG });
  await page.getByLabel('Título do projeto').fill(projectTitle);
  await page.getByLabel('Descrição').fill('Reforma completa de apartamento com integração de sala e cozinha e iluminação natural.');
  await page.getByRole('button', { name: 'Publicar projeto' }).click();
  await expect(page.getByText(/Projeto publicado/)).toBeVisible();
  await expect.poll(async () => JSON.stringify(await get(page.request, '/api/v1/portfolioProjects?limit=100'))).toContain(projectTitle);

  /* visitante anônimo */
  const guest = await browser.newContext({ baseURL: `${SITE}/grupo-g/` });
  const visitor = await guest.newPage();
  const visitorErrors: string[] = [];
  visitor.on('pageerror', (e) => visitorErrors.push(e.message));
  await visitor.goto(`./profissionais/${slug}`);
  await expect(visitor.getByRole('heading', { name }).first()).toBeVisible();
  await expect(visitor.getByText(newText).first()).toBeVisible();
  await visitor.goto(`./profissionais/${slug}/portfolio`);
  await expect(visitor.getByText(projectTitle).first()).toBeVisible();
  const pub = await get(visitor.request, '/api/v1/professionals?limit=100');
  expect(pub.items.some((p: { id: string }) => p.id === slug)).toBe(true);
  expect(visitorErrors).toEqual([]);

  /* sair e entrar de novo */
  await logout(page);
  await login(page, user);
  await expect(page).toHaveURL(/\/painel\/profissional/);
  await page.goto('./painel/profissional/perfil');
  await expect(page.getByLabel('Sobre você')).toHaveValue(newText);
  await page.goto('./painel/profissional/portfolio');
  await expect(page.getByText(projectTitle).first()).toBeVisible();

  /* isolamento: outro arquiteto não altera este perfil nem o portfólio */
  const other = await browser.newContext({ baseURL: `${SITE}/grupo-g/` });
  const otherPage = await other.newPage();
  await signUp(otherPage, 'Arquiteto', unique('arq-outro'), 'Outro Arquiteto');
  await onboardArchitect(otherPage);
  const hijack = await otherPage.request.patch(`${API}/api/v1/professionals/${slug}`, { headers: ORIGIN, data: { name: 'Invadido' } });
  expect([403, 404]).toContain(hijack.status());
  const anon = await visitor.request.patch(`${API}/api/v1/professionals/${slug}`, { headers: ORIGIN, data: { name: 'Invadido' } });
  expect(anon.status()).toBe(401);
  const protectedField = await page.request.patch(`${API}/api/v1/professionals/${slug}`, { headers: ORIGIN, data: { points: 99999 } });
  expect(protectedField.status()).toBe(400);
  expect((await get(visitor.request, `/api/v1/professionals/${slug}`)).name).toBe(name);
  await other.close();
  await guest.close();
  expect(pageErrors).toEqual([]);
});
