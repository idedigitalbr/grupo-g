import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PublicLayout from './PublicLayout';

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

    expect(screen.getByRole('link', { name: 'Grupo G+ — Início' })).toHaveAttribute('href', '#/');
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Lojas', 'Arquitetos']);
    expect(within(nav).getByRole('link', { name: 'Lojas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('searchbox', { name: 'Buscar lojas, produtos e arquitetos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Favoritos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha seleção' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toBeInTheDocument();
    expect(screen.getByText('Conteúdo da página')).toBeInTheDocument();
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
    expect(within(footer).getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('href', '#/termos');
    expect(within(footer).getByRole('link', { name: 'Privacidade (LGPD)' })).toHaveAttribute('href', '#/privacidade');

    unmount();
    renderLayout({ hideFooter: true });
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('no modo overlay esconde favoritos e mantém o restante do cabeçalho', () => {
    renderLayout({ overlay: true });

    expect(screen.queryByRole('link', { name: 'Favoritos' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toBeInTheDocument();
  });
});
