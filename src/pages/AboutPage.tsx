import PublicLayout from './PublicLayout';
import { appHref } from '@/lib/routes';

export default function AboutPage() {
  return (
    <PublicLayout>
      <main className="public-page">
        <div className="container-narrow">
          <div className="breadcrumb"><a href={appHref('/')}>Início</a> / Sobre o G+</div>
          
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
            <a className="text-link" href={appHref('/lojas')}>Explorar lojas e profissionais</a>
          </section>
        </div>
      </main>
    </PublicLayout>
  );
}
