import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import VerifiedSeal from './VerifiedSeal';
import ProfessionalCard from './ProfessionalCard';
import type { ProfessionalRecord } from '../pages/useDemoData';

const pro = (verified?: boolean): ProfessionalRecord => ({
  id: 'p1', name: 'Marina Teste', role: 'Arquiteta', specialty: 'Interiores', place: 'Belém · PA', img: 'a.webp', cover: '', score: '4,8', projects: 3, description: 'Interiores', verified,
});

afterEach(cleanup);

describe('selo Verificado', () => {
  it('o selo se anuncia como "Conta verificada" e aceita foco do teclado', () => {
    render(<VerifiedSeal />);
    const seal = screen.getByRole('img', { name: 'Conta verificada' });
    expect(seal.getAttribute('tabindex')).toBe('0');
  });

  it('o card do arquiteto mostra o selo só quando a conta é verificada', () => {
    const { rerender } = render(<ProfessionalCard item={pro(true)} />);
    expect(screen.queryByTestId('verified-seal')).not.toBeNull();
    rerender(<ProfessionalCard item={pro(false)} />);
    expect(screen.queryByTestId('verified-seal')).toBeNull();
    rerender(<ProfessionalCard item={pro()} />);
    expect(screen.queryByTestId('verified-seal')).toBeNull();
  });
});
