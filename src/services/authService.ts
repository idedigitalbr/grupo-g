import { DEMO_ACCOUNTS } from '../data/seeds/demoSeed';
import { useAppStore } from '../stores/appStore';
import type { Role, SessionUser } from '../types/domain';
import { assertText, withLatency } from './mockClient';

export const authService = {
  listDemoAccounts: () => DEMO_ACCOUNTS,

  current: (): SessionUser | null => useAppStore.getState().session,

  async login(email: string, password: string): Promise<SessionUser> {
    assertText(email, 'E-mail');
    assertText(password, 'Senha');
    return withLatency(() => {
      const session = useAppStore.getState().loginByEmail(email);
      if (!session) throw new Error('Conta fictícia não encontrada. Use uma das contas de demonstração.');
      return session;
    });
  },

  async loginAs(role: Role): Promise<SessionUser> {
    const account = DEMO_ACCOUNTS.find((item) => item.role === role);
    if (!account) throw new Error('Perfil de demonstração indisponível.');
    return withLatency(() => useAppStore.getState().login(account));
  },

  logout: () => useAppStore.getState().logout(),
};
