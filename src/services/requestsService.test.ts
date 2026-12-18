import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/appStore';
import { setMockLatency } from './mockClient';
import { requestsService } from './requestsService';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
  setMockLatency(0);
});

describe('requestsService', () => {
  it('lista e busca solicitações por id e por loja', () => {
    expect(requestsService.list().map((item) => item.id)).toEqual(['req-001', 'req-002']);
    expect(requestsService.getById('req-002')?.code).toBe('G+-1002');
    expect(requestsService.getById('req-999')).toBeNull();
    expect(requestsService.listByStore('store-aurora').map((item) => item.id)).toEqual(['req-001']);
    expect(requestsService.listByStore('store-sem-pedidos')).toEqual([]);
  });

  it('cria um interesse válido e propaga para mensagens e notificações', async () => {
    const request = await requestsService.createInterest({
      storeId: 'store-aurora',
      customerName: 'Ana Lima',
      customerEmail: 'ana@exemplo.com',
      message: 'Quero um projeto de sala integrada.',
    });

    const state = useAppStore.getState();
    expect(requestsService.getById(request.id)).toBeTruthy();
    expect(state.threads.some((thread) => thread.requestId === request.id)).toBe(true);
    expect(state.notifications[0].title).toContain('Nova solicitação');
  });

  it('recusa interesse com nome vazio, e-mail inválido ou mensagem curta', async () => {
    const base = { storeId: 'store-aurora', customerName: 'Ana', customerEmail: 'ana@exemplo.com', message: 'Quero um projeto.' };

    await expect(requestsService.createInterest({ ...base, customerName: ' ' })).rejects.toThrow('Nome é obrigatório');
    await expect(requestsService.createInterest({ ...base, customerEmail: 'ana' })).rejects.toThrow('E-mail inválido');
    await expect(requestsService.createInterest({ ...base, message: 'Oi' })).rejects.toThrow('pelo menos 5 caracteres');
  });

  it('atualiza o status de uma solicitação existente e recusa id desconhecido', async () => {
    const updated = await requestsService.updateStatus('req-002', 'aprovada');

    expect(updated.status).toBe('aprovada');
    expect(requestsService.getById('req-002')?.status).toBe('aprovada');
    await expect(requestsService.updateStatus('req-999', 'aprovada')).rejects.toThrow('Solicitação não encontrada');
  });
});
