/**
 * Ajustes do quadro que a pessoa faz na própria tela: nome das etapas, etapas novas, ordem e etapas recolhidas.
 * Ficam salvos neste navegador, um conjunto por quadro (CRM do arquiteto, da loja e do admin).
 * O dado dos cards continua usando o nome original da etapa; o nome novo só muda o que aparece na tela.
 */
export type KanbanTone = 'blue' | 'rose' | 'amber' | 'purple' | 'green';
export const TONE_CYCLE: KanbanTone[] = ['blue', 'rose', 'amber', 'purple', 'green'];

export type BoardConfig = {
  /** Etapas criadas pela pessoa (o próprio nome é o identificador). */
  custom: string[];
  /** Ordem completa das etapas; vazio = ordem original. */
  order: string[];
  /** Nome mostrado no lugar do original. */
  names: Record<string, string>;
  /** Cor das etapas criadas. */
  tones: Record<string, KanbanTone>;
  folded: Record<string, boolean>;
};

export const EMPTY_BOARD: BoardConfig = { custom: [], order: [], names: {}, tones: {}, folded: {} };
export const MAX_STAGE_NAME = 40;
const NEW_STAGE_NAME = 'Nova etapa';

/** Etapas na ordem em que aparecem: a ordem salva, depois qualquer etapa original que ainda não esteja nela. */
export function stagesOf(defaults: readonly string[], config: BoardConfig): string[] {
  const known = [...defaults, ...config.custom.filter((stage) => !defaults.includes(stage))];
  const ordered = config.order.filter((stage, index) => known.includes(stage) && config.order.indexOf(stage) === index);
  return [...ordered, ...known.filter((stage) => !ordered.includes(stage))];
}

export const isCustom = (config: BoardConfig, stage: string) => config.custom.includes(stage);

/** Nome mostrado de uma etapa. */
export function stageName(config: BoardConfig, stage: string, original: (stage: string) => string = (value) => value): string {
  return config.names[stage] ?? original(stage);
}

/** Cria uma etapa logo depois de `after` (ou no começo, se `after` for null) e devolve o novo conjunto e o nome dela. */
export function addStage(defaults: readonly string[], config: BoardConfig, after: string | null): { config: BoardConfig; stage: string } {
  const current = stagesOf(defaults, config);
  let stage = NEW_STAGE_NAME;
  for (let n = 2; current.includes(stage); n += 1) stage = `${NEW_STAGE_NAME} ${n}`;
  const at = after === null ? 0 : Math.min(current.length, current.indexOf(after) + 1);
  const order = [...current.slice(0, at), stage, ...current.slice(at)];
  const tone = TONE_CYCLE[(config.custom.length + 1) % TONE_CYCLE.length];
  return { config: { ...config, custom: [...config.custom, stage], order, tones: { ...config.tones, [stage]: tone } }, stage };
}

/** Dá outro nome à etapa. Nome vazio volta ao nome original. */
export function renameStage(config: BoardConfig, stage: string, name: string): BoardConfig {
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, MAX_STAGE_NAME);
  const names = { ...config.names };
  if (!clean || (isCustom(config, stage) && clean === stage)) delete names[stage];
  else names[stage] = clean;
  return { ...config, names };
}

/** Apaga uma etapa criada pela pessoa. As etapas originais não saem. */
export function removeStage(config: BoardConfig, stage: string): BoardConfig {
  if (!isCustom(config, stage)) return config;
  const names = { ...config.names };
  const tones = { ...config.tones };
  const folded = { ...config.folded };
  delete names[stage]; delete tones[stage]; delete folded[stage];
  return { custom: config.custom.filter((item) => item !== stage), order: config.order.filter((item) => item !== stage), names, tones, folded };
}

export const toggleFold = (config: BoardConfig, stage: string): BoardConfig => ({ ...config, folded: { ...config.folded, [stage]: !config.folded[stage] } });

const keyOf = (boardId: string) => `gplus-kanban:${boardId}`;

export function loadBoard(boardId: string): BoardConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(boardId)) ?? 'null') as Partial<BoardConfig> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_BOARD;
    return {
      custom: Array.isArray(raw.custom) ? raw.custom.filter((item): item is string => typeof item === 'string') : [],
      order: Array.isArray(raw.order) ? raw.order.filter((item): item is string => typeof item === 'string') : [],
      names: raw.names && typeof raw.names === 'object' ? raw.names : {},
      tones: raw.tones && typeof raw.tones === 'object' ? raw.tones : {},
      folded: raw.folded && typeof raw.folded === 'object' ? raw.folded : {},
    };
  } catch { return EMPTY_BOARD; }
}

export function saveBoard(boardId: string, config: BoardConfig) {
  try { localStorage.setItem(keyOf(boardId), JSON.stringify(config)); } catch { /* sem armazenamento local */ }
}

/** Para onde vai o novo card: a etapa e, se for entre dois cards, depois de qual. Viaja no `data-id` do botão. */
export type AddTarget = { stage: string; after?: string };
export const encodeAddTarget = (target: AddTarget) => new URLSearchParams(target.after ? { stage: target.stage, after: target.after } : { stage: target.stage }).toString();
export function decodeAddTarget(id: string): AddTarget {
  const params = new URLSearchParams(id);
  return { stage: params.get('stage') ?? '', after: params.get('after') ?? undefined };
}

/** Coloca `item` na lista logo depois do item `afterId`; sem `afterId` (ou se ele não existir) vai para o começo. */
export function insertAfter<T extends { id: string }>(list: T[], item: T, afterId?: string) {
  const at = afterId ? list.findIndex((entry) => entry.id === afterId) : -1;
  list.splice(at + 1, 0, item);
}
