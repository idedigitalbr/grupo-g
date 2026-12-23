import { useState, type FocusEvent, type MouseEvent } from 'react';
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { Engine, Role } from './engine';
import { Icon } from './ui';
import { appHref, panelPath } from '@/lib/routes';

const logoUrl = `${import.meta.env.BASE_URL}assets/img/gplus-logo-gold.webp`;

type NavItem = Engine['roleInfo'][Role]['nav'][number];
type Group = { title: string; items: NavItem[] };

/** Agrupa o menu: cada item com `group` abre uma seção nova; o primeiro bloco fica solto, sem título. */
export function groupNav(nav: readonly NavItem[]): Group[] {
  const groups: Group[] = [];
  nav.forEach((item, index) => {
    if (index === 0 || item[3]) groups.push({ title: index === 0 ? '' : String(item[3]), items: [] });
    groups[groups.length - 1].items.push(item);
  });
  return groups;
}

/** Menu lateral escuro com seções que abrem e fecham e botão para recolher em trilho de ícones. */
export default function ShellSidebar({ engine, role, path, open, collapsed, onToggleCollapsed }: { engine: Engine; role: Role; path: string; open: boolean; collapsed: boolean; onToggleCollapsed: () => void }) {
  const info = engine.roleInfo[role];
  const groups = groupNav(info.nav);
  const isActive = (url: string) => path === url || (url !== panelPath(role) && path.startsWith(`${url}/`));
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  /* Com o menu recolhido, o nome do item aparece ao lado (pílula escura) ao passar o mouse ou focar com o teclado. */
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const showTip = (label: string) => (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    if (!collapsed || window.innerWidth <= 900) return;
    const box = event.currentTarget.getBoundingClientRect();
    setTip({ label, top: box.top + box.height / 2, left: box.right + 10 });
  };
  const hideTip = () => setTip(null);
  return (
    <aside onScroll={hideTip} className={`sidebar gs-sidebar${open ? ' open' : ''}${collapsed ? ' is-collapsed' : ''}`} id="sidebar" aria-label="Menu do painel">
      <div className="gs-brand">
        <a href={appHref('/')} className="brand-lockup" aria-label="Grupo G+ — Início"><img className="pg-brand-mark" src={logoUrl} alt="G+" /><span className="pg-brand-word is-dark gs-word"><small>GRUPO</small><strong>G+</strong></span></a>
        <button type="button" className="gs-collapse" onClick={() => { hideTip(); onToggleCollapsed(); }} aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'} aria-pressed={collapsed} onMouseEnter={showTip(collapsed ? 'Expandir menu' : 'Recolher menu')} onMouseLeave={hideTip} onFocus={showTip(collapsed ? 'Expandir menu' : 'Recolher menu')} onBlur={hideTip}>
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
      <nav className="gs-nav" aria-label={info.label} onScroll={hideTip}>
        {groups.map((group, index) => {
          const hasActive = group.items.some(([, url]) => isActive(url));
          const folded = group.title !== '' && closed[group.title] && !hasActive;
          return (
            <div className="gs-group" key={group.title || 'inicio'}>
              {group.title && (
                <button type="button" className="gs-group-head" aria-expanded={!folded} onClick={() => setClosed((value) => ({ ...value, [group.title]: !value[group.title] }))}>
                  <span>{group.title}</span><ChevronDown size={16} aria-hidden="true" />
                </button>
              )}
              {!folded && group.items.map(([label, url, icon, , count]) => {
                const active = isActive(url);
                return (
                  <a key={url} href={appHref(url)} aria-label={label} onMouseEnter={showTip(label)} onMouseLeave={hideTip} onFocus={showTip(label)} onBlur={hideTip} className={`gs-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                    <Icon engine={engine} name={icon} className="w-5 h-5" /><span className="gs-link-label">{label}</span>{count ? <span className="count">{count}</span> : null}
                  </a>
                );
              })}
              {index < groups.length - 1 && <hr className="gs-sep" />}
            </div>
          );
        })}
      </nav>
      <div className="gs-bottom">
        <a className="gs-link" href={appHref('/')} aria-label="Voltar ao portal público" onMouseEnter={showTip('Voltar ao portal público')} onMouseLeave={hideTip} onFocus={showTip('Voltar ao portal público')} onBlur={hideTip}><Icon engine={engine} name="external-link" className="w-5 h-5" /><span className="gs-link-label">Voltar ao portal público</span></a>
      </div>
      {tip && collapsed && <div className="gs-tip" role="tooltip" style={{ top: tip.top, left: tip.left }}>{tip.label}</div>}
    </aside>
  );
}
