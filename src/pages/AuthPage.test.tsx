import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSession } from '../api';
import AuthPage from './AuthPage';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const ME = { id: 'u1', name: 'Mariana Costa', email: 'cliente@gplus.local', role: 'CLIENTE', storeSlug: null, professionalSlug: null, via: 'site', scopes: [], collections: {} };

const renderPage = (register = false) => render(<MemoryRouter><AuthPage register={register} ready /></MemoryRouter>);

beforeEach(() => { useSession.setState({ status: 'demo', user: null }); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('AuthPage', () => {
  it('sem API mostra a demonstração de sempre (perfis para escolher)', () => {
    renderPage();
    expect(screen.getByText('Escolha com qual perfil entrar')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Cliente|Arquiteto|Lojista/, hidden: true })).toHaveLength(3);
  });

  it('com API fora do ar volta para a demonstração e avisa', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    await waitFor(() => expect(screen.getByText('Escolha com qual perfil entrar')).toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('modo demonstração');
  });

  it('com API ligada o formulário é real: valida e mostra o erro da API', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401))
      .mockResolvedValueOnce(json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'x' }, 401));
    vi.stubGlobal('fetch', fetchMock);
    useSession.setState({ status: 'checking', user: null });
    renderPage();

    await waitFor(() => expect(screen.getByLabelText('Usuário ou e-mail')).toBeEnabled());
    expect(screen.queryByText('Escolha com qual perfil entrar')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Entrar/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Digite um usuário ou e-mail válido.');

    fireEvent.change(screen.getByLabelText('Usuário ou e-mail'), { target: { value: 'cliente@gplus.local' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada123' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Entrar/ })); });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.'));
  });

  it('entra só com o usuário: "Lojista" vira lojista@gplus.local', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401))
      .mockResolvedValueOnce(json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'x' }, 401));
    vi.stubGlobal('fetch', fetchMock);
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    await waitFor(() => expect(screen.getByLabelText('Usuário ou e-mail')).toBeEnabled());

    fireEvent.change(screen.getByLabelText('Usuário ou e-mail'), { target: { value: ' Lojista ' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada123' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Entrar/ })); });
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    const sent = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body ?? '{}')) as { email?: string };
    expect(sent.email).toBe('lojista@gplus.local');
  });

  it('atalhos de perfil escrevem o usuário, levam o foco para a senha e podem ser escondidos', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)));
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    await waitFor(() => expect(screen.getByLabelText('Usuário ou e-mail')).toBeEnabled());
    expect(screen.getAllByRole('button', { name: /^(Cliente|Arquiteto|Lojista|Parceiro|Colaborador|Admin)$/ })).toHaveLength(6);

    fireEvent.click(screen.getByRole('button', { name: 'Lojista' }));
    expect(screen.getByLabelText('Usuário ou e-mail')).toHaveValue('lojista');
    expect(screen.getByLabelText('Senha')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Lojista' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('atalhos de perfil somem com VITE_DEMO_PROFILES=0', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubEnv('VITE_DEMO_PROFILES', '0');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)));
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    await waitFor(() => expect(screen.getByLabelText('Usuário ou e-mail')).toBeEnabled());
    expect(screen.queryByRole('button', { name: 'Lojista' })).not.toBeInTheDocument();
  });
  it('cadastro exige senha de 8 caracteres e não oferece escolher perfil', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)));
    useSession.setState({ status: 'checking', user: null });
    renderPage(true);
    await waitFor(() => expect(screen.getByLabelText('Nome completo')).toBeEnabled());
    expect(screen.queryByLabelText('Quero participar como')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Mariana Costa' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'nova@gplus.local' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'curta' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('pelo menos 8 caracteres');
  });

  it('quem já está logado vê o atalho para o painel', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(ME)));
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    expect(await screen.findByText(/Mariana Costa/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ir para o meu painel/ })).toBeInTheDocument();
  });
});
