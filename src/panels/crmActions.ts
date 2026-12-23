import type { AfterSale } from './crmData';
import type { Engine } from './engine';

/** Grava (cria ou atualiza) o registro de pós-venda de um atendimento concluído e manda ao banco. */
export function saveAfterSale(engine: Engine, scope: string, deal: { id: string; name: string; title: string }, current: Partial<AfterSale> | undefined, patch: Partial<AfterSale>, message: string) {
  const list = (engine.state.afterSales ??= []);
  const id = current?.id ?? `AS-${deal.id}`;
  const next: AfterSale = {
    id, refId: deal.id, name: deal.name, title: deal.title, scope: current?.scope ?? scope,
    store: current?.store ?? (scope !== 'admin' && scope !== 'profissional' ? scope : undefined),
    status: current?.status ?? 'A contatar', rating: current?.rating ?? 0, nextContact: current?.nextContact, notes: current?.notes,
    ...patch, updatedAt: new Date().toLocaleDateString('pt-BR'),
  };
  const at = list.findIndex((item) => item.id === id);
  if (at >= 0) list[at] = next; else list.unshift(next);
  engine.addAudit(`Pós-venda ${deal.id}: ${next.status}`, 'CRM');
  engine.commit();
  engine.toast(message);
}

/** Guarda a anotação do card (oportunidade ou lead) junto do próprio registro. */
export function saveCardNote(engine: Engine, id: string, notes: string) {
  const item = [...engine.state.opportunities, ...engine.state.leads].find((entry) => entry.id === id) as { notes?: string } | undefined;
  if (!item) return;
  item.notes = notes.trim();
  engine.addAudit(`Anotou em ${id}`, 'CRM');
  engine.commit();
  engine.toast('Anotação salva.');
}
