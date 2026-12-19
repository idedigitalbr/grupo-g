import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GSelect from './GSelect';

afterEach(cleanup);

const options = [
  { value: '', label: 'Todas as categorias' },
  { value: 'a', label: 'Revestimentos', count: 3 },
  { value: 'b', label: 'Iluminação', count: 2 },
];

describe('GSelect', () => {
  it('abre a lista ao clicar e escolhe um item', () => {
    const onChange = vi.fn();
    render(<GSelect ariaLabel="Categoria" options={options} value="" onChange={onChange} />);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('Todas as categorias');
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /Iluminação/ }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('funciona pelo teclado e grava o valor no input escondido', () => {
    const { container } = render(<GSelect name="subject" options={options.slice(1)} />);
    const trigger = screen.getByRole('combobox');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /Iluminação/ }));
    expect(trigger).toHaveTextContent('Iluminação');
    expect(container.querySelector<HTMLInputElement>('input[name="subject"]')?.value).toBe('b');
  });

  it('mega menu mostra cabeçalho, contadores e o link para ver todos', () => {
    const onChange = vi.fn();
    render(
      <GSelect
        ariaLabel="Categoria"
        options={options}
        value="a"
        onChange={onChange}
        mega={{ kicker: 'Ver lojas por', title: 'Categorias', allLabel: 'Ver todas', featureTag: 'Destaque', feature: { image: 'x.webp', title: 'Tudo', text: 'Texto' } }}
      />,
    );
    fireEvent.mouseEnter(screen.getByRole('combobox'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar Categorias' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getByText('Categorias')).toBeInTheDocument();
    expect(screen.getByText('(3)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ver todas \(5\)/ }));
    expect(onChange).toHaveBeenCalledWith('');
  });
});
