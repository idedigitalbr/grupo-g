import { z } from 'zod';
import { badRequest } from '@/lib/errors';
import { MAX_PAGE_SIZE, type ListOptions } from '@/lib/records';

const RESERVED = new Set(['limit', 'after', 'q']);
const FIELD_RE = /^\w{1,60}$/;
const MAX_FILTERS = 10;

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  after: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().min(1).max(200).optional(),
});

/** Lê `?limit&after&q` e, para o resto, filtros de igualdade (`?status=Ativo&store=bontempo`). */
export function parseListQuery(url: URL): ListOptions {
  const raw: Record<string, string> = {};
  const where: Record<string, string> = {};
  for (const [name, value] of url.searchParams) {
    if (RESERVED.has(name)) {
      if (value !== '') raw[name] = value;
      continue;
    }
    if (!FIELD_RE.test(name)) throw badRequest(`Filtro inválido: "${name}". Use só letras, números e _.`);
    where[name] = value;
  }
  if (Object.keys(where).length > MAX_FILTERS) throw badRequest(`No máximo ${MAX_FILTERS} filtros por consulta.`);
  const parsed = listSchema.safeParse(raw);
  if (!parsed.success) throw badRequest('Parâmetros de consulta inválidos.', parsed.error.issues);
  return { ...parsed.data, where };
}
