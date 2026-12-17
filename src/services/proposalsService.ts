import { useAppStore } from '../stores/appStore';
import type { ProposalInput, ProposalRecord } from '../types/domain';
import { assertText, withLatency } from './mockClient';

export const proposalsService = {
  list: (): ProposalRecord[] => useAppStore.getState().proposals,

  listByRequest: (requestId: string) =>
    useAppStore.getState().proposals.filter((item) => item.requestId === requestId),

  async create(input: ProposalInput): Promise<ProposalRecord> {
    assertText(input.title, 'Título da proposta');
    if (!Number.isFinite(input.value) || input.value <= 0) throw new Error('Valor da proposta deve ser maior que zero.');
    return withLatency(() => useAppStore.getState().createProposal(input));
  },

  async respond(id: string, accepted: boolean): Promise<ProposalRecord> {
    return withLatency(() => {
      const updated = useAppStore.getState().respondProposal(id, accepted);
      if (!updated) throw new Error('Proposta não encontrada.');
      return updated;
    });
  },
};
