import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import GSelect from '../components/GSelect';
import { buildContactRows, filterContacts, newId, visibleTo, type ContactKind, type ContactRow, type CrmContact, type DealRef } from './crmData';
import type { Engine } from './engine';
import { EmptyState, Icon, Panel, StatusChip, Table } from './ui';

/* Aba "Empresas e contatos" do CRM: agenda salva no banco, junto de quem já apareceu no funil. */

type Draft = { kind: ContactKind; name: string; company: string; role: string; email: string; phone: string; city: string; tags: string; notes: string };
const EMPTY: Draft = { kind: 'pessoa', name: '', company: '', role: '', email: '', phone: '', city: '', tags: '', notes: '' };
const KINDS: { value: 'todos' | ContactKind; label: string }[] = [{ value: 'todos', label: 'Todos' }, { value: 'empresa', label: 'Empresas' }, { value: 'pessoa', label: 'Pessoas' }];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const draftOf = (row: ContactRow): Draft => ({ kind: row.kind, name: row.name, company: row.company ?? '', role: row.role ?? '', email: row.email ?? '', phone: row.phone ?? '', city: row.city ?? '', tags: row.tags ?? '', notes: row.notes ?? '' });

export function ContactsTab({ engine, scope, deals }: { engine: Engine; scope: string; deals: DealRef[] }) {
  const [kind, setKind] = useState<'todos' | ContactKind>('todos');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ id: string | null; draft: Draft } | null>(null);
  const saved = visibleTo(engine.state.crmContacts, scope);
  const rows = buildContactRows(saved, deals);
  const shown = filterContacts(rows, kind, query);
  const open = rows.find((row) => row.id === openId) ?? null;
  const companies = saved.filter((item) => item.kind === 'empresa').map((item) => item.name);

  const persist = (contact: CrmContact, verb: string) => {
    const list = (engine.state.crmContacts ??= []);
    const at = list.findIndex((item) => item.id === contact.id);
    if (at >= 0) list[at] = contact; else list.unshift(contact);
    engine.addAudit(`${verb} contato ${contact.name}`, 'CRM');
    engine.commit();
    engine.toast(verb === 'Removeu' ? 'Contato removido.' : 'Contato salvo.');
  };
  const save = (id: string | null, draft: Draft) => {
    const clean = (value: string) => value.trim();
    const current = id ? saved.find((item) => item.id === id) : undefined;
    const contact: CrmContact = {
      id: current?.id ?? newId('CT'), kind: draft.kind, name: clean(draft.name), company: draft.kind === 'pessoa' ? clean(draft.company) : '', role: clean(draft.role), email: clean(draft.email), phone: clean(draft.phone), city: clean(draft.city), tags: clean(draft.tags), notes: draft.notes.trim(),
      scope: current?.scope ?? scope, store: current?.store ?? (scope !== 'admin' && scope !== 'profissional' ? scope : undefined), since: current?.since ?? new Date().toLocaleDateString('pt-BR'),
    };
    persist(contact, current ? 'Atualizou' : 'Criou');
  };
  const remove = (row: ContactRow) => {
    const list = engine.state.crmContacts ?? [];
    engine.state.crmContacts = list.filter((item) => item.id !== row.id);
    engine.addAudit(`Removeu contato ${row.name}`, 'CRM');
    engine.commit();
    engine.toast('Contato removido.');
    setOpenId(null);
  };

  return (
    <>
      <div className="crm-tab-head crm-tab-tools">
        <div className="crm-seg" role="group" aria-label="Tipo de contato">
          {KINDS.map((item) => <button key={item.value} type="button" aria-pressed={kind === item.value} className={kind === item.value ? 'is-active' : ''} onClick={() => setKind(item.value)}>{item.label}</button>)}
        </div>
        <label className="crm-search"><Icon engine={engine} name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome, empresa, e-mail ou telefone" aria-label="Buscar contatos" /></label>
        <Button type="button" onClick={() => setForm({ id: null, draft: { ...EMPTY, kind: kind === 'empresa' ? 'empresa' : 'pessoa' } })}>Novo contato <Icon engine={engine} name="plus" /></Button>
      </div>
      {!shown.length ? (
        <EmptyState engine={engine} title={rows.length ? 'Nenhum contato com esse filtro' : 'Nenhum contato por aqui'} copy={rows.length ? 'Limpe a busca ou troque o tipo para ver os outros.' : 'Cadastre uma empresa ou pessoa. Quem chegar pelo funil também aparece aqui.'} action={rows.length ? undefined : <Button type="button" onClick={() => setForm({ id: null, draft: EMPTY })}>Novo contato</Button>} />
      ) : (
        <Panel title="Empresas e contatos" sub={`${shown.length} ${shown.length === 1 ? 'registro' : 'registros'} · clique no nome para abrir a ficha`}>
          <Table paged headers={['Nome', 'Tipo', 'Empresa / pessoas', 'Contato', 'Negócios', 'Origem']} rows={shown.map((row) => [
            <button type="button" className="crm-link" onClick={() => setOpenId(row.id)}><strong>{row.name}</strong>{row.role && <small className="table-sub">{row.role}</small>}</button>,
            row.kind === 'empresa' ? 'Empresa' : 'Pessoa',
            row.kind === 'empresa' ? `${row.people} ${row.people === 1 ? 'pessoa' : 'pessoas'}` : row.company || '—',
            <>{row.email || row.phone || '—'}{row.email && row.phone && <small className="table-sub">{row.phone}</small>}</>,
            String(row.deals.length),
            <StatusChip status={row.source === 'agenda' ? 'Na agenda' : 'Do funil'} />,
          ])} />
        </Panel>
      )}
      {open && <ContactCard engine={engine} row={open} onClose={() => setOpenId(null)} onEdit={() => { setForm({ id: open.source === 'agenda' ? open.id : null, draft: draftOf(open) }); setOpenId(null); }} onRemove={() => remove(open)} />}
      {form && <ContactForm engine={engine} id={form.id} initial={form.draft} companies={companies} onClose={() => setForm(null)} onSave={(draft) => { save(form.id, draft); setForm(null); }} />}
    </>
  );
}

