import { expect, test } from '@playwright/test';

test('as dicas React abrem o artigo e voltam à lista', async ({ page }) => {
  await page.goto('./#/dicas');
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Inspiração e conhecimento.' })).toBeVisible();
  await page.getByRole('link', { name: 'Ler artigo' }).first().click();
  await expect(page.getByRole('heading', { name: 'Como escolher o acabamento ideal para sua cozinha' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Como escolher o acabamento ideal para sua cozinha' })).toBeVisible();
  await page.getByRole('link', { name: '← Todas as dicas' }).click();
  await expect(page.getByRole('heading', { name: 'Inspiração e conhecimento.' })).toBeVisible();
});

test('formulário React registra suporte localmente e aparece na administração', async ({ page }) => {
  await page.goto('./#/contatos');
  await page.getByRole('textbox', { name: 'Nome *' }).fill('Teste G+');
  await page.getByRole('textbox', { name: 'E-mail *' }).fill('teste@example.com');
  await page.getByRole('textbox', { name: 'Mensagem *' }).fill('Dúvida demonstrativa sobre cadastro');
  await page.getByRole('checkbox', { name: 'Autorizo o tratamento dos dados para responder a esta solicitação.' }).check();
  await page.getByRole('button', { name: 'Registrar mensagem' }).click();
  await expect(page.locator('#toast-root')).toContainText('registrada localmente');
  await page.goto('./#/admin/suporte');
  await expect(page.locator('#app')).toContainText('Dúvida demonstrativa sobre cadastro');
  await page.reload();
  await expect(page.locator('#app')).toContainText('Dúvida demonstrativa sobre cadastro');
});

test('login demonstrativo oferece troca de perfil e menu público funciona no celular', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto('./#/entrar');
  await expect(page.getByText('Não informe dados pessoais ou senha reais.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Menu móvel' }).getByRole('link', { name: 'Soluções' })).toBeVisible();
  await page.getByRole('button', { name: 'Fechar menu' }).click();
  await page.getByRole('button', { name: 'Escolher um perfil de demonstração' }).click();
  await expect(page.locator('#modal-root')).toContainText('Escolha um perfil');
  await page.locator('#modal-root').getByRole('link', { name: /Cliente/ }).click();
  await expect(page).toHaveURL(/#\/cliente$/);
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.locator('#root .react-panel-host .dashboard-shell')).toBeVisible();
});

test('catálogo React filtra e preserva seleção para orçamento', async ({ page }) => {
  await page.goto('./#/catalogo');
  await expect(page.locator('#app')).toBeHidden();
  await page.getByRole('textbox', { name: 'Buscar' }).fill('Cadeira Aurora');
  await expect(page.getByText('1 solução', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar Cadeira Aurora à seleção' }).click();
  await expect(page.getByRole('link', { name: 'Minha seleção (1)' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Minha seleção (1)' })).toBeVisible();
  await page.getByRole('link', { name: 'Minha seleção (1)' }).click();
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Minha seleção de orçamento.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cadeira Aurora', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Seu nome *' }).fill('Cliente Exemplo');
  await page.getByRole('textbox', { name: 'Contato *' }).fill('cliente@example.com');
  await page.getByRole('textbox', { name: 'Descrição do projeto *' }).fill('Cadeira para sala demonstrativa');
  await page.getByRole('checkbox', { name: 'Autorizo compartilhar meus dados com as lojas selecionadas.' }).check();
  await page.getByRole('button', { name: 'Enviar solicitações de orçamento' }).click();
  await expect(page).toHaveURL(/#\/cliente\/orcamentos$/);
  await expect(page.locator('#root .react-panel-host')).toContainText('Cadeira Aurora');
  await page.goto('./#/admin/leads');
  await expect(page.locator('#root .react-panel-host')).toContainText('Cadeira para sala demonstrativa');
});

test('diretório React filtra, favorita e mantém o mapa e perfil conectados', async ({ page }) => {
  await page.goto('./#/lojas');
  await expect(page.getByRole('heading', { name: 'Lojas e soluções' })).toBeVisible();
  await page.getByLabel('Buscar', { exact: true }).fill('Bontempo');
  await expect(page.getByRole('heading', { name: 'Bontempo Belém' })).toBeVisible();
  await page.getByRole('button', { name: 'Favoritar Bontempo Belém' }).click();
  await expect(page.getByRole('button', { name: 'Remover dos favoritos Bontempo Belém' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.getByLabel('Buscar', { exact: true }).fill('Bontempo');
  await expect(page.getByRole('button', { name: 'Remover dos favoritos Bontempo Belém' })).toBeVisible();
  await page.getByRole('button', { name: 'Visualizar no mapa' }).click();
  await expect(page.getByText('Mapa ilustrativo', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Abrir Bontempo Belém' }).click();
  await expect(page).toHaveURL(/#\/lojas\/bontempo$/);
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Bontempo Belém', level: 1 })).toBeVisible();
});

test('agenda React mantém inscrição demonstrativa após recarregar', async ({ page }) => {
  await page.goto('./#/eventos');
  await expect(page.getByRole('heading', { name: 'Encontros que aproximam.' })).toBeVisible();
  await page.getByRole('button', { name: 'Tenho interesse' }).first().click();
  await expect(page.locator('#toast-root')).toContainText('Presença confirmada');
  await page.reload();
  await page.getByRole('button', { name: 'Tenho interesse' }).first().click();
  await expect(page.locator('#toast-root')).toContainText('já foi confirmada');
});

test('benefícios, campanhas e Connect aparecem no React', async ({ page }) => {
  for (const [path, heading] of [
    ['beneficios', 'Vantagens que fazem parte da rede.'],
    ['campanhas', 'Campanhas e oportunidades.'],
    ['connect', 'Relacionamento que continua depois do encontro.'],
    ['business', 'Mais oportunidades para quem projeta, fornece e realiza.'],
  ]) {
    await page.goto(`./#/${path}`);
    await expect(page.locator('#app')).toBeHidden();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('perfil React registra contato que aparece no CRM legado', async ({ page }) => {
  await page.goto('./#/lojas/bontempo');
  await expect(page.getByRole('heading', { name: 'Bontempo Belém', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Solicitar contato' }).click();
  const modal = page.locator('#modal-root');
  await expect(modal.getByRole('heading', { name: 'Solicitar contato da loja' })).toBeVisible();
  await modal.getByLabel('Seu nome').fill('Cliente Teste');
  await modal.getByLabel('E-mail ou telefone').fill('cliente@example.com');
  await modal.getByLabel('Mensagem').fill('Projeto de cozinha demonstrativo');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('#toast-root')).toContainText('Solicitação de contato enviada');
  await page.goto('./#/lojista/leads');
  await expect(page.locator('#app')).toContainText('Projeto de cozinha demonstrativo');
  await page.reload();
  await expect(page.locator('#app')).toContainText('Projeto de cozinha demonstrativo');
});

test('abas de loja e profissional preservam navegação para produtos e portfólio', async ({ page }) => {
  await page.goto('./#/lojas/bontempo/produtos');
  await expect(page.getByRole('heading', { name: 'Produtos e serviços', level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cozinha planejada Linha Studio', exact: true })).toBeVisible();
  await page.goto('./#/profissionais/marina-cavalcante/portfolio');
  await expect(page.getByRole('heading', { name: 'Projetos e referências', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Apartamento integrado' })).toBeVisible();
  await page.getByRole('button', { name: 'Solicitar orçamento' }).first().click();
  await expect(page).toHaveURL(/#\/cliente\/projetos\/novo$/);
});

test('home React busca do hero até o catálogo e preserva a vitrine', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.getByRole('heading', { name: /Seu projeto,\s*novas possibilidades/ })).toBeVisible();
  await expect(page.locator('#root > main.pg-home .pg-categories a')).toHaveCount(8);
  await expect(page.locator('#root > main.pg-home .pg-product').first()).toBeVisible();
  await page.locator('#react-home-search').fill('cadeira');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/#\/catalogo\?q=cadeira$/);
  await expect(page.getByRole('heading', { name: 'Encontre a solução ideal.' })).toBeVisible();
  await expect(page.locator('#root #react-catalog-query')).toHaveValue('cadeira');
});

test('paineis internos rodam dentro do React e navegam na SPA', async ({ page }) => {
  const routes = ['/cliente', '/profissional', '/lojista', '/parceiro', '/colaborador', '/admin', '/orcamento', '/validar-cupom'];
  for (const route of routes) {
    await page.goto(`./#${route}`);
    await expect(page.locator('#app')).toBeHidden();
    const host = page.locator('#root .react-panel-host');
    await expect(host).toBeVisible();
    await expect
      .poll(async () => (await host.textContent())?.trim().length ?? 0, { timeout: 10000 })
      .toBeGreaterThan(80);
  }

  await page.goto('./#/admin');
  const host = page.locator('#root .react-panel-host');
  await expect
    .poll(async () => (await host.textContent())?.trim().length ?? 0, { timeout: 10000 })
    .toBeGreaterThan(80);
  await page.locator('#root a[href="#/admin/usuarios"]:visible').first().click();
  await expect(page).toHaveURL(/#\/admin\/usuarios$/);
  await expect(host).toBeVisible();
});

test('cabeçalho e rodapé públicos seguem o visual compacto com busca e links legais', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./#/lojas');
  const header = page.locator('#root > header.gph-header');
  await expect(header).toBeVisible();
  await expect(header).toHaveCSS('height', '52px');
  await expect(header).toHaveCSS('background-color', 'rgb(14, 13, 11)');
  const nav = header.getByRole('navigation', { name: 'Navegação principal' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText(['Grupo G+', 'Soluções', 'Lojas', 'Arquitetos']);
  await expect(header.locator('.gph-caret')).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Painéis' })).toHaveCount(0);
  await expect(header.getByRole('link', { name: 'Grupo G+ — Início' })).toHaveAttribute('href', '#/');
  const layout = await header.evaluate((el) => {
    const rect = (selector: string) => el.querySelector(selector)!.getBoundingClientRect();
    const inner = el.querySelector('.gph-inner')!;
    const style = getComputedStyle(inner);
    const innerRect = inner.getBoundingClientRect();
    const padLeft = parseFloat(style.paddingLeft);
    const padRight = parseFloat(style.paddingRight);
    const brand = rect('.gph-brand');
    const navRect = rect('.gph-nav');
    const right = rect('.gph-right');
    return {
      brandLeft: Math.round(brand.left),
      expectedLeft: Math.round(innerRect.left + padLeft),
      rightEdge: Math.round(right.right),
      expectedRight: Math.round(innerRect.right - padRight),
      navCenter: Math.round(navRect.left + navRect.width / 2),
      containerCenter: Math.round(innerRect.left + innerRect.width / 2),
    };
  });
  expect(layout.brandLeft).toBe(layout.expectedLeft);
  expect(layout.rightEdge).toBe(layout.expectedRight);
  expect(layout.navCenter).toBe(layout.containerCenter);
  const search = header.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' });
  await search.fill('Bontempo');
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/catalogo\?q=Bontempo$/);
  await expect(header).toBeVisible();
  const footer = page.locator('#root > footer.gpf-footer');
  await expect(footer.getByText('Plataforma oficial')).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('href', '#/termos');
  await expect(footer.getByRole('link', { name: 'Privacidade (LGPD)' })).toHaveAttribute('href', '#/privacidade');
});
