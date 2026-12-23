import { expect, test } from '@playwright/test';

test('as dicas React abrem o artigo e voltam à lista', async ({ page }) => {
  await page.goto('./dicas');
  await expect(page.getByRole('heading', { name: 'Inspiração e conhecimento.' })).toBeVisible();
  await page.getByRole('link', { name: 'Ler artigo' }).first().click();
  await expect(page.getByRole('heading', { name: 'Como escolher o acabamento ideal para sua cozinha' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Como escolher o acabamento ideal para sua cozinha' })).toBeVisible();
  await page.getByRole('link', { name: '← Todas as dicas' }).click();
  await expect(page.getByRole('heading', { name: 'Inspiração e conhecimento.' })).toBeVisible();
});

test('formulário React registra suporte localmente e aparece na administração', async ({ page }) => {
  await page.goto('./contatos');
  await page.getByRole('textbox', { name: 'Nome *' }).fill('Teste G+');
  await page.getByRole('textbox', { name: 'E-mail *' }).fill('teste@example.com');
  await page.getByRole('textbox', { name: 'Mensagem *' }).fill('Dúvida demonstrativa sobre cadastro');
  await page.getByRole('checkbox', { name: 'Autorizo o tratamento dos dados para responder a esta solicitação.' }).check();
  await page.getByRole('button', { name: 'Registrar mensagem' }).click();
  await expect(page.locator('#toast-root')).toContainText('registrada localmente');
  await page.goto('./painel/admin/suporte');
  await expect(page.locator('#root .react-panel-host')).toContainText('Dúvida demonstrativa sobre cadastro');
  await page.reload();
  await expect(page.locator('#root .react-panel-host')).toContainText('Dúvida demonstrativa sobre cadastro');
});

test('login demonstrativo oferece troca de perfil e menu público funciona no celular', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto('./entrar');
  await expect(page.locator('header')).toHaveCount(0);
  await page.getByLabel('Escolher um perfil de demonstração').click();
  await expect(page.getByText('Escolha com qual perfil entrar')).toBeVisible();
  await page.getByRole('link', { name: /Cliente/ }).click();
  await expect(page).toHaveURL(/\/cliente$/);
  await expect(page.locator('#root .react-panel-host .dashboard-shell')).toBeVisible();
});

test('catálogo React filtra e preserva seleção para orçamento', async ({ page }) => {
  await page.goto('./catalogo');
  await page.getByRole('textbox', { name: 'Buscar' }).fill('Cadeira Aurora');
  await expect(page.getByText('1 solução', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar Cadeira Aurora à seleção' }).click();
  await expect(page.getByRole('link', { name: 'Minha seleção (1)' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Minha seleção (1)' })).toBeVisible();
  await page.getByRole('link', { name: 'Minha seleção (1)' }).click();
  await expect(page.getByRole('heading', { name: 'Minha seleção de orçamento.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cadeira Aurora', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Seu nome *' }).fill('Cliente Exemplo');
  await page.getByRole('textbox', { name: 'Contato *' }).fill('cliente@example.com');
  await page.getByRole('textbox', { name: 'Descrição do projeto *' }).fill('Cadeira para sala demonstrativa');
  await page.getByRole('checkbox', { name: 'Autorizo compartilhar meus dados com as lojas selecionadas.' }).check();
  await page.getByRole('button', { name: 'Enviar solicitações de orçamento' }).click();
  await expect(page).toHaveURL(/\/cliente\/orcamentos$/);
  await expect(page.locator('#root .react-panel-host')).toContainText('Cadeira Aurora');
  await page.goto('./painel/admin/leads');
  await expect(page.locator('#root .react-panel-host')).toContainText('Cadeira para sala demonstrativa');
});

test('diretório React filtra e abre o perfil da loja', async ({ page }) => {
  await page.goto('./lojas');
  await expect(page.getByRole('heading', { name: 'Encontre lojas e showrooms para sua obra' })).toBeVisible();
  await page.getByLabel('Buscar lojas no diretório').fill('Bontempo');
  await expect(page.getByRole('heading', { name: 'Bontempo Belém' })).toBeVisible();
  await expect(page.getByText('1 loja e showroom encontrado', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Visitar loja' }).first().click();
  await expect(page).toHaveURL(/\/lojas\/bontempo$/);
  await expect(page.getByRole('heading', { name: 'Bontempo Belém', level: 1 })).toBeVisible();
});

test('diretório de arquitetos filtra por tipo de projeto e abre o perfil', async ({ page }) => {
  await page.goto('./profissionais');
  await expect(page.getByRole('heading', { name: 'Encontre Arquitetos para tirar seu projeto do papel' })).toBeVisible();
  await page.getByRole('button', { name: 'Reforma', exact: true }).click();
  await expect(page.locator('.gpd-pro-card').first()).toContainText('Pedro Martins');
  await page.getByRole('link', { name: 'Ver perfil de Pedro Martins' }).click();
  await expect(page).toHaveURL(/\/profissionais\/pedro-martins$/);
  await expect(page.getByRole('heading', { name: 'Pedro Martins', level: 1 })).toBeVisible();
});

test('card inteiro é clicável: clique fora do botão abre o detalhe', async ({ page }) => {
  await page.goto('./profissionais');
  const card = page.locator('.gpd-pro-card').first();
  await expect(card).toBeVisible();
  /* o link esticado cobre o card: o clique forçado cai nele, como para o usuário */
  await card.locator('h3').click({ force: true });
  await expect(page).toHaveURL(/\/profissionais\/marina-cavalcante$/);
  await expect(page.getByRole('heading', { name: 'Marina Cavalcante', level: 1 })).toBeVisible();
});

test('agenda React mantém inscrição demonstrativa após recarregar', async ({ page }) => {
  await page.goto('./eventos');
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
    await page.goto(`./${path}`);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('perfil React registra contato que aparece no CRM legado', async ({ page }) => {
  await page.goto('./lojas/bontempo');
  await expect(page.getByRole('heading', { name: 'Bontempo Belém', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /Solicitar cotação/i }).first().click();
  const modal = page.getByRole('dialog');
  await expect(modal.getByRole('heading', { name: 'Solicitar contato da loja' })).toBeVisible();
  await modal.getByLabel('Seu nome').fill('Cliente Teste');
  await modal.getByLabel('E-mail ou telefone').fill('cliente@example.com');
  await modal.getByLabel('Mensagem').fill('Projeto de cozinha demonstrativo');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.locator('#toast-root')).toContainText('Solicitação de contato enviada');
  await page.goto('./painel/lojista/leads');
  await expect(page.locator('#root .react-panel-host')).toContainText('Projeto de cozinha demonstrativo');
  await page.reload();
  await expect(page.locator('#root .react-panel-host')).toContainText('Projeto de cozinha demonstrativo');
});

test('diretório de lojas abre com 18 cards e usa "Ver mais" em vez de paginação', async ({ page }) => {
  await page.goto('./lojas');
  const cards = page.locator('.gpd-store-card');
  await expect(cards).toHaveCount(18);
  await expect(page.getByRole('navigation', { name: 'Paginação dos resultados' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver mais' }).click();
  await expect(cards).toHaveCount(24);
  await expect(page.getByRole('button', { name: 'Ver mais' })).toHaveCount(0);
});

test('abas de loja e profissional preservam navegação para produtos e portfólio', async ({ page }) => {
  await page.goto('./lojas/bontempo/produtos');
  await expect(page.getByRole('group', { name: 'Filtrar por categoria' })).toBeVisible();
  // o card do produto abre uma janela (modal) e não troca de página
  const cardTitle = page.getByRole('button', { name: 'Cozinha planejada Linha Studio', exact: true });
  await expect(cardTitle).toBeVisible();
  await cardTitle.click();
  const modal = page.getByRole('dialog');
  await expect(modal.locator('.gdv').getByRole('heading', { name: 'Cozinha planejada Linha Studio' })).toBeVisible();
  await expect(page).toHaveURL(/\/lojas\/bontempo\/produtos$/);
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await page.goto('./profissionais/marina-cavalcante/portfolio');
  await expect(page.getByRole('heading', { name: 'Portfólio de Projetos', level: 2 })).toBeAttached();
  await expect(page.getByText('Apartamento integrado', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Solicitar orçamento' }).first().click();
  await expect(page).toHaveURL(/\/cliente\/projetos\/novo$/);
});

test('home segue o print: header transparente, vídeo de fundo tocando, logo e EM BREVE menores', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');

  const main = page.locator('#root > main.pg-home-splash');
  await expect(main).toBeVisible();
  const header = page.locator('#root > header.gph-header');
  await expect(header).toBeVisible();
  await expect(header).toHaveClass(/gph-header-overlay/);
  await expect(page.locator('#root > footer.gpf-footer')).toHaveCount(0);
  await expect(main.locator('.pg-categories, .pg-quick, .pg-hero-inner, .pg-carousel-controls')).toHaveCount(0);
  await expect(main.locator('#react-home-search')).toHaveCount(0);

  // header transparente por cima do vídeo, com a mesma altura e tipografia do header padrão
  const headerStyle = await header.evaluate((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const mainTop = document.querySelector('#root > main.pg-home-splash')!.getBoundingClientRect().top;
    return { position: cs.position, background: cs.backgroundColor, border: cs.borderBottomColor, height: Math.round(r.height), bottom: Math.round(r.bottom), mainTop: Math.round(mainTop) };
  });
  expect(headerStyle.position).toBe('fixed');
  expect(headerStyle.background).toBe('rgba(0, 0, 0, 0)');
  expect(headerStyle.border).toBe('rgba(0, 0, 0, 0)');
  expect(headerStyle.height).toBe(52);
  expect(headerStyle.bottom).toBeGreaterThan(headerStyle.mainTop);

  const nav = header.getByRole('navigation', { name: 'Navegação principal' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText(['Lojas', 'Arquitetos']);
  await expect(nav.getByRole('link', { name: 'Lojas' })).toHaveAttribute('href', '/grupo-g/lojas');
  await expect(nav.getByRole('link', { name: 'Arquitetos' })).toHaveAttribute('href', '/grupo-g/profissionais');
  await expect(header.getByRole('button', { name: 'Favoritos' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: /^Minha cotação/ })).toBeVisible();
  await expect(header.getByRole('button', { name: /^Minha conta/ })).toBeVisible();
  const headerLogo = header.locator('.gph-brand img');
  await expect(headerLogo).toHaveAttribute('src', /\/grupo-g\/assets\/img\/gplus-logo-gold\.webp$/);
  await expect.poll(() => headerLogo.evaluate((el: HTMLImageElement) => ({ w: el.naturalWidth, h: el.naturalHeight })), { timeout: 10000 }).toEqual({ w: 595, h: 653 });
  expect(await headerLogo.evaluate((el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })).toEqual({ w: 19, h: 21 });
  const navStyle = await nav.locator('a').first().evaluate((el) => {
    const cs = getComputedStyle(el);
    return { font: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, height: Math.round(el.getBoundingClientRect().height) };
  });
  const searchInputStyle = await header.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' }).evaluate((el) => {
    const cs = getComputedStyle(el);
    return { font: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing };
  });

  // vídeo de fundo tocando sozinho, no lugar da imagem estática
  const video = main.locator('video.pg-splash-video');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('autoplay', '');
  await expect(video).toHaveAttribute('loop', '');
  await expect(video).toHaveAttribute('playsinline', '');
  await expect(video).toHaveAttribute('poster', /\/grupo-g\/assets\/video\/hero-topo-gmais-poster\.webp$/);
  const source = video.locator('source');
  await expect(source).toHaveAttribute('src', /\/grupo-g\/assets\/video\/hero-topo-gmais\.mp4$/);
  await expect(source).toHaveAttribute('type', 'video/mp4');
  await expect(main.locator('img.pg-splash-bg')).toHaveCount(0);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState), { timeout: 15000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => ({ paused: el.paused, muted: el.muted, loop: el.loop })), { timeout: 15000 }).toEqual({ paused: false, muted: true, loop: true });
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.3);
  expect(await video.evaluate((el: HTMLVideoElement) => ({ w: el.videoWidth, h: el.videoHeight }))).toEqual({ w: 1920, h: 1080 });
  const src = await source.getAttribute('src');
  const response = await page.request.head(new URL(src!, page.url()).toString());
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('video/mp4');
  expect(Number(response.headers()['content-length'])).toBeGreaterThan(9_000_000);
  expect(Number(response.headers()['content-length'])).toBeLessThan(12_000_000);

  // sem blur atrás da logo: só o vídeo um pouco mais escuro
  await expect(main.locator('.pg-splash-glow')).toHaveCount(0);
  const shadeBg = await main.locator('.pg-splash-shade').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(shadeBg).not.toContain('radial-gradient');
  expect(shadeBg).toContain('linear-gradient');
  const comingBefore = await main.locator('.pg-coming-soon').evaluate((el) => getComputedStyle(el, '::before').content);
  expect(comingBefore === 'none' || comingBefore === 'normal').toBe(true);
  const logoFilter = await main.locator('.pg-splash-logo img').evaluate((el) => getComputedStyle(el).filter);
  expect(logoFilter).not.toMatch(/blur\(/);

  // efeitos dourados em SVG com o feixe animado
  const arcs = main.locator('svg.pg-splash-arcs');
  await expect(arcs).toBeVisible();
  await expect(arcs).toHaveAttribute('viewBox', '0 0 1920 1080');
  await expect(arcs.locator('animateMotion')).toHaveCount(1);
  await expect(arcs.locator('use[href="#pg-corner"]')).toHaveCount(2);
  await expect(arcs.locator('#pg-arc')).toHaveCount(1);
  await expect(arcs.locator('#pg-arc2')).toHaveCount(1);

  // logo dourada animada + EM BREVE... menores
  const logo = main.locator('.pg-splash-logo img');
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute('src', /\/grupo-g\/assets\/img\/gplus-logo-gold\.webp$/);
  await expect.poll(() => logo.evaluate((el: HTMLImageElement) => ({ w: el.naturalWidth, h: el.naturalHeight })), { timeout: 10000 }).toEqual({ w: 595, h: 653 });
  const text = main.locator('.pg-coming-text');
  await expect(text).toBeVisible();
  await expect(text).toHaveText('Em breve...');
  await expect(text).toHaveCSS('text-transform', 'uppercase');
  const textStyle = await text.evaluate((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { font: cs.fontFamily, size: parseFloat(cs.fontSize), spacing: parseFloat(cs.letterSpacing), left: Math.round(r.left), right: Math.round(r.right) };
  });
  expect(textStyle.font).toMatch(/Cormorant/i);
  expect(textStyle.size).toBeGreaterThanOrEqual(17);
  expect(textStyle.size).toBeLessThanOrEqual(21);
  expect(textStyle.spacing / textStyle.size).toBeGreaterThan(0.3);
  expect(textStyle.left).toBeGreaterThanOrEqual(0);
  expect(textStyle.right).toBeLessThanOrEqual(1280);
  await expect(main.locator('.pg-coming-line')).toHaveCount(2);

  const layout = await page.evaluate(() => {
    const mainEl = document.querySelector('#root > main.pg-home-splash')!;
    const stage = mainEl.querySelector('.pg-splash-stage')!;
    const videoEl = stage.querySelector('video.pg-splash-video')!;
    const logoWrap = stage.querySelector('.pg-splash-logo')!;
    const logoImg = logoWrap.querySelector('img')!;
    const mainRect = mainEl.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const videoRect = videoEl.getBoundingClientRect();
    const logoRect = logoWrap.getBoundingClientRect();
    const logoImgRect = logoImg.getBoundingClientRect();
    const textRect = stage.querySelector('.pg-coming-text')!.getBoundingClientRect();
    const stageCenterX = stageRect.left + stageRect.width / 2;
    const logoCenterX = logoRect.left + logoRect.width / 2;
    const logoCenterY = logoRect.top + logoRect.height / 2;
    return {
      mainHeight: Math.round(mainRect.height),
      stageCoversMain: Math.abs(mainRect.width - stageRect.width) < 1 && Math.abs(mainRect.height - stageRect.height) < 1,
      videoCoversStage: Math.abs(stageRect.width - videoRect.width) < 1 && Math.abs(stageRect.height - videoRect.height) < 1,
      videoFit: getComputedStyle(videoEl).objectFit,
      logoHeight: Math.round(logoImgRect.height),
      logoWidth: Math.round(logoImgRect.width),
      logoCenterOffsetX: Math.abs(stageCenterX - logoCenterX),
      logoCenterOffsetY: Math.abs(logoCenterY - (stageRect.top + stageRect.height * .47)),
      textBelowLogo: textRect.top > logoRect.bottom,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    };
  });
  expect(layout.mainHeight).toBe(900);
  expect(layout.stageCoversMain).toBe(true);
  expect(layout.videoCoversStage).toBe(true);
  expect(layout.videoFit).toBe('cover');
  expect(layout.logoHeight).toBeGreaterThanOrEqual(140);
  expect(layout.logoHeight).toBeLessThanOrEqual(180);
  expect(layout.logoWidth).toBeLessThanOrEqual(165);
  expect(layout.logoCenterOffsetX).toBeLessThan(2);
  expect(layout.logoCenterOffsetY).toBeLessThan(24);
  expect(layout.textBelowLogo).toBe(true);
  expect(layout.overflowX).toBe(false);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.innerHeight);

  // busca do header leva pro catálogo e o header padrão (mesma tipografia) e o rodapé voltam
  const headerSearch = page.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' });
  await headerSearch.fill('cadeira');
  await headerSearch.press('Enter');
  await expect(page).toHaveURL(/\/catalogo\?q=cadeira$/);
  await expect(page.getByRole('heading', { name: 'Encontre a solução ideal.' })).toBeVisible();
  await expect(page.locator('#root > footer.gpf-footer')).toHaveCount(1);
  const standardHeader = page.locator('#root > header.gph-header');
  await expect(standardHeader).not.toHaveClass(/gph-header-overlay/);
  await expect(standardHeader).toHaveCSS('height', '52px');
  const standardNav = standardHeader.getByRole('navigation', { name: 'Navegação principal' });
  await expect(standardNav.locator('a')).toHaveText(['Lojas', 'Arquitetos']);
  const standardNavStyle = await standardNav.locator('a').first().evaluate((el) => {
    const cs = getComputedStyle(el);
    return { font: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, height: Math.round(el.getBoundingClientRect().height) };
  });
  expect(standardNavStyle).toEqual(navStyle);
  const standardSearchStyle = await standardHeader.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' }).evaluate((el) => {
    const cs = getComputedStyle(el);
    return { font: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing };
  });
  expect(standardSearchStyle).toEqual(searchInputStyle);
});

test('home no celular: header transparente, menu enxuto, vídeo de fundo e EM BREVE sem estouro lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.locator('#root > footer.gpf-footer')).toHaveCount(0);
  const header = page.locator('#root > header.gph-header');
  await expect(header).toHaveClass(/gph-header-overlay/);
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(header).toHaveCSS('height', '52px');
  await expect(header.locator('.gph-brand img')).toBeVisible();
  await expect(header.getByRole('navigation', { name: 'Navegação principal' })).toBeHidden();
  await header.getByRole('button', { name: 'Abrir menu' }).click();
  const mobileMenu = page.locator('#react-public-menu');
  await expect(mobileMenu).toBeVisible();
  await expect(mobileMenu.locator('a')).toHaveText(['Lojas', 'Arquitetos']);
  await expect(mobileMenu.locator('[data-action="role-menu"]')).toHaveText('Acessar painéis');
  await header.getByRole('button', { name: 'Fechar menu' }).click();
  await expect(mobileMenu).toBeHidden();

  const main = page.locator('#root > main.pg-home-splash');
  const video = main.locator('video.pg-splash-video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState), { timeout: 15000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => ({ paused: el.paused, muted: el.muted })), { timeout: 15000 }).toEqual({ paused: false, muted: true });
  await expect(main.locator('.pg-splash-logo img')).toBeVisible();
  await expect(main.locator('.pg-coming-text')).toBeVisible();
  await expect(main.locator('.pg-coming-line')).toHaveCount(2);
  const layout = await page.evaluate(() => {
    const stageRect = document.querySelector('#root .pg-splash-stage')!.getBoundingClientRect();
    const logoRect = document.querySelector('#root .pg-splash-logo')!.getBoundingClientRect();
    const logoImg = document.querySelector('#root .pg-splash-logo img')!.getBoundingClientRect();
    const text = document.querySelector('#root .pg-coming-text')!;
    const textRect = text.getBoundingClientRect();
    return {
      logoOffsetX: Math.abs((stageRect.left + stageRect.width / 2) - (logoRect.left + logoRect.width / 2)),
      logoHeight: Math.round(logoImg.height),
      textFont: parseFloat(getComputedStyle(text).fontSize),
      textLeft: textRect.left,
      textRight: textRect.right,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    };
  });
  expect(layout.logoOffsetX).toBeLessThan(2);
  expect(layout.logoHeight).toBeGreaterThanOrEqual(130);
  expect(layout.logoHeight).toBeLessThanOrEqual(165);
  expect(layout.textFont).toBeLessThanOrEqual(17);
  expect(layout.textLeft).toBeGreaterThanOrEqual(0);
  expect(layout.textRight).toBeLessThanOrEqual(390);
  expect(layout.overflowX).toBe(false);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.innerHeight);
});

test('vídeo da home toca sozinho mesmo com reduzir movimento ativo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const video = page.locator('#root > main.pg-home-splash video.pg-splash-video');
  await expect(video).toBeVisible();
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState), { timeout: 15000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => ({ paused: el.paused, muted: el.muted, loop: el.loop })), { timeout: 15000 }).toEqual({ paused: false, muted: true, loop: true });
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.5);

  // se algo pausar o vídeo depois, a home insiste e volta a tocar
  await video.evaluate((el: HTMLVideoElement) => el.pause());
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused), { timeout: 10000 }).toBe(false);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 10000 }).toBeGreaterThan(0.5);
});

test('paineis internos rodam dentro do React e navegam na SPA', async ({ page }) => {
  const routes = ['/cliente', '/profissional', '/lojista', '/parceiro', '/colaborador', '/admin', '/orcamento'];
  for (const route of routes) {
    await page.goto(`.${route}`);
    const host = page.locator('#root .react-panel-host');
    await expect(host).toBeVisible();
    await expect
      .poll(async () => (await host.textContent())?.trim().length ?? 0, { timeout: 10000 })
      .toBeGreaterThan(80);
  }

  await page.goto('./painel/admin');
  const host = page.locator('#root .react-panel-host');
  await expect
    .poll(async () => (await host.textContent())?.trim().length ?? 0, { timeout: 10000 })
    .toBeGreaterThan(80);
  await page.locator('#root a[href="/grupo-g/painel/admin/usuarios"]:visible').first().click();
  await expect(page).toHaveURL(/\/admin\/usuarios$/);
  await expect(host).toBeVisible();
  const panelLogo = page.locator('#root .react-panel-host .pg-brand-mark').first();
  await expect(panelLogo).toBeVisible();
  await expect(panelLogo).toHaveAttribute('src', /assets\/img\/gplus-logo-gold\.webp$/);
  await expect.poll(() => panelLogo.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 10000 }).toBe(595);
});

test('rotas antigas de oportunidades e propostas levam às abas do CRM do arquiteto', async ({ page }) => {
  await page.goto('./painel/profissional/oportunidades');
  await expect(page).toHaveURL(/\/painel\/profissional\/crm\?aba=oportunidades$/);
  await expect(page.getByRole('tab', { name: 'Oportunidades', selected: true })).toBeVisible();
  await page.goto('./painel/profissional/propostas');
  await expect(page).toHaveURL(/\/painel\/profissional\/crm\?aba=propostas$/);
  await expect(page.getByRole('tab', { name: 'Propostas', selected: true })).toBeVisible();
  await expect(page.locator('.sidebar a', { hasText: 'Oportunidades' })).toHaveCount(0);
});

test('sub-rotas dos paineis renderizam dentro do React em cada perfil', async ({ page }) => {
  const deepRoutes = ['/painel/cliente/projetos', '/painel/profissional/crm', '/painel/lojista/campanhas', '/painel/parceiro/resgates', '/painel/colaborador/beneficios', '/painel/admin/cupons'];
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(`${page.url()}: ${error.message}`));

  for (const route of deepRoutes) {
    await page.goto(`.${route}`);
    const host = page.locator('#root .react-panel-host');
    await expect(host).toBeVisible();
    await expect
      .poll(async () => (await host.textContent())?.trim().length ?? 0, { timeout: 10000 })
      .toBeGreaterThan(200);
    await expect(page).toHaveURL(new RegExp(`${route}$`));
  }

  expect(pageErrors).toEqual([]);
});

test('cabeçalho e rodapé públicos seguem o visual compacto com busca e links legais', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./lojas');
  const header = page.locator('#root > header.gph-header');
  await expect(header).toBeVisible();
  await expect(header).toHaveCSS('height', '52px');
  await expect(header).toHaveCSS('background-color', 'rgb(14, 13, 11)');
  const nav = header.getByRole('navigation', { name: 'Navegação principal' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText(['Lojas', 'Arquitetos']);
  await expect(header.locator('.gph-caret')).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'Painéis' })).toHaveCount(0);
  await expect(header.getByRole('link', { name: 'Grupo G+ — Início' })).toHaveAttribute('href', '/grupo-g/');
  const headerLogo = header.locator('.gph-brand img');
  await expect(headerLogo).toHaveAttribute('src', /\/grupo-g\/assets\/img\/gplus-logo-gold\.webp$/);
  await expect.poll(() => headerLogo.evaluate((el: HTMLImageElement) => ({ w: el.naturalWidth, h: el.naturalHeight })), { timeout: 10000 }).toEqual({ w: 595, h: 653 });
  const headerLogoSize = await headerLogo.evaluate((el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
  expect(headerLogoSize).toEqual({ w: 19, h: 21 });
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/grupo-g\/assets\/img\/gplus-favicon\.png$/);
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
  await expect(page).toHaveURL(/\/catalogo\?q=Bontempo$/);
  await expect(page.getByRole('heading', { name: 'Encontre a solução ideal.' })).toBeVisible();
  await expect(header).toBeVisible();
  const footer = page.locator('#root > footer.gpf-footer');
  const footerLogo = footer.locator('.gpf-brand img');
  await expect(footerLogo).toHaveAttribute('src', /\/grupo-g\/assets\/img\/gplus-logo-gold\.webp$/);
  await expect.poll(() => footerLogo.evaluate((el: HTMLImageElement) => ({ w: el.naturalWidth, h: el.naturalHeight })), { timeout: 10000 }).toEqual({ w: 595, h: 653 });
  await expect(footerLogo).toBeVisible();
  await expect.poll(() => footerLogo.evaluate((el) => Math.round(el.getBoundingClientRect().height)), { timeout: 10000 }).toBe(40);
  await expect(footer.getByText('Plataforma oficial')).toBeVisible();
  await expect(footer.getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('href', '/grupo-g/termos');
  await expect(footer.getByRole('link', { name: 'Privacidade (LGPD)' })).toHaveAttribute('href', '/grupo-g/privacidade');
});

test('página do arquiteto segue layout editorial com menu único e troca de abas', async ({ page }) => {
  await page.setViewportSize({ width: 1022, height: 1491 });
  await page.goto('./profissionais/marina-cavalcante');
  await expect(page.getByRole('heading', { name: 'Marina Cavalcante', level: 1 })).toBeVisible();

  const headerNav = page.locator('#root > header.gph-header').getByRole('navigation', { name: 'Navegação principal' });
  await expect(headerNav.getByRole('link')).toHaveText(['Lojas', 'Arquitetos']);

  await expect(page.getByRole('heading', { name: 'Sobre o profissional', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Conheça alguns projetos', level: 2 })).toBeVisible();
  await expect(page.locator('.gpa-project-card')).toHaveCount(5);
  await expect(page.getByRole('button', { name: 'Solicitar orçamento' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Seções do perfil' }).getByRole('link', { name: 'Portfólio de Projetos' }).click();
  await expect(page).toHaveURL(/\/profissionais\/marina-cavalcante\/projetos$/);
  await expect(page.getByRole('heading', { name: 'Portfólio de Projetos', level: 2 })).toBeAttached();
});

test('página sobre usa cabeçalho padrão com menu único', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./sobre');
  await expect(page.getByRole('heading', { name: 'Sobre o G+', level: 1 })).toBeVisible();
  const headerNav = page.locator('#root > header.gph-header').getByRole('navigation', { name: 'Navegação principal' });
  await expect(headerNav.getByRole('link')).toHaveText(['Lojas', 'Arquitetos']);
});

test('página da loja segue o layout da vitrine do print em desktop e celular', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./lojas/amx-futura');
  await expect(page.getByRole('heading', { name: 'AMX Futura', level: 1 })).toBeVisible();

  const headerNav = page.locator('#root > header.gph-header').getByRole('navigation', { name: 'Navegação principal' });
  await expect(headerNav.getByRole('link')).toHaveText(['Lojas', 'Arquitetos']);

  // Hero carousel
  await expect(page.locator('.gps-hero-headline')).toContainText('Ambientes pensados');
  await page.getByRole('button', { name: 'Próximo slide' }).click();
  await expect(page.locator('.gps-hero-headline')).toContainText('Projetos que valorizam');
  await page.getByRole('button', { name: 'Slide anterior' }).click();
  await expect(page.locator('.gps-hero-headline')).toContainText('Ambientes pensados');

  // abas da loja
  const tabs = page.getByRole('navigation', { name: 'Seções da loja' });
  await expect(tabs.getByRole('link')).toHaveText(['Vitrine', 'Produtos', 'Serviços', 'Cupons & Cashback', 'Dicas', 'Sobre']);

  // Seções da vitrine, na ordem do layout de referência
  for (const name of ['Explore nossas soluções', /Precisa de ajuda/, 'Veja a nossa estrutura', 'Seleção especial', 'Do material ao projeto.']) {
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
  }
  await expect(page.locator('.gpv-category')).toHaveCount(4);
  // vitrine one page: poucos cards (4 na seleção, 3 no mosaico), sem banner nem "Ver mais" de carregar no meio; nada de preço; categoria em badge
  await expect(page.locator('.gpv-product')).toHaveCount(4);
  await expect(page.locator('.gpv-material')).toHaveCount(3);
  await expect(page.locator('.gps-page .g-load-more, .gps-page .promo-banner')).toHaveCount(0);
  await expect(page.locator('.gpv-product .chip-category').first()).toBeVisible();
  await expect(page.locator('.gps-page')).not.toContainText(/R\$|Sob consulta/);
  await expect(page.locator('.gpv-product .gps-btn-soft').first()).toHaveCSS('opacity', '0');

  // Barra lateral: alterna entre integrada e flutuante e guarda a escolha
  const toggle = page.getByRole('button', { name: 'Barra lateral integrada' });
  await expect(page.locator('.gps-body')).toHaveClass(/is-flutuante/);
  await expect(toggle).toHaveCSS('opacity', '0');
  await page.locator('.gps-sidebar').hover();
  await expect(toggle).toHaveCSS('opacity', '1');
  await toggle.click();
  await expect(page.locator('.gps-body')).toHaveClass(/is-integrada/);
  expect(await page.evaluate(() => localStorage.getItem('gplus-store-sidebar-v2'))).toBe('integrada');
  await toggle.click();
  await expect(page.locator('.gps-body')).toHaveClass(/is-flutuante/);

  // Cupons & Cashback
  await expect(page.getByText('Cupom de Boas-Vindas')).toBeVisible();
  await expect(page.locator('.gt-ticket .gt-big').first()).toHaveText('5%');
  await page.getByRole('button', { name: 'Copiar código' }).first().click();
  await expect(page.getByRole('button', { name: /Copiado!/ })).toBeVisible();
  await expect(page.getByText('Até 10% em compras da loja')).toBeVisible();

  // Avaliações ficam só na aba Sobre
  await expect(page.locator('.gps-review-card')).toHaveCount(0);

  // Sidebar escura interativa
  const sidebar = page.locator('.gps-sidebar');
  await expect(sidebar.getByRole('heading', { name: 'Lojas mais perto de você', level: 2 })).toBeVisible();
  await sidebar.getByRole('button', { name: /Ananindeua – Centro/i }).click();
  await expect(sidebar.locator('.gps-unit-active')).toContainText('Ananindeua – Centro');
  // Sem API (modo demonstração) nenhuma loja tem conta real: nada de selo nem do card "Loja Verificada"
  await expect(sidebar.getByRole('heading', { name: 'Loja Verificada', level: 3 })).toHaveCount(0);
  await expect(page.getByTestId('verified-seal')).toHaveCount(0);

  // Imagens carregadas e zero overflow no desktop
  await expect.poll(async () => page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('#root .gps-page img'));
    return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  }), { timeout: 10000 }).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Navegação pelas outras 4 abas
  await tabs.getByRole('link', { name: 'Produtos', exact: true }).click();
  await expect(page).toHaveURL(/\/lojas\/amx-futura\/produtos$/);
  await expect(page.getByRole('group', { name: 'Filtrar por categoria' })).toBeVisible();

  await tabs.getByRole('link', { name: 'Cupons & Cashback' }).click();
  await expect(page).toHaveURL(/\/lojas\/amx-futura\/cupons$/);
  await expect(page.getByRole('heading', { name: 'Cupons de Desconto Ativos', level: 2 })).toBeVisible();

  await tabs.getByRole('link', { name: 'Dicas' }).click();
  await expect(page).toHaveURL(/\/lojas\/amx-futura\/dicas$/);
  await expect(page.getByRole('heading', { name: 'Dicas e conteúdos', level: 2 })).toBeVisible();

  await tabs.getByRole('link', { name: 'Sobre' }).click();
  await expect(page).toHaveURL(/\/lojas\/amx-futura\/sobre$/);
  await expect(page.getByRole('heading', { name: 'Nossa História e Trajetória', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O que nossos clientes dizem no Google.', level: 2 })).toBeVisible();
  await expect(page.locator('.gsa-review')).toHaveCount(6);
  await expect(page.locator('.gsa-purpose-card')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Valores', exact: true })).toBeVisible();
  const reviews = page.getByRole('group', { name: 'Avaliações de clientes' });
  await page.getByRole('button', { name: 'Próximas avaliações' }).click();
  await expect.poll(() => reviews.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Pedir orçamento' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Solicitar orçamento' }).first()).toBeVisible();

  // Celular sem estouro lateral
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./lojas/amx-futura');
  await expect(page.getByRole('heading', { name: 'AMX Futura', level: 1 })).toBeVisible();
  await expect(page.locator('.gps-sidebar')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);
  expect(pageErrors).toEqual([]);
});
