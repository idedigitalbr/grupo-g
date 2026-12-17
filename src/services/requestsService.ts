import { useAppStore } from '../stores/appStore';
import type { InterestInput, RequestStatus, ServiceRequest } from '../types/domain';
import { assertEmail, assertText, withLatency } from './mockClient';

export const requestsService = {
  list: (): ServiceRequest[] => useAppStore.getState().requests,

  getById: (id: string) => useAppStore.getState().requests.find((item) => item.id === id) ?? null,

  listByStore: (storeId: string) => useAppStore.getState().requests.filter((item) => item.storeId === storeId),

  async createInterest(input: InterestInput): Promise<ServiceRequest> {
    assertText(input.customerName, 'Nome');
    assertEmail(input.customerEmail);
    assertText(input.message, 'Mensagem');
    if (input.message.trim().length < 5) throw new Error('Descreva o interesse com pelo menos 5 caracteres.');
    return withLatency(() => useAppStore.getState().createRequest(input));
  },

  async updateStatus(id: string, status: RequestStatus): Promise<ServiceRequest> {
    return withLatency(() => {
      const updated = useAppStore.getState().updateRequestStatus(id, status);
      if (!updated) throw new Error('Solicitação não encontrada.');
      return updated;
    });
  },
};
