import './kanban.css';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { DropdownMenu } from 'radix-ui';
import { Calendar, Ellipsis, PanelLeftClose, PanelLeftOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { MAX_STAGE_NAME, TONE_CYCLE, addStage, encodeAddTarget, isCustom, loadBoard, removeStage, renameStage, saveBoard, stageName, stagesOf, toggleFold, type BoardConfig, type KanbanTone } from './kanbanConfig';

/**
 * Quadro kanban reutilizável (CRM do arquiteto, funil do admin e leads da loja).
 * - Arrasta com o mouse, com o dedo (segurar um instante) ou pelo teclado (Espaço, setas e Espaço).
 * - As colunas crescem para baixo com os cards (a página rola, não a coluna); a barra de rolagem lateral fica fixa no rodapé da tela.
 * - Etapas: renomear (clique duplo ou lápis), recolher, criar (mouse parado ~1 s entre duas colunas ou botão no fim) e apagar as criadas.
 * - Novo card: botão "+" no topo da etapa ou mouse parado ~1 s entre dois cards.
 * Quem usa decide o que acontece ao soltar em `onMove`; devolver um texto recusa a troca e mostra o motivo.
 */
export type { KanbanTone } from './kanbanConfig';
export type KanbanItem = { id: string };

/** O que o card mostra: pessoa, tipo de projeto, valor e data. `label` nomeia o card para leitores de tela. */
export type KanbanCardInfo = { name: string; subtitle: string; value: string; date: string; label: string };

/** Tempo com o mouse parado até começar a abrir o "adicionar" entre cards ou entre colunas. */
export const HOVER_ADD_DELAY = 1000;

export type KanbanBoardState = {
  id: string;
  stages: string[];
  label: (stage: string) => string;
  tone: (stage: string) => KanbanTone;
  isCustom: (stage: string) => boolean;
  isFolded: (stage: string) => boolean;
  rename: (stage: string, name: string) => void;
  /** Cria uma etapa depois de `after` (null = no começo) e devolve o nome dela. */
  add: (after: string | null) => string;
  remove: (stage: string) => void;
  toggleFold: (stage: string) => void;
};

/** Etapas do quadro com os ajustes salvos da pessoa. `defaults` são as etapas de origem; `original` dá o nome de tela delas. */
export function useKanbanBoard(id: string, defaults: readonly string[], options: { label?: (stage: string) => string; tones?: Record<string, KanbanTone> } = {}): KanbanBoardState {
  const [state, setState] = useState<{ id: string; config: BoardConfig }>(() => ({ id, config: loadBoard(id) }));
  const config = state.id === id ? state.config : loadBoard(id);
  const update = useCallback((change: (current: BoardConfig) => BoardConfig) => {
    setState((previous) => {
      const next = change(previous.id === id ? previous.config : loadBoard(id));
      saveBoard(id, next);
      return { id, config: next };
    });
  }, [id]);
  const { label: original, tones } = options;
  const stages = stagesOf(defaults, config);
  return {
    id,
    stages,
    label: (stage) => stageName(config, stage, original),
    tone: (stage) => config.tones[stage] ?? tones?.[stage] ?? TONE_CYCLE[Math.max(0, stages.indexOf(stage)) % TONE_CYCLE.length],
    isCustom: (stage) => isCustom(config, stage),
    isFolded: (stage) => Boolean(config.folded[stage]),
    rename: (stage, name) => update((current) => renameStage(current, stage, name)),
    add: (after) => {
      const created = addStage(defaults, config, after);
      update(() => created.config);
      return created.stage;
    },
    remove: (stage) => update((current) => removeStage(current, stage)),
    toggleFold: (stage) => update((current) => toggleFold(current, stage)),
  };
}


export type KanbanProps<T extends KanbanItem> = {
  board: KanbanBoardState;
  items: readonly T[];
  stageOf: (item: T) => string;
  describe: (item: T) => KanbanCardInfo;
  onMove: (item: T, stage: string) => string | void;
  onRefuse?: (reason: string) => void;
  emptyText?: string;
  label: string;
  /** Linha de resumo abaixo do nome da etapa (ex.: valor somado). */
  stageNote?: (stage: string, items: T[]) => ReactNode;
  /** Abre a ficha do card (clique no card ou "Abrir ficha" no menu). */
  onOpen?: (item: T) => void;
  /** `data-action` da janela de novo card. Liga o "+" do topo da etapa e o "Adicionar novo" entre cards. */
  addAction?: string;
  /** Desliga o "Adicionar novo" entre cards quando a posição não vale (lista ordenada ou filtrada). */
  insertBetween?: boolean;
};

const collision: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  return within.length ? within : rectIntersection(args);
};

const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() || '·';
};

