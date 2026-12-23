import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';
import professionals from './data/demo/professionals.json';
import stores from './data/demo/stores.json';
import { appHref } from './lib/routes';

/* Toda rota precisa renderizar conteúdo, sem texto "undefined". */

const fixed = [
  '/', '/sobre', '/termos', '/privacidade', '/divulgue-sua-marca', '/ajuda', '/contatos', '/entrar', '/cadastro', '/dicas', '/dicas/acabamentos',
  '/catalogo', '/lojas', '/profissionais', '/beneficios', '/business', '/campanhas', '/eventos', '/connect', '/comparar', '/selecao',
  '/produto/ST-001', '/orcamento', '/validar-cupom',
];
const panels: Record<string, string[]> = {
  cliente: ['', 'projetos', 'projetos/novo', 'projetos/PRJ-0248', 'solicitacoes', 'orcamentos', 'mensagens', 'favoritos', 'beneficios', 'perfil', 'privacidade'],
  profissional: ['', 'oportunidades', 'propostas', 'portfolio', 'pontuacao', 'jogo', 'ranking', 'cupom', 'beneficios', 'eventos', 'comunidade', 'pesquisas', 'selo', 'mensagens', 'perfil', 'crm'],
  lojista: ['', 'lojas', 'vitrine', 'catalogo', 'leads', 'campanhas', 'cupons', 'pontuacao', 'equipe', 'gamificacao', 'indicadores'],
  parceiro: ['', 'beneficios', 'resgates', 'relatorios', 'perfil'],
  colaborador: ['', 'beneficios', 'voucher', 'perfil'],
  admin: ['', 'leads', 'suporte', 'privacidade', 'usuarios', 'empresas', 'profissionais', 'conteudo', 'banners', 'campanhas', 'cupons', 'pontuacao', 'jogo', 'eventos', 'pesquisas', 'parceiros', 'colaboradores', 'crm', 'relatorios', 'migracao', 'governanca', 'roadmap', 'monetizacao', 'auditoria', 'configuracoes'],
  evolucao: ['ia-visual', 'impacto', 'revista', 'partner', 'automacoes', 'bi', 'cashback-chat', 'app'],
};

async function check(routes: string[]) {
  const failures: string[] = [];
  window.history.pushState({}, '', appHref('/sobre'));
  const view = render(<App />);
  for (const route of routes) {
    await act(async () => {
      window.history.pushState({}, '', appHref(route));
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    const text = view.container.textContent ?? '';
    if (text.length < 80) failures.push(`${route}: página vazia`);
    if (text.includes('undefined')) failures.push(`${route}: texto undefined`);
  }
  return failures;
}

afterEach(cleanup);

describe('rotas', () => {
  it('a base inicial tem as 24 lojas', () => {
    expect(stores).toHaveLength(24);
  });

  it('telas públicas e painéis renderizam', async () => {
    const routes = [...fixed, ...Object.entries(panels).flatMap(([role, pages]) => pages.map((page) => { const base = role === 'evolucao' ? '/evolucao' : `/painel/${role}`; return page ? `${base}/${page}` : base; }))];
    expect(await check(routes)).toEqual([]);
  }, 120_000);

  it('links antigos continuam funcionando (/#/lojista e /lojista/leads levam a /painel/lojista)', async () => {
    window.history.pushState({}, '', appHref('/sobre'));
    render(<App />);
    await act(async () => {
      window.history.pushState({}, '', `${appHref('/')}#/lojista/leads`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(window.location.pathname).toBe(appHref('/painel/lojista/leads'));
    expect(window.location.hash).toBe('');
    await act(async () => {
      window.history.pushState({}, '', appHref('/cliente/projetos'));
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(window.location.pathname).toBe(appHref('/painel/cliente/projetos'));
  });

  it('páginas de cada loja e profissional renderizam', async () => {
    const storeRoutes = stores.flatMap((store) => ['', '/produtos', '/cupons', '/dicas', '/sobre'].map((tab) => `/lojas/${store.id}${tab}`));
    const professionalRoutes = professionals.flatMap((item) => ['', '/produtos', '/portfolio', '/dicas', '/sobre'].map((tab) => `/profissionais/${item.id}${tab}`));
    expect(await check([...storeRoutes, ...professionalRoutes])).toEqual([]);
  }, 240_000);
});
