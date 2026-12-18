import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/appStore';
import { setMockLatency } from './mockClient';
import { proposalsService } from './proposalsService';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
  setMockLatency(0);
});

const input = { requestId: 'req-001', professionalId: 'prof-marina', title: '  Projeto de sala  ', value: 5200 };

describe('proposalsService', () => {
  it('lista propostas e filtra por solicitação', () => {
    expect(proposalsService.list().map((item) => item.id)).toEqual(['prop-001']);
    expect(proposalsService.listByRequest('req-001').map((item) => item.id)).toEqual(['prop-001']);
    expect(proposalsService.listByRequest('req-002')).toEqual([]);
  });

  it('cria proposta válida e move a solicitação para proposta enviada', async () => {
    const proposal = await proposalsService.create(input);
    const state = useAppStore.getState();

    expect(proposal.title).toBe('Projeto de sala');
    expect(proposal.status).toBe('enviada');
    expect(state.requests.find((item) => item.id === 'req-001')?.status).toBe('proposta_enviada');
    expect(state.leads.find((lead) => lead.requestId === 'req-001')?.stage).toBe('negociacao');
    expect(state.messages.at(-1)?.body).toContain('Proposta enviada');
    expect(state.notifications[0].title).toBe('Proposta enviada');
  });

  it('recusa proposta sem título, com valor inválido ou de solicitação inexistente', async () => {
    await expect(proposalsService.create({ ...input, title: ' ' })).rejects.toThrow('Título da proposta é obrigatório');
    await expect(proposalsService.create({ ...input, value: 0 })).rejects.toThrow('Valor da proposta deve ser maior que zero');
    await expect(proposalsService.create({ ...input, requestId: 'req-999' })).rejects.toThrow('Solicitação não encontrada');
  });

  it('aceita proposta atualizando solicitação e lead', async () => {
    const proposal = await proposalsService.respond('prop-001', true);
    const state = useAppStore.getState();

    expect(proposal.status).toBe('aceita');
    expect(state.requests.find((item) => item.id === 'req-001')?.status).toBe('aprovada');
    expect(state.leads.find((lead) => lead.requestId === 'req-001')?.stage).toBe('ganho');
    expect(state.notifications[0].title).toBe('Proposta aceita');
  });

  it('recusa proposta marcando solicitação e lead como perdidos', async () => {
    const proposal = await proposalsService.respond('prop-001', false);
    const state = useAppStore.getState();

    expect(proposal.status).toBe('recusada');
    expect(state.requests.find((item) => item.id === 'req-001')?.status).toBe('recusada');
    expect(state.leads.find((lead) => lead.requestId === 'req-001')?.stage).toBe('perdido');
  });

  it('recusa resposta para proposta inexistente', async () => {
    await expect(proposalsService.respond('prop-999', true)).rejects.toThrow('Proposta não encontrada');
  });
});
