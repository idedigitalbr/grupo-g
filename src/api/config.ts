/*
 * Configuração da API. Sem VITE_API_URL o site roda 100% em modo demonstração
 * (dados de exemplo no navegador), exatamente como o GitHub Pages publica hoje.
 */

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

/** Aceita só endereços http(s) válidos e remove a barra final. Qualquer outra coisa vira "sem API". */
export function normalizeApiUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

/** Lê a variável a cada chamada (permite trocar nos testes). */
export function getApiUrl(): string | null {
  return normalizeApiUrl((import.meta.env as ImportMetaEnv).VITE_API_URL);
}

export const isApiConfigured = (): boolean => getApiUrl() !== null;
