import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PanelGate from '../api/PanelGate';
import { useSession } from '../api';
import type { ApiMe } from '../api';
import { STEPS, emptyValues, professionalSchema, storeSchema } from './onboardingConfig';

const PIXEL = 'data:image/png;base64,iVBORw0KGgo=';
const TEXT = 'Texto de apresentação com mais de quarenta caracteres para passar.';

const me = (over: Partial<ApiMe>): ApiMe => ({ id: 'u1', name: 'Clara Nogueira', email: 'clara@gplus.local', role: 'LOJISTA', storeSlug: null, professionalSlug: null, via: 'site', scopes: [], collections: {}, onboarding: { required: true, type: 'LOJISTA' }, ...over });

const renderGate = (role: 'LOJISTA' | 'ARQUITETO' | 'CLIENTE' = 'LOJISTA') => render(<MemoryRouter><PanelGate role={role}><div>PAINEL DO PERFIL</div></PanelGate></MemoryRouter>);

beforeEach(() => { vi.stubEnv('VITE_API_URL', 'http://localhost:3105'); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); useSession.setState({ status: 'demo', user: null }); });

describe('PanelGate com cadastro obrigatório', () => {
  it('lojista sem loja vê o passo a passo e não vê o painel', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    renderGate('LOJISTA');
    expect(await screen.findByText('Complete o cadastro da sua loja', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-gate')).toBeInTheDocument();
    expect(screen.queryByText('PAINEL DO PERFIL')).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
  });

  it('arquiteto sem perfil vê o formulário de arquiteto', async () => {
    useSession.setState({ status: 'authenticated', user: me({ role: 'ARQUITETO', onboarding: { required: true, type: 'ARQUITETO' } }) });
    renderGate('ARQUITETO');
    expect(await screen.findByText('Complete o seu perfil profissional', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome profissional/)).toHaveValue('Clara Nogueira');
    expect(screen.queryByText('PAINEL DO PERFIL')).not.toBeInTheDocument();
  });

  it('com o cadastro concluído (ou como cliente) o painel abre normalmente', async () => {
    useSession.setState({ status: 'authenticated', user: me({ storeSlug: 'casa-aurora', onboarding: { required: false, type: 'LOJISTA' } }) });
    renderGate('LOJISTA');
    expect(await screen.findByText('PAINEL DO PERFIL', {}, { timeout: 8000 })).toBeInTheDocument();
    cleanup();
    useSession.setState({ status: 'authenticated', user: me({ role: 'CLIENTE', onboarding: { required: false, type: null } }) });
    renderGate('CLIENTE');
    expect(await screen.findByText('PAINEL DO PERFIL', {}, { timeout: 8000 })).toBeInTheDocument();
  });

  it('continuar sem preencher mostra o que falta e não avança', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    renderGate('LOJISTA');
    fireEvent.click(await screen.findByRole('button', { name: /Continuar/ }, { timeout: 8000 }));
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
    expect(screen.getByText('Preencha o nome da loja.')).toBeInTheDocument();
    expect(screen.getByText(/Passo 1 de 4: Sua loja/)).toBeInTheDocument();
  });

  it('não fecha com Esc e deixa sair da conta', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    renderGate('LOJISTA');
    await screen.findByText('Complete o cadastro da sua loja', {}, { timeout: 8000 });
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.getByText('Complete o cadastro da sua loja')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fechar|Close/i })).not.toBeInTheDocument();
  });
});

describe('regras do cadastro', () => {
  it('cada tipo tem seus passos e o rascunho começa vazio (o arquiteto já tem o nome)', () => {
    expect(STEPS.LOJISTA.map((step) => step.title)).toEqual(['Sua loja', 'Contato e endereço', 'Logo e foto']);
    expect(STEPS.ARQUITETO.map((step) => step.title)).toEqual(['Você', 'Atuação', 'Contato e fotos']);
    expect(emptyValues('LOJISTA', 'Clara').name).toBe('');
    expect(emptyValues('ARQUITETO', 'Clara').name).toBe('Clara');
  });

  it('todo campo de cada passo existe no esquema do seu tipo', () => {
    for (const [type, schema] of [['LOJISTA', storeSchema], ['ARQUITETO', professionalSchema]] as const) {
      const names = STEPS[type].flatMap((step) => step.fields.map((field) => field.name));
      expect(new Set(names).size).toBe(names.length);
      expect(names.sort()).toEqual(Object.keys(schema.shape).sort());
    }
  });

  it('loja válida passa; texto curto, categoria inventada e telefone curto não', () => {
    const good = { name: 'Casa Aurora', segment: 'Decoração', description: TEXT, rep: 'Ana', phone: '(91) 99999-1234', contactEmail: '', instagram: '@casa', address: 'Av. Nazaré, 100', city: 'Belém', uf: 'PA', logo: PIXEL, img: PIXEL };
    expect(storeSchema.safeParse(good).success).toBe(true);
    expect(storeSchema.safeParse({ ...good, description: 'curto' }).success).toBe(false);
    expect(storeSchema.safeParse({ ...good, segment: 'Outro' }).success).toBe(false);
    expect(storeSchema.safeParse({ ...good, phone: '123' }).success).toBe(false);
    expect(storeSchema.safeParse({ ...good, logo: '' }).success).toBe(false);
  });

  it('perfil válido passa; sem registro ou sem capa não', () => {
    const good = { name: 'Clara', role: 'Designer de interiores', registryType: 'CAU', registryNumber: 'A12345', specialty: 'Interiores', description: TEXT, phone: '91988887777', contactEmail: '', instagram: '', city: 'Belém', uf: 'PA', img: PIXEL, cover: PIXEL };
    expect(professionalSchema.safeParse(good).success).toBe(true);
    expect(professionalSchema.safeParse({ ...good, registryNumber: '' }).success).toBe(false);
    expect(professionalSchema.safeParse({ ...good, cover: '' }).success).toBe(false);
  });
});
