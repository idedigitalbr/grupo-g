import type { ComponentType } from 'react';
import { useLocation } from 'react-router-dom';
import DashboardShell from './DashboardShell';
import { panelPath } from '@/lib/routes';
import { useEngine, type Engine, type Role } from './engine';

export type ScreenProps = { engine: Engine };

/**
 * Painel de um perfil: escolhe a tela pela rota e monta dentro da moldura.
 * Botões com `data-action` são tratados pelo DashboardShell, que grava no Zustand e redesenha a tela.
 */
export default function RolePanel({ ready, role, screens, home: Home }: { ready: boolean; role: Role; screens: Record<string, ComponentType<ScreenProps>>; home: ComponentType<ScreenProps> }) {
  const engine = useEngine(ready);
  const { pathname } = useLocation();
  if (!engine) return <p role="status">Carregando…</p>;
  const path = pathname.replace(/\/+$/, '');
  const Screen = screens[path.slice(panelPath(role).length + 1)] ?? Home;
  return <DashboardShell engine={engine} role={role} path={path}><Screen key={path} engine={engine} /></DashboardShell>;
}
