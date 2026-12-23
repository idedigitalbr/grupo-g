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
  it('cadastro mostra primeiro o tipo de conta e só depois o formulário', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)));
    useSession.setState({ status: 'checking', user: null });
    renderPage(true);
    await waitFor(() => expect(screen.getByRole('group', { name: 'Tipo de conta' })).toBeEnabled());
    expect(screen.getAllByRole('button', { name: /^(Cliente|Arquiteto|Lojista|Parceiro|Colaborador)$/ })).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /^(Admin|Administração)$/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Nome completo')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Quero participar como')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Arquiteto' }));
    expect(screen.getByRole('button', { name: 'Arquiteto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Nome completo')).toBeInTheDocument();
  });

  it('parceiro e colaborador criam a conta e o tipo vai ao servidor; administração nunca é oferecida', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    for (const [label, type] of [['Parceiro', 'PARCEIRO'], ['Colaborador', 'COLABORADOR']] as const) {
      const fetchMock = vi.fn()
        .mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401))
        .mockResolvedValueOnce(json({ user: {} }))
        .mockResolvedValueOnce(json({ role: type }))
        .mockResolvedValueOnce(json({ ...ME, role: type, onboarding: { required: true, type } }));
      vi.stubGlobal('fetch', fetchMock);
      useSession.setState({ status: 'checking', user: null });
      renderPage(true);
      await waitFor(() => expect(screen.getByRole('button', { name: label })).toBeEnabled());
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(screen.getByRole('status')).toHaveTextContent(/Tenho um estabelecimento|Trabalho em uma empresa/);
      fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Beatriz Teste' } });
      fireEvent.change(screen.getByLabelText('E-mail ou usuário'), { target: { value: 'beatriz@gplus.local' } });
      fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-de-teste-1' } });
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Criar conta/ })); });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
      const typeCall = fetchMock.mock.calls[2];
      expect(String(typeCall[0])).toContain('/api/v1/me/account-type');
      expect(JSON.parse(String((typeCall[1] as RequestInit).body))).toEqual({ type });
      cleanup();
    }
  });

  it('cadastro exige senha de 8 caracteres', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)));
    useSession.setState({ status: 'checking', user: null });
    renderPage(true);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cliente' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Cliente' }));

    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Mariana Costa' } });
    fireEvent.change(screen.getByLabelText('E-mail ou usuário'), { target: { value: 'nova@gplus.local' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'curta' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar conta/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('pelo menos 8 caracteres');
  });

  it('arquiteto cria a conta e o tipo é enviado ao servidor; usuário simples vira @gplus.local', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401)) // quem sou eu
      .mockResolvedValueOnce(json({ user: {} })) // sign-up
      .mockResolvedValueOnce(json({ role: 'ARQUITETO' })) // account-type
      .mockResolvedValueOnce(json({ ...ME, role: 'ARQUITETO', onboarding: { required: true, type: 'ARQUITETO' } })); // quem sou eu
    vi.stubGlobal('fetch', fetchMock);
    useSession.setState({ status: 'checking', user: null });
    renderPage(true);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Arquiteto' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Arquiteto' }));
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Clara Nogueira' } });
    fireEvent.change(screen.getByLabelText('E-mail ou usuário'), { target: { value: ' Clara ' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-segura-1' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Criar conta/ })); });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    const signUp = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body ?? '{}')) as { email?: string };
    expect(signUp.email).toBe('clara@gplus.local');
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('/api/v1/me/account-type');
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body ?? '{}'))).toEqual({ type: 'ARQUITETO' });
  });

  it('cliente não chama a escolha de tipo (a conta já nasce Cliente)', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(json({ error: { code: 'nao_autenticado', message: 'x' } }, 401))
      .mockResolvedValueOnce(json({ user: {} }))
      .mockResolvedValueOnce(json(ME));
    vi.stubGlobal('fetch', fetchMock);
    useSession.setState({ status: 'checking', user: null });
    renderPage(true);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cliente' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Cliente' }));
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Mariana Costa' } });
    fireEvent.change(screen.getByLabelText('E-mail ou usuário'), { target: { value: 'mariana@email.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-segura-1' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Criar conta/ })); });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes('account-type'))).toBe(false);
  });

  it('quem já está logado vê o atalho para o painel', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => json(ME)));
    useSession.setState({ status: 'checking', user: null });
    renderPage();
    expect(await screen.findByText(/Mariana Costa/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ir para o meu painel/ })).toBeInTheDocument();
  });
});
