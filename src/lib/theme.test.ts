import { describe, expect, it } from 'vitest';
import { getDefaultThemeForPath, getThemeSection, resolveTheme, setThemeOverride } from './theme';

describe('tema padrão por seção', () => {
  it('lojas sempre abrem no modo claro', () => {
    for (const p of ['/lojas', '/lojas/', '/lojas/amx-futura', '/lojas/amx-futura/produtos', '/explorar-lojas']) {
      expect(getDefaultThemeForPath(p)).toBe('light');
    }
  });

  it('arquitetos sempre abrem no modo escuro', () => {
    for (const p of ['/profissionais', '/explorar', '/explorar-profissionais', '/profissionais/ana', '/profissionais/ana/projetos']) {
      expect(getDefaultThemeForPath(p)).toBe('dark');
    }
  });

  it('a escolha do botão vale só na seção em que foi feita', () => {
    setThemeOverride('/lojas', 'dark');
    expect(resolveTheme('/lojas/amx-futura')).toBe('dark');
    expect(resolveTheme('/profissionais')).toBe('dark');
    expect(getThemeSection('/profissionais')).toBe('profissionais');
    setThemeOverride('/profissionais/ana', 'light');
    expect(resolveTheme('/profissionais')).toBe('light');
    // voltou para lojas: a escolha anterior foi descartada, volta ao padrão
    expect(resolveTheme('/lojas')).toBe('light');
  });
});
