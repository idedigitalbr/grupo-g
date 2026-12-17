import { useState, type ReactNode } from 'react';

const navigation = [
  ['Início', '/'], ['Soluções', '/catalogo'], ['Lojas', '/lojas'],
  ['Arquitetos', '/profissionais'], ['Benefícios', '/beneficios'], ['G+ Connect', '/connect'],
];

const footerGroups = [
  ['Explorar', ['Produtos e serviços', '/catalogo'], ['Lojas da base G+', '/lojas'], ['Profissionais', '/profissionais'], ['Benefícios', '/beneficios'], ['Eventos', '/eventos'], ['G+ Connect', '/connect']],
  ['Ecossistema', ['Sobre o G+', '/sobre'], ['Faça parte', '/cadastro'], ['Divulgação e parceria', '/divulgue-sua-marca'], ['Validar cupom', '/validar-cupom'], ['G+ Business', '/business'], ['Dicas', '/dicas']],
  ['Informações', ['Termos de uso', '/termos'], ['Privacidade', '/privacidade'], ['Acessar minha conta', '/entrar'], ['Central de ajuda', '/ajuda'], ['Contatos', '/contatos']],
] as const;

function Brand() {
  return <a href="#/" className="brand-lockup" aria-label="Grupo G+ início">
    <img className="pg-brand-mark" src={`${import.meta.env.BASE_URL}assets/img/gplus-logo.webp`} alt="" />
    <span className="pg-brand-word is-dark"><small>GRUPO</small><strong>G+</strong></span>
  </a>;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return <>
    <header className="public-header">
      <div className="container-wide pg-header-inner">
        <Brand />
        <nav className="public-nav" aria-label="Navegação principal">
          {navigation.map(([label, path]) => <a href={`#${path}`} key={path}>{label}</a>)}
        </nav>
        <div className="pg-header-actions">
          <a className="pg-header-icon" href="#/cliente/favoritos" aria-label="Favoritos">♡</a>
          <a className="pg-header-icon" href="#/selecao" aria-label="Seleção de orçamento">▤</a>
          <button className="pg-access" type="button" data-action="role-menu">Painéis</button>
          <a className="pill-btn pill-primary pg-login" href="#/entrar">Entrar ↗</a>
          <button className="mobile-menu-btn" type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="react-public-menu" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </div>
      </div>
      <nav id="react-public-menu" className={`public-mobile-nav${menuOpen ? ' open' : ''}`} aria-label="Menu móvel">
        {navigation.map(([label, path]) => <a href={`#${path}`} key={path} onClick={() => setMenuOpen(false)}>{label}</a>)}
        <a href="#/selecao" onClick={() => setMenuOpen(false)}>Minha seleção</a>
        <a href="#/ajuda" onClick={() => setMenuOpen(false)}>Ajuda</a>
        <button className="pill-btn pill-primary" type="button" data-action="role-menu">Acessar painéis</button>
      </nav>
    </header>
    {children}
    <footer className="public-footer"><div className="container-wide">
      <div className="footer-grid">
        <div><Brand /><p className="footer-about">O lugar onde arquitetura, design, decoração, negócios e pessoas se encontram. Uma rede que transforma conexões em oportunidades.</p></div>
        {footerGroups.map(([title, ...links]) => <div key={title}><h4>{title}</h4>{links.map(([label, path]) => <a href={`#${path}`} key={path}>{label}</a>)}</div>)}
      </div>
      <div className="footer-bottom"><span>© 2026 Grupo G+ · Belém, Pará</span><span>Protótipo demonstrativo · Conteúdos e imagens sujeitos à validação</span></div>
    </div></footer>
  </>;
}
