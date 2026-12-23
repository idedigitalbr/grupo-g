import { useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { runAction, runForm } from './actions';
import { modalConfig } from './modals';
import { useLiveIdentity } from '@/api/identity';
import Overlays, { type Overlay } from './Overlays';
import '../components/coupon-validity.css';
import type { Engine, Role } from './engine';
import ShellHeader from './ShellHeader';
import ShellSidebar from './ShellSidebar';
import { Icon } from './ui';
import './shell.css';

const COLLAPSE_KEY = 'gplus-sidebar-collapsed';

/**
 * Moldura dos painéis (menu lateral, barra superior e aviso de demonstração).
 * Os botões com `data-action` são tratados aqui (troca de perfil, avisos e menu no celular).
 */
export default function DashboardShell({ engine, role, path, children }: { engine: Engine; role: Role; path: string; children: ReactNode }) {
  const live = useLiveIdentity(); /* logado numa API de verdade: some o aviso de demonstração */
  const unread = engine.state.notifications.filter((item) => !item.read).length;
  const navigate = useNavigate();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; } });
  const toggleCollapsed = () => setCollapsed((value) => {
    try { localStorage.setItem(COLLAPSE_KEY, value ? '0' : '1'); } catch { /* sem armazenamento local */ }
    return !value;
  });

  /* Botões, formulários e caixas dos painéis: tratados aqui, num só lugar, por `data-action`. */
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target || !event.currentTarget.contains(target)) { setMenuOpen(false); return; }
    const name = target.dataset.action ?? '';
    const id = target.dataset.id ?? '';
    if (name === 'mobile-menu') setMenuOpen((open) => !open);
    else if (name === 'role-menu' || name === 'notifications' || modalConfig(engine, name, id)) setOverlay({ name, id });
    else if (!runAction(engine, name, id, navigate)) return;
    event.stopPropagation();
  };
  const onSubmit = (event: FormEvent<HTMLDivElement>) => {
    const form = event.target as HTMLFormElement;
    if (!form.dataset.form || !runForm(engine, form)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const onSearch = (event: FormEvent<HTMLDivElement>) => {
    const input = event.target as HTMLInputElement;
    if (input.id !== 'dashboard-search') return;
    const query = input.value.toLowerCase();
    event.currentTarget.querySelectorAll<HTMLElement>('.data-table tbody tr,.activity-row,.kanban-card,.kb-card,.opportunity-row,.project-card,.photo-card').forEach((row) => {
      row.style.display = row.textContent?.toLowerCase().includes(query) ? '' : 'none';
    });
  };
  return (
    <div className="react-panel-host" onClick={onClick} onSubmit={onSubmit} onInput={onSearch}>
    <div className={`dashboard-shell gs-shell${collapsed ? ' is-collapsed' : ''}`}>
      <ShellSidebar engine={engine} role={role} path={path} open={menuOpen} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      <div className="dashboard-main">
        <ShellHeader engine={engine} role={role} path={path} unread={unread} onNotifications={() => setOverlay({ name: 'notifications', id: '' })} onSwitchRole={() => setOverlay({ name: 'role-menu', id: '' })} />
        <main className="page-content" id="page-content">
          {children}
          {!live && <div className="demo-disclaimer"><Icon engine={engine} name="info" className="w-3 h-3" /> Ambiente demonstrativo · Dados fictícios · Ações salvas somente neste navegador. Não há autenticação, API, e-mail, WhatsApp ou operação financeira real.</div>}
        </main>
      </div>
    </div>
    <Overlays engine={engine} overlay={overlay} go={navigate} onClose={() => setOverlay(null)} />
    </div>
  );
}
