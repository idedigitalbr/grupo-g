import { selectDashboardMetrics, useAppStore } from '../stores/appStore';
import type { DashboardMetrics, LeadStage, RequestStatus } from '../types/domain';

export const dashboardService = {
  metrics: (): DashboardMetrics => selectDashboardMetrics(useAppStore.getState()),

  requestsByStatus: (): Record<RequestStatus, number> => {
    const counts = { nova: 0, em_analise: 0, proposta_enviada: 0, aprovada: 0, recusada: 0, concluida: 0 };
    for (const request of useAppStore.getState().requests) counts[request.status] += 1;
    return counts;
  },

  pipelineByStage: (): Record<LeadStage, number> => {
    const stages = { novo: 0, contato: 0, negociacao: 0, ganho: 0, perdido: 0 };
    for (const lead of useAppStore.getState().leads) stages[lead.stage] += lead.value;
    return stages;
  },
};
