import { describe, expect, it } from 'vitest';
import { parseMoney, sortRows } from './CrmFilters';

describe('filtros do CRM', () => {
  it('lê valores em texto', () => {
    expect(parseMoney('R$ 35 mil – R$ 50 mil')).toBe(35000);
    expect(parseMoney('R$ 42.000')).toBe(42000);
    expect(parseMoney('R$ 1.250,50')).toBe(1250.5);
    expect(parseMoney('A definir')).toBe(0);
  });
  it('ordena por valor e por nome', () => {
    const rows = [{ name: 'Bia', value: 'R$ 10 mil' }, { name: 'Ana', value: 'R$ 42.000' }, { name: 'Caio', value: 'A definir' }];
    expect(sortRows(rows, 'valor').map((row) => row.name)).toEqual(['Ana', 'Bia', 'Caio']);
    expect(sortRows(rows, 'nome').map((row) => row.name)).toEqual(['Ana', 'Bia', 'Caio']);
    expect(sortRows(rows, 'recentes')).toEqual(rows);
  });
});
