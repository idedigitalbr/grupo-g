import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, ApiUnavailableError, apiFetch, apiHealth } from './client';
import { getApiUrl, isApiConfigured, normalizeApiUrl } from './config';
import { useSession } from './session';
import { panelRouteFor } from './types';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const ME = {
  id: 'u1', name: 'Mariana Costa', email: 'cliente@gplus.local', role: 'CLIENTE', storeSlug: null, professionalSlug: null,
  via: 'site', scopes: [], collections: {},
};

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('VITE_API_URL', 'http://localhost:3105/');
  useSession.setState({ status: 'checking', user: null });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('config da API', () => {
  it('normaliza o endereço e descarta valores inválidos', () => {
    expect(normalizeApiUrl(' http://localhost:3105/ ')).toBe('http://localhost:3105');
    expect(normalizeApiUrl('https://api.exemplo.com.br/base//')).toBe('https://api.exemplo.com.br/base');
    expect(normalizeApiUrl('')).toBeNull();
    expect(normalizeApiUrl('ftp://servidor')).toBeNull();
    expect(normalizeApiUrl('isto não é endereço')).toBeNull();
    expect(normalizeApiUrl(undefined)).toBeNull();
  });

  it('sem VITE_API_URL o site fica em modo demonstração', () => {
    vi.stubEnv('VITE_API_URL', '');
    expect(getApiUrl()).toBeNull();
    expect(isApiConfigured()).toBe(false);
  });
});

describe('apiFetch', () => {
  it('chama a API com cookie e devolve o JSON', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    await expect(apiFetch('/api/saude', { query: { limit: 18, vazio: '' } })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toBe('http://localhost:3105/api/saude?limit=18');
    expect(init.credentials).toBe('include');
  });

  it('manda o corpo como JSON', async () => {
    fetchMock.mockResolvedValue(json({}));
    await apiFetch('/api/x', { method: 'POST', body: { a: 1 } });
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('sem API configurada avisa que é modo demonstração e nem tenta a rede', async () => {
    vi.stubEnv('VITE_API_URL', '');
    await expect(apiFetch('/api/saude')).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rede fora do ar e 503 viram "indisponível"', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiFetch('/api/saude')).rejects.toBeInstanceOf(ApiUnavailableError);
    fetchMock.mockResolvedValueOnce(json({}, 503));
    await expect(apiFetch('/api/saude')).rejects.toBeInstanceOf(ApiUnavailableError);
  });

  it('recusas da API viram ApiError com mensagem em português', async () => {
    fetchMock.mockResolvedValueOnce(json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' }, 401));
    await expect(apiFetch('/api/auth/sign-in/email', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 401, code: 'INVALID_EMAIL_OR_PASSWORD', message: 'E-mail ou senha incorretos.',
    });
    fetchMock.mockResolvedValueOnce(json({ error: { code: 'sem_permissao', message: 'x' } }, 403));
    await expect(apiFetch('/api/v1/keys')).rejects.toMatchObject({ status: 403, message: 'Seu perfil não tem permissão para isso.' });
    fetchMock.mockResolvedValueOnce(json({ error: { code: 'validacao', message: 'Campo inválido.' } }, 422));
    await expect(apiFetch('/api/v1/projects', { method: 'POST', body: {} })).rejects.toBeInstanceOf(ApiError);
  });

  it('apiHealth nunca lança', async () => {
    fetchMock.mockResolvedValueOnce(json({ ok: true }));
    await expect(apiHealth()).resolves.toBe(true);
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiHealth()).resolves.toBe(false);
  });
});

describe('sessão', () => {
  it('sem API fica em modo demonstração', async () => {
    vi.stubEnv('VITE_API_URL', '');
    await useSession.getState().init();
    expect(useSession.getState().status).toBe('demo');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('com cookie válido fica autenticado; sem cookie, anônimo', async () => {
    fetchMock.mockResolvedValueOnce(json({ session: {}, user: {} })).mockResolvedValueOnce(json(ME));
    await useSession.getState().init(true);
    expect(useSession.getState()).toMatchObject({ status: 'authenticated', user: { name: 'Mariana Costa' } });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/auth/get-session');

    fetchMock.mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401));
    await useSession.getState().init(true);
    expect(useSession.getState()).toMatchObject({ status: 'anonymous', user: null });
  });

  it('visitante sem login: o Better Auth responde 200 com null e o /me nem é chamado (sem 401 no console)', async () => {
    fetchMock.mockResolvedValueOnce(json(null));
    await useSession.getState().init(true);
    expect(useSession.getState()).toMatchObject({ status: 'anonymous', user: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/auth/get-session');
  });

  it('API fora do ar: cai para a demonstração (offline)', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await useSession.getState().init(true);
    expect(useSession.getState().status).toBe('offline');
  });

  it('entra, confere quem é pelo /api/v1/me e guarda o perfil', async () => {
    fetchMock.mockResolvedValueOnce(json({ token: 't', user: {} })).mockResolvedValueOnce(json({ ...ME, role: 'LOJISTA', storeSlug: 'bontempo' }));
    const user = await useSession.getState().login(' lojista@gplus.local ', 'segredo123');
    expect(user.role).toBe('LOJISTA');
    expect(useSession.getState().status).toBe('authenticated');
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toBe('http://localhost:3105/api/auth/sign-in/email');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'lojista@gplus.local', password: 'segredo123' });
  });

  it('senha errada não muda a sessão', async () => {
    fetchMock.mockResolvedValueOnce(json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'x' }, 401));
    useSession.setState({ status: 'anonymous' });
    await expect(useSession.getState().login('a@b.com', 'errada')).rejects.toThrow('E-mail ou senha incorretos.');
    expect(useSession.getState()).toMatchObject({ status: 'anonymous', user: null });
  });

  it('cadastra e já entra', async () => {
    fetchMock.mockResolvedValueOnce(json({ token: 't', user: {} })).mockResolvedValueOnce(json(ME));
    await useSession.getState().register(' Mariana Costa ', 'cliente@gplus.local', 'senhaforte1');
    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body))).toEqual({
      name: 'Mariana Costa', email: 'cliente@gplus.local', password: 'senhaforte1',
    });
    expect(useSession.getState().status).toBe('authenticated');
  });

  it('sai da conta mesmo se a API falhar', async () => {
    useSession.setState({ status: 'authenticated', user: ME as never });
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await useSession.getState().logout();
    expect(useSession.getState()).toMatchObject({ status: 'anonymous', user: null });
  });
});

describe('painel por perfil', () => {
  it('cada perfil abre o seu painel', () => {
    expect(['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'].map((role) => panelRouteFor(role as never))).toEqual([
      '/painel/cliente', '/painel/profissional', '/painel/lojista', '/painel/parceiro', '/painel/colaborador', '/painel/admin',
    ]);
    expect(panelRouteFor(null)).toBe('/painel/cliente');
  });
});
