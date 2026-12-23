/* eslint-disable @typescript-eslint/no-explicit-any -- registros do banco, sem esquema fixo */
import { Button } from '@/components/ui/button';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/api/client';
import { useSession } from '@/api/session';
import type { ScreenProps } from './RolePanel';
import { EmptyState, Kpi, PageHeading, Panel, StatusChip, Table } from './ui';

/*
 * Aprovação dos cadastros de parceiros e colaboradores (só administração, com a API ligada).
 * Os dois chegam "Em análise" pelo passo a passo do primeiro acesso; aqui a equipe G+ aprova, recusa ou suspende.
 * Quem decide é o servidor (só ADMIN muda o status). Aprovar um parceiro publica a primeira vantagem dele no Clube.
 */
type Kind = 'partners' | 'employees';
const KINDS: { id: Kind; label: string; approve: string }[] = [
  { id: 'partners', label: 'Parceiros', approve: 'Ativo' },
  { id: 'employees', label: 'Colaboradores', approve: 'Aprovado' },
];
const OK = new Set(['Ativo', 'Aprovado']);

export default function Approvals({ engine }: ScreenProps) {
  const live = useSession((state) => state.status === 'authenticated' && state.user?.role === 'ADMIN');
  const [kind, setKind] = useState<Kind>('partners');
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [counts, setCounts] = useState<Record<Kind, number>>({ partners: 0, employees: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const [p, e] = await Promise.all([
        apiFetch<{ items: Record<string, any>[] }>('/api/v1/partners', { query: { limit: 100 } }),
        apiFetch<{ items: Record<string, any>[] }>('/api/v1/employees', { query: { limit: 100 } }),
      ]);
      const wait = (items: Record<string, any>[]) => items.filter((item) => item.status === 'Em análise' || item.status === 'Pendente').length;
      setCounts({ partners: wait(p.items), employees: wait(e.items) });
      const list = kind === 'partners' ? p.items : e.items;
      /* quem espera decisão aparece primeiro; depois os cadastros novos (com data do pedido), do mais recente; por último os de exemplo */
      const waiting = (item: Record<string, any>) => Number(item.status === 'Em análise' || item.status === 'Pendente');
      const asked = (item: Record<string, any>) => Date.parse(String(item.requestedAt ?? '')) || 0;
      setRows([...list].sort((a, b) => waiting(b) - waiting(a) || asked(b) - asked(a)));
      setError('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível carregar os cadastros.');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => { if (live) void load(); }, [live, load]);

  if (!live) {
    return <>
      <PageHeading title="Aprovações de cadastro" subtitle="Parceiros e colaboradores que pediram acesso." />
      <EmptyState engine={engine} title="Disponível com a conta real" copy="Entre com a conta de administração (API ligada) para aprovar ou recusar cadastros." />
    </>;
  }

  const decide = async (item: Record<string, any>, status: string) => {
    setBusy(`${item.id}:${status}`);
    try {
      await apiFetch(`/api/v1/${kind}/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: { status } });
      engine.toast(`${item.name}: ${status}.`);
      await load();
    } catch (failure) {
      engine.toast(failure instanceof Error ? failure.message : 'Não foi possível salvar.', 'error');
    } finally {
      setBusy('');
    }
  };

  const approve = KINDS.find((k) => k.id === kind)!.approve;
  const act = (item: Record<string, any>, status: string, label: string, danger = false) => (
    <Button key={status} variant="bare" type="button" className={danger ? 'text-link danger-link' : 'text-link'} disabled={busy !== ''} data-testid={`approval-${status}`} onClick={() => void decide(item, status)}>{busy === `${item.id}:${status}` ? 'Salvando…' : label}</Button>
  );
  const actions = (item: Record<string, any>) => {
    const s = String(item.status ?? '');
    return <span className="flex gap-3 flex-wrap">
      {!OK.has(s) && act(item, approve, 'Aprovar')}
      {s !== 'Recusado' && !OK.has(s) && act(item, 'Recusado', 'Recusar', true)}
      {OK.has(s) && act(item, 'Suspenso', 'Suspender', true)}
      {s === 'Suspenso' && act(item, 'Em análise', 'Voltar para análise')}
    </span>;
  };

  const headers = kind === 'partners'
    ? ['Estabelecimento', 'Categoria e vantagem', 'Contato', 'Origem', 'Situação', 'Ação']
    : ['Colaborador', 'Empresa e cargo', 'Contato', 'Origem', 'Situação', 'Ação'];
  const table = rows.map((item) => kind === 'partners'
    ? [<strong>{item.name}</strong>, `${item.category ?? '—'}${item.offerName ? ` · ${item.offerName}` : ''}`, [item.rep, item.phone, item.contactEmail].filter(Boolean).join(' · ') || '—', item.origin ?? '—', <StatusChip status={item.status ?? 'Em análise'} />, actions(item)]
    : [<strong>{item.name}</strong>, [item.company, item.jobTitle].filter(Boolean).join(' · ') || '—', [item.corporateEmail, item.phone].filter(Boolean).join(' · ') || '—', item.origin ?? '—', <StatusChip status={item.status ?? 'Em análise'} />, actions(item)]);

  return <>
    <PageHeading title="Aprovações de cadastro" subtitle="Parceiros e colaboradores se cadastram sozinhos e esperam a análise da equipe G+." />
    <div className="grid md:grid-cols-2 gap-4">
      <Kpi engine={engine} label="Parceiros aguardando" value={String(counts.partners)} delta="Estabelecimentos em análise" icon="gift" tone="yellow" />
      <Kpi engine={engine} label="Colaboradores aguardando" value={String(counts.employees)} delta="Pedidos de acesso em análise" icon="users" tone="yellow" />
    </div>
    <Panel title={kind === 'partners' ? 'Cadastros de parceiros' : 'Pedidos de colaboradores'} sub="Aprovar libera o painel na hora. Recusar ou suspender fecha de novo." action={
      <div className="flex gap-2" role="tablist" aria-label="Tipo de cadastro">
        {KINDS.map((item) => <Button key={item.id} type="button" role="tab" aria-selected={kind === item.id} variant={kind === item.id ? 'default' : 'outline'} onClick={() => { if (item.id !== kind) { setKind(item.id); setLoading(true); } }}>{item.label}</Button>)}
      </div>
    }>
      {error && <p className="form-help" role="alert">{error}</p>}
      {loading ? <p role="status">Carregando…</p> : <Table paged headers={headers} rows={table} empty="Nenhum cadastro por aqui ainda." />}
    </Panel>
  </>;
}
