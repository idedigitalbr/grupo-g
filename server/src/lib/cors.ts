/** Origens do front autorizadas a chamar a API (variável CORS_ORIGINS, separadas por vírgula). */
export function allowedOrigins(): string[] {
  const list = (process.env.CORS_ORIGINS ?? 'http://localhost:3001,http://localhost:3002,http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set([process.env.BETTER_AUTH_URL ?? 'http://localhost:3100', ...list])];
}

/** Cabeçalhos CORS para a origem da requisição (vazio se a origem não é autorizada). */
export function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !allowedOrigins().includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Gplus-Via',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}
