import { loadBoard, stageName, stagesOf, type KanbanTone } from './kanbanConfig';

/* Etapas de cada funil do CRM. O dado salvo nos cards usa estes nomes; a pessoa pode dar outro nome na tela (ver kanbanConfig). */

/** Leads da loja. Na tela, a última etapa chama "Fechado"; o dado salvo continua "Concluído". */
export const LEAD_STAGES = ['Novo contato', 'Em atendimento', 'Proposta enviada', 'Em negociação', 'Concluído'];
export const LEAD_TONES: Record<string, KanbanTone> = { 'Novo contato': 'blue', 'Em atendimento': 'rose', 'Proposta enviada': 'amber', 'Em negociação': 'purple', 'Concluído': 'green' };
export const leadStageName = (stage: string) => (stage === 'Concluído' ? 'Fechado' : stage);

/** Oportunidades do arquiteto e funil global do admin. */
export const CRM_STAGES = ['Nova', 'Em conversa', 'Proposta enviada', 'Concluída', 'Recusada'];
export const STAGE_TONES: Record<string, KanbanTone> = { Nova: 'blue', 'Em conversa': 'rose', 'Proposta enviada': 'amber', Concluída: 'green', Recusada: 'purple' };

export const leadBoardId = (storeId: string) => `lojista-${storeId}`;
export const opportunityBoardId = (role: string) => `${role}-funil`;

/** Etapas de um quadro como estão salvas (inclui as criadas e as renomeadas), para as janelas de novo card. */
export function stageChoices(boardId: string, defaults: readonly string[], original?: (stage: string) => string) {
  const config = loadBoard(boardId);
  const stages = stagesOf(defaults, config);
  return { stages, labels: Object.fromEntries(stages.map((stage) => [stage, stageName(config, stage, original)])) as Record<string, string> };
}
