/*
 * Cliente HTTP compartilhado pela CLI e pelo servidor MCP.
 * Fala o contrato da API v1 do Grupo G+:
 *   GET    /api/v1/{coleção}?limit&after&q&campo=valor  -> { items, total, nextCursor, pageSize }
 *   GET    /api/v1/{coleção}/{id}
 *   POST   /api/v1/{coleção}                            -> 201 com o registro
 *   PATCH  /api/v1/{coleção}/{id}                       -> altera só os campos enviados
 *   PUT    /api/v1/{coleção}/{id}                       -> troca o registro inteiro
 *   DELETE /api/v1/{coleção}/{id}                       -> { deleted: true, id }
 * Erros chegam como { error: { code, message, details? } }.
 * A chave vai em `Authorization: Bearer gplus_...` e o meio de acesso em `X-Gplus-Via` (cli ou mcp).
 */

export type Via = 'cli' | 'mcp';

export type ApiRecord = Record<string, unknown> & { id: string; _meta?: { ownerId: string | null; storeSlug: string | null; createdAt: string; updatedAt: string } };

export type Page = { items: ApiRecord[]; total: number; nextCursor: number | null; pageSize: number };

export type Me = {
  id: string;
  name: string;
  email: string;
  role: string;
  storeSlug: string | null;
  professionalSlug: string | null;
  via: string;
  scopes: string[];
  collections: Record<string, { label: string; create: boolean; update: boolean; delete: boolean }>;
};

export type CollectionInfo = { name: string; label: string; public: boolean; create: boolean; update: boolean; delete: boolean };

export type KeyInfo = {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export type CreatedKey = Omit<KeyInfo, 'lastUsedAt' | 'revokedAt'> & { key: string };

/** Listas de administração: o cursor 
extCursor é o id do último item (texto), não um número. */
export type AdminPage = { items: Record<string, unknown>[]; total: number; nextCursor: string | null; pageSize: number };

export type ListOptions = { limit?: number; after?: number; q?: string; where?: Record<string, string> };

/** Erro devolvido pela API (ou falha de rede, com `status` 0). */
export class GplusApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'GplusApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type ClientOptions = {
  baseUrl: string;
  key?: string | null;
  via?: Via;
  /** Para testes: troca o `fetch` global. */
  fetchImpl?: typeof fetch;
  /** Espera entre tentativas após 429 (para testes não esperarem de verdade). */
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  /** Quantas vezes repetir uma chamada recusada por excesso de requisições (429). */
  retries429?: number;
};

const USER_AGENT = 'gplus-cli/0.1';
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Coleção e id vão na URL: aceita só os caracteres que a API aceita, sem deixar `../` passar. */
export function pathSegment(value: string, what: string): string {
  if (!value || !/^[\w.@:-]{1,120}$/.test(value) || value === '.' || value === '..') {
    throw new GplusApiError(400, 'requisicao_invalida', `${what} inválido: "${value}". Use letras, números, ponto, traço, dois-pontos ou arroba.`);
  }
  return encodeURIComponent(value);
}

export class GplusClient {
  readonly baseUrl: string;
  readonly key: string | null;
  readonly via: Via;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;
  private readonly retries429: number;

  constructor(options: ClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.key = options.key ?? null;
    this.via = options.via ?? 'cli';
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.sleep = options.sleep ?? defaultSleep;
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.retries429 = options.retries429 ?? 2;
  }

