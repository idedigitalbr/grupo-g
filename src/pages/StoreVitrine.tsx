/* Aba "Vitrine" da loja: segue a ordem de seções do layout de referência. */
import { useState } from 'react';
import {
  ArrowRight, ChevronLeft, ChevronRight, Droplet, Heart, Layers, LayoutGrid, Lamp, Play,
} from 'lucide-react';
import { assetUrl, type LegacyProduct } from './useLegacyData';
import './store-vitrine.css';

const photo = (id: string) => assetUrl(`assets/img/stitch/photo-${id}.webp`);

/* categoria = filtro que abre na aba Produtos */
const CATEGORIES = [
  { label: 'Revestimentos', category: 'Acabamentos', image: '14', Icon: Layers },
  { label: 'Painéis e MDF', category: 'Planejados', image: '05', Icon: LayoutGrid },
  { label: 'Metais e Louças', category: 'Acabamentos', image: '08', Icon: Droplet },
  { label: 'Iluminação', category: 'Decoração', image: '15', Icon: Lamp },
];

/* Itens demonstrativos da "Seleção especial" (completam os produtos reais da loja) */
const SELECTION = [
  { id: 'sel-porcelanato', eyebrow: 'Revestimentos', title: 'Porcelanato Marmorizado Calacatta Gold', price: 'R$ 219,90 m²', image: '14' },
  { id: 'sel-painel', eyebrow: 'Painéis', title: 'Painel Ripado Amadeirado', price: 'R$ 189,90 m²', image: '05' },
  { id: 'sel-torneira', eyebrow: 'Metais', title: 'Torneira Monocomando Premium', price: 'R$ 749,90', image: '08' },
  { id: 'sel-pendente', eyebrow: 'Iluminação', title: 'Pendente Circular LED Dourado', price: 'R$ 1.299,90', image: '15' },
];

const MATERIALS = [
  { eyebrow: 'Revestimentos', title: 'Porcelanato Calacatta', text: 'Acabamento premium | 120 × 120 cm', image: '14', category: 'Acabamentos' },
  { eyebrow: 'Painéis ripados', title: 'MDF Amadeirado', text: 'Diversas tonalidades', image: '05', category: 'Planejados' },
  { eyebrow: 'Metais', title: 'Torneira Monocomando', text: 'Design moderno e alta durabilidade', image: '08', category: 'Acabamentos' },
];

const TOUR = [
  { kind: 'video', title: 'Tour pela nossa loja', image: '19' },
  { kind: 'photo', title: 'Nossa fachada', image: '17' },
  { kind: 'photo', title: 'Showroom de materiais', image: '14' },
] as const;

type Props = {
  storeId: string;
  storeName: string;
  products: LegacyProduct[];
  favorites: string[];
  onCategory: (category: string) => void;
};

