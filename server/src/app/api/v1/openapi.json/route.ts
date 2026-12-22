import { buildOpenApi } from '@/lib/openapi';
import { json, preflight } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Especificação OpenAPI 3.1 pública (sem login), para a CLI, o MCP e o ChatGPT Actions. */
export function GET(req: Request): Response {
  return json(buildOpenApi(), {}, req);
}

export const OPTIONS = preflight;
