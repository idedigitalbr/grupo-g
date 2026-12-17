import { beforeEach, describe, expect, it } from 'vitest';
import { SHARED_STORAGE_KEY, selectDashboardMetrics, useAppStore } from './appStore';

const resetState = () => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
};

beforeEach(resetState);

describe('estado compartilhado da Plataforma G+', () => {
  it('cria solicitação e propaga para CRM, mensagens e notificações', () => {
    const request = useAppStore.getState().createRequest({
      storeId: 'store-aurora',
      customerName: 'Ana Lima',
      customerEmail: 'ana@exemplo.com',
      message: 'Quero um projeto de sala.',
    });
    const state = useAppStore.getState();
    const thread = state.threads.find((item) => item.requestId === request.id);

    expect(state.requests[0].id).toBe(request.id);
    expect(state.leads.find((item) => item.requestId === request.id)?.stage).toBe('novo');
    expect(thread).toBeTruthy();
    expect(state.messages.some((item) => item.threadId === thread?.id)).toBe(true);
    expect(state.notifications[0].title).toContain('Nova solicitação');
  });

  it('atualiza o status da solicitação e reflete no CRM e no dashboard', () => {
    const before = selectDashboardMetrics(useAppStore.getState());

    useAppStore.getState().updateRequestStatus('req-001', 'aprovada');

    const state = useAppStore.getState();
    const after = selectDashboardMetrics(state);
    expect(state.requests.find((item) => item.id === 'req-001')?.status).toBe('aprovada');
    expect(state.leads.find((item) => item.requestId === 'req-001')?.stage).toBe('ganho');
    expect(after.convertedLeads).toBe(before.convertedLeads + 1);
    expect(after.openRequests).toBe(before.openRequests - 1);
  });

  it('aceita proposta e conclui o fluxo de negociação', () => {
    useAppStore.getState().respondProposal('prop-001', true);

    const state = useAppStore.getState();
    expect(state.proposals.find((item) => item.id === 'prop-001')?.status).toBe('aceita');
    expect(state.requests.find((item) => item.id === 'req-001')?.status).toBe('aprovada');
    expect(state.leads.find((item) => item.requestId === 'req-001')?.stage).toBe('ganho');
  });

  it('cadastra produto e reflete na vitrine pública', () => {
    const product = useAppStore.getState().createProduct({
      storeId: 'store-aurora',
      name: 'Vaso teste',
      price: 100,
    });

    expect(useAppStore.getState().products.filter((item) => item.status === 'ativo')).toContainEqual(product);
  });

  it('persiste os dados e permite exportar e reimportar o snapshot', () => {
    useAppStore.getState().createProduct({ storeId: 'store-aurora', name: 'Vaso snapshot', price: 150 });
    const snapshot = useAppStore.getState().exportSnapshot();

    expect(localStorage.getItem(SHARED_STORAGE_KEY)).toContain('Vaso snapshot');

    useAppStore.getState().resetDemoData();
    expect(useAppStore.getState().products.some((item) => item.name === 'Vaso snapshot')).toBe(false);

    const result = useAppStore.getState().importSnapshot(snapshot);
    expect(result.ok).toBe(true);
    expect(useAppStore.getState().products.some((item) => item.name === 'Vaso snapshot')).toBe(true);
  });

  it('rejeita snapshot inválido sem apagar os dados atuais', () => {
    const requestsBefore = useAppStore.getState().requests.length;

    expect(useAppStore.getState().importSnapshot('{"foo":1}').ok).toBe(false);
    expect(useAppStore.getState().importSnapshot('não é json').ok).toBe(false);
    expect(useAppStore.getState().requests).toHaveLength(requestsBefore);
  });
});