/** Não deixa o clique ou o toque no menu virar arrasto nem abrir a ficha. */
const quiet = { onPointerDown: (event: { stopPropagation: () => void }) => event.stopPropagation(), onKeyDown: (event: { stopPropagation: () => void }) => event.stopPropagation(), onClick: (event: { stopPropagation: () => void }) => event.stopPropagation() };

function CardFace({ info, menu }: { info: KanbanCardInfo; menu?: ReactNode }) {
  return (
    <>
      <div className="kb-card-top">
        <span className="kb-avatar" aria-hidden="true">{initials(info.name)}</span>
        <div className="kb-who"><strong>{info.name}</strong><small>{info.subtitle}</small></div>
        {menu}
      </div>
      <div className="kb-card-foot">
        <b className="kb-price">{info.value}</b>
        {info.date && <span className="kb-date"><Calendar size={14} aria-hidden="true" />{info.date}</span>}
      </div>
    </>
  );
}

function Card<T extends KanbanItem>({ item, info, board, current, onOpen, onMove }: { item: T; info: KanbanCardInfo; board: KanbanBoardState; current: string; onOpen?: (item: T) => void; onMove: (item: T, stage: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id });
  const menu = (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className="kb-more" aria-label={`Ações de ${info.label}`} {...quiet}><Ellipsis size={18} aria-hidden="true" /></button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="gs-menu kb-menu" align="end" sideOffset={6} collisionPadding={12} {...quiet}>
          {onOpen && <DropdownMenu.Item className="gs-menu-item" onSelect={() => onOpen(item)}>Abrir ficha</DropdownMenu.Item>}
          <DropdownMenu.Label className="gs-menu-label">Mover para</DropdownMenu.Label>
          {board.stages.filter((stage) => stage !== current).map((stage) => <DropdownMenu.Item key={stage} className="gs-menu-item" onSelect={() => onMove(item, stage)}>Mover para {board.label(stage)}</DropdownMenu.Item>)}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
  return (
    <article ref={setNodeRef} className={`kb-card${isDragging ? ' is-dragging' : ''}`} {...attributes} {...listeners} aria-roledescription="item arrastável" aria-label={info.label} onClick={onOpen ? () => onOpen(item) : undefined}>
      <CardFace info={info} menu={menu} />
    </article>
  );
}

/** Espera o mouse (não o dedo) ficar `HOVER_ADD_DELAY` por cima e então abre o espaço (que cresce com animação); sair fecha. */
function useHoverReveal(disabled: boolean) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const stop = useCallback(() => { window.clearTimeout(timer.current); timer.current = undefined; }, []);
  useEffect(() => { if (disabled) { stop(); setOpen(false); } }, [disabled, stop]);
  useEffect(() => stop, [stop]);
  return {
    open,
    close: () => { stop(); setOpen(false); },
    bind: {
      onPointerEnter: (event: { pointerType: string }) => { if (disabled || event.pointerType === 'touch') return; stop(); timer.current = window.setTimeout(() => setOpen(true), HOVER_ADD_DELAY); },
      onPointerLeave: () => { stop(); setOpen(false); },
    },
  };
}

/** Faixa entre dois cards: com o mouse parado ~1 s ela cresce, empurra os vizinhos e mostra o esqueleto do card novo. */
function InsertGap({ action, stage, afterId, disabled }: { action: string; stage: string; afterId: string; disabled: boolean }) {
  const { open, bind } = useHoverReveal(disabled);
  return (
    <div className={`kb-gap${open ? ' is-open' : ''}`} {...bind} data-kb-gap="">
      <button type="button" className="kb-ghost-card" tabIndex={open ? 0 : -1} aria-hidden={open ? undefined : true} data-action={action} data-id={encodeAddTarget({ stage, after: afterId })}>
        <span className="kb-sk-avatar kb-sk" aria-hidden="true" />
        <span className="kb-sk-lines" aria-hidden="true"><i className="kb-sk" /><i className="kb-sk" /></span>
        <span className="kb-sk-price kb-sk" aria-hidden="true" />
        <span className="kb-ghost-label"><Plus size={14} aria-hidden="true" />Adicionar novo</span>
      </button>
    </div>
  );
}

