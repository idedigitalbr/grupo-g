import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import GSelect from '../components/GSelect';
import type { Engine } from './engine';
import { Icon, StatusChip } from './ui';

export type CrmCardData = { id: string; kind: string; name: string; title: string; status: string; place: string; value: string; when: string; detail: string; notes?: string };

/** Ficha do card: dados, histórico até a etapa atual e as ações do dia a dia (mover etapa, pedir avaliação). */
export default function CrmCardDialog({ engine, card, stages, stageLabel = (stage) => stage, nextAction, onMove, onAskReview, onSaveNote, onClose }: { engine: Engine; card: CrmCardData | null; stages: readonly string[]; stageLabel?: (stage: string) => string; nextAction: string; onMove: (card: CrmCardData, stage: string) => string | void; onAskReview?: (card: CrmCardData) => void; onSaveNote?: (card: CrmCardData, notes: string) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  if (!card) return null;
  const note = draft?.id === card.id ? draft.text : card.notes ?? '';
  const at = stages.indexOf(card.status);
  const facts: [string, string][] = [['Contato', card.name], ['Origem', card.kind], ['Local', card.place || '—'], ['Valor', card.value || 'A definir'], ['Entrada', card.when || '—']];
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="crm-card-modal" aria-describedby={undefined}>
        <DialogClose className="modal-close float-right" aria-label="Fechar"><Icon engine={engine} name="x" /></DialogClose>
        <span className="eyebrow">{card.kind} · {card.id}</span>
        <DialogTitle className="display text-2xl text-gplus-plum mt-2">{card.title}</DialogTitle>
        <DialogDescription className="crm-card-sub"><StatusChip status={stageLabel(card.status)} /> Próxima ação: <b>{nextAction}</b></DialogDescription>
        {card.detail && <p className="crm-card-detail">{card.detail}</p>}
        <dl className="crm-card-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <h3 className="crm-card-h">Histórico</h3>
        <div className="timeline">
          {stages.map((stage, index) => (index <= Math.max(at, 0) ? (
            <div key={stage} className={`timeline-item ${index < at ? 'done' : 'active'}`}><strong>{index === 0 ? `Entrada no funil · ${stageLabel(stage)}` : stageLabel(stage)}</strong><small>{index === at ? 'Etapa atual' : 'Etapa concluída'}</small></div>
          ) : null))}
        </div>
        {onSaveNote && (
          <>
            <h3 className="crm-card-h mt-4">Anotações</h3>
            <Textarea value={note} rows={3} aria-label="Anotações do card" placeholder="Combinados, dúvidas, próximo passo…" onChange={(event) => setDraft({ id: card.id, text: event.target.value })} />
            <Button type="button" variant="outline" className="mt-2" disabled={note.trim() === (card.notes ?? '').trim()} onClick={() => { onSaveNote(card, note); setDraft(null); }}>Salvar anotação</Button>
          </>
        )}
        <div className="crm-card-actions">
          <label><span>Mover para</span><GSelect ariaLabel={`Mover ${card.title} para`} value={card.status} options={stages.map((item) => ({ value: item, label: stageLabel(item) }))} onChange={(next) => { const refusal = onMove(card, next); if (refusal) engine.toast(refusal, 'error'); else onClose(); }} /></label>
          {onAskReview && ['Concluída', 'Concluído'].includes(card.status) && <Button type="button" variant="outline" onClick={() => { onAskReview(card); onClose(); }}>Pedir avaliação</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
