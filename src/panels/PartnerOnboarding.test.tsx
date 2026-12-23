import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PanelGate from '../api/PanelGate';
import { useSession } from '../api';
import type { ApiMe } from '../api';
import { COPY, STEPS, emptyValues, employeeSchema, partnerSchema } from './onboardingConfig';

const PIXEL = 'data:image/png;base64,iVBORw0KGgo=';
const TEXT = 'Texto de apresentação com mais de quarenta caracteres para passar.';

const me = (over: Partial<ApiMe>): ApiMe => ({ id: 'u1', name: 'Beatriz Teste', email: 'beatriz@gplus.local', role: 'PARCEIRO', storeSlug: null, professionalSlug: null, via: 'site', scopes: [], collections: {}, onboarding: { required: true, type: 'PARCEIRO' }, ...over });
const renderGate = (role: 'PARCEIRO' | 'COLABORADOR') => render(<MemoryRouter><PanelGate role={role}><div>PAINEL DO PERFIL</div></PanelGate></MemoryRouter>);

beforeEach(() => { vi.stubEnv('VITE_API_URL', 'http://localhost:3105'); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); useSession.setState({ status: 'demo', user: null }); });

describe('cadastro de parceiro e colaborador (regras do formulário)', () => {
  it('parceiro: aceita dados completos e recusa categoria inventada, vantagem curta e validade fora da lista', () => {
    const ok = { name: 'Café Aurora', category: 'Cafeteria', description: TEXT, rep: 'Ana Souza', phone: '(91) 99999-1234', contactEmail: '', instagram: '@cafe', address: 'Av. Nazaré, 100', city: 'Belém', uf: 'PA', logo: PIXEL, img: PIXEL, offerName: 'Café cortesia', offerRule: 'Um café coado por visita, com o código ativo.', offerMonths: '6' };
    expect(partnerSchema.safeParse(ok).success).toBe(true);
    for (const bad of [{ category: 'Outra' }, { offerRule: 'curta' }, { offerMonths: '99' }, { logo: '' }, { phone: '1' }, { description: 'curto' }]) {
      expect(partnerSchema.safeParse({ ...ok, ...bad }).success).toBe(false);
    }
  });

  it('colaborador: exige e-mail corporativo válido e a empresa; matrícula é opcional', () => {
    const ok = { name: 'Beatriz Teste', company: 'Empresa X', jobTitle: 'Atendimento', corporateEmail: 'b@empresa.com', phone: '91988887777', employeeId: '' };
    expect(employeeSchema.safeParse(ok).success).toBe(true);
    for (const bad of [{ corporateEmail: '' }, { corporateEmail: 'sem-arroba' }, { company: '' }, { jobTitle: '' }, { phone: '1' }]) {
      expect(employeeSchema.safeParse({ ...ok, ...bad }).success).toBe(false);
    }
  });

  it('cada tipo tem passos, texto e valores iniciais', () => {
    expect(STEPS.PARCEIRO.map((s) => s.id)).toEqual(['estabelecimento', 'contato', 'imagens', 'vantagem']);
    expect(STEPS.COLABORADOR.map((s) => s.id)).toEqual(['voce', 'contato']);
    expect(COPY.PARCEIRO.title).toMatch(/estabelecimento/);
    expect(emptyValues('COLABORADOR', 'Beatriz Teste').name).toBe('Beatriz Teste');
    expect(emptyValues('PARCEIRO', 'Beatriz Teste').name).toBe('');
  });
});

describe('PanelGate de parceiro e colaborador', () => {
  it('parceiro sem estabelecimento vê o passo a passo do parceiro', async () => {
    useSession.setState({ status: 'authenticated', user: me({}) });
    renderGate('PARCEIRO');
    expect(await screen.findByText('Cadastre o seu estabelecimento', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome do estabelecimento/)).toHaveValue('');
    expect(screen.queryByText('PAINEL DO PERFIL')).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20');
  });

  it('colaborador sem cadastro vê o pedido de acesso, com o nome já preenchido', async () => {
    useSession.setState({ status: 'authenticated', user: me({ role: 'COLABORADOR', onboarding: { required: true, type: 'COLABORADOR' } }) });
    renderGate('COLABORADOR');
    expect(await screen.findByText('Peça o seu acesso de colaborador', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome completo/)).toHaveValue('Beatriz Teste');
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }));
    await waitFor(() => expect(screen.getByText('Preencha a empresa vinculada.')).toBeInTheDocument());
  });

  it('cadastro em análise: o painel não abre e mostra a situação; aprovado abre', async () => {
    useSession.setState({ status: 'authenticated', user: me({ partnerSlug: 'cafe', onboarding: { required: false, type: 'PARCEIRO' }, approval: { status: 'Em análise', approved: false } }) });
    renderGate('PARCEIRO');
    expect(await screen.findByTestId('approval-pending', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByTestId('approval-status')).toHaveTextContent('Em análise');
    expect(screen.queryByText('PAINEL DO PERFIL')).not.toBeInTheDocument();
    cleanup();
    useSession.setState({ status: 'authenticated', user: me({ partnerSlug: 'cafe', onboarding: { required: false, type: 'PARCEIRO' }, approval: { status: 'Ativo', approved: true } }) });
    renderGate('PARCEIRO');
    expect(await screen.findByText('PAINEL DO PERFIL', {}, { timeout: 8000 })).toBeInTheDocument();
  });

  it('recusado e suspenso ficam fora do painel e explicam o que fazer', async () => {
    for (const status of ['Recusado', 'Suspenso']) {
      useSession.setState({ status: 'authenticated', user: me({ role: 'COLABORADOR', employeeSlug: 'b', onboarding: { required: false, type: 'COLABORADOR' }, approval: { status, approved: false } }) });
      renderGate('COLABORADOR');
      expect(await screen.findByTestId('approval-status', {}, { timeout: 8000 })).toHaveTextContent(status);
      expect(screen.queryByText('PAINEL DO PERFIL')).not.toBeInTheDocument();
      cleanup();
    }
  });
});
