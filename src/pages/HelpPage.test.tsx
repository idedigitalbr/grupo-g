import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import HelpPage from './HelpPage';
import { appHref } from '@/lib/routes';

afterEach(cleanup);

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/ajuda']}>
      <HelpPage />
    </MemoryRouter>,
  );

describe('HelpPage', () => {
  it('mostra o título e as cinco perguntas frequentes', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Como podemos ajudar?' })).toBeInTheDocument();
    expect(document.querySelectorAll('details.panel')).toHaveLength(5);
    for (const question of [
      'Como solicitar um orçamento?',
      'O G+ recebe pagamentos?',
      'Como faço parte da rede?',
      'Como funcionam os cupons?',
      'Como solicitar meus dados?',
    ]) {
      expect(screen.getByText(question)).toBeInTheDocument();
    }
  });

  it('abre a resposta de uma pergunta ao clicar', () => {
    renderPage();

    const summary = screen.getByText('Como funcionam os cupons?');
    const details = summary.closest('details');
    expect(details).not.toHaveAttribute('open');

    fireEvent.click(summary);
    expect(details).toHaveAttribute('open');
  });

  it('leva para a página de contato e mantém o rodapé público', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Fale conosco' })).toHaveAttribute('href', appHref('/contatos'));
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