  /** Chamada genérica. Devolve o JSON da resposta ou lança `GplusApiError`. */
  async request<T = unknown>(method: string, path: string, init: { query?: Record<string, string | number | undefined>; body?: unknown; headers?: Record<string, string>; auth?: boolean } = {}): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [k, v] of Object.entries(init.query ?? {})) if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
    const headers: Record<string, string> = { Accept: 'application/json', 'User-Agent': USER_AGENT, 'X-Gplus-Via': this.via, ...init.headers };
    if (init.auth !== false && this.key) headers.Authorization = `Bearer ${this.key}`;
    let body: string | undefined;
    if (init.body !== undefined) {
      body = JSON.stringify(init.body);
      headers['Content-Type'] = 'application/json';
    }

    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await this.fetchImpl(url, { method, headers, body, signal: AbortSignal.timeout(this.timeoutMs) });
      } catch (e) {
        const reason = e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e);
        throw new GplusApiError(0, 'sem_conexao', `Não consegui falar com o servidor em ${this.baseUrl} (${reason}). Ele está ligado? Em desenvolvimento: npm run dev.`);
      }
      if (res.status === 429 && attempt < this.retries429) {
        const wait = Math.min(Math.max(Number(res.headers.get('retry-after')) || 1, 1), 10);
        await this.sleep(wait * 1000);
        continue;
      }
      return this.parse<T>(res);
    }
  }

  private async parse<T>(res: Response): Promise<T> {
    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (res.ok) throw new GplusApiError(res.status, 'resposta_invalida', 'O servidor respondeu algo que não é JSON. O endereço está certo?');
      }
    }
    if (res.ok) return data as T;
    const err = (data as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    if (err?.message) throw new GplusApiError(res.status, err.code ?? 'erro', err.message, err.details);
    throw new GplusApiError(res.status, `http_${res.status}`, `O servidor respondeu ${res.status} ${res.statusText}`.trim());
  }

  /* ------------------------------ quem sou eu ------------------------------ */

  me(): Promise<Me> {
    return this.request<Me>('GET', '/api/v1/me');
  }

  async collections(): Promise<CollectionInfo[]> {
    return (await this.request<{ items: CollectionInfo[] }>('GET', '/api/v1/collections')).items;
  }

  /* ------------------------------ dados ------------------------------ */

  list(collection: string, options: ListOptions = {}): Promise<Page> {
    return this.request<Page>('GET', `/api/v1/${pathSegment(collection, 'Coleção')}`, {
      query: { limit: options.limit, after: options.after, q: options.q, ...options.where },
    });
  }

  /** Segue o "Ver mais" (nextCursor) até acabar ou até `max` registros. */
  async listAll(collection: string, options: Omit<ListOptions, 'after'> & { max?: number; onPage?: (page: Page, total: number) => void } = {}): Promise<{ items: ApiRecord[]; total: number; truncated: boolean }> {
    const max = options.max ?? 10_000;
    const items: ApiRecord[] = [];
    let after: number | undefined;
    for (;;) {
      const page = await this.list(collection, { limit: options.limit ?? 100, q: options.q, where: options.where, after });
      const total = page.total;
      items.push(...page.items);
      options.onPage?.(page, items.length);
      if (page.nextCursor === null || page.nextCursor === undefined) return { items, total, truncated: false };
      if (items.length >= max) return { items: items.slice(0, max), total, truncated: true };
      after = page.nextCursor;
    }
  }

  get(collection: string, id: string): Promise<ApiRecord> {
    return this.request<ApiRecord>('GET', `/api/v1/${pathSegment(collection, 'Coleção')}/${pathSegment(id, 'Id')}`);
  }

  create(collection: string, record: Record<string, unknown>): Promise<ApiRecord> {
    return this.request<ApiRecord>('POST', `/api/v1/${pathSegment(collection, 'Coleção')}`, { body: record });
  }

  /** PATCH: altera só os campos enviados. */
  update(collection: string, id: string, fields: Record<string, unknown>): Promise<ApiRecord> {
    return this.request<ApiRecord>('PATCH', `/api/v1/${pathSegment(collection, 'Coleção')}/${pathSegment(id, 'Id')}`, { body: fields });
  }

  /** PUT: troca o registro inteiro. */
  replace(collection: string, id: string, record: Record<string, unknown>): Promise<ApiRecord> {
    return this.request<ApiRecord>('PUT', `/api/v1/${pathSegment(collection, 'Coleção')}/${pathSegment(id, 'Id')}`, { body: record });
  }

  remove(collection: string, id: string): Promise<{ deleted: boolean; id: string }> {
    return this.request('DELETE', `/api/v1/${pathSegment(collection, 'Coleção')}/${pathSegment(id, 'Id')}`);
  }

  /** Envio em lote (até 500 operações por chamada): cada operação passa pelas mesmas permissões. */
  sync(ops: { op: 'upsert' | 'delete'; collection: string; id: string; data?: Record<string, unknown> }[]): Promise<{ results: { collection: string; id: string; ok: boolean; status: number; code?: string; message?: string }[]; failed: number }> {
    return this.request('POST', '/api/v1/sync', { body: { ops } });
  }

  /** Resumo do painel do perfil (contagens por coleção e avisos não lidos). */
  dashboard(): Promise<Record<string, unknown>> {
    return this.request('GET', '/api/v1/dashboard');
  }

  /* ------------------------------ chaves de acesso ------------------------------ */

  async keys(): Promise<KeyInfo[]> {
    return (await this.request<{ items: KeyInfo[] }>('GET', '/api/v1/keys')).items;
  }

  /** Só funciona com a sessão do site (cookie): chave não cria chave. Veja `signIn`. */
  createKey(input: { name: string; scopes?: string[]; expiresInDays?: number }, sessionCookie: string): Promise<CreatedKey> {
    return this.request<CreatedKey>('POST', '/api/v1/keys', { body: input, auth: false, headers: { Cookie: sessionCookie } });
  }

  revokeKey(id: string): Promise<{ revoked: boolean; id: string }> {
    return this.request('DELETE', `/api/v1/keys/${pathSegment(id, 'Id da chave')}`);
  }

  /** Entra com e-mail e senha (Better Auth) e devolve o cookie da sessão, usado só para criar uma chave. */
  async signIn(email: string, password: string): Promise<string> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': USER_AGENT, Origin: this.baseUrl },
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (e) {
      throw new GplusApiError(0, 'sem_conexao', `Não consegui falar com o servidor em ${this.baseUrl} (${e instanceof Error ? e.message : String(e)}). Ele está ligado?`);
    }
    /* O login do site só aceita pedidos de uma origem conhecida (o próprio endereço do servidor, BETTER_AUTH_URL). */
    if (res.status === 403) {
      const code = ((await res.json().catch(() => null)) as { code?: string } | null)?.code ?? '';
      if (/ORIGIN/i.test(code)) throw new GplusApiError(403, 'origem_recusada', `O servidor não aceitou o endereço ${this.baseUrl} para entrar com senha. Use o mesmo endereço configurado no servidor (BETTER_AUTH_URL), por exemplo: gplus login --url http://localhost:3100 ...`);
    }
    if (res.status === 401 || res.status === 403 || res.status === 400) throw new GplusApiError(401, 'login_recusado', 'E-mail ou senha incorretos.');
    if (!res.ok) throw new GplusApiError(res.status, `http_${res.status}`, `Não foi possível entrar (${res.status}).`);
    const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    if (!cookie) throw new GplusApiError(502, 'sem_sessao', 'O servidor aceitou o login, mas não devolveu a sessão.');
    return cookie;
  }

  /* ------------------------------ administração (fases 5 e 6 do servidor) ------------------------------ */

  adminUsers(options: { limit?: number; after?: string; role?: string; status?: string } = {}): Promise<AdminPage> {
    return this.request('GET', '/api/v1/admin/users', { query: { ...options } });
  }

  /** Muda papel, situação ou vínculos de uma conta (só administração). */
  adminUpdateUser(id: string, patch: { role?: string; status?: string; storeSlug?: string | null; professionalSlug?: string | null }): Promise<Record<string, unknown>> {
    return this.request('PATCH', `/api/v1/admin/users/${encodeURIComponent(id)}`, { body: patch });
  }

  adminAudit(options: { limit?: number; after?: string; collection?: string; via?: string; action?: string; actorId?: string } = {}): Promise<AdminPage> {
    return this.request('GET', '/api/v1/admin/audit', { query: { ...options } });
  }

  /** Chave de administração precisa do escopo backups:<ação> (ou *:*). */
  adminBackups(): Promise<{ items: Record<string, unknown>[]; pgDump?: boolean }> {
    return this.request('GET', '/api/v1/admin/backups');
  }

  adminBackup(id: string): Promise<Record<string, unknown>> {
    return this.request('GET', `/api/v1/admin/backups/${pathSegment(id, 'Id do backup')}`);
  }

  adminCreateBackup(input: { note?: string; kind?: 'json' | 'pg_dump' | 'auto' } = {}): Promise<Record<string, unknown>> {
    return this.request('POST', '/api/v1/admin/backups', { body: input });
  }

  /** O servidor só restaura com a frase exata `RESTAURAR <id>`; com `dryRun` só confere e mostra o que mudaria. */
  adminRestoreBackup(id: string, options: { dryRun?: boolean } = {}): Promise<Record<string, unknown>> {
    return this.request('POST', `/api/v1/admin/backups/${pathSegment(id, 'Id do backup')}/restore`, { body: options.dryRun ? { dryRun: true } : { confirm: `RESTAURAR ${id}` } });
  }

  /** Esquema OpenAPI publicado pelo servidor (fase 5). Não precisa de chave. */
  openapi(): Promise<Record<string, unknown>> {
    return this.request('GET', '/api/v1/openapi.json', { auth: false });
  }
}
