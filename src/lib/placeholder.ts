/* Marcadores de "ainda sem dado" (ex.: "A confirmar") nunca aparecem na tela pública. */

export function isPlaceholder(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const text = String(value).trim();
  return text === '' || text === '—' || text === '-' || /a confirmar|confirmar/i.test(text);
}

/** Devolve o texto limpo, ou `undefined` quando vazio ou marcador. */
export function realText<T extends string | null | undefined>(value: T): string | undefined {
  return isPlaceholder(value) ? undefined : String(value).trim();
}
