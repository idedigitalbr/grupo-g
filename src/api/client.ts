import { getApiUrl } from './config';

/** A API respondeu, mas recusou (401, 403, 404, 422, 429...). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Não há API configurada, ou ela não respondeu (rede, tempo esgotado, 502/503/504). O site cai para a demonstração. */
export class ApiUnavailableError extends Error {
  constructor(message = 'A API não está disponível agora.') {
    super(message);
    this.name = 'ApiUnavailableError';
  }
}

export interface ApiRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  /** Tempo máximo de espera. Padrão: 8 segundos. */
  timeoutMs?: number;
}

const UNAVAILABLE_STATUS = new Set([502, 503, 504]);

/** Traduz os códigos do login (Better Auth) e da API para mensagens simples. */
const FRIENDLY: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_EMAIL: 'Digite um e-mail válido.',
  INVALID_PASSWORD: 'E-mail ou senha incorretos.',
  PASSWORD_TOO_SHORT: 'A senha precisa ter pelo menos 8 caracteres.',
  PASSWORD_TOO_LONG: 'A senha é longa demais.',
  USER_ALREADY_EXISTS: 'Já existe uma conta com este e-mail. Entre ou use outro e-mail.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Já existe uma conta com este e-mail. Entre ou use outro e-mail.',
  nao_autenticado: 'Entre com sua conta para continuar.',
  sem_permissao: 'Seu perfil não tem permissão para isso.',
  limite_excedido: 'Muitas tentativas. Aguarde um instante e tente de novo.',
};

function friendlyMessage(status: number, code: string, fallback: string): string {
  if (FRIENDLY[code]) return FRIENDLY[code];
  if (status === 429) return FRIENDLY.limite_excedido;
  if (status === 401) return FRIENDLY.nao_autenticado;
  if (status === 403) return FRIENDLY.sem_permissao;
  return fallback || 'Não foi possível concluir. Tente de novo.';
}

/** Formatos aceitos: `{ error: { code, message } }` (API do Grupo G+) e `{ code, message }` (login). */
function parseError(status: number, payload: unknown): ApiError {
  const root = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const inner = (root.error && typeof root.error === 'object' ? root.error : root) as Record<string, unknown>;
  const code = typeof inner.code === 'string' ? inner.code : `http_${status}`;
  const message = typeof inner.message === 'string' ? inner.message : '';
  return new ApiError(status, code, friendlyMessage(status, code, message), inner.details);
}

/** Chamada à API com cookie de sessão. Lança `ApiUnavailableError` (cai para a demonstração) ou `ApiError` (a API recusou). */
export async function apiFetch<T = unknown>(path: string, options: ApiRequest = {}): Promise<T> {
  const base = getApiUrl();
  if (!base) throw new ApiUnavailableError('Sem API configurada: modo demonstração.');

  const url = new URL(`${base}${path.startsWith('/') ? path : `/${path}`}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
  const onAbort = () => controller.abort();
  options.signal?.addEventListener('abort', onAbort);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    if (options.signal?.aborted) throw new DOMException('Cancelado.', 'AbortError');
    throw new ApiUnavailableError();
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onAbort);
  }

  if (UNAVAILABLE_STATUS.has(response.status)) throw new ApiUnavailableError();

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) throw parseError(response.status, payload);
  return payload as T;
}

/** Envia uma imagem (já reduzida) para a API e devolve o endereço público dela. Lança ApiError ou ApiUnavailableError. */
export async function apiUploadImage(image: Blob): Promise<{ id: string; url: string }> {
  const base = getApiUrl();
  if (!base) throw new ApiUnavailableError('Sem API configurada: modo demonstração.');
  let response: Response;
  try {
    response = await fetch(`${base}/api/v1/files`, { method: 'POST', credentials: 'include', headers: { Accept: 'application/json', 'Content-Type': image.type || 'application/octet-stream' }, body: image, signal: AbortSignal.timeout(30_000) });
  } catch {
    throw new ApiUnavailableError();
  }
  if (UNAVAILABLE_STATUS.has(response.status)) throw new ApiUnavailableError();
  const payload: unknown = await response.text().then((text) => JSON.parse(text) as unknown).catch(() => null);
  if (!response.ok) throw parseError(response.status, payload);
  const body = (payload ?? {}) as { id?: unknown; url?: unknown };
  if (typeof body.url !== 'string' || typeof body.id !== 'string') throw new ApiUnavailableError('Resposta inesperada da API.');
  return { id: body.id, url: body.url };
}

/** A API está de pé e com o banco respondendo? Nunca lança. */
export async function apiHealth(): Promise<boolean> {
  try {
    const result = await apiFetch<{ ok?: boolean }>('/api/saude', { timeoutMs: 4000 });
    return result?.ok === true;
  } catch {
    return false;
  }
}
