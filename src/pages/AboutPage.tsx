const directoryLinks = [
  { label: 'Lojas', href: '#/lojas' },
  { label: 'Profissionais', href: '#/profissionais' },
  { label: 'Benefícios', href: '#/beneficios' },
];

export default function AboutPage() {
  return (
    <>
      <header className="public-header">
        <div className="container-wide pg-header-inner">
          <a className="brand-lockup" href="#/" aria-label="Grupo G+ início">
            <span className="logo-mark">G+</span>
            <span>GRUPO G+</span>
          </a>
          <nav className="public-nav" aria-label="Navegação principal">
            {directoryLinks.map((link) => (
              <a href={link.href} key={link.href}>{link.label}</a>
            ))}
          </nav>
          <div className="pg-header-actions">
            <a className="pg-access" href="#/entrar">Acessar</a>
          </div>
        </div>
      </header>
      <main className="public-page">
        <div className="container-narrow">
          <div className="breadcrumb"><a href="#/">Início</a> / Sobre o G+</div>
          <span className="section-kicker">GRUPO G+</span>
          <h1 className="display-title">Sobre o G+</h1>
          <p className="static-copy">
            O G+ é um ecossistema de relacionamentos, negócios e benefícios conectado ao universo de
            arquitetura, design, decoração, lojistas, profissionais e consumidores no Pará. A plataforma
            aproxima quem precisa, quem projeta, quem fornece e quem oferece vantagens.
          </p>
          <section className="detail-side-note mt-8" aria-label="Jornada do ecossistema">
            <h2>Conexões que acompanham o projeto</h2>
            <p>
              Descoberta, contato, solicitações e propostas ficam organizados em uma jornada demonstrativa.
              A contratação e as condições comerciais são tratadas diretamente entre as partes.
            </p>
            <a className="text-link" href="#/lojas">Explorar lojas e profissionais</a>
          </section>
        </div>
      </main>
      <footer className="public-footer">
        <div className="container-wide">
          <a href="#/">Grupo G+</a>
          <span>Conteúdo demonstrativo do protótipo.</span>
        </div>
      </footer>
    </>
  );
}
