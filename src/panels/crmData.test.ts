import { describe, expect, it } from 'vitest';
import { averageRating, buildAfterSaleRows, buildContactRows, filterContacts, followUpOptions, formatDay, isOverdue, newId, scopeFor, seedContacts, visibleTo, type CrmContact } from './crmData';

const saved: CrmContact[] = [
  { id: 'CT-1', kind: 'empresa', name: 'Construtora Amazônia', scope: 'profissional', since: '' },
  { id: 'CT-2', kind: 'pessoa', name: 'Mariana Costa', company: 'Construtora Amazônia', scope: 'profissional', since: '', email: 'm@x.com' },
];
const deals = [{ id: 'OP-1', name: 'mariana costa', title: 'Apartamento', status: 'Nova' }, { id: 'OP-2', name: 'Rafael Almeida', title: 'Cozinha', status: 'Nova' }, { id: 'OP-3', name: 'Rafael Almeida', title: 'Área gourmet', status: 'Concluída' }];

describe('agenda de empresas e contatos', () => {
  it('junta a agenda com quem veio do funil, sem repetir pessoa', () => {
    const rows = buildContactRows(saved, deals);
    expect(rows.map((row) => `${row.name}:${row.source}`)).toEqual(['Construtora Amazônia:agenda', 'Mariana Costa:agenda', 'Rafael Almeida:funil']);
    expect(rows[1].deals.map((deal) => deal.id)).toEqual(['OP-1']);
    expect(rows[2].deals).toHaveLength(2);
  });
  it('conta as pessoas de cada empresa', () => {
    expect(buildContactRows(saved, [])[0].people).toBe(1);
  });
  it('filtra por tipo e por busca sem ligar para acento', () => {
    const rows = buildContactRows(saved, deals);
    expect(filterContacts(rows, 'empresa', '').map((row) => row.name)).toEqual(['Construtora Amazônia']);
    expect(filterContacts(rows, 'todos', 'amazonia')).toHaveLength(2);
    expect(filterContacts(rows, 'pessoa', 'm@x')).toHaveLength(1);
  });
  it('cada perfil só enxerga a própria agenda; o admin vê tudo', () => {
    const all = [...saved, ...seedContacts().filter((item) => item.scope === 'bontempo')];
    expect(visibleTo(all, 'profissional')).toHaveLength(2);
    expect(visibleTo(all, 'bontempo').every((item) => item.store === 'bontempo')).toBe(true);
    expect(visibleTo(all, 'admin')).toHaveLength(all.length);
    expect(visibleTo(undefined, 'admin')).toEqual([]);
  });
  it('define o escopo pelo perfil e gera ids diferentes', () => {
    expect(scopeFor('lojista', 'breton')).toBe('breton');
    expect(scopeFor('admin', '')).toBe('admin');
    expect(scopeFor('profissional', '')).toBe('profissional');
    expect(newId('CT')).toMatch(/^CT-[0-9A-F]{8}$/);
    expect(newId('CT')).not.toBe(newId('CT'));
  });
});

describe('pós-venda', () => {
  const done = [{ id: 'OP-9', name: 'Ana', title: 'Casa' }, { id: 'OP-8', name: 'Beto', title: 'Loja' }];
  it('todo concluído entra como "A contatar" até ter registro', () => {
    const rows = buildAfterSaleRows(done, [{ id: 'AS-OP-8', refId: 'OP-8', name: 'Beto', title: 'Loja', scope: 'profissional', status: 'Avaliação recebida', rating: 5, updatedAt: '' }], 'profissional');
    expect(rows.map((row) => [row.refId, row.status, row.saved])).toEqual([['OP-9', 'A contatar', false], ['OP-8', 'Avaliação recebida', true]]);
  });
  it('calcula a nota média só com quem avaliou', () => {
    expect(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 0 }])).toBe(4.5);
    expect(averageRating([{ rating: 0 }])).toBe(0);
  });
  it('formata e compara datas de retorno', () => {
    expect(formatDay('2027-01-15')).toBe('15/01/2027');
    expect(formatDay('')).toBe('');
    const now = new Date('2026-12-23T12:00:00Z');
    expect(isOverdue('2026-12-22', now)).toBe(true);
    expect(isOverdue('2026-12-23', now)).toBe(false);
    expect(isOverdue(undefined, now)).toBe(false);
  });
  it('oferece datas prontas e mantém a que já estava marcada', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    expect(followUpOptions(undefined, now)[1].value).toBe('2026-12-24');
    const kept = followUpOptions('2026-12-31', now);
    expect(kept.at(-1)?.value).toBe('2026-12-31');
    expect(followUpOptions('2026-12-24', now)).toHaveLength(7);
  });
});
