import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PromoGrid from './PromoGrid';

afterEach(cleanup);

const cards = (count: number) => Array.from({ length: count }, (_, index) => <article key={index}>card {index + 1}</article>);
const order = (element: Element) => [...element.children].map((child) => (child.classList.contains('promo-slot') ? 'banner' : child.textContent));

describe('PromoGrid', () => {
  it('em uma coluna mostra um banner a cada 3 cards, sem perder nem reordenar', () => {
    const { container } = render(<PromoGrid placement="lojas">{cards(7)}</PromoGrid>);
    expect(order(container.firstElementChild!)).toEqual(['card 1', 'card 2', 'card 3', 'banner', 'card 4', 'card 5', 'card 6', 'banner', 'card 7']);
  });

  it('não deixa faixa vazia sem campanha válida', () => {
    const { container } = render(<PromoGrid placement="lojas" campaigns={[]}>{cards(9)}</PromoGrid>);
    expect(container.querySelector('.promo-slot')).toBeNull();
  });

  it('em listas usa item de lista e identifica a publicidade', () => {
    const { container, getAllByLabelText } = render(<PromoGrid placement="loja-perfil" as="ul">{Array.from({ length: 3 }, (_, index) => <li key={index}>item</li>)}</PromoGrid>);
    expect(container.querySelector('ul > li.promo-slot')).not.toBeNull();
    expect(getAllByLabelText(/^Publicidade:/)).toHaveLength(1);
  });
});
