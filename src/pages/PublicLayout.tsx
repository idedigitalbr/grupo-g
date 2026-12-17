import { useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLegacyData } from './useLegacyData';
import './public-chrome.css';

const logoUrl = `${import.meta.env.BASE_URL}assets/img/gplus-logo.webp`;

const desktopNav = [
  { label: 'Grupo G+', path: '/sobre', caret: true },
  { label: 'Início', path: '/', caret: false },
  { label: 'Soluções', path: '/catalogo', caret: false },
  { label: 'Lojas', path: '/lojas', caret: true },
  { label: 'Arquitetos', path: '/profissionais', caret: false },
  { label: 'Como Funciona', path: '/ajuda', caret: false },
];

const mobileNav = [
  ['Início', '/'],
  ['Soluções', '/catalogo'],
  ['Lojas', '/lojas'],
  ['Arquitetos', '/profissionais'],
  ['Benefícios', '/beneficios'],
  ['Eventos', '/eventos'],
  ['G+ Connect', '/connect'],
  ['Ajuda', '/ajuda'],
] as const;

function Caret() {
  return <svg className="gph-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const data = useLegacyData(true);
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const selectionCount = data?.quoteSelection.length ?? 0;

  const isActive = (path: string) => path === '/'
    ? pathname === '/'
    : pathname === path || pathname.startsWith(`${path}/`);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo');
  };

  return <>
    <header className="public-header gph-header">
      <div className="gph-inner">
        <div className="gph-left">
          <a href="#/" className="gph-brand" aria-label="Grupo G+ — Início">
            <img src={logoUrl} alt="G+" />
          </a>
          <span className="gph-divider" aria-hidden="true" />
          <nav className="gph-nav" aria-label="Navegação principal">
            {desktopNav.map((item) => <a
              href={`#${item.path}`}
              key={item.path}
              className={isActive(item.path) ? 'is-active' : undefined}
              aria-current={pathname === item.path ? 'page' : undefined}
            >
              {item.label}{item.caret && <Caret />}
            </a>)}
          </nav>
        </div>

        <div className="gph-right">
          <form className="gph-search" role="search" onSubmit={submitSearch}>
            <SearchIcon />
            <input
              type="search"
              aria-label="Buscar lojas, produtos e arquitetos"
              placeholder="Buscar lojas, arquitetos..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </form>
          <div className="gph-actions">
            <a href="#/cliente/favoritos" className="gph-icon" aria-label="Favoritos" title="Favoritos">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" /></svg>
            </a>
            <a
              href="#/selecao"
              className="gph-icon gph-cart"
              aria-label={selectionCount ? `Minha seleção com ${selectionCount} ${selectionCount === 1 ? 'item' : 'itens'}` : 'Minha seleção'}
              title="Minha seleção"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg>
              {selectionCount > 0 && <span className="gph-badge" aria-hidden="true">{selectionCount}</span>}
            </a>
            <a href="#/entrar" className="gph-icon gph-account" aria-label="Minha conta" title="Minha conta">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66" /></svg>
            </a>
            <button className="gph-panels" type="button" data-action="role-menu">Painéis</button>
            <button
              className="gph-menu-btn"
              type="button"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="react-public-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >{menuOpen ? '✕' : '☰'}</button>
          </div>
        </div>
      </div>

      <nav id="react-public-menu" className={`gph-mobile${menuOpen ? ' open' : ''}`} aria-label="Menu móvel">
        {mobileNav.map(([label, path]) => <a
          href={`#${path}`}
          key={path}
          className={isActive(path) ? 'is-active' : undefined}
          onClick={() => setMenuOpen(false)}
        >{label}</a>)}
        <div className="gph-mobile-panels">
          <button className="pill-btn pill-primary" type="button" data-action="role-menu" onClick={() => setMenuOpen(false)}>Acessar painéis</button>
        </div>
      </nav>
    </header>
    {children}
    <footer className="public-footer gpf-footer">
      <div className="gpf-main">
        <div className="gpf-brand">
          <img src={logoUrl} alt="G+" />
          <span>Grupo <span className="gpf-gold">G+</span></span>
        </div>
        <div className="gpf-socials" aria-label="Redes sociais do Grupo G+ (links ilustrativos)">
          <button type="button" className="gpf-social" aria-label="Instagram Grupo G+" title="Rede social ilustrativa">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
          </button>
          <button type="button" className="gpf-social" aria-label="TikTok Grupo G+" title="Rede social ilustrativa">
            <svg className="gpf-social-sm" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.28 8.28 0 0 0 4.76 1.5V6.93a4.84 4.84 0 0 1-1-.24Z" /></svg>
          </button>
          <button type="button" className="gpf-social" aria-label="Facebook Grupo G+" title="Rede social ilustrativa">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.174 2.097 15.943 2 14.643 2C11.928 2 10 3.657 10 6.7V9.5H7V13.5H10V22H14V13.5Z" /></svg>
          </button>
          <button type="button" className="gpf-social" aria-label="YouTube Grupo G+" title="Rede social ilustrativa">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.58 7.19C21.35 6.33 20.67 5.65 19.81 5.42C18.25 5 12 5 12 5C12 5 5.75 5 4.19 5.42C3.33 5.65 2.65 6.33 2.42 7.19C2 8.75 2 12 2 12C2 12 2 15.25 2.42 16.81C2.65 17.67 3.33 18.35 4.19 18.58C5.75 19 12 19 12 19C12 19 18.25 19 19.81 18.58C20.67 18.35 21.35 17.67 21.58 16.81C22 15.25 22 12 22 12C22 12 22 8.75 21.58 7.19ZM10 15V9L15.2 12L10 15Z" /></svg>
          </button>
          <button type="button" className="gpf-social" aria-label="LinkedIn Grupo G+" title="Rede social ilustrativa">
            <svg className="gpf-social-sm" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" /></svg>
          </button>
        </div>
      </div>
      <div className="gpf-bottom">
        <div className="gpf-bottom-inner">
          <span>Copyright © 2026 Grupo G+ – Todos os direitos reservados</span>
          <span className="gpf-legal">
            <a href="#/termos">Termos de Uso</a>
            <span aria-hidden="true">•</span>
            <a href="#/privacidade">Privacidade (LGPD)</a>
          </span>
          <span>Plataforma oficial <strong>G+</strong></span>
        </div>
      </div>
    </footer>
  </>;
}
