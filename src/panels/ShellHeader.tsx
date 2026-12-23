import { DropdownMenu } from 'radix-ui';
import { ArrowLeftRight, BadgeCheck, Bell, Menu, ChevronDown, Gift, LayoutDashboard, LogOut, MessageCircle, Moon, Repeat, Search, Settings, ShieldCheck, Star, Store, Sun, User, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Engine, Role } from './engine';
import { assetUrl } from '../pages/useDemoData';
import { setDemoRole, useDemoRole } from '../pages/demoSession';
import { switchModeFor, useSession } from '@/api';
import { useImpersonateDialog } from './impersonateStore';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/lib/theme';
import { appHref, panelPath } from '@/lib/routes';
import { signOut, useLiveIdentity } from '@/api/identity';

/** Itens "Minha conta" do menu da pessoa, por perfil (rotas que existem nos painéis). */
const ACCOUNT: Record<Role, [label: string, suffix: string][]> = {
  cliente: [['Meu perfil', '/perfil'], ['Privacidade', '/privacidade'], ['Benefícios', '/beneficios']],
  profissional: [['Meu perfil', '/perfil'], ['Meu selo digital', '/selo'], ['Benefícios', '/beneficios']],
  lojista: [['Minhas lojas', '/lojas'], ['Equipe e acessos', '/equipe'], ['Participação G+', '/gamificacao']],
  parceiro: [['Perfil do parceiro', '/perfil'], ['Minhas vantagens', '/beneficios']],
  colaborador: [['Meu perfil', '/perfil'], ['Benefícios', '/beneficios']],
  admin: [['Configurações', '/configuracoes'], ['Auditoria', '/auditoria']],
};
const ACCOUNT_ICONS: Record<string, LucideIcon> = { '/perfil': User, '/selo': BadgeCheck, '/beneficios': Gift, '/privacidade': ShieldCheck, '/lojas': Store, '/equipe': Users, '/gamificacao': Star, '/configuracoes': Settings, '/auditoria': ShieldCheck };
const MESSAGES: Partial<Record<Role, string>> = { cliente: '/mensagens', profissional: '/mensagens' };

function Item({ href, onSelect, children, danger }: { href?: string; onSelect?: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <DropdownMenu.Item asChild onSelect={onSelect}>
      {href ? <a className={`gs-menu-item${danger ? ' is-danger' : ''}`} href={href}>{children}</a> : <button type="button" className={`gs-menu-item${danger ? ' is-danger' : ''}`}>{children}</button>}
    </DropdownMenu.Item>
  );
}

/** Barra superior: busca, atalhos (tema, mensagens, avisos) e a conta da pessoa com menu suspenso. */
export default function ShellHeader({ engine, role, path, unread, onNotifications, onSwitchRole }: { engine: Engine; role: Role; path: string; unread: number; onNotifications: () => void; onSwitchRole: () => void }) {
  const live = useLiveIdentity(); /* conta de verdade (API ligada): nome, e-mail e foto são da pessoa logada, não do exemplo */
  const info = live ? { ...engine.roleInfo[role], name: live.name, initials: live.initials } : engine.roleInfo[role];
  /* "Trocar de perfil" é só da administração; os demais perfis nem veem o item. */
  const status = useSession((state) => state.status);
  const sessionUser = useSession((state) => state.user);
  const stopImpersonation = useSession((state) => state.stopImpersonation);
  const demoRole = useDemoRole();
  const openImpersonate = useImpersonateDialog((state) => state.show);
  const navigate = useNavigate();
  const switchMode = switchModeFor(status, sessionUser, demoRole);
  const { theme, toggleTheme } = useTheme(path);
  const ownProfile = live ? engine.professionals.find((item) => item.id === live.professionalSlug) : engine.professionals[0];
  const photo = role === 'profissional' ? ownProfile?.img : undefined;
  const email = live ? live.email : engine.state.users.find((user) => user.name === info.name)?.email;
  const avatar = (className: string) => (photo ? <img className={`${className} gs-photo`} src={assetUrl(photo)} alt="" /> : <span className={className}>{info.initials}</span>);
  const messages = MESSAGES[role];
  return (
    <header className="topbar gs-topbar">
      <button type="button" className="mobile-menu-btn" data-action="mobile-menu" aria-label="Abrir menu"><Menu size={20} /></button>
      <label className="gs-search">
        <Search size={18} aria-hidden="true" />
        <input id="dashboard-search" placeholder="Buscar nesta área…" aria-label="Buscar nesta área" />
        <kbd aria-hidden="true">/</kbd>
      </label>
      <div className="gs-actions">
        <button type="button" className="gs-icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Usar modo claro' : 'Usar modo escuro'}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
        {messages && <a className="gs-icon-btn" href={appHref(panelPath(role) + messages)} aria-label="Mensagens"><MessageCircle size={20} /></a>}
        <button type="button" className="gs-icon-btn" onClick={onNotifications} aria-label={`Avisos: ${unread} não lidos`}>
          <Bell size={20} />{unread > 0 && <i className="gs-dot" aria-hidden="true" />}
        </button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" className="gs-user" aria-label={`Conta de ${info.name}`}>
              {avatar('gs-avatar')}
              <span className="gs-user-text"><strong>{info.name}</strong><small>{live ? info.label : `Vendo como ${info.label}`}</small></span>
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="gs-menu" align="end" sideOffset={10} collisionPadding={12}>
              <div className="gs-menu-id">
                {avatar('gs-avatar gs-avatar-lg')}
                <div><strong>{info.name}</strong>{email && <small>{email}</small>}<span className="gs-badge">{info.label}</span></div>
              </div>
              {switchMode && <DropdownMenu.Label className="gs-menu-label">Alternar área</DropdownMenu.Label>}
              {switchMode === 'live' && <Item onSelect={openImpersonate}><Repeat size={18} />Trocar de perfil</Item>}
              {switchMode === 'demo' && <Item onSelect={onSwitchRole}><Repeat size={18} />Trocar de perfil</Item>}
              {switchMode === 'back' && <Item onSelect={() => { void stopImpersonation().then(() => navigate('/painel/admin')).catch(() => undefined); }}><ArrowLeftRight size={18} />Voltar ao admin</Item>}
              <Item href={appHref(panelPath(role))}><LayoutDashboard size={18} />Visão geral do painel</Item>
              <DropdownMenu.Separator className="gs-menu-sep" />
              <DropdownMenu.Label className="gs-menu-label">Minha conta</DropdownMenu.Label>
              {ACCOUNT[role].map(([label, suffix]) => { const Glyph = ACCOUNT_ICONS[suffix] ?? Settings; return <Item key={suffix} href={appHref(panelPath(role) + suffix)}><Glyph size={18} />{label}</Item>; })}
              <DropdownMenu.Separator className="gs-menu-sep" />
              {live
                ? <Item danger onSelect={() => { void signOut(); }}><LogOut size={18} />Sair da conta</Item>
                : <Item href={appHref('/')} danger onSelect={() => setDemoRole(null)}><LogOut size={18} />Sair da conta</Item>}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
