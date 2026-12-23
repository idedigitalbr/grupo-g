import './kanban.css';
import { useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { ChevronLeft, GripVertical, Maximize2 } from 'lucide-react';

/**
 * Quadro kanban reutilizável (CRM do arquiteto, funil do admin e leads da loja).
 * Arrasta com o mouse, com o dedo (segurar um instante) ou pelo teclado (Espaço, setas e Espaço).
 * Quem usa decide o que acontece ao soltar em `onMove`; devolver um texto recusa a troca e mostra o motivo.
 */
export type KanbanItem = { id: string };

export type KanbanProps<T extends KanbanItem> = {
  stages: readonly string[];
  items: readonly T[];
  stageOf: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onMove: (item: T, stage: string) => string | void;
  onRefuse?: (reason: string) => void;
  emptyText?: string;
  label: string;
  /** Cor de cada etapa (azul, ambar, ouro, verde, vermelho); sem isso, segue a ordem. */
  tones?: Record<string, KanbanTone>;
  /** Linha de resumo abaixo do nome da etapa (ex.: valor somado). */
  stageNote?: (stage: string, items: T[]) => ReactNode;
  /** Abre a ficha do card (clique no card ou no botão de ampliar). */
  onOpen?: (item: T) => void;
};

export type KanbanTone = 'blue' | 'amber' | 'gold' | 'green' | 'red';
const DEFAULT_TONES: KanbanTone[] = ['blue', 'amber', 'gold', 'green', 'red'];

const collision: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  return within.length ? within : rectIntersection(args);
};

function Card<T extends KanbanItem>({ item, render, label, onOpen }: { item: T; render: (item: T) => ReactNode; label: string; onOpen?: (item: T) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id });
  return (
    <article ref={setNodeRef} className={`kb-card${isDragging ? ' is-dragging' : ''}`} {...attributes} {...listeners} aria-roledescription="item arrastável" aria-label={label} onClick={onOpen ? () => onOpen(item) : undefined}>
      <GripVertical className="kb-grip" aria-hidden="true" />
      <div className="kb-card-body">{render(item)}</div>
      {onOpen && <button type="button" className="kb-open" aria-label={`Abrir ficha de ${item.id}`} onPointerDown={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onOpen(item); }}><Maximize2 size={14} aria-hidden="true" /></button>}
    </article>
  );
}

function Column({ stage, tone, count, note, empty, folded, onToggle, children }: { stage: string; tone: KanbanTone; count: number; note?: ReactNode; empty: string; folded: boolean; onToggle: () => void; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} className={`kb-col tone-${tone}${isOver ? ' is-over' : ''}${folded ? ' is-folded' : ''}`} aria-label={`Etapa ${stage}`}>
      <header className="kb-col-head">
        <button type="button" className="kb-fold" onClick={onToggle} aria-expanded={!folded} aria-label={`${folded ? 'Abrir' : 'Recolher'} etapa ${stage}`}><ChevronLeft size={16} aria-hidden="true" /></button>
        <strong>{stage}</strong><span>{count}</span>
        {note && !folded && <small className="kb-col-note">{note}</small>}
      </header>
      {!folded && (
        <div className="kb-col-body">
          {children}
          {count === 0 && <div className="kb-empty">{empty}</div>}
        </div>
      )}
    </section>
  );
}

export default function KanbanBoard<T extends KanbanItem>({ stages, items, stageOf, renderCard, onMove, onRefuse, emptyText = 'Solte um card aqui', label, tones, stageNote, onOpen }: KanbanProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [folded, setFolded] = useState<Record<string, boolean>>({});
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const active = items.find((item) => item.id === activeId) ?? null;
  const onStart = (event: DragStartEvent) => setActiveId(String(event.active.id));
  const onEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const item = items.find((entry) => entry.id === String(event.active.id));
    const target = event.over ? String(event.over.id) : '';
    if (!item || !stages.includes(target) || stageOf(item) === target) return;
    const refusal = onMove(item, target);
    if (refusal) onRefuse?.(refusal);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActiveId(null)}>
      <div className="kb-board" role="group" aria-label={label}>
        {stages.map((stage, index) => {
          const column = items.filter((item) => stageOf(item) === stage);
          return (
            <Column key={stage} stage={stage} tone={tones?.[stage] ?? DEFAULT_TONES[index % DEFAULT_TONES.length]} count={column.length} note={stageNote?.(stage, column)} empty={emptyText} folded={Boolean(folded[stage])} onToggle={() => setFolded((value) => ({ ...value, [stage]: !value[stage] }))}>
              {column.map((item) => <Card key={item.id} item={item} render={renderCard} onOpen={onOpen} label={`${label}: ${item.id}`} />)}
            </Column>
          );
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
        {active ? <article className="kb-card is-overlay"><GripVertical className="kb-grip" aria-hidden="true" /><div className="kb-card-body">{renderCard(active)}</div></article> : null}
      </DragOverlay>
    </DndContext>
  );
}
