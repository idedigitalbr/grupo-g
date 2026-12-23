import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { switchModeFor, useSession, type ApiMe } from '../api';
import ImpersonateDialog from './ImpersonateDialog';
import ImpersonationBanner from './ImpersonationBanner';
import { useImpersonateDialog } from './impersonateStore';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const me = (over: Partial<ApiMe>): ApiMe => ({ id: 'adm', name: 'Equipe G+', email: 'admin@gplus.local', role: 'ADMIN', storeSlug: null, professionalSlug: null, via: 'site', scopes: [], collections: {}, impersonatedBy: null, ...over });
const ACCOUNT = { id: 'loj1', name: 'Clara Nogueira', email: 'lojista@gplus.local', role: 'LOJISTA', status: 'ativo', storeSlug: 'breton', professionalSlug: null };

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  useImpersonateDialog.setState({ open: false });
  useSession.setState({ status: 'demo', user: null });
});

describe('switchModeFor: quem vê "Trocar de perfil"', () => {
  it('só a administração (e, sem API, só o admin da demonstração)', () => {
    expect(switchModeFor('authenticated', me({}), null)).toBe('live');
    expect(switchModeFor('authenticated', me({ role: 'LOJISTA' }), 'admin')).toBeNull();
    expect(switchModeFor('authenticated', me({ role: 'CLIENTE' }), null)).toBeNull();
    expect(switchModeFor('authenticated', me({ role: 'LOJISTA', impersonatedBy: { id: 'adm', name: 'Equipe G+', email: 'a@b.c' } }), null)).toBe('back');
    expect(switchModeFor('demo', null, 'admin')).toBe('demo');
    expect(switchModeFor('demo', null, 'lojista')).toBeNull();
    expect(switchModeFor('anonymous', null, null)).toBeNull();
    expect(switchModeFor('checking', null, 'admin')).toBeNull();
  });
});

describe('janela de troca de perfil', () => {
  const renderDialog = () => render(
    <MemoryRouter initialEntries={['/painel/admin']}>
      <ImpersonateDialog />
      <Routes><Route path="/painel/lojista" element={<p>PAINEL DO LOJISTA</p>} /><Route path="*" element={<p>OUTRA</p>} /></Routes>
    </MemoryRouter>,
  );

  it('escolhe o tipo, busca uma pessoa real e entra no painel dela', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    fetchMock.mockImplementation(async (url: URL, init?: RequestInit) => {
      const path = url.pathname;
      if (path === '/api/v1/admin/users') return json({ items: [ACCOUNT], total: 1, nextCursor: null, pageSize: 18 });
      if (path === '/api/v1/admin/impersonate') { expect(JSON.parse(String(init?.body))).toEqual({ userId: 'loj1' }); return json({ ok: true }); }
      if (path === '/api/v1/me') return json(me({ id: 'loj1', name: 'Clara Nogueira', role: 'LOJISTA', impersonatedBy: { id: 'adm', name: 'Equipe G+', email: 'admin@gplus.local' } }));
      return json({}, 404);
    });
    renderDialog();
    useImpersonateDialog.getState().show();

    fireEvent.click(await screen.findByTestId('imp-type-LOJISTA'));
    expect(await screen.findByText('Clara Nogueira')).toBeInTheDocument();
    const listCall = fetchMock.mock.calls.map(([u]) => u as URL).find((u) => u.pathname === '/api/v1/admin/users')!;
    expect(listCall.searchParams.get('role')).toBe('LOJISTA');
    expect(listCall.searchParams.get('status')).toBe('ativo');
    expect(listCall.searchParams.get('limit')).toBe('18');

    fireEvent.click(screen.getByTestId('imp-person'));
    expect(await screen.findByText('PAINEL DO LOJISTA')).toBeInTheDocument();
    expect(useSession.getState().user?.impersonatedBy?.id).toBe('adm');
  });

  it('mostra o motivo quando o servidor recusa e não entra', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    fetchMock.mockImplementation(async (url: URL) => {
      if (url.pathname === '/api/v1/admin/users') return json({ items: [ACCOUNT], total: 1, nextCursor: null, pageSize: 18 });
      return json({ error: { code: 'sem_permissao', message: 'A conta não está ativa.' } }, 403);
    });
    renderDialog();
    useImpersonateDialog.getState().show();
    fireEvent.click(await screen.findByTestId('imp-type-LOJISTA'));
    fireEvent.click(await screen.findByTestId('imp-person'));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.queryByText('PAINEL DO LOJISTA')).not.toBeInTheDocument();
  });

  it('quem não é administração não recebe a janela', () => {
    useSession.setState({ status: 'authenticated', user: me({ role: 'LOJISTA' }) });
    renderDialog();
    useImpersonateDialog.getState().show();
    expect(screen.queryByText('Trocar de perfil')).not.toBeInTheDocument();
  });
});

describe('faixa "Você está vendo como"', () => {
  it('aparece só durante a impersonação e volta ao admin', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    const { rerender } = render(<MemoryRouter><ImpersonationBanner /></MemoryRouter>);
    expect(screen.queryByTestId('impersonation-banner')).not.toBeInTheDocument();

    useSession.setState({ user: me({ id: 'loj1', name: 'Clara Nogueira', role: 'LOJISTA', impersonatedBy: { id: 'adm', name: 'Equipe G+', email: 'admin@gplus.local' } }) });
    rerender(<MemoryRouter><ImpersonationBanner /></MemoryRouter>);
    expect(await screen.findByTestId('impersonation-banner')).toHaveTextContent('Você está vendo como Clara Nogueira');

    fetchMock.mockImplementation(async (url: URL) => (url.pathname === '/api/v1/me' ? json(me({})) : json({ ok: true })));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao admin' }));
    await waitFor(() => expect(screen.queryByTestId('impersonation-banner')).not.toBeInTheDocument());
    expect(fetchMock.mock.calls.some(([u]) => (u as URL).pathname === '/api/v1/admin/impersonate/stop')).toBe(true);
    expect(useSession.getState().user?.role).toBe('ADMIN');
  });
});