export default function StoreVitrine({ storeId, storeName, products, favorites, onCategory }: Props) {
  const [tourIndex, setTourIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const slide = TOUR[tourIndex];
  const productsHref = `#/lojas/${storeId}/produtos`;

  const moveTour = (step: number) => {
    setPlaying(false);
    setTourIndex((index) => (index + step + TOUR.length) % TOUR.length);
  };

  const real = products.slice(0, 4).map((item) => ({
    id: item.id, eyebrow: item.category, title: item.name, price: 'Sob consulta', image: assetUrl(item.img), real: true,
  }));
  const selection = [...real, ...SELECTION.slice(real.length).map((item) => ({ ...item, image: photo(item.image), real: false }))];

  return (
    <>
      <section aria-labelledby="gps-categorias">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Categorias</p>
            <h2 id="gps-categorias">Explore nossas soluções</h2>
          </div>
        </div>
        <ul className="gpv-categories">
          {CATEGORIES.map(({ label, category, image, Icon }) => (
            <li key={label}>
              <a className="gpv-card gpv-category" href={productsHref} onClick={() => onCategory(category)}>
                <img src={photo(image)} alt="" />
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="gpv-help" aria-labelledby="gpv-ajuda">
        <img src={photo('05')} alt="" />
        <h2 id="gpv-ajuda">Precisa de ajuda para o <em>seu projeto?</em></h2>
        <p>Fale com nossa equipe e receba uma proposta personalizada, de acordo com suas necessidades.</p>
        <button type="button" className="gps-btn-gold" data-action="request-store-contact" data-id={storeId}>
          <span>Solicitar orçamento</span>
          <ArrowRight aria-hidden="true" />
        </button>
      </section>

      <section aria-labelledby="gpv-estrutura">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Conheça mais</p>
            <h2 id="gpv-estrutura">Veja a nossa estrutura</h2>
          </div>
          <div className="gpv-arrows">
            <button type="button" aria-label="Mídia anterior" onClick={() => moveTour(-1)}><ChevronLeft aria-hidden="true" /></button>
            <button type="button" aria-label="Próxima mídia" onClick={() => moveTour(1)}><ChevronRight aria-hidden="true" /></button>
          </div>
        </div>
        <div className="gpv-tour">
          {slide.kind === 'video' && playing ? (
            <video src={assetUrl('assets/video/hero-topo-gmais.mp4')} poster={photo(slide.image)} controls autoPlay playsInline />
          ) : (
            <>
              <img src={photo(slide.image)} alt={`${slide.title} — ${storeName}`} />
              <p className="gpv-tour-title">{slide.title}</p>
              {slide.kind === 'video' && (
                <button type="button" className="gpv-play" aria-label="Reproduzir o tour em vídeo" onClick={() => setPlaying(true)}>
                  <Play aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="gpv-selecao">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Produtos em destaque</p>
            <h2 id="gpv-selecao">Seleção especial</h2>
          </div>
          <a className="gps-link-all" href={productsHref}>
            <span>Ver todos</span>
            <ArrowRight width={14} height={14} aria-hidden="true" />
          </a>
        </div>
        <div className="gpv-products">
          {selection.map((item) => {
            const isLiked = item.real ? favorites.includes(item.id) : liked.includes(item.id);
            return (
              <article className="gpv-card gpv-product" key={item.id}>
                <div className="gpv-product-photo">
                  <img src={item.image} alt={`Referência ilustrativa de ${item.title}`} />
                  <button
                    type="button"
                    className={`gpv-heart${isLiked ? ' is-on' : ''}`}
                    aria-label={`${isLiked ? 'Remover dos' : 'Adicionar aos'} favoritos: ${item.title}`}
                    aria-pressed={isLiked}
                    {...(item.real
                      ? { 'data-action': 'favorite', 'data-id': item.id }
                      : { onClick: () => setLiked((list) => (isLiked ? list.filter((id) => id !== item.id) : [...list, item.id])) })}
                  >
                    <Heart aria-hidden="true" />
                  </button>
                </div>
                <div className="gpv-product-body">
                  <p className="gpv-kicker">{item.eyebrow}</p>
                  <h3>{item.title}</h3>
                  <strong>{item.price}</strong>
                  {item.real ? (
                    <a className="gps-btn-soft" href={`#/produto/${item.id}`}>
                      <span>Saber mais</span><ArrowRight width={13} height={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <button type="button" className="gps-btn-soft" data-action="request-store-contact" data-id={storeId}>
                      <span>Saber mais</span><ArrowRight aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="gpv-card gpv-services" aria-labelledby="gpv-servicos">
        <img src={photo('12')} alt="Equipe revisando plantas de um projeto" />
        <div>
          <p className="gpv-kicker">Serviços da loja</p>
          <h2 id="gpv-servicos">Do material ao projeto.</h2>
          <p>Consultoria, especificação e acompanhamento para que tudo saia como planejado.</p>
        </div>
        <a className="gpv-outline-btn" href={`#/lojas/${storeId}/servicos`}>
          <span>Conhecer serviços</span><ArrowRight width={14} height={14} aria-hidden="true" />
        </a>
      </section>

      <section aria-labelledby="gpv-materiais">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Produtos em destaque</p>
            <h2 id="gpv-materiais">Materiais que valorizam seu projeto</h2>
          </div>
        </div>
        <div className="gpv-mosaic">
          {MATERIALS.map((item) => (
            <a className="gpv-material" key={item.title} href={productsHref} onClick={() => onCategory(item.category)}>
              <img src={photo(item.image)} alt="" />
              <span className="gpv-material-copy">
                <span className="gpv-kicker">{item.eyebrow}</span>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </span>
              <span className="gpv-material-go" aria-hidden="true"><ArrowRight /></span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
