import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

/** Chave antiga: a escolha do tema não é mais gravada. Só limpamos o resíduo. */
export const THEME_STORAGE_KEY = 'gplus-theme-mode';

export type ThemeSection = 'home' | 'lojas' | 'profissionais' | string;

/** Seção do site: o tema padrão e a escolha temporária valem por seção. */
export function getThemeSection(pathname: string): ThemeSection {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  const first = path.split('/')[1] ?? '';
  if (first === 'lojas' || first === 'explorar-lojas') return 'lojas';
  if (first === 'profissionais' || first === 'explorar' || first === 'explorar-profissionais') return 'profissionais';
  return first;
}

/** Padrão: home e arquitetos sempre escuros; lojas e o resto sempre claros. */
export function getDefaultThemeForPath(pathname: string): ThemeMode {
  const section = getThemeSection(pathname);
  return section === 'home' || section === 'profissionais' ? 'dark' : 'light';
}

// Escolha feita no botão do tema: vive só em memória, vale para a seção em
// que foi feita e some ao reabrir o site ou ao entrar em outra seção.
let override: { section: ThemeSection; mode: ThemeMode } | null = null;

try {
  localStorage.removeItem(THEME_STORAGE_KEY);
} catch {
  // Ignora ambientes sem acesso ao armazenamento local.
}

export function getThemeOverride(pathname: string): ThemeMode | null {
  return override && override.section === getThemeSection(pathname) ? override.mode : null;
}

export function resolveTheme(pathname: string): ThemeMode {
  return getThemeOverride(pathname) ?? getDefaultThemeForPath(pathname);
}

export function setThemeOverride(pathname: string, mode: ThemeMode): void {
  override = { section: getThemeSection(pathname), mode };
}

export function syncThemeToggleElements(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isDark = mode === 'dark';
  const label = isDark ? 'Alternar para modo claro' : 'Alternar para modo escuro';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((el) => {
    el.setAttribute('aria-checked', String(isDark));
    el.setAttribute('aria-label', label);
    el.classList.toggle('is-dark', isDark);
  });
}

export function applyDocumentTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  syncThemeToggleElements(mode);
}

export function useTheme(pathname: string, listenToggleEvent = false) {
  const [, setVersion] = useState(0);
  const theme = resolveTheme(pathname);
  const defaultTheme = getDefaultThemeForPath(pathname);

  useEffect(() => {
    applyDocumentTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = resolveTheme(pathname) === 'dark' ? 'light' : 'dark';
    setThemeOverride(pathname, next);
    applyDocumentTheme(next);
    setVersion((v) => v + 1);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gplus:theme-change'));
    }
  }, [pathname]);

  useEffect(() => {
    const sync = () => setVersion((v) => v + 1);
    window.addEventListener('gplus:theme-change', sync);
    if (listenToggleEvent) {
      window.addEventListener('gplus:toggle-theme', toggleTheme);
    }
    return () => {
      window.removeEventListener('gplus:theme-change', sync);
      if (listenToggleEvent) {
        window.removeEventListener('gplus:toggle-theme', toggleTheme);
      }
    };
  }, [listenToggleEvent, toggleTheme]);

  return {
    theme,
    defaultTheme,
    isOverride: getThemeOverride(pathname) !== null,
    toggleTheme,
  };
}
