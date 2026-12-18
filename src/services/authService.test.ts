import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from '../data/seeds/demoSeed';
import { useAppStore } from '../stores/appStore';
import { authService } from './authService';
import { setMockLatency } from './mockClient';

beforeEach(() => {
  localStorage.clear();
  useAppStore.getState().resetDemoData();
  useAppStore.getState().logout();
  setMockLatency(0);
});

describe('authService', () => {
  it('lista as contas fictícias de demonstração de todos os perfis', () => {
    expect(authService.listDemoAccounts()).toBe(DEMO_ACCOUNTS);
    expect(DEMO_ACCOUNTS.map((item) => item.role).sort()).toEqual(['admin', 'cliente', 'lojista', 'parceiro', 'profissional']);
  });

  it('entra pelo e-mail de uma conta de demonstração', async () => {
    const session = await authService.login('profissional@gplus.demo', 'demo');

    expect(session.name).toBe('Marina Cavalcante');
    expect(session.role).toBe('profissional');
    expect(authService.current()).toEqual(session);
  });

  it('entra direto por perfil', async () => {
    const session = await authService.loginAs('admin');

    expect(session.role).toBe('admin');
    expect(authService.current()?.role).toBe('admin');
  });

  it('recusa e-mail que não é de conta de demonstração', async () => {
    await expect(authService.login('ninguem@gplus.demo', 'demo')).rejects.toThrow('Conta fictícia não encontrada');
    expect(authService.current()).toBeNull();
  });

  it('exige e-mail e senha preenchidos', async () => {
    await expect(authService.login('   ', 'demo')).rejects.toThrow('E-mail é obrigatório');
    await expect(authService.login('cliente@gplus.demo', '')).rejects.toThrow('Senha é obrigatório');
  });

  it('sai e limpa a sessão atual', async () => {
    await authService.loginAs('cliente');
    authService.logout();

    expect(authService.current()).toBeNull();
  });
});
