import { describe, expect, it } from 'vitest';
import { EMPTY_BOARD, addStage, decodeAddTarget, encodeAddTarget, insertAfter, removeStage, renameStage, stageName, stagesOf, toggleFold } from './kanbanConfig';

const DEFAULTS = ['Novo', 'Em conversa', 'Fechado'];

describe('etapas do quadro', () => {
  it('sem ajustes, mantém a ordem original', () => {
    expect(stagesOf(DEFAULTS, EMPTY_BOARD)).toEqual(DEFAULTS);
  });

  it('cria uma etapa depois da escolhida e dá um nome que não repete', () => {
    const first = addStage(DEFAULTS, EMPTY_BOARD, 'Novo');
    expect(first.stage).toBe('Nova etapa');
    expect(stagesOf(DEFAULTS, first.config)).toEqual(['Novo', 'Nova etapa', 'Em conversa', 'Fechado']);
    const second = addStage(DEFAULTS, first.config, 'Fechado');
    expect(second.stage).toBe('Nova etapa 2');
    expect(stagesOf(DEFAULTS, second.config)).toEqual(['Novo', 'Nova etapa', 'Em conversa', 'Fechado', 'Nova etapa 2']);
  });

  it('cria no começo quando não há etapa anterior', () => {
    expect(stagesOf(DEFAULTS, addStage(DEFAULTS, EMPTY_BOARD, null).config)[0]).toBe('Nova etapa');
  });

  it('renomeia só na tela e volta ao nome original com texto vazio', () => {
    const renamed = renameStage(EMPTY_BOARD, 'Novo', '  Primeiro   contato ');
    expect(stageName(renamed, 'Novo')).toBe('Primeiro contato');
    expect(stageName(renameStage(renamed, 'Novo', '  '), 'Novo')).toBe('Novo');
    expect(stageName(EMPTY_BOARD, 'Fechado', (stage) => stage.toUpperCase())).toBe('FECHADO');
  });

  it('só apaga etapas criadas pela pessoa', () => {
    const { config, stage } = addStage(DEFAULTS, EMPTY_BOARD, 'Novo');
    expect(removeStage(config, 'Novo')).toBe(config);
    expect(stagesOf(DEFAULTS, removeStage(config, stage))).toEqual(DEFAULTS);
  });

  it('recolhe e expande', () => {
    const folded = toggleFold(EMPTY_BOARD, 'Novo');
    expect(folded.folded.Novo).toBe(true);
    expect(toggleFold(folded, 'Novo').folded.Novo).toBe(false);
  });

  it('uma etapa original nova entra no fim sem perder a ordem salva', () => {
    const saved = { ...EMPTY_BOARD, order: ['Fechado', 'Novo'] };
    expect(stagesOf(DEFAULTS, saved)).toEqual(['Fechado', 'Novo', 'Em conversa']);
  });
});

describe('novo card entre dois cards', () => {
  it('guarda e lê o destino', () => {
    expect(decodeAddTarget(encodeAddTarget({ stage: 'Em conversa', after: 'LD-1' }))).toEqual({ stage: 'Em conversa', after: 'LD-1' });
    expect(decodeAddTarget(encodeAddTarget({ stage: 'Novo' }))).toEqual({ stage: 'Novo', after: undefined });
    expect(decodeAddTarget('').stage).toBe('');
  });

  it('insere depois do card indicado e, sem indicação, no começo', () => {
    const list = [{ id: 'a' }, { id: 'b' }];
    insertAfter(list, { id: 'x' }, 'a');
    expect(list.map((item) => item.id)).toEqual(['a', 'x', 'b']);
    insertAfter(list, { id: 'y' });
    expect(list.map((item) => item.id)).toEqual(['y', 'a', 'x', 'b']);
  });
});