function ContactCard({ engine, row, onClose, onEdit, onRemove }: { engine: Engine; row: ContactRow; onClose: () => void; onEdit: () => void; onRemove: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const facts: [string, string][] = [['Tipo', row.kind === 'empresa' ? 'Empresa' : 'Pessoa'], ['Empresa', row.company || '—'], ['Cargo', row.role || '—'], ['E-mail', row.email || '—'], ['Telefone', row.phone || '—'], ['Cidade', row.city || '—'], ['Etiquetas', row.tags || '—'], ['Na agenda desde', row.since || '—']];
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="crm-card-modal" aria-describedby={undefined}>
        <DialogClose className="modal-close float-right" aria-label="Fechar"><Icon engine={engine} name="x" /></DialogClose>
        <span className="eyebrow">{row.source === 'agenda' ? 'Agenda' : 'Veio do funil'} · {row.kind === 'empresa' ? 'Empresa' : 'Pessoa'}</span>
        <DialogTitle className="display text-2xl text-gplus-plum mt-2">{row.name}</DialogTitle>
        <DialogDescription className="crm-card-sub">{row.source === 'agenda' ? 'Contato salvo na sua agenda.' : 'Ainda não está na agenda. Salve para guardar telefone, e-mail e anotações.'}</DialogDescription>
        <dl className="crm-card-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {row.notes && <><h3 className="crm-card-h">Anotações</h3><p className="crm-card-detail">{row.notes}</p></>}
        <h3 className="crm-card-h mt-4">Negócios ligados ({row.deals.length})</h3>
        {row.deals.length ? (
          <ul className="crm-deal-list">{row.deals.map((deal) => <li key={deal.id}><span><strong>{deal.title}</strong><small>{deal.id}{deal.value ? ` · ${deal.value}` : ''}</small></span><StatusChip status={deal.status} /></li>)}</ul>
        ) : <p className="crm-note">Nenhum negócio no funil com este nome.</p>}
        <div className="crm-card-actions">
          {confirm ? (
            <>
              <span className="crm-confirm">Remover da agenda?</span>
              <Button type="button" variant="outline" onClick={() => setConfirm(false)}>Manter</Button>
              <Button type="button" onClick={onRemove}>Remover</Button>
            </>
          ) : (
            <>
              <Button type="button" onClick={onEdit}>{row.source === 'agenda' ? 'Editar' : 'Salvar na agenda'}</Button>
              {row.source === 'agenda' && <Button type="button" variant="outline" onClick={() => setConfirm(true)}>Remover</Button>}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ContactForm({ engine, id, initial, companies, onClose, onSave }: { engine: Engine; id: string | null; initial: Draft; companies: string[]; onClose: () => void; onSave: (draft: Draft) => void }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = () => {
    if (!draft.name.trim()) return setError('Preencha o nome.');
    if (draft.email.trim() && !EMAIL.test(draft.email.trim())) return setError('Informe um e-mail válido.');
    onSave(draft);
  };
  const field = (key: keyof Draft, label: string, props: { type?: string; placeholder?: string } = {}) => (
    <label className="crm-field"><span>{label}</span><Input value={draft[key]} onChange={(event) => set(key, event.target.value as never)} {...props} /></label>
  );
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="crm-card-modal" aria-describedby={undefined}>
        <DialogClose className="modal-close float-right" aria-label="Fechar"><Icon engine={engine} name="x" /></DialogClose>
        <DialogTitle className="display text-2xl text-gplus-plum mt-2">{id ? 'Editar contato' : 'Novo contato'}</DialogTitle>
        <form className="crm-form" onSubmit={(event) => { event.preventDefault(); submit(); }} noValidate>
          <label className="crm-field"><span>Tipo</span><GSelect ariaLabel="Tipo de contato" value={draft.kind} options={[{ value: 'pessoa', label: 'Pessoa' }, { value: 'empresa', label: 'Empresa' }]} onChange={(value) => set('kind', value as ContactKind)} /></label>
          {field('name', draft.kind === 'empresa' ? 'Nome da empresa' : 'Nome completo')}
          {draft.kind === 'pessoa' && (
            <label className="crm-field"><span>Empresa</span><GSelect ariaLabel="Empresa" value={draft.company || '__none'} options={[{ value: '__none', label: 'Sem empresa' }, ...[...new Set([...companies, ...(draft.company ? [draft.company] : [])])].map((name) => ({ value: name, label: name }))]} onChange={(value) => set('company', value === '__none' ? '' : value)} /></label>
          )}
          {field('role', 'Cargo ou função')}
          {field('email', 'E-mail', { type: 'email' })}
          {field('phone', 'Telefone ou WhatsApp', { type: 'tel', placeholder: '(91) 90000-0000' })}
          {field('city', 'Cidade')}
          {field('tags', 'Etiquetas', { placeholder: 'Ex.: cliente, obra' })}
          <label className="crm-field is-wide"><span>Anotações</span><Textarea value={draft.notes} onChange={(event) => set('notes', event.target.value)} rows={3} /></label>
          {error && <p className="crm-error" role="alert">{error}</p>}
          <div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar <Icon engine={engine} name="check" /></Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
