/* Dados do CRM que ficam no banco: agenda de empresas e contatos (`crmContacts`) e acompanhamento do pós-venda (`afterSales`). */

export type ContactKind = 'pessoa' | 'empresa';

export type CrmContact = {
  id: string;
  kind: ContactKind;
  name: string;
  /** Empresa onde a pessoa trabalha (só para `pessoa`). */
  company?: string;
  role?: string;
  email?: string;
  phone?: string;
  city?: string;
  tags?: string;
  notes?: string;
  /** Quem enxerga: 'profissional' (agenda do arquiteto), 'admin' ou o id da loja. */
  scope: string;
  /** Loja dona do registro (a API usa este campo para o acesso do lojista). */
  store?: string;
  since: string;
};

export const AFTER_STATUSES = ['A contatar', 'Avaliação pedida', 'Avaliação recebida', 'Retorno agendado', 'Encerrado'] as const;
export type AfterStatus = (typeof AFTER_STATUSES)[number];

export type AfterSale = {
  id: string;
  /** Identificador da oportunidade ou do lead concluído. */
  refId: string;
  name: string;
  title: string;
  scope: string;
  store?: string;
  status: AfterStatus;
  /** 0 = ainda sem nota. */
  rating: number;
  /** Data do próximo contato (AAAA-MM-DD). */
  nextContact?: string;
  notes?: string;
  updatedAt: string;
};

/** Pessoa ou negócio que veio do funil, ainda sem registro na agenda. */
export type DealRef = { id: string; name: string; title: string; status: string; value?: string };

export type ContactRow = CrmContact & {
  source: 'agenda' | 'funil';
  deals: DealRef[];
  /** Quantas pessoas a empresa tem na agenda. */
  people: number;
};

export const norm = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Id longo o bastante para duas pessoas diferentes nunca gerarem o mesmo (a chave é única no banco). */
export const newId = (prefix: string) => `${prefix}-${(globalThis.crypto?.randomUUID?.() ?? Math.random().toString(16).slice(2)).replace(/-/g, '').slice(0, 8).toUpperCase()}`;

export const scopeFor = (role: string, storeId: string) => (role === 'lojista' ? storeId : role === 'admin' ? 'admin' : 'profissional');

/** Registros que a pessoa vê: a loja só enxerga os seus; o admin vê todos. */
export function visibleTo<T extends { scope: string }>(items: T[] | undefined, scope: string): T[] {
  return (items ?? []).filter((item) => scope === 'admin' || item.scope === scope);
}

/**
 * Junta a agenda salva com quem aparece no funil. Quem só existe no funil entra como "funil" e pode ser salvo na agenda.
 * Empresa e pessoa com o mesmo nome contam como registros diferentes.
 */
export function buildContactRows(saved: CrmContact[], deals: DealRef[]): ContactRow[] {
  const dealsOf = (name: string) => deals.filter((deal) => norm(deal.name) === norm(name));
  const peopleOf = (company: string) => saved.filter((item) => item.kind === 'pessoa' && item.company && norm(item.company) === norm(company)).length;
  const rows: ContactRow[] = saved.map((item) => ({ ...item, source: 'agenda', deals: dealsOf(item.name), people: item.kind === 'empresa' ? peopleOf(item.name) : 0 }));
  const known = new Set(saved.filter((item) => item.kind === 'pessoa').map((item) => norm(item.name)));
  const fromFunnel = new Map<string, DealRef[]>();
  deals.forEach((deal) => {
    if (!deal.name || known.has(norm(deal.name))) return;
    fromFunnel.set(norm(deal.name), [...(fromFunnel.get(norm(deal.name)) ?? []), deal]);
  });
  fromFunnel.forEach((list) => rows.push({ id: `funil:${norm(list[0].name)}`, kind: 'pessoa', name: list[0].name, scope: '', since: '', source: 'funil', deals: list, people: 0 }));
  return rows;
}

