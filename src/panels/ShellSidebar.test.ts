import { describe, expect, it } from 'vitest';
import { groupNav } from './ShellSidebar';

describe('groupNav', () => {
  it('deixa o primeiro bloco solto e abre uma seção a cada item com grupo', () => {
    const groups = groupNav([
      ['Visão geral', '/a', 'house', 'INÍCIO'],
      ['CRM', '/b', 'kanban'],
      ['Portfólio', '/c', 'images', 'PRESENÇA'],
      ['Perfil', '/d', 'user-round', 'CONTA'],
    ]);
    expect(groups.map((group) => [group.title, group.items.length])).toEqual([['', 2], ['PRESENÇA', 1], ['CONTA', 1]]);
  });
});
