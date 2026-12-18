import { useEffect, useRef, useState, type ReactNode } from 'react';
import './header-panels.css';

/* Menu suspenso da conta no header: saudação, atalho para o painel, "Sua conta",
   selos e pontos, atalhos do cliente e Sair. Usa uma conta de demonstração. */

const demoUser = { firstName: 'Ana', role: 'Cliente', tier: 'Cliente Ouro', points: '1.240 pts' };

const svg = (children: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;

export const UserIcon = () => svg(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66" /></>);
const PersonIcon = () => svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
const ShieldIcon = () => svg(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>);
const ExternalIcon = () => svg(<><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>);
const ChevronIcon = () => svg(<path d="m9 18 6-6-6-6" />);
const ClipboardIcon = () => svg(<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M9 12h6" /><path d="M9 16h4" /></>);
const RefreshIcon = () => svg(<><path d="M3 12a9 9 0 0 1 15-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" /><path d="M3 21v-5h5" /></>);
const AtIcon = () => svg(<><circle cx="12" cy="12" r="4" /><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" /></>);
const ChatIcon = () => svg(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />);
const LogoutIcon = () => svg(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>);
const CrownIcon = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7Z" /></svg>;
const StarIcon = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" /></svg>;

const shortcuts = [
  { label: 'Meus orçamentos', href: '#/cliente/orcamentos', icon: <ClipboardIcon /> },
  { label: 'Solicitações e trocas', href: '#/cliente/solicitacoes', icon: <RefreshIcon /> },
  { label: 'Dados pessoais', href: '#/cliente/perfil', icon: <PersonIcon /> },
  { label: 'Privacidade e contato', href: '#/cliente/privacidade', icon: <AtIcon /> },
];

export default function HeaderUserMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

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
    <button
      type="button"
      className={`gph-icon gph-account${open ? ' is-open' : ''}`}
      aria-label="Minha conta"
      title="Minha conta"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls="gph-user-menu"
      onClick={() => setOpen(!open)}
    ><UserIcon /></button>

    {open && <div id="gph-user-menu" className="ghp-menu" role="menu" aria-label="Menu da conta">
      <p className="ghp-hello">Olá, <strong>{demoUser.firstName}</strong> <span>· conta de demonstração</span></p>

      <a className="ghp-panel-link" role="menuitem" href="#/cliente" onClick={close}>
        <span className="ghp-panel-icon"><ShieldIcon /></span>
        <span><strong>Painel do {demoUser.role.toLowerCase()}</strong><small>Orçamentos, projetos e benefícios</small></span>
        <ExternalIcon />
      </a>

      <div className="ghp-group">
        <a className="ghp-row" role="menuitem" href="#/cliente/perfil" onClick={close}>
          <span className="ghp-row-icon"><PersonIcon /></span>Sua conta<ChevronIcon />
        </a>
      </div>

      <div className="ghp-chips" aria-label="Seus selos">
        <span className="ghp-chip ghp-chip-gold"><CrownIcon />{demoUser.tier}</span>
        <span className="ghp-chip"><StarIcon />{demoUser.points}</span>
      </div>

      <div className="ghp-group">
        {shortcuts.map((item) => <a key={item.href} className="ghp-row" role="menuitem" href={item.href} onClick={close}>
          <span className="ghp-row-icon">{item.icon}</span>{item.label}<ChevronIcon />
        </a>)}
      </div>

      <div className="ghp-group">
        <a className="ghp-row" role="menuitem" href="#/cliente/mensagens" onClick={close}>
          <span className="ghp-row-icon"><ChatIcon /></span>Fale com lojista<ChevronIcon />
        </a>
      </div>

      <a className="ghp-logout" role="menuitem" href="#/entrar" onClick={close}><LogoutIcon />Sair</a>
    </div>}
  </div>;
}