/** Faixa entre duas colunas: com o mouse parado ~1 s ela se alarga, empurra as colunas e mostra o esqueleto da etapa nova. */
function ColumnGap({ onCreate, disabled }: { onCreate: () => void; disabled: boolean }) {
  const { open, close, bind } = useHoverReveal(disabled);
  const ref = useRef<HTMLDivElement>(null);
  const track = (event: { clientY: number }) => {
    const box = ref.current;
    if (box && !open) box.style.setProperty('--y', `${Math.max(0, event.clientY - box.getBoundingClientRect().top)}px`);
  };
  return (
    <div ref={ref} className={`kb-colgap${open ? ' is-open' : ''}`} {...bind} onPointerMove={track} onPointerEnter={(event) => { track(event); bind.onPointerEnter(event); }} data-kb-colgap="">
      <button type="button" className="kb-ghost-col" tabIndex={open ? 0 : -1} aria-hidden={open ? undefined : true} aria-label="Criar nova etapa aqui" onClick={() => { close(); onCreate(); }}>
        <span className="kb-sk-head" aria-hidden="true"><i className="kb-sk kb-sk-dot" /><i className="kb-sk kb-sk-title" /><i className="kb-sk kb-sk-count" /></span>
        <span className="kb-sk-card kb-sk" aria-hidden="true" />
        <span className="kb-sk-card kb-sk" aria-hidden="true" />
        <span className="kb-ghost-label"><Plus size={14} aria-hidden="true" />Nova etapa</span>
      </button>
    </div>
  );
}

function StageName({ name, editing, onStart, onDone }: { name: string; editing: boolean; onStart: () => void; onDone: (value: string | null) => void }) {
  const finished = useRef(false);
  useEffect(() => { if (editing) finished.current = false; }, [editing]);
  if (editing) {
    const finish = (value: string | null) => { if (finished.current) return; finished.current = true; onDone(value); };
    return (
      <input
        className="kb-name-input" aria-label="Nome da etapa" defaultValue={name} maxLength={MAX_STAGE_NAME} autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => finish(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); finish(event.currentTarget.value); }
          else if (event.key === 'Escape') { event.preventDefault(); finish(null); }
        }}
      />
    );
  }
  return (
    <h3 className="kb-name">
      <button type="button" className="kb-name-btn" onDoubleClick={onStart} onKeyDown={(event) => { if (event.key === 'F2') { event.preventDefault(); onStart(); } }} title="Clique duas vezes para renomear" aria-label={`${name}. Clique duas vezes ou tecle F2 para renomear`}>{name}</button>
    </h3>
  );
}

type ColumnProps = {
  stage: string; name: string; tone: KanbanTone; count: number; note?: ReactNode; empty: string; folded: boolean; custom: boolean; editing: boolean;
  addAction?: string; onToggle: () => void; onEdit: (editing: boolean) => void; onRename: (value: string) => void; onRemove: () => void; children: ReactNode;
};

function Column({ stage, name, tone, count, note, empty, folded, custom, editing, addAction, onToggle, onEdit, onRename, onRemove, children }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  if (folded) {
    return (
      <section ref={setNodeRef} className={`kb-col tone-${tone} is-folded${isOver ? ' is-over' : ''}`} aria-label={`Etapa ${name}`}>
        <button type="button" className="kb-unfold" onClick={onToggle} aria-label={`Expandir etapa ${name}`}><PanelLeftOpen size={19} strokeWidth={1.5} aria-hidden="true" /><i className="kb-dot" /><strong>{name}</strong><span>{count}</span></button>
      </section>
    );
  }
  return (
    <section ref={setNodeRef} className={`kb-col tone-${tone}${isOver ? ' is-over' : ''}`} aria-label={`Etapa ${name}`}>
      <header className="kb-col-head">
        <button type="button" className="kb-fold" onClick={onToggle} aria-label={`Recolher etapa ${name}`} data-tip="Recolher etapa"><PanelLeftClose size={19} strokeWidth={1.5} aria-hidden="true" /></button>
        <div className="kb-col-title">
          <i className="kb-dot" aria-hidden="true" />
          <StageName name={name} editing={editing} onStart={() => onEdit(true)} onDone={(value) => { onEdit(false); if (value !== null) onRename(value); }} />
          <span className="kb-count">{count}</span>
        </div>
        {addAction && <button type="button" className="kb-plus" data-action={addAction} data-id={encodeAddTarget({ stage })} aria-label={`Adicionar novo em ${name}`} data-tip="Adicionar novo"><Plus size={17} aria-hidden="true" /></button>}
        {note ? <small className="kb-col-note">{note}</small> : <span className="kb-col-note" />}
        <div className="kb-tools">
          {!editing && <button type="button" className="kb-tool kb-rename-btn" onClick={() => onEdit(true)} aria-label={`Renomear etapa ${name}`} data-tip="Renomear"><Pencil size={13} aria-hidden="true" /></button>}
          {!editing && custom && count === 0 && <button type="button" className="kb-tool" onClick={onRemove} aria-label={`Excluir etapa ${name}`} data-tip="Excluir etapa"><Trash2 size={13} aria-hidden="true" /></button>}
        </div>
      </header>
      <div className="kb-col-body">
        {count === 0 && <div className="kb-empty">{empty}</div>}
        {children}
      </div>
    </section>
  );
}

