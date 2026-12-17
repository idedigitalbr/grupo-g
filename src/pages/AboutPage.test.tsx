import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AboutPage from './AboutPage';

describe('AboutPage', () => {
  it('mostra a proposta do ecossistema e leva ao diretório', () => {
    render(<AboutPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre o G+' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Explorar lojas e profissionais' }).getAttribute('href'))
      .toBe('#/lojas');
  });
});
