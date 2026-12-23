import { useEffect, useRef, useState, type ReactNode } from 'react';
import { setDemoRole, useDemoRole, type DemoRole } from './demoSession';
import { signOut, useLiveIdentity } from '@/api/identity';
import { switchModeFor, useSession } from '@/api';
import { useImpersonateDialog } from '@/panels/impersonateStore';
import './header-panels.css';
import { Button } from '@/components/ui/button';
import { appHref, panelPath } from '@/lib/routes';

/* Menu suspenso da conta no header. O conteúdo muda conforme o perfil que fez login
   (cliente, arquiteto, lojista, parceiro, colaborador ou admin), com o perfil bem
   destacado no topo. Sem login, oferece Entrar e Criar conta. Dados de demonstração. */

const svg = (children: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;

export const UserIcon = () => svg(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66" /></>);
const icons = {
  person: () => svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  external: () => svg(<><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>),
  chevron: () => svg(<path d="m9 18 6-6-6-6" />),
  clipboard: () => svg(<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M9 12h6" /><path d="M9 16h4" /></>),
  folder: () => svg(<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z" />),
  chat: () => svg(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />),
  logout: () => svg(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>),
  login: () => svg(<><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></>),
  inbox: () => svg(<><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" /></>),
  kanban: () => svg(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 7v7" /><path d="M12 7v4" /><path d="M16 7v9" /></>),
  images: () => svg(<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></>),
  trophy: () => svg(<><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></>),
  store: () => svg(<><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><path d="M2 7h20v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-4 0 2.7 2.7 0 0 1-2 1 2 2 0 0 1-2-2V7Z" /></>),
  package: () => svg(<><path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></>),
  megaphone: () => svg(<><path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></>),
  gift: () => svg(<><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" /></>),
  qr: () => svg(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3z" /><path d="M21 14v7h-7" /></>),
  chart: () => svg(<><path d="M3 3v18h18" /><path d="M7 16v-5" /><path d="M12 16V8" /><path d="M17 16v-3" /></>),
  users: () => svg(<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  shield: () => svg(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>),
  heart: () => svg(<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />),
  ruler: () => svg(<><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" /><path d="m14.5 12.5 2-2" /><path d="m11.5 9.5 2-2" /><path d="m8.5 6.5 2-2" /></>),
  badge: () => svg(<><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /><path d="m9 12 2 2 4-4" /></>),
  crown: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7Z" /></svg>,
  star: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" /></svg>,
};

type IconName = keyof typeof icons;
type Profile = {
  label: string; name: string; initials: string; icon: IconName; panel: string; panelCopy: string;
  chips: { label: string; icon: IconName; gold?: boolean }[];
  links: { label: string; href: string; icon: IconName }[];
};

const profiles: Record<DemoRole, Profile> = {
  cliente: {
    label: 'Cliente', name: 'Mariana Costa', initials: 'MC', icon: 'person',
    panel: 'Painel do cliente', panelCopy: 'Projetos, orçamentos e benefícios',
    chips: [{ label: 'Cliente Ouro', icon: 'crown', gold: true }, { label: '1.240 pts', icon: 'star' }],
    links: [
      { label: 'Meus projetos', href: appHref('/painel/cliente/projetos'), icon: 'folder' },
      { label: 'Orçamentos de lojas', href: appHref('/painel/cliente/orcamentos'), icon: 'clipboard' },
      { label: 'Favoritos', href: appHref('/painel/cliente/favoritos'), icon: 'heart' },
      { label: 'Mensagens', href: appHref('/painel/cliente/mensagens'), icon: 'chat' },
      { label: 'Meu perfil', href: appHref('/painel/cliente/perfil'), icon: 'person' },
    ],
  },
  profissional: {
    label: 'Arquiteto', name: 'Marina Cavalcante', initials: 'MC', icon: 'ruler',
    panel: 'Painel do arquiteto', panelCopy: 'Oportunidades, CRM e portfólio',
    chips: [{ label: 'Arquiteto Diamante', icon: 'crown', gold: true }, { label: '9.210 pts', icon: 'star' }],
    links: [
      { label: 'Oportunidades', href: appHref('/painel/profissional/crm?aba=oportunidades'), icon: 'inbox' },
      { label: 'CRM', href: appHref('/painel/profissional/crm'), icon: 'kanban' },
      { label: 'Meu portfólio', href: appHref('/painel/profissional/portfolio'), icon: 'images' },
      { label: 'Ranking e Jogo G+', href: appHref('/painel/profissional/ranking'), icon: 'trophy' },
      { label: 'Benefícios', href: appHref('/painel/profissional/beneficios'), icon: 'gift' },
    ],
  },
  lojista: {
    label: 'Lojista', name: 'Paulo Lopes', initials: 'PL', icon: 'store',
    panel: 'Painel da loja', panelCopy: 'Vitrine, leads e campanhas',
    chips: [{ label: 'Loja verificada', icon: 'crown', gold: true }, { label: '38 leads', icon: 'star' }],
    links: [
      { label: 'Minha vitrine', href: appHref('/painel/lojista/vitrine'), icon: 'store' },
      { label: 'Catálogo', href: appHref('/painel/lojista/catalogo'), icon: 'package' },
      { label: 'CRM', href: appHref('/painel/lojista/leads'), icon: 'kanban' },
      { label: 'Campanhas', href: appHref('/painel/lojista/campanhas'), icon: 'megaphone' },
      { label: 'Equipe e acessos', href: appHref('/painel/lojista/equipe'), icon: 'users' },
    ],
  },
  parceiro: {
    label: 'Parceiro', name: 'Parceiro Exemplo', initials: 'PE', icon: 'gift',
    panel: 'Painel do parceiro', panelCopy: 'Vantagens, cupons e relatórios',
    chips: [{ label: 'Parceiro ativo', icon: 'crown', gold: true }, { label: '12 cupons', icon: 'star' }],
    links: [
      { label: 'Minhas vantagens', href: appHref('/painel/parceiro/beneficios'), icon: 'gift' },
      { label: 'Validar cupons', href: appHref('/painel/parceiro/resgates'), icon: 'qr' },
      { label: 'Relatórios', href: appHref('/painel/parceiro/relatorios'), icon: 'chart' },
      { label: 'Perfil do parceiro', href: appHref('/painel/parceiro/perfil'), icon: 'store' },
    ],
  },
  colaborador: {
    label: 'Colaborador', name: 'Colaborador Exemplo', initials: 'CO', icon: 'badge',
    panel: 'Painel do colaborador', panelCopy: 'Benefícios e voucher',
    chips: [{ label: 'Voucher ativo', icon: 'crown', gold: true }, { label: '3 vantagens', icon: 'star' }],
    links: [
      { label: 'Benefícios', href: appHref('/painel/colaborador/beneficios'), icon: 'gift' },
      { label: 'Meu voucher', href: appHref('/painel/colaborador/voucher'), icon: 'qr' },
      { label: 'Meu perfil', href: appHref('/painel/colaborador/perfil'), icon: 'person' },
    ],
  },
  admin: {
    label: 'Administrador', name: 'Equipe G+', initials: 'G+', icon: 'shield',
    panel: 'Painel administrativo', panelCopy: 'Usuários, empresas e banners',
    chips: [{ label: 'Acesso total', icon: 'crown', gold: true }, { label: 'Admin editor', icon: 'star' }],
    links: [
      { label: 'Usuários e acessos', href: appHref('/painel/admin/usuarios'), icon: 'users' },
      { label: 'Empresas e lojas', href: appHref('/painel/admin/empresas'), icon: 'store' },
      { label: 'Banners e home', href: appHref('/painel/admin/banners'), icon: 'images' },
      { label: 'Campanhas', href: appHref('/painel/admin/campanhas'), icon: 'megaphone' },
    ],
  },
};

const Icon = ({ name }: { name: IconName }) => icons[name]();

function Row({ href, icon, label, onClick }: { href: string; icon: IconName; label: string; onClick: () => void }) {
  return <a className="ghp-row" role="menuitem" href={href} onClick={onClick}>
    <span className="ghp-row-icon"><Icon name={icon} /></span>{label}<Icon name="chevron" />
  </a>;
}

export default function HeaderUserMenu() {
  const [open, setOpen] = useState(false);
  const demoRole = useDemoRole();
  const live = useLiveIdentity(); /* conta de verdade (API ligada): nome e perfil são da pessoa logada */
  const role = live ? live.panelRole : demoRole;
  const status = useSession((state) => state.status);
  const sessionUser = useSession((state) => state.user);
  const stopImpersonation = useSession((state) => state.stopImpersonation);
  const openImpersonate = useImpersonateDialog((state) => state.show);
  /* "Trocar perfil" só aparece para a administração */
  const switchMode = switchModeFor(status, sessionUser, demoRole);
  const wrapRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  const base = role ? profiles[role] : null;
  const profile = base && live ? { ...base, name: live.name, initials: live.initials, chips: [] } : base;

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        wrapRef.current?.querySelector<HTMLButtonElement>('.gph-account')?.focus();
      }
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open]);

  return <div className="ghp-user" ref={wrapRef}>
    <Button variant="bare"
      type="button"
      className={`gph-icon gph-account${open ? ' is-open' : ''}${profile ? ' is-logged' : ''}`}
      aria-label={profile ? `Minha conta: ${profile.label}` : 'Minha conta'}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls="gph-user-menu"
      onClick={() => setOpen(!open)}
    >{profile ? <span className="ghp-avatar-sm" aria-hidden="true">{profile.initials}</span> : <UserIcon />}</Button>

    {open && <div id="gph-user-menu" className="ghp-menu lg-glass" role="menu" aria-label="Menu da conta">
      {profile ? <>
        <div className="ghp-identity">
          <span className="ghp-avatar" aria-hidden="true">{profile.initials}</span>
          <span className="ghp-identity-text">
            <small>Olá,</small>
            <strong>{profile.name}</strong>
          </span>
        </div>
        <div className="ghp-role">
          <Icon name={profile.icon} />
          <span aria-label={`Você entrou como ${profile.label}`}>Você entrou como <b>{profile.label}</b></span>
          {switchMode === 'demo' && <Button variant="bare" type="button" className="ghp-switch" role="menuitem" data-action="role-menu" onClick={close}><Icon name="users" />Trocar perfil</Button>}
          {switchMode === 'live' && <Button variant="bare" type="button" className="ghp-switch" role="menuitem" onClick={() => { close(); openImpersonate(); }}><Icon name="users" />Trocar perfil</Button>}
          {switchMode === 'back' && <Button variant="bare" type="button" className="ghp-switch" role="menuitem" onClick={() => { close(); void stopImpersonation().then(() => { window.location.assign(appHref('/painel/admin')); }).catch(() => undefined); }}><Icon name="users" />Voltar ao admin</Button>}
        </div>

        <a className="ghp-panel-link" role="menuitem" href={appHref(panelPath(role as DemoRole))} onClick={close}>
          <span className="ghp-panel-icon"><Icon name={profile.icon} /></span>
          <span><strong>{profile.panel}</strong><small>{profile.panelCopy}</small></span>
          <Icon name="external" />
        </a>

        {profile.chips.length > 0 && <div className="ghp-chips" aria-label="Seus selos">
          {profile.chips.map((chip) => <span key={chip.label} className={`ghp-chip${chip.gold ? ' ghp-chip-gold' : ''}`}><Icon name={chip.icon} />{chip.label}</span>)}
        </div>}

        <div className="ghp-group">
          {profile.links.map((item) => <Row key={item.href} {...item} onClick={close} />)}
        </div>

        <a className="ghp-logout" role="menuitem" href={appHref('/')} onClick={(event) => { close(); if (live) { event.preventDefault(); void signOut(); } else setDemoRole(null); }}><Icon name="logout" />Sair</a>
      </> : <>
        <div className="ghp-identity">
          <span className="ghp-avatar ghp-avatar-guest" aria-hidden="true"><UserIcon /></span>
          <span className="ghp-identity-text">
            <small>Olá, visitante</small>
            <strong>Você não entrou</strong>
          </span>
        </div>
        <p className="ghp-guest-copy">Entre para ver seus orçamentos, favoritos e benefícios do seu perfil.</p>
        <a className="ghp-btn ghp-btn-primary ghp-btn-block" role="menuitem" href={appHref('/entrar')} onClick={close}><Icon name="login" />Entrar</a>
        <a className="ghp-btn ghp-btn-ghost ghp-btn-block" role="menuitem" href={appHref('/cadastro')} onClick={close}>Criar conta</a>
      </>}
    </div>}
  </div>;
}
