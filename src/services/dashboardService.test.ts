import { beforeEach, describe, expect, it } from 'vitest';
import { selectDashboardMetrics, useAppStore } from '../stores/appStore';
import { dashboardService } from './dashboardService';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
});

describe('dashboardService', () => {
  it('devolve as mesmas métricas do seletor da store', () => {
    expect(dashboardService.metrics()).toEqual(selectDashboardMetrics(useAppStore.getState()));
  });

  it('conta solicitações por status', () => {
    expect(dashboardService.requestsByStatus()).toEqual({
      nova: 1,
      em_analise: 1,
      proposta_enviada: 0,
      aprovada: 0,
      recusada: 0,
      concluida: 0,
    });
  });

  it('soma o valor dos leads por etapa do pipeline', () => {
    expect(dashboardService.pipelineByStage()).toEqual({
      novo: 0,
      contato: 0,
      negociacao: 4800,
      ganho: 0,
      perdido: 0,
    });
  });

  it('acompanha mudanças de estado', () => {
    useAppStore.getState().updateRequestStatus('req-002', 'aprovada');

    expect(dashboardService.requestsByStatus().aprovada).toBe(1);
    expect(dashboardService.requestsByStatus().nova).toBe(0);
  });
});
