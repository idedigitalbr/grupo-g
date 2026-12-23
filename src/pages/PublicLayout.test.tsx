import { useDemoStore } from '@/stores/demoStore';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PublicLayout from './PublicLayout';
import { appHref } from '@/lib/routes';

afterEach(cleanup);

function LocationDisplay() {
  const location = useLocation();
  return <span data-testid="location">{`${location.pathname}${location.search}`}</span>;
}

const renderLayout = (props: { hideFooter?: boolean; overlay?: boolean } = {}) =>
  render(
    <MemoryRouter initialEntries={['/lojas']}>
      <PublicLayout {...props}><p>Conteúdo da página</p></PublicLayout>
      <LocationDisplay />
    </MemoryRouter>,
  );

describe('PublicLayout', () => {
  it('mostra o cabeçalho público com menu principal e atalhos', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Grupo G+ — Início' })).toHaveAttribute('href', appHref('/'));
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Lojas', 'Arquitetos']);
    expect(within(nav).getByRole('link', { name: 'Lojas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Favoritos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minha cotação' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minha conta' })).toBeInTheDocument();
    expect(screen.getByText('Conteúdo da página')).toBeInTheDocument();
  });

  it('abre o carrinho de cotação vazio e fecha no X', () => {
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'Minha cotação' }));
    const drawer = screen.getByRole('dialog', { name: 'Carrinho de cotação' });
    expect(within(drawer).getByText('Sua lista de cotação está vazia')).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Ver catálogo' })).toHaveAttribute('href', appHref('/catalogo'));

    fireEvent.click(within(drawer).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('abre o painel de favoritos e fecha com Esc', () => {
    renderLayout();

    useDemoStore.getState().data.favorites = [];
    useDemoStore.getState().commit();
    fireEvent.click(screen.getByRole('button', { name: 'Favoritos' }));
    expect(screen.getByRole('dialog', { name: 'Favoritos' })).toHaveTextContent('Nenhum favorito ainda');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sem login o menu da conta oferece Entrar e Criar conta', () => {
    localStorage.removeItem('gplus:demo-role');
    renderLayout();

    const button = screen.getByRole('button', { name: 'Minha conta' });
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu', { name: 'Menu da conta' });
    expect(menu).toHaveTextContent('Você não entrou');
    expect(within(menu).getByRole('menuitem', { name: 'Entrar' })).toHaveAttribute('href', appHref('/entrar'));
    expect(within(menu).getByRole('menuitem', { name: 'Criar conta' })).toHaveAttribute('href', appHref('/cadastro'));
  });

  it('o menu da conta mostra o perfil que fez login', () => {
    localStorage.setItem('gplus:demo-role', 'lojista');
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: 'Minha conta: Lojista' }));
    const menu = screen.getByRole('menu', { name: 'Menu da conta' });
    expect(within(menu).getByLabelText('Você entrou como Lojista')).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Painel da loja/ })).toHaveAttribute('href', appHref('/painel/lojista'));
    expect(within(menu).getByRole('menuitem', { name: 'CRM' })).toHaveAttribute('href', appHref('/painel/lojista/leads'));
    /* "Trocar perfil" é só da administração: o lojista não vê o item */
    expect(within(menu).queryByRole('menuitem', { name: 'Trocar perfil' })).not.toBeInTheDocument();

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Sair' }));
    expect(localStorage.getItem('gplus:demo-role')).toBeNull();
  });

  it('só o perfil de administração vê "Trocar perfil" (na demonstração abre os perfis de exemplo)', () => {
    localStorage.setItem('gplus:demo-role', 'admin');
    renderLayout();

    fireEvent.click(screen.getByRole('button', { name: /Minha conta/ }));
    const menu = screen.getByRole('menu', { name: 'Menu da conta' });
    expect(within(menu).getByRole('menuitem', { name: 'Trocar perfil' })).toHaveAttribute('data-action', 'role-menu');
    localStorage.removeItem('gplus:demo-role');
  });

  it('abre e fecha o menu móvel', () => {
    renderLayout();

    const button = screen.getByRole('button', { name: 'Abrir menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button);

    const menu = screen.getByRole('navigation', { name: 'Menu móvel' });
    expect(menu.className).toContain('open');
    expect(within(menu).getAllByRole('link').map((link) => link.textContent)).toEqual(['Lojas', 'Arquitetos']);
    expect(within(menu).getByRole('button', { name: 'Acessar painéis' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('leva a busca ao catálogo com o termo digitado', () => {
    renderLayout();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' }), { target: { value: 'Cadeira Aurora' } });
    fireEvent.submit(screen.getByRole('search'));

    expect(screen.getByTestId('location')).toHaveTextContent('/catalogo?q=Cadeira%20Aurora');
  });

  it('busca vazia abre o catálogo sem filtro', () => {
    renderLayout();

    fireEvent.submit(screen.getByRole('search'));

    expect(screen.getByTestId('location')).toHaveTextContent(/^\/catalogo$/);
  });

  it('mostra o rodapé com links legais e respeita hideFooter', () => {
    const { unmount } = renderLayout();

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('href', appHref('/termos'));
    expect(within(footer).getByRole('link', { name: 'Privacidade (LGPD)' })).toHaveAttribute('href', appHref('/privacidade'));

    unmount();
    renderLayout({ hideFooter: true });
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('no modo overlay esconde favoritos e mantém o restante do cabeçalho', () => {
    renderLayout({ overlay: true });

    expect(screen.queryByRole('button', { name: 'Favoritos' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minha conta' })).toBeInTheDocument();
  });
});
