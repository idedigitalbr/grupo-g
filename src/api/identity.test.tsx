import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialsOf, signOut, useLiveIdentity } from './identity';
import { useSession } from './session';

const ME = { id: 'u1', name: 'Dona Breton', email: 'breton@gplus.local', role: 'LOJISTA', storeSlug: 'breton', professionalSlug: null, via: 'site', scopes: [], collections: {} };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useSession.setState({ status: 'demo', user: null });
});

describe('identidade da conta logada', () => {
  it('iniciais: primeira e última palavra do nome', () => {
    expect(initialsOf('Dona Breton')).toBe('DB');
    expect(initialsOf('maria')).toBe('M');
    expect(initialsOf('Ana Maria de Souza')).toBe('AS');
    expect(initialsOf('   ')).toBe('?');
  });

  it('só existe identidade com a API ligada e a pessoa logada (nunca na demonstração)', () => {
    useSession.setState({ status: 'demo', user: null });
    expect(renderHook(() => useLiveIdentity()).result.current).toBeNull();
    useSession.setState({ status: 'anonymous', user: null });
    expect(renderHook(() => useLiveIdentity()).result.current).toBeNull();
    useSession.setState({ status: 'authenticated', user: ME as never });
    const live = renderHook(() => useLiveIdentity()).result.current;
    expect(live).toMatchObject({ name: 'Dona Breton', initials: 'DB', email: 'breton@gplus.local', storeSlug: 'breton', panelRole: 'lojista' });
  });

  it('sair encerra a sessão no servidor e volta ao início', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: URL) => { calls.push(String(input)); return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }); }));
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    useSession.setState({ status: 'authenticated', user: ME as never });
    await signOut();
    expect(calls.some((url) => url.endsWith('/api/auth/sign-out'))).toBe(true);
    expect(useSession.getState().status).toBe('anonymous');
    expect(assign).toHaveBeenCalledTimes(1);
  });
});
