import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/appStore';
import { requestsService } from './requestsService';
import { proposalsService } from './proposalsService';
import { setMockLatency } from './mockClient';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  setMockLatency(0);
});

describe('serviços mockados', () => {
  it('valida o e-mail antes de criar a solicitação', async () => {
    await expect(
      requestsService.createInterest({
        storeId: 'store-aurora',
        customerName: 'Ana',
        customerEmail: 'email-invalido',
        message: 'Quero um projeto.',
      }),
    ).rejects.toThrow('E-mail inválido.');
  });

  it('cria solicitação válida com status inicial "nova"', async () => {
    const request = await requestsService.createInterest({
      storeId: 'store-aurora',
      customerName: 'Ana Lima',
      customerEmail: 'ana@exemplo.com',
      message: 'Quero um projeto de sala integrada.',
    });
    expect(request.status).toBe('nova');
    expect(requestsService.list()[0].id).toBe(request.id);
  });

  it('impede proposta com valor inválido', async () => {
    await expect(
      proposalsService.create({ requestId: 'req-001', professionalId: 'prof-marina', title: 'Projeto', value: 0 }),
    ).rejects.toThrow('Valor da proposta deve ser maior que zero.');
  });

  it('responde a proposta e propaga o status', async () => {
    const proposal = await proposalsService.respond('prop-001', true);
    expect(proposal.status).toBe('aceita');
  });
});
