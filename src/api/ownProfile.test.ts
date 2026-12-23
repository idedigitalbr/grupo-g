import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDemoStore } from '@/stores/demoStore';
import { projectsOf, saveOwnProfessional } from './ownProfile';

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('./client', () => ({ apiFetch }));

describe('perfil do arquiteto logado', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    useDemoStore.getState().data.dbProfessionals = [
      { id: 'clara', name: 'Clara', description: 'antigo', verified: true, stars: 2 },
      { id: 'outro', name: 'Outro', description: 'não muda' },
    ];
  });

  it('grava com PATCH no próprio perfil e troca a cópia local na hora, sem perder pontos e selo', async () => {
    apiFetch.mockResolvedValue({ id: 'clara', name: 'Clara', description: 'novo texto', stars: 2, _meta: { ownerId: 'x' } });
    await saveOwnProfessional('clara', { description: 'novo texto' });
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/professionals/clara', { method: 'PATCH', body: { description: 'novo texto' } });
    const list = useDemoStore.getState().data.dbProfessionals;
    expect(list[0]).toMatchObject({ id: 'clara', description: 'novo texto', verified: true, stars: 2 });
    expect(list[0]._meta).toBeUndefined();
    expect(list[1].description).toBe('não muda');
  });

  it('se o servidor recusar, a cópia local continua como estava', async () => {
    apiFetch.mockRejectedValue(new Error('recusado'));
    await expect(saveOwnProfessional('clara', { description: 'x'.repeat(50) })).rejects.toThrow('recusado');
    expect(useDemoStore.getState().data.dbProfessionals[0].description).toBe('antigo');
  });

  it('cada perfil vê só os próprios projetos; os de exemplo sem dono ficam na Marina', () => {
    const all = [{ id: 'a', professionalId: 'clara' }, { id: 'b', professionalId: 'outro' }, { id: 'PF-01' }];
    expect(projectsOf('clara', all).map((i) => i.id)).toEqual(['a']);
    expect(projectsOf('marina-cavalcante', all).map((i) => i.id)).toEqual(['PF-01']);
  });
});
