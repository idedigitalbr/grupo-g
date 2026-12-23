import './kanban.css';
import { useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { DropdownMenu } from 'radix-ui';
import { Calendar, Ellipsis } from 'lucide-react';

/**
 * Quadro kanban reutilizável (CRM do arquiteto, funil do admin e leads da loja).
 * Arrasta com o mouse, com o dedo (segurar um instante) ou pelo teclado (Espaço, setas e Espaço).
 * Quem usa decide o que acontece ao soltar em `onMove`; devolver um texto recusa a troca e mostra o motivo.
 */
export type KanbanItem = { id: string };
export type KanbanTone = 'blue' | 'rose' | 'amber' | 'purple' | 'green';
const DEFAULT_TONES: KanbanTone[] = ['blue', 'rose', 'amber', 'purple', 'green'];

/** O que o card mostra: pessoa, tipo de projeto, valor e data. `label` nomeia o card para leitores de tela. */
export type KanbanCardInfo = { name: string; subtitle: string; value: string; date: string; label: string };

export type KanbanProps<T extends KanbanItem> = {
  stages: readonly string[];
  items: readonly T[];
  stageOf: (item: T) => string;
  describe: (item: T) => KanbanCardInfo;
  onMove: (item: T, stage: string) => string | void;
  onRefuse?: (reason: string) => void;
  emptyText?: string;
  label: string;
  tones?: Record<string, KanbanTone>;
  /** Nome mostrado de uma etapa (padrão: o próprio nome). */
  stageLabel?: (stage: string) => string;
  /** Linha de resumo abaixo do nome da etapa (ex.: valor somado). */
  stageNote?: (stage: string, items: T[]) => ReactNode;
  /** Abre a ficha do card (clique no card ou "Abrir ficha" no menu). */
  onOpen?: (item: T) => void;
  /** Botão tracejado no fim de cada etapa (ex.: "Adicionar lead"). */
  renderAdd?: (stage: string) => ReactNode;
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

function Card<T extends KanbanItem>({ item, info, stages, stageLabel, current, onOpen, onMove }: { item: T; info: KanbanCardInfo; stages: readonly string[]; stageLabel: (stage: string) => string; current: string; onOpen?: (item: T) => void; onMove: (item: T, stage: string) => void }) {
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
          {stages.filter((stage) => stage !== current).map((stage) => <DropdownMenu.Item key={stage} className="gs-menu-item" onSelect={() => onMove(item, stage)}>Mover para {stageLabel(stage)}</DropdownMenu.Item>)}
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

function Column({ stage, name, tone, count, note, empty, folded, onToggle, add, children }: { stage: string; name: string; tone: KanbanTone; count: number; note?: ReactNode; empty: string; folded: boolean; onToggle: () => void; add?: ReactNode; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  if (folded) {
    return (
      <section ref={setNodeRef} className={`kb-col tone-${tone} is-folded${isOver ? ' is-over' : ''}`} aria-label={`Etapa ${name}`}>
        <button type="button" className="kb-unfold" onClick={onToggle} aria-label={`Expandir etapa ${name}`}><i className="kb-dot" /><strong>{name}</strong><span>{count}</span></button>
      </section>
    );
  }
  return (
    <section ref={setNodeRef} className={`kb-col tone-${tone}${isOver ? ' is-over' : ''}`} aria-label={`Etapa ${name}`}>
      <header className="kb-col-head">
        <div className="kb-col-title"><i className="kb-dot" aria-hidden="true" /><strong>{name}</strong><span>{count}</span></div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild><button type="button" className="kb-more" aria-label={`Opções da etapa ${name}`}><Ellipsis size={18} aria-hidden="true" /></button></DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="gs-menu kb-menu" align="end" sideOffset={6} collisionPadding={12}>
              <DropdownMenu.Item className="gs-menu-item" onSelect={onToggle}>Recolher etapa</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        {note && <small className="kb-col-note">{note}</small>}
      </header>
      <div className="kb-col-body">
        {children}
        {count === 0 && <div className="kb-empty">{empty}</div>}
        {add}
      </div>
    </section>
  );
}

export default function KanbanBoard<T extends KanbanItem>({ stages, items, stageOf, describe, onMove, onRefuse, emptyText = 'Solte um card aqui', label, tones, stageLabel = (stage) => stage, stageNote, onOpen, renderAdd }: KanbanProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [folded, setFolded] = useState<Record<string, boolean>>({});
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const active = items.find((item) => item.id === activeId) ?? null;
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
    if (item && stages.includes(target)) move(item, target);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActiveId(null)}>
      <div className="kb-board" role="group" aria-label={label}>
        {stages.map((stage, index) => {
          const column = items.filter((item) => stageOf(item) === stage);
          return (
            <Column key={stage} stage={stage} name={stageLabel(stage)} tone={tones?.[stage] ?? DEFAULT_TONES[index % DEFAULT_TONES.length]} count={column.length} note={stageNote?.(stage, column)} empty={emptyText} folded={Boolean(folded[stage])} onToggle={() => setFolded((value) => ({ ...value, [stage]: !value[stage] }))} add={renderAdd?.(stage)}>
              {column.map((item) => <Card key={item.id} item={item} info={describe(item)} stages={stages} stageLabel={stageLabel} current={stage} onOpen={onOpen} onMove={move} />)}
            </Column>
          );
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
        {active ? <article className="kb-card is-overlay"><CardFace info={describe(active)} /></article> : null}
      </DragOverlay>
    </DndContext>
  );
}
