import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { safeLocalStorage } from './safeStorage';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('safeLocalStorage', () => {
  it('devolve o valor salvo quando o JSON é válido', () => {
    localStorage.setItem('gplus', JSON.stringify({ pontos: 10 }));

    expect(safeLocalStorage.getItem('gplus')).toBe('{"pontos":10}');
  });

  it('devolve null quando a chave não existe', () => {
    expect(safeLocalStorage.getItem('inexistente')).toBeNull();
  });

  it('descarta JSON corrompido e remove a chave', () => {
    localStorage.setItem('gplus', '{quebrado');

    expect(safeLocalStorage.getItem('gplus')).toBeNull();
    expect(localStorage.getItem('gplus')).toBeNull();
  });

  it('grava e remove valores normalmente', () => {
    safeLocalStorage.setItem('gplus', '{"ok":true}');
    expect(localStorage.getItem('gplus')).toBe('{"ok":true}');

    safeLocalStorage.removeItem('gplus');
    expect(localStorage.getItem('gplus')).toBeNull();
  });

  it('não derruba a aplicação quando a gravação falha (quota cheia)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => safeLocalStorage.setItem('gplus', '{}')).not.toThrow();
    expect(warn).toHaveBeenCalled();
  });

  it('não derruba a aplicação quando a remoção falha', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('sem acesso');
    });

    expect(() => safeLocalStorage.removeItem('gplus')).not.toThrow();
  });
});
