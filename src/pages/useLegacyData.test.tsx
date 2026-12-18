import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { assetUrl, useLegacyData, type LegacySnapshot } from './useLegacyData';

afterEach(() => {
  cleanup();
  delete window.gplusLegacyBridge;
});

const snapshot = (storeCount: number) => ({
  stores: Array.from({ length: storeCount }, (_, index) => ({ id: `store-${index}`, name: `Loja ${index}` })),
}) as unknown as LegacySnapshot;

function Probe({ ready }: { ready: boolean }) {
  const data = useLegacyData(ready);
  return <span data-testid="probe">{data ? data.stores.length : 'null'}</span>;
}

describe('useLegacyData', () => {
  it('devolve null enquanto a ponte não está pronta', () => {
    window.gplusLegacyBridge = { snapshot: () => snapshot(3) };
    render(<Probe ready={false} />);

    expect(screen.getByTestId('probe')).toHaveTextContent('null');
  });

  it('devolve null quando não existe ponte legada', () => {
    render(<Probe ready />);

    expect(screen.getByTestId('probe')).toHaveTextContent('null');
  });

  it('lê o snapshot da ponte quando está pronto', () => {
    window.gplusLegacyBridge = { snapshot: () => snapshot(3) };
    render(<Probe ready />);

    expect(screen.getByTestId('probe')).toHaveTextContent('3');
  });

  it('atualiza quando o legado avisa mudança', () => {
    let stores = 2;
    window.gplusLegacyBridge = { snapshot: () => snapshot(stores) };
    render(<Probe ready />);
    expect(screen.getByTestId('probe')).toHaveTextContent('2');

    stores = 5;
    act(() => {
      window.dispatchEvent(new Event('gplus:legacy-change'));
    });

    expect(screen.getByTestId('probe')).toHaveTextContent('5');
  });
});

describe('assetUrl', () => {
  it('mantém caminhos absolutos, de dados e de blob', () => {
    expect(assetUrl('https://exemplo.com/foto.webp')).toBe('https://exemplo.com/foto.webp');
    expect(assetUrl('data:image/png;base64,AAA')).toBe('data:image/png;base64,AAA');
    expect(assetUrl('blob:abc')).toBe('blob:abc');
    expect(assetUrl('/assets/img/foto.webp')).toBe('/assets/img/foto.webp');
  });

  it('prefixa caminhos relativos com a base do Vite', () => {
    expect(assetUrl('assets/img/foto.webp')).toBe(`${import.meta.env.BASE_URL}assets/img/foto.webp`);
  });
});
