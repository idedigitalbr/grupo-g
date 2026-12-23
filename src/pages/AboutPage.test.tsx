import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import AboutPage from './AboutPage';
import { appHref } from '@/lib/routes';

describe('AboutPage', () => {
  it('mostra a proposta do ecossistema e leva ao diretório', () => {
    render(
      <MemoryRouter initialEntries={['/sobre']}>
        <AboutPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre o G+' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Explorar lojas e profissionais' }).getAttribute('href'))
      .toBe(appHref('/lojas'));
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getAllByRole('link').map((el) => el.textContent))
      .toEqual(['Lojas', 'Arquitetos']);
  });
});
