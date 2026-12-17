import type { StateStorage } from 'zustand/middleware';

/**
 * Armazenamento tolerante a falhas: modo privado, quota cheia ou JSON inválido
 * não derrubam a aplicação; os dados corrompidos são descartados e o seed volta.
 */
export const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      const raw = localStorage.getItem(name);
      if (!raw) return null;
      JSON.parse(raw);
      return raw;
    } catch {
      try {
        localStorage.removeItem(name);
      } catch {
        // Sem acesso ao armazenamento: segue com os dados em memória.
      }
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch (error) {
      console.warn('[G+] Não foi possível salvar os dados demonstrativos.', error);
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      // Ignora ambientes sem armazenamento.
    }
  },
};
