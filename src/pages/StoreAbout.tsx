import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { assetUrl, type StoreRecord } from './useDemoData';
import { Button } from '../components/ui/button';
import { reviewsLabel, storeRatingOf } from '../lib/storeRating';
import './store-about.css';

/* Aba "Sobre" da loja: história, números, missão e visão, ficha cadastral e avaliações do Google.
   Estilos em store-about.css (prefixo gsa-). Título de seção segue o padrão oficial .gps-sec-head. */

/* ---------- Ícones de linha ---------- */

function Ico({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const PinIcon = ({ size }: { size?: number }) => <Ico size={size}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const ToolsIcon = () => <Ico size={22}><path d="m14.7 6.3 3 3-8.4 8.4-3-3 8.4-8.4Z" /><path d="m5 19 2.5-.6-1.9-1.9L5 19Z" /><path d="M14 5.5a3.2 3.2 0 0 1 4.5 0l.3.3 1.4-1.4" /><path d="m17 11 2.5 2.5" /></Ico>;
const ShieldIcon = () => <Ico size={22}><path d="M12 3 5 6v6c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6l-7-3Z" /><path d="m9.5 12 2 2 3.5-4" /></Ico>;
const LayersIcon = () => <Ico size={26}><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12.5 9 5 9-5" /><path d="m3 17 9 5 9-5" /></Ico>;
const InstagramIcon = () => <Ico size={26}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></Ico>;
const CityIcon = () => <Ico size={26}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const ActivityIcon = () => <Ico size={26}><path d="M3 12h4l2.5-7 4 14 2.5-7H21" /></Ico>;
const UserIcon = () => <Ico size={26}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></Ico>;
const InfoIcon = () => <Ico size={14}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></Ico>;
const ChevronLeftIcon = () => <Ico size={18}><path d="m15 18-6-6 6-6" /></Ico>;
const ChevronRightIcon = () => <Ico size={18}><path d="m9 18 6-6-6-6" /></Ico>;

const StarFilledIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 17.14l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93z" />
  </svg>
);

/* ---------- Dados ---------- */

type StoreBadge = { initials: string; sub: string };

const GOOGLE_REVIEWS = [
  {
    initials: 'MS',
    name: 'Mariana Silva',
    meta: 'Avaliação verificada no Google',
    time: '3 semanas atrás',
    quote: 'Excelente atendimento, projeto arquitetônico incrível e entrega rigorosamente no prazo. Recomendo!',
  },
  {
    initials: 'RL',
    name: 'Rafael Lima',
    meta: 'Local Guide · 17 avaliações',
    time: '4 semanas atrás',
    quote: 'Móveis planejados sob medida com acabamento impecável e ótimo acompanhamento de toda a obra.',
  },
  {
    initials: 'PV',
    name: 'Priscilla Vasconcelos',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: 'Ótima variedade de revestimentos, orçamento transparente e equipe muito atenciosa do início ao fim.',
  },
  {
    initials: 'CD',
    name: 'Camila Duarte',
    meta: 'Local Guide · 5 avaliações',
    time: '1 mês atrás',
    quote: 'Atendimento rápido, prazo de entrega cumprido e uma equipe que explica cada etapa com clareza.',
  },
  {
    initials: 'EP',
    name: 'Eduardo Paiva',
    meta: 'Avaliação verificada no Google',
    time: '2 meses atrás',
    quote: 'Produtos de ótima qualidade e equipe que entende do assunto. Fechei o projeto inteiro aqui.',
  },
  {
    initials: 'FR',
    name: 'Fernanda Rocha',
    meta: 'Avaliação verificada no Google',
    time: '3 meses atrás',
    quote: 'Fiz a reforma toda com a loja e o resultado ficou ótimo, do orçamento à entrega final.',
  },
] as const;

const METRICS = [
  { value: '+10 anos', label: 'Atuação no Pará' },
  { value: '+640', label: 'Obras atendidas' },
  { value: '3 unidades', label: 'Região metropolitana' },
  { value: '98,4%', label: 'Entrega assistida' },
] as const;

const GAP = 12;

/* ---------- Avaliações do Google: carrossel com 6, três por vez ---------- */

function StoreReviews({ storeId }: { storeId: string }) {
  const rating = storeRatingOf(storeId);
  const track = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(2);
  const [page, setPage] = useState(0);

  const measure = useCallback(() => {
    const element = track.current;
    const first = element?.firstElementChild as HTMLElement | null;
    if (!element || !first) return;
    const perView = Math.max(1, Math.round((element.clientWidth + GAP) / (first.offsetWidth + GAP)));
    const total = Math.max(1, Math.ceil(GOOGLE_REVIEWS.length / perView));
    setPages(total);
    const step = element.clientWidth + GAP;
    setPage(Math.min(total - 1, Math.max(0, Math.round(element.scrollLeft / step))));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const goTo = (index: number) => {
    const element = track.current;
    if (!element) return;
    const target = Math.min(pages - 1, Math.max(0, index));
    element.scrollTo?.({ left: target * (element.clientWidth + GAP), behavior: 'smooth' });
    setPage(target);
  };

  return (
    <section className="gsa-reviews" aria-labelledby="gps-avaliacoes-heading">
      <header className="gps-sec-head">
        <p className="gpv-kicker">Avaliações no Google</p>
        <h2 id="gps-avaliacoes-heading">O que nossos clientes dizem no Google.</h2>
      </header>

      <div className="gsa-reviews-summary">
        <div className="gsa-stars" aria-hidden="true">
          <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
        </div>
        <span className="gsa-reviews-score">Classificação {rating.scoreLabel} de 5,0 estrelas</span>
        <span className="gsa-reviews-sep" aria-hidden="true" />
        <span className="gsa-reviews-count">{reviewsLabel(rating.reviews)} no Google</span>
      </div>

      <div
        className="gsa-reviews-track"
        ref={track}
        tabIndex={0}
        role="group"
        aria-label="Avaliações de clientes"
        onScroll={measure}
      >
        {GOOGLE_REVIEWS.map((review) => (
          <article className="gsa-review" key={review.name}>
            <div className="gsa-review-author">
              <div className="gsa-review-avatar" aria-hidden="true">{review.initials}</div>
              <div className="min-w-0">
                <h3>{review.name}</h3>
                <p>{review.meta}</p>
              </div>
            </div>
            <div className="gsa-review-line">
              <div className="gsa-stars gsa-stars-sm" aria-label="5 de 5 estrelas">
                <StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon /><StarFilledIcon />
              </div>
              <span className="gsa-review-time">{review.time}</span>
            </div>
            <div className="gsa-review-body">
              <span className="gsa-review-mark" aria-hidden="true">“</span>
              <p className="gsa-review-quote">{review.quote}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="gsa-reviews-nav">
        <Button
          variant="bare"
          type="button"
          className="gsa-arrow lg-glass lg-glass--flat lg-glass--light"
          aria-label="Avaliações anteriores"
          disabled={page === 0}
          onClick={() => goTo(page - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <div className="gsa-dots" role="group" aria-label="Páginas de avaliações">
          {Array.from({ length: pages }, (_, index) => (
            <button
              type="button"
              key={index}
              className={`gsa-dot${index === page ? ' is-active' : ''}`}
              aria-label={`Ir para o grupo ${index + 1} de ${pages}`}
              aria-current={index === page ? 'true' : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <Button
          variant="bare"
          type="button"
          className="gsa-arrow lg-glass lg-glass--flat lg-glass--light"
          aria-label="Próximas avaliações"
          disabled={page >= pages - 1}
          onClick={() => goTo(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>

      <div className="gsa-reviews-cta">
        <Button variant="bare" type="button" className="gps-btn-whatsapp" data-action="request-store-contact" data-id={storeId}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 6.46 17.5 2 12.04 2ZM17.45 15.79C17.22 16.44 16.12 17.02 15.58 17.1C15.1 17.17 14.48 17.2 13.81 16.99C13.4 16.86 12.87 16.68 12.2 16.39C9.37 15.17 7.52 12.31 7.38 12.12C7.24 11.93 6.23 10.59 6.23 9.21C6.23 7.83 6.95 7.15 7.21 6.87C7.47 6.59 7.77 6.52 7.96 6.52C8.15 6.52 8.34 6.52 8.5 6.53C8.67 6.54 8.9 6.46 9.13 7.01C9.37 7.58 9.93 8.96 10 9.1C10.07 9.24 10.12 9.41 10.02 9.6C9.92 9.79 9.87 9.91 9.73 10.07C9.59 10.23 9.43 10.43 9.31 10.55C9.17 10.69 9.02 10.84 9.19 11.13C9.36 11.42 9.94 12.37 10.8 13.14C11.91 14.13 12.84 14.44 13.13 14.58C13.42 14.72 13.59 14.7 13.76 14.51C13.93 14.32 14.49 13.66 14.68 13.37C14.87 13.08 15.06 13.13 15.32 13.23C15.58 13.33 16.98 14.01 17.27 14.15C17.56 14.29 17.75 14.36 17.82 14.48C17.89 14.6 17.89 15.14 17.45 15.79Z" />
          </svg>
          <span>Pedir orçamento</span>
        </Button>
      </div>
    </section>
  );
}

/* ---------- Aba Sobre ---------- */

type StoreAboutProps = {
  store: StoreRecord;
  badge: StoreBadge;
  segment: string;
  /** perfil do arquiteto: troca os textos de loja por escritório e profissional */
  owner?: 'loja' | 'profissional';
};

export default function StoreAbout({ store, badge, segment, owner = 'loja' }: StoreAboutProps) {
  const pro = owner === 'profissional';
  const record = [
    [
      { label: pro ? 'Especialidade' : 'Segmento', value: store.segment, icon: <LayersIcon /> },
      { label: 'Instagram', value: store.instagram, icon: <InstagramIcon /> },
    ],
    [
      { label: 'Cidade', value: store.city, icon: <CityIcon /> },
      { label: 'Status', value: store.status, icon: <ActivityIcon /> },
    ],
    [{ label: pro ? 'Atuação' : 'Representante', value: store.rep, icon: <UserIcon /> }],
  ];

  return (
    <section className="gps-tab-panel gsa" aria-labelledby="gps-sobre-heading">
      <article className="gsa-story">
        <div className="gsa-gallery">
          <figure className="gsa-photo gsa-photo-main">
            <img
              src={assetUrl('assets/img/stitch/photo-19.webp')}
              alt={pro ? `Escritório de ${store.name} com amostras de madeira e mármores` : `Showroom ${store.name} com amostras de madeira e mármores`}
            />
            <div className="gsa-scrim" aria-hidden="true" />
            <div className="gps-store-badge gsa-brand" role="img" aria-label={`Marca ${store.name}`}>
              <span className="gps-store-badge-mono">{badge.initials}</span>
              <span className="gps-store-badge-bar" />
              <span className="gps-store-badge-sub">{badge.sub}</span>
            </div>
            <figcaption className="gsa-head">
              <span className="gsa-place"><PinIcon size={15} /> {store.city}</span>
              <h2 id="gps-sobre-heading">Nossa História e Trajetória</h2>
            </figcaption>
          </figure>
          <figure className="gsa-photo gsa-photo-a">
            <img src={assetUrl('assets/img/stitch/photo-14.webp')} alt="Lâminas de pedra natural em exposição" loading="lazy" />
          </figure>
          <figure className="gsa-photo gsa-photo-b">
            <img src={assetUrl('assets/img/stitch/photo-18.webp')} alt="Detalhe de madeira maciça com acabamento artesanal" loading="lazy" />
          </figure>
        </div>

        <div className="gsa-copy">
          <p className="gsa-lead">
            {pro
              ? <><strong>{store.name}</strong> faz parte da rede de profissionais do Grupo G+ e assina projetos de {segment.toLowerCase()} em {store.city}.</>
              : <>A <strong>{store.name}</strong> integra o ecossistema Grupo G+ conectando especificadores, arquitetos e clientes a soluções de {segment.toLowerCase()} em Belém e região.</>}
          </p>
          <p className="gsa-note">{store.description}</p>
        </div>

        <div className="gsa-metrics">
          <dl className="gsa-metrics-grid">
            {METRICS.map((metric) => (
              <div className="gsa-metric" key={metric.label}>
                <dt>{metric.value}</dt>
                <dd>{metric.label}</dd>
              </div>
            ))}
          </dl>
          <p className="gsa-illustrative"><InfoIcon /> Dados ilustrativos</p>
        </div>
      </article>

      <div className="gsa-purpose">
        <article className="gsa-purpose-card gsa-mission">
          <img className="gsa-purpose-img" src={assetUrl('assets/img/stitch/photo-07.webp')} alt="" aria-hidden="true" loading="lazy" />
          <div className="gsa-purpose-body">
            <div className="gsa-purpose-head">
              <span className="gsa-purpose-icon lg-glass lg-glass--flat"><ToolsIcon /></span>
              <h3>Nossa Missão</h3>
            </div>
            <p>
              {pro
                ? 'Criar projetos que traduzem a rotina de cada cliente em ambientes bonitos, funcionais e possíveis de executar, do briefing à entrega da obra.'
                : 'Atender projetos residenciais e corporativos com especificação precisa, transparência comercial e materiais selecionados para valorizar cada ambiente.'}
            </p>
          </div>
          <p className="gsa-purpose-foot">{pro ? 'Projeto e obra acompanhados de perto' : 'Atendimento integrado com arquitetos G+'}</p>
        </article>

        <article className="gsa-purpose-card gsa-vision">
          <img className="gsa-purpose-img" src={assetUrl('assets/img/stitch/photo-05.webp')} alt="" aria-hidden="true" loading="lazy" />
          <div className="gsa-purpose-body">
            <div className="gsa-purpose-head">
              <span className="gsa-purpose-icon lg-glass lg-glass--flat"><ShieldIcon /></span>
              <h3>Nossa Visão</h3>
            </div>
            <p>
              {pro
                ? 'Ser referência em arquitetura no Pará, com parceiros G+ confiáveis e uma jornada de projeto clara para quem contrata.'
                : 'Consolidar parcerias duradouras com clientes e profissionais da construção civil no Pará, unindo showroom físico e jornada digital no G+.'}
            </p>
          </div>
          <p className="gsa-purpose-foot">Qualidade e compromisso com prazos</p>
        </article>
      </div>

      <section className="gsa-record" aria-labelledby="gsa-record-heading">
        <h3 id="gsa-record-heading">Ficha cadastral no G+</h3>
        <dl className="gsa-record-grid">
          {record.map((column, columnIndex) => (
            <div className="gsa-record-col" key={columnIndex}>
              {column.map((item) => (
                <div className="gsa-record-item" key={item.label}>
                  <span className="gsa-record-icon">{item.icon}</span>
                  <div className="min-w-0">
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </dl>
      </section>

      <StoreReviews storeId={store.id} />
    </section>
  );
}