export function filterContacts(rows: ContactRow[], kind: 'todos' | ContactKind, query: string): ContactRow[] {
  const needle = norm(query);
  return rows.filter((row) => (kind === 'todos' || row.kind === kind) && (!needle || norm(`${row.name} ${row.company ?? ''} ${row.role ?? ''} ${row.email ?? ''} ${row.phone ?? ''} ${row.city ?? ''} ${row.tags ?? ''}`).includes(needle)));
}

export type AfterSaleRow = AfterSale & { saved: boolean };

/** Todo atendimento concluído aparece no pós-venda; sem registro ainda, começa em "A contatar". */
export function buildAfterSaleRows(done: { id: string; name: string; title: string }[], records: AfterSale[], scope: string): AfterSaleRow[] {
  const byRef = new Map(records.map((record) => [record.refId, record]));
  return done.map((deal) => {
    const record = byRef.get(deal.id);
    return record ? { ...record, saved: true } : { id: `AS-${deal.id}`, refId: deal.id, name: deal.name, title: deal.title, scope, status: 'A contatar', rating: 0, updatedAt: '', saved: false };
  });
}

export const averageRating = (rows: { rating: number }[]) => {
  const rated = rows.filter((row) => row.rating > 0);
  return rated.length ? rated.reduce((sum, row) => sum + row.rating, 0) / rated.length : 0;
};

/** "2027-01-15" vira "15/01/2027"; vazio ou inválido vira "". */
export function formatDay(value?: string): string {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

const PRESETS: [string, number][] = [['Amanhã', 1], ['Em 3 dias', 3], ['Em 1 semana', 7], ['Em 15 dias', 15], ['Em 30 dias', 30], ['Em 90 dias', 90]];
/** Opções de retorno (sem o seletor de data do sistema): datas prontas a partir de hoje, mais a que já estava marcada. */
export function followUpOptions(current?: string, now = new Date()) {
  const day = (offset: number) => { const date = new Date(now); date.setDate(date.getDate() + offset); return date.toISOString().slice(0, 10); };
  const options = [{ value: '__none', label: 'Sem retorno marcado' }, ...PRESETS.map(([label, offset]) => ({ value: day(offset), label: `${label} · ${formatDay(day(offset))}` }))];
  return current && !options.some((option) => option.value === current) ? [...options, { value: current, label: `Data marcada · ${formatDay(current)}` }] : options;
}
/** Retorno marcado para uma data que já passou. */
export const isOverdue = (value: string | undefined, now = new Date()) => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && value < now.toISOString().slice(0, 10);

/** Contatos de exemplo, só para o modo sem banco. Com o banco ligado a lista vem de lá. */
export function seedContacts(): CrmContact[] {
  const base = { since: '15/12/2026' };
  return [
    { id: 'CT-ARQ0001', kind: 'empresa', name: 'Construtora Amazônia', city: 'Belém', email: 'obras@construtoraamazonia.example', phone: '(91) 3000-0001', tags: 'obra, parceira', notes: 'Indica clientes para reformas residenciais.', scope: 'profissional', ...base },
    { id: 'CT-ARQ0002', kind: 'pessoa', name: 'Mariana Costa', company: 'Construtora Amazônia', role: 'Engenheira', email: 'mariana@example.com', phone: '(91) 99000-0002', city: 'Belém', tags: 'cliente', scope: 'profissional', ...base },
    { id: 'CT-ARQ0003', kind: 'empresa', name: 'Studio Marajó Decor', city: 'Belém', email: 'contato@studiomarajo.example', phone: '(91) 3000-0003', tags: 'fornecedor', scope: 'profissional', ...base },
    { id: 'CT-LOJ0001', kind: 'empresa', name: 'Escritório Lima Arquitetura', city: 'Belém', email: 'contato@limaarq.example', phone: '(91) 3000-0101', tags: 'arquiteto parceiro', notes: 'Compra para vários clientes.', scope: 'bontempo', store: 'bontempo', ...base },
    { id: 'CT-LOJ0002', kind: 'pessoa', name: 'Lucas Ferreira', company: 'Escritório Lima Arquitetura', role: 'Arquiteto', email: 'lucas@example.com', phone: '(91) 99000-0102', city: 'Ananindeua', tags: 'closet, ripado', scope: 'bontempo', store: 'bontempo', ...base },
  ];
}
