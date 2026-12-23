import { describe, expect, it } from 'vitest';
import { appHref, modernRoute, panelPath, routeFromLegacyHash, stripBase } from './routes';

describe('rotas do site', () => {
  it('o painel de cada perfil fica em /painel/<perfil>', () => {
    expect(panelPath('cliente')).toBe('/painel/cliente');
    expect(panelPath('profissional')).toBe('/painel/profissional');
    expect(panelPath('lojista', 'leads')).toBe('/painel/lojista/leads');
    expect(panelPath('admin', '/crm')).toBe('/painel/admin/crm');
  });

  it('appHref põe o prefixo do site e stripBase tira', () => {
    const href = appHref('/painel/lojista');
    expect(href.endsWith('/painel/lojista')).toBe(true);
    expect(stripBase(href)).toBe('/painel/lojista');
    expect(stripBase(appHref('/'))).toBe('/');
    /* No GitHub Pages (/grupo-g) um endereço fora do prefixo não é do app; na raiz, tudo é. */
    expect(stripBase('/fora/do/site')).toBe(href.startsWith('/painel') ? '/fora/do/site' : null);
  });

  it('links antigos dos painéis viram /painel/<perfil>', () => {
    expect(modernRoute('/cliente')).toBe('/painel/cliente');
    expect(modernRoute('/lojista/leads')).toBe('/painel/lojista/leads');
    expect(modernRoute('/profissional/crm?x=1')).toBe('/painel/profissional/crm?x=1');
    expect(modernRoute('/admin')).toBe('/painel/admin');
  });

  it('páginas públicas não mudam', () => {
    for (const route of ['/', '/lojas', '/lojas/bontempo', '/profissionais/marina-cavalcante', '/catalogo?q=sofa', '/evolucao/bi', '/painel/lojista']) {
      expect(modernRoute(route)).toBe(route);
    }
    expect(modernRoute('/clientes-felizes')).toBe('/clientes-felizes');
  });

  it('endereços com # (/#/lojista, #/lojas?q=x) viram o endereço novo', () => {
    expect(routeFromLegacyHash('#/lojista')).toBe('/painel/lojista');
    expect(routeFromLegacyHash('#/lojista/leads')).toBe('/painel/lojista/leads');
    expect(routeFromLegacyHash('#/cliente/projetos/novo')).toBe('/painel/cliente/projetos/novo');
    expect(routeFromLegacyHash('#/lojas?q=sofa')).toBe('/lojas?q=sofa');
    expect(routeFromLegacyHash('#/')).toBe('/');
    expect(routeFromLegacyHash('#conteudo')).toBeNull();
    expect(routeFromLegacyHash('')).toBeNull();
  });
});
