import { Fragment, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { runAction, runForm } from './actions';
import { modalConfig } from './modals';
import Overlays, { type Overlay } from './Overlays';
import '../components/coupon-validity.css';
import type { Engine, Role } from './engine';
import { Icon } from './ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { appHref, panelPath } from '@/lib/routes';

const logoUrl = `${import.meta.env.BASE_URL}assets/img/gplus-logo-gold.webp`;

/**
 * Moldura dos painéis (menu lateral, barra superior e aviso de demonstração).
 * Os botões com `data-action` são tratados aqui (troca de perfil, avisos e menu no celular).
 */
export default function DashboardShell({ engine, role, path, children }: { engine: Engine; role: Role; path: string; children: ReactNode }) {
  const info = engine.roleInfo[role];
  const unread = engine.state.notifications.filter((item) => !item.read).length;
  const photo = role === 'profissional' ? engine.professionals[0]?.img : undefined;
  const navigate = useNavigate();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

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
    event.currentTarget.querySelectorAll<HTMLElement>('.data-table tbody tr,.activity-row,.kanban-card,.opportunity-row,.project-card,.photo-card').forEach((row) => {
      row.style.display = row.textContent?.toLowerCase().includes(query) ? '' : 'none';
    });
  };
  return (
    <div className="react-panel-host" onClick={onClick} onSubmit={onSubmit} onInput={onSearch}>
    <div className="dashboard-shell">
      <aside className={`sidebar${menuOpen ? ' open' : ''}`} id="sidebar">
        <div className="sidebar-brand">
          <a href={appHref('/')} className="brand-lockup" aria-label="Grupo G+ — Início"><img className="pg-brand-mark" src={logoUrl} alt="G+" /><span className="pg-brand-word is-dark"><small>GRUPO</small><strong>G+</strong></span></a>
          <span className="sidebar-tag">PLATAFORMA</span>
        </div>
        <div className="sidebar-context"><span>ÁREA DE ACESSO</span><strong>{info.label}</strong>{role === 'lojista' && <small>{engine.currentStoreName()}</small>}</div>
        <nav className="sidebar-nav">
          {info.nav.map(([label, url, icon, group, count]) => {
            const active = path === url || (url !== panelPath(role) && path.startsWith(`${url}/`));
            return (
              <Fragment key={url}>
                {group && <div className="sidebar-label">{group}</div>}
                <a href={appHref(url)} className={`sidebar-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                  <Icon engine={engine} name={icon} /><span>{label}</span>{count ? <span className="count">{count}</span> : null}
                </a>
              </Fragment>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Button variant="bare" type="button" className="sidebar-switch" data-action="role-menu"><Icon engine={engine} name="repeat" /><span>Trocar perfil</span></Button>
          <a className="sidebar-public" href={appHref('/')}><Icon engine={engine} name="external-link" /> Voltar ao portal público</a>
          <div className="sidebar-user">
            <span className="avatar avatar-yellow">{info.initials}</span>
            <div><strong>{info.name}</strong><small>{info.label}</small></div>
            <Button variant="bare" type="button" data-action="role-menu" aria-label="Trocar perfil"><Icon engine={engine} name="chevrons-up-down" /></Button>
          </div>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="topbar">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="bare" type="button" className="mobile-menu-btn" data-action="mobile-menu" aria-label="Abrir menu"><Icon engine={engine} name="menu" /></Button>
            <div><div className="topbar-overline">G+ ECOSSISTEMA</div><div className="topbar-title">{info.sub}</div></div>
          </div>
          <div className="topbar-actions">
            <label className="topbar-search"><Icon engine={engine} name="search" /><Input bare id="dashboard-search" placeholder="Buscar nesta área..." aria-label="Buscar nesta área" /></label>
            <Button variant="bare" type="button" className="notification-button" data-action="notifications" aria-label={`Avisos: ${unread} não lidos`}><Icon engine={engine} name="bell" /><span>{unread}</span></Button>
            <Button variant="bare" type="button" className="topbar-user" data-action="role-menu">
              {photo ? <img className="avatar object-cover" src={photo} alt={info.name} /> : <span className="avatar">{info.initials}</span>}
              <span><strong>{info.name}</strong><small>{info.label}</small></span>
              <Icon engine={engine} name="chevron-down" />
            </Button>
          </div>
        </header>
        <main className="page-content" id="page-content">
          {children}
          <div className="demo-disclaimer"><Icon engine={engine} name="info" className="w-3 h-3" /> Ambiente demonstrativo · Dados fictícios · Ações salvas somente neste navegador. Não há autenticação, API, e-mail, WhatsApp ou operação financeira real.</div>
        </main>
      </div>
    </div>
    <Overlays engine={engine} overlay={overlay} go={navigate} onClose={() => setOverlay(null)} />
    </div>
  );
}
