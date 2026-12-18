import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'gplus-theme-mode';

export function getDefaultThemeForPath(pathname: string): ThemeMode {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/' || /^\/profissionais\/[^/]+(?:\/[^/]+)?$/.test(path)) {
    return 'dark';
  }
  return 'light';
}

export function getSavedTheme(): ThemeMode | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function setSavedTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignora ambientes sem acesso ao armazenamento local.
  }
}

export function clearSavedTheme(): void {
  try {
    localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Ignora ambientes sem acesso ao armazenamento local.
  }
}

export function syncThemeToggleElements(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isDark = mode === 'dark';
  const label = isDark ? 'Alternar para modo claro' : 'Alternar para modo escuro';
  const title = isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((el) => {
    el.setAttribute('aria-checked', String(isDark));
    el.setAttribute('aria-label', label);
    el.setAttribute('title', title);
    el.classList.toggle('is-dark', isDark);
  });
}

export function applyDocumentTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  syncThemeToggleElements(mode);
}

export function useTheme(pathname: string, listenLegacyToggle = false) {
  const [saved, setSaved] = useState<ThemeMode | null>(() => getSavedTheme());
  const defaultTheme = getDefaultThemeForPath(pathname);
  const theme: ThemeMode = saved ?? defaultTheme;

  useEffect(() => {
    applyDocumentTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const current = getSavedTheme() ?? getDefaultThemeForPath(pathname);
    const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
    setSavedTheme(next);
    setSaved(next);
    applyDocumentTheme(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('gplus:theme-change'));
    }
  }, [pathname]);

  useEffect(() => {
    const sync = () => setSaved(getSavedTheme());
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === THEME_STORAGE_KEY) sync();
    };
    window.addEventListener('gplus:theme-change', sync);
    window.addEventListener('storage', onStorage);
    if (listenLegacyToggle) {
      window.addEventListener('gplus:toggle-theme', toggleTheme);
    }
    return () => {
      window.removeEventListener('gplus:theme-change', sync);
      window.removeEventListener('storage', onStorage);
      if (listenLegacyToggle) {
        window.removeEventListener('gplus:toggle-theme', toggleTheme);
      }
    };
  }, [listenLegacyToggle, toggleTheme]);

  return {
    theme,
    defaultTheme,
    isOverride: saved !== null,
    toggleTheme,
  };
}