/** Barra de rolagem lateral fixa no rodapé da tela: acompanha o quadro, que tem a rolagem nativa escondida. */
function useStickyScrollbar(boardRef: RefObject<HTMLDivElement | null>, layoutKey: string) {
  const barRef = useRef<HTMLDivElement>(null);
  const [span, setSpan] = useState({ width: 0, over: false });
  useEffect(() => {
    const board = boardRef.current;
    const bar = barRef.current;
    if (!board || !bar) return undefined;
    const measure = () => setSpan((previous) => {
      const next = { width: board.scrollWidth, over: board.scrollWidth - board.clientWidth > 1 };
      return previous.width === next.width && previous.over === next.over ? previous : next;
    });
    measure();
    const fromBoard = () => { if (Math.abs(bar.scrollLeft - board.scrollLeft) > 1) bar.scrollLeft = board.scrollLeft; };
    const fromBar = () => { if (Math.abs(board.scrollLeft - bar.scrollLeft) > 1) board.scrollLeft = bar.scrollLeft; };
    board.addEventListener('scroll', fromBoard, { passive: true });
    bar.addEventListener('scroll', fromBar, { passive: true });
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(board);
      board.querySelectorAll('.kb-col').forEach((column) => observer?.observe(column));
    }
    return () => { board.removeEventListener('scroll', fromBoard); bar.removeEventListener('scroll', fromBar); observer?.disconnect(); };
  }, [boardRef, layoutKey]);
  useEffect(() => {
    const board = boardRef.current;
    const bar = barRef.current;
    if (board && bar) bar.scrollLeft = board.scrollLeft;
  }, [boardRef, span.over, span.width]);
  return { barRef, span };
}

export default function KanbanBoard<T extends KanbanItem>({ board, items, stageOf, describe, onMove, onRefuse, emptyText = 'Solte um card aqui', label, stageNote, onOpen, addAction, insertBetween = true }: KanbanProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const { barRef, span } = useStickyScrollbar(boardRef, board.stages.map((stage) => `${stage}:${board.isFolded(stage)}`).join('|'));
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const active = items.find((item) => item.id === activeId) ?? null;
  const dragging = activeId !== null;
  const move = (item: T, stage: string) => {
    if (stageOf(item) === stage) return;
    const refusal = onMove(item, stage);
    if (refusal) onRefuse?.(refusal);
  };
  const onStart = (event: DragStartEvent) => setActiveId(String(event.active.id));
  const onEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const item = items.find((entry) => entry.id === String(event.active.id));
    const target = event.over ? String(event.over.id) : '';
    if (item && board.stages.includes(target)) move(item, target);
  };
  const create = (after: string | null) => setEditing(board.add(after));
  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActiveId(null)}>
      <div className="kb-wrap">
        <div className="kb-board" ref={boardRef} role="group" aria-label={label}>
          {board.stages.map((stage, index) => {
            const column = items.filter((item) => stageOf(item) === stage);
            return (
              <Fragment key={stage}>
              {index > 0 && <ColumnGap onCreate={() => create(board.stages[index - 1])} disabled={dragging} />}
              <div className={`kb-slot${board.isFolded(stage) ? ' is-folded' : ''}`} data-stage={stage}>
                <Column
                  stage={stage} name={board.label(stage)} tone={board.tone(stage)} count={column.length} note={stageNote?.(stage, column)} empty={emptyText}
                  folded={board.isFolded(stage)} custom={board.isCustom(stage)} editing={editing === stage} addAction={addAction}
                  onToggle={() => board.toggleFold(stage)} onEdit={(on) => setEditing(on ? stage : null)} onRename={(value) => board.rename(stage, value)} onRemove={() => board.remove(stage)}
                >
                  {column.map((item, position) => (
                    <div className="kb-row" key={item.id}>
                      <Card item={item} info={describe(item)} board={board} current={stage} onOpen={onOpen} onMove={move} />
                      {position < column.length - 1 && (addAction && insertBetween ? <InsertGap action={addAction} stage={stage} afterId={item.id} disabled={dragging} /> : <div className="kb-gap" />)}
                    </div>
                  ))}
                </Column>
              </div>
              </Fragment>
            );
          })}
          <button type="button" className="kb-newcol" onClick={() => create(board.stages[board.stages.length - 1] ?? null)} aria-label="Criar nova etapa no fim do quadro" title="Criar nova etapa"><Plus size={18} aria-hidden="true" /></button>
        </div>
        <div className="kb-hscroll" ref={barRef} hidden={!span.over} aria-hidden="true"><div style={{ width: span.width }} /></div>
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
        {active ? <article className="kb-card is-overlay"><CardFace info={describe(active)} /></article> : null}
      </DragOverlay>
    </DndContext>
  );
}
