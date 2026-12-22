import { describe, expect, it } from 'vitest';
import { applySnapshot, canon, chunk, diffToOps } from './sync';

const meta = { ownerId: 'u1', storeSlug: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const base = () => ({ projects: [{ id: 'PRJ-1', name: 'Antigo' }], leads: [{ id: 'L-1' }], stores: [{ id: 'bontempo' }], heroSlide: 2, notes: ['texto'] });

describe('canon', () => {
  it('ignora a ordem das chaves', () => {
    expect(canon({ b: 1, a: { d: [1, 2], c: null } })).toBe(canon({ a: { c: null, d: [1, 2] }, b: 1 }));
    expect(canon({ a: 1 })).not.toBe(canon({ a: 2 }));
  });
});

describe('applySnapshot', () => {
  it('troca só as coleções que o site já tem como lista com id e tira o _meta', () => {
    const { data, baseline } = applySnapshot(base(), {
      projects: [{ id: 'PRJ-9', name: 'Do banco', _meta: meta }],
      stores: [{ id: 'x', _meta: meta }], // fica local por enquanto
      desconhecida: [{ id: 'z' }], // o site não tem essa lista
      heroSlide: 7, // não é lista
    });
    expect(data.projects).toEqual([{ id: 'PRJ-9', name: 'Do banco' }]);
    expect(data.stores).toEqual([{ id: 'bontempo' }]);
    expect(data.leads).toEqual([{ id: 'L-1' }]); // sem permissão para ler: continua como estava
    expect(data.heroSlide).toBe(2);
    expect(data.desconhecida).toBeUndefined();
    expect([...baseline.keys()]).toEqual(['projects']);
  });

  it('lojas e arquitetos do banco entram como cópia só de leitura (dbStores e dbProfessionals)', () => {
    const { data, baseline } = applySnapshot(base(), { stores: [{ id: 'bontempo', name: 'Do banco', _meta: meta }], professionals: [{ id: 'marina', _meta: meta }] });
    expect(data.dbStores).toEqual([{ id: 'bontempo', name: 'Do banco' }]);
    expect(data.dbProfessionals).toEqual([{ id: 'marina' }]);
    expect(data.stores).toEqual([{ id: 'bontempo' }]);
    expect(baseline.size).toBe(0); // nunca volta como gravação
  });

  it('não sincroniza lista sem id ou com id repetido', () => {
    const { baseline } = applySnapshot(base(), { projects: [{ name: 'sem id' }], leads: [{ id: 'a' }, { id: 'a' }] });
    expect(baseline.size).toBe(0);
  });
});

describe('diffToOps', () => {
  const hydrated = () => applySnapshot(base(), { projects: [{ id: 'PRJ-1', name: 'Antigo', _meta: meta }, { id: 'PRJ-2', name: 'Outro', _meta: meta }] });

  it('sem mudança não envia nada', () => {
    const { data, baseline } = hydrated();
    expect(diffToOps(data, baseline)).toEqual([]);
  });

  it('envia só o que foi criado, editado ou apagado, e não repete no commit seguinte', () => {
    const { data, baseline } = hydrated();
    data.projects[0].name = 'Novo nome';
    data.projects.push({ id: 'PRJ-3', name: 'Criado agora' });
    data.projects.splice(1, 1);
    const ops = diffToOps(data, baseline);
    expect(ops).toEqual([
      { op: 'upsert', collection: 'projects', id: 'PRJ-1', data: { id: 'PRJ-1', name: 'Novo nome' } },
      { op: 'upsert', collection: 'projects', id: 'PRJ-3', data: { id: 'PRJ-3', name: 'Criado agora' } },
      { op: 'delete', collection: 'projects', id: 'PRJ-2' },
    ]);
    expect(diffToOps(data, baseline)).toEqual([]);
  });

  it('se a lista deixar de ser sincronizável, não apaga nada por engano', () => {
    const { data, baseline } = hydrated();
    data.projects = 'quebrou';
    expect(diffToOps(data, baseline)).toEqual([]);
  });
});

describe('chunk', () => {
  it('divide em lotes', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
