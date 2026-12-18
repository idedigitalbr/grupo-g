import { expect, test } from '@playwright/test';

const publicRoutes = [
  '/',
  '/sobre',
  '/lojas',
  '/lojas/amx-futura',
  '/profissionais',
  '/profissionais/marina-cavalcante',
  '/catalogo',
  '/produto/ST-001',
  '/dicas',
  '/dicas/acabamentos',
  '/beneficios',
  '/eventos',
  '/connect',
  '/contatos',
  '/entrar',
  '/cadastro',
  '/campanhas',
  '/business',
  '/explorar',
  '/ajuda',
  '/termos',
  '/privacidade',
  '/selecao',
  '/comparar',
  '/carrinho',
  '/checkout',
  '/orcamento',
  '/validar-cupom',
];

type Issue = { route: string; viewport: string; problem: string };

const auditPage = async (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const problems: string[] = [];
    const visible = (el: Element) => {
      const style = getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none' && el.getClientRects().length > 0;
    };

    if (document.documentElement.lang !== 'pt-BR') {
      problems.push(`lang do documento é "${document.documentElement.lang}"`);
    }

    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .filter(visible)
      .map((heading) => ({ level: Number(heading.tagName[1]), text: (heading.textContent ?? '').trim() }));
    const h1Count = headings.filter((heading) => heading.level === 1).length;
    if (h1Count !== 1) problems.push(`${h1Count} h1 visíveis (esperado 1)`);
    if (headings[0] && headings[0].level !== 1) {
      problems.push(`primeiro título é h${headings[0].level}: "${headings[0].text.slice(0, 40)}"`);
    }
    let previous = 0;
    for (const heading of headings) {
      if (previous && heading.level > previous + 1) {
        problems.push(`salto de h${previous} para h${heading.level}: "${heading.text.slice(0, 40)}"`);
      }
      previous = heading.level;
    }

    for (const img of document.querySelectorAll('img')) {
      if (!img.hasAttribute('alt')) problems.push(`img sem alt: ${img.getAttribute('src')}`);
    }

    for (const el of document.querySelectorAll('button, a')) {
      if (!visible(el)) continue;
      const name = (el.getAttribute('aria-label') ?? '').trim() || (el.textContent ?? '').trim() || (el.querySelector('img')?.getAttribute('alt') ?? '').trim() || ((el as HTMLButtonElement).labels?.[0]?.textContent ?? '').trim();
      if (!name) problems.push(`${el.tagName.toLowerCase()} sem nome acessível: ${el.outerHTML.slice(0, 90)}`);
    }

    if (document.querySelector('main')) {
      // main existe, nada a apontar
    } else {
      problems.push('sem elemento main');
    }

    for (const el of document.querySelectorAll('input, select, textarea')) {
      if (!visible(el) || el.getAttribute('aria-hidden') === 'true') continue;
      const id = el.getAttribute('id');
      const labelled = (el as HTMLInputElement).labels?.length
        || el.getAttribute('aria-label')
        || el.getAttribute('aria-labelledby')
        || (id && document.querySelector(`label[for="${id}"]`));
      if (!labelled) problems.push(`campo sem rótulo: ${el.outerHTML.slice(0, 80)}`);
    }

    return problems;
  });

const auditOverflow = async (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - width;
    if (overflow <= 1) return [];
    // Aponta quem passa da borda direita, para o log da CI dizer onde está o estouro
    const culprits = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > width + 1)
      .slice(0, 3)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.getAttribute('class') ?? '').split(' ')[0]}`);
    return [`estouro lateral de ${overflow}px${culprits.length ? ` (${culprits.join(', ')})` : ''}`];
  });

test('telas públicas passam na auditoria de acessibilidade e responsividade', async ({ page }) => {
  // Percorre 28 rotas em 4 tamanhos de tela: leva ~25s na CI, perto do limite padrão de 30s
  test.setTimeout(120_000);
  const issues: Issue[] = [];

  for (const route of publicRoutes) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`./#${route}`);
    await page.waitForLoadState('networkidle');
    for (const problem of await auditPage(page)) issues.push({ route, viewport: '1280x900', problem });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    for (const problem of await auditOverflow(page)) issues.push({ route, viewport: '390x844', problem });

    for (const viewport of ['768x1024', '320x568'] as const) {
      const [width, height] = viewport.split('x').map(Number) as [number, number];
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      for (const problem of await auditOverflow(page)) issues.push({ route, viewport, problem });
    }
  }

  expect(issues).toEqual([]);
});

test('painéis internos passam na auditoria básica de acessibilidade', async ({ page }) => {
  const issues: Issue[] = [];
  const panelRoutes = ['/cliente', '/profissional', '/lojista', '/parceiro', '/colaborador', '/admin'];

  for (const route of panelRoutes) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`./#${route}`);
    await page.locator('#root .react-panel-host .dashboard-shell').waitFor();
    for (const problem of await auditPage(page)) issues.push({ route, viewport: '1280x900', problem });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    for (const problem of await auditOverflow(page)) issues.push({ route, viewport: '390x844', problem });
  }

  expect(issues).toEqual([]);
});
