import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import GSelect from '../components/GSelect';
import { AFTER_STATUSES, averageRating, buildAfterSaleRows, followUpOptions, formatDay, isOverdue, visibleTo, type AfterSale, type AfterSaleRow, type AfterStatus } from './crmData';
import { saveAfterSale } from './crmActions';
import type { Engine } from './engine';
import { EmptyState, Icon, Panel, StatusChip, Table } from './ui';

/* Aba "Pós-venda": todo atendimento concluído, com pedido de avaliação, nota, retorno marcado e anotações salvos no banco. */

const Stars = ({ value }: { value: number }) => (value > 0 ? <span className="crm-stars" aria-label={`Nota ${value} de 5`}>{'★'.repeat(value)}<i>{'★'.repeat(5 - value)}</i></span> : <span className="crm-muted">—</span>);

export function AfterSalesTab({ engine, scope, done }: { engine: Engine; scope: string; done: { id: string; name: string; title: string }[] }) {
  const [status, setStatus] = useState<'Todos' | AfterStatus>('Todos');
  const [editId, setEditId] = useState<string | null>(null);
  const records = visibleTo(engine.state.afterSales, scope);
  const all = buildAfterSaleRows(done, records, scope);
  const rows = all.filter((row) => status === 'Todos' || row.status === status);
  const count = (value: AfterStatus) => all.filter((row) => row.status === value).length;
  const average = averageRating(all);
  const editing = all.find((row) => row.refId === editId) ?? null;

  const save = (row: AfterSaleRow, patch: Partial<AfterSale>, message: string) => saveAfterSale(engine, scope, { id: row.refId, name: row.name, title: row.title }, row.saved ? row : undefined, patch, message);
  const ask = (row: AfterSaleRow) => save(row, { status: 'Avaliação pedida' }, `Pedido de avaliação enviado a ${row.name}.`);

  if (!all.length) return <EmptyState engine={engine} title="Nenhum atendimento concluído ainda" copy="Quando um projeto for concluído, ele aparece aqui para você agradecer, pedir uma avaliação e marcar o retorno." />;
  return (
    <>
      <div className="crm-mini" role="list" aria-label="Resumo do pós-venda">
        {[['A contatar', String(count('A contatar'))], ['Avaliação pedida', String(count('Avaliação pedida'))], ['Avaliações recebidas', String(count('Avaliação recebida'))], ['Nota média', average ? average.toFixed(1).replace('.', ',') : '—']].map(([label, value]) => (
          <div role="listitem" key={label}><small>{label}</small><strong>{value}</strong></div>
        ))}
      </div>
      <div className="crm-tab-head crm-tab-tools">
        <div className="crm-seg" role="group" aria-label="Situação do pós-venda">
          {(['Todos', ...AFTER_STATUSES] as const).map((item) => <button key={item} type="button" aria-pressed={status === item} className={status === item ? 'is-active' : ''} onClick={() => setStatus(item)}>{item}</button>)}
        </div>
      </div>
      <Panel title="Pós-venda" sub="Atendimentos concluídos: agradeça, peça uma avaliação e marque o próximo contato">
        <Table paged empty="Nenhum atendimento nesta situação." headers={['Identificador', 'Contato', 'Atendimento', 'Situação', 'Avaliação', 'Retorno', 'Ação']} rows={rows.map((row) => [
          row.refId,
          <strong>{row.name}</strong>,
          row.title,
          <StatusChip status={row.status} />,
          <Stars value={row.rating} />,
          row.nextContact ? <span className={isOverdue(row.nextContact) && row.status !== 'Encerrado' ? 'crm-overdue' : ''}>{formatDay(row.nextContact)}{isOverdue(row.nextContact) && row.status !== 'Encerrado' ? ' · atrasado' : ''}</span> : <span className="crm-muted">—</span>,
          <span className="crm-row-actions">
            {row.status === 'A contatar' && <Button type="button" variant="outline" onClick={() => ask(row)}>Pedir avaliação</Button>}
            <Button type="button" variant="bare" className="text-link" onClick={() => setEditId(row.refId)}>Atualizar</Button>
          </span>,
        ])} />
      </Panel>
      {editing && <AfterSaleForm engine={engine} row={editing} onClose={() => setEditId(null)} onSave={(patch) => { save(editing, patch, 'Pós-venda atualizado.'); setEditId(null); }} />}
    </>
  );
}

function AfterSaleForm({ engine, row, onClose, onSave }: { engine: Engine; row: AfterSaleRow; onClose: () => void; onSave: (patch: Partial<AfterSale>) => void }) {
  const [status, setStatus] = useState<AfterStatus>(row.status);
  const [rating, setRating] = useState(row.rating);
  const [next, setNext] = useState(row.nextContact ?? '');
  const [notes, setNotes] = useState(row.notes ?? '');
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="crm-card-modal" aria-describedby={undefined}>
        <DialogClose className="modal-close float-right" aria-label="Fechar"><Icon engine={engine} name="x" /></DialogClose>
        <span className="eyebrow">Pós-venda · {row.refId}</span>
        <DialogTitle className="display text-2xl text-gplus-plum mt-2">{row.name}</DialogTitle>
        <DialogDescription className="crm-card-sub">{row.title}</DialogDescription>
        <form className="crm-form" onSubmit={(event) => { event.preventDefault(); onSave({ status: rating > 0 && status === 'A contatar' ? 'Avaliação recebida' : status, rating, nextContact: next || undefined, notes: notes.trim() }); }}>
          <label className="crm-field"><span>Situação</span><GSelect ariaLabel="Situação do pós-venda" value={status} options={AFTER_STATUSES.map((item) => ({ value: item, label: item }))} onChange={(value) => setStatus(value as AfterStatus)} /></label>
          <label className="crm-field"><span>Próximo contato</span><GSelect ariaLabel="Próximo contato" value={next || '__none'} options={followUpOptions(row.nextContact)} onChange={(value) => setNext(value === '__none' ? '' : value)} /></label>
          <div className="crm-field is-wide"><span>Nota da avaliação</span>
            <div className="crm-rate" role="radiogroup" aria-label="Nota da avaliação">
              {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} de 5`} className={value <= rating ? 'is-on' : ''} onClick={() => { setRating(rating === value ? 0 : value); if (status !== 'Avaliação recebida' && rating !== value) setStatus('Avaliação recebida'); }}>★</button>)}
              <small>{rating ? `${rating} de 5` : 'Sem nota'}</small>
            </div>
          </div>
          <label className="crm-field is-wide"><span>Anotações</span><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} placeholder="O que o cliente disse, indicações, próximo passo…" /></label>
          <div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar <Icon engine={engine} name="check" /></Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
