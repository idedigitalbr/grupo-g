/* Aba "Vitrine" da loja: segue a ordem de seções do layout de referência. */
import { useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight, Droplet, Heart, Layers, LayoutGrid, Lamp, Maximize, Pause, Play, Volume2, VolumeX,
} from 'lucide-react';
import { assetUrl, type LegacyProduct } from './useLegacyData';
import './store-vitrine.css';

/* número = foto do acervo; nome = recorte do layout de referência */
const photo = (id: string) => assetUrl(/^\d+$/.test(id) ? `assets/img/stitch/photo-${id}.webp` : `assets/img/loja/${id}.webp`);

/* categoria = filtro que abre na aba Produtos */
const CATEGORIES = [
  { label: 'Revestimentos', category: 'Acabamentos', image: 'porcelanato', Icon: Layers },
  { label: 'Painéis e MDF', category: 'Planejados', image: 'painel', Icon: LayoutGrid },
  { label: 'Metais e Louças', category: 'Acabamentos', image: 'torneira', Icon: Droplet },
  { label: 'Iluminação', category: 'Decoração', image: 'pendente', Icon: Lamp },
];

/* Itens demonstrativos da "Seleção especial" (completam os produtos reais da loja) */
const SELECTION = [
  { id: 'sel-porcelanato', eyebrow: 'Revestimentos', title: 'Porcelanato Marmorizado Calacatta Gold', price: 'R$ 219,90 m²', image: 'porcelanato' },
  { id: 'sel-painel', eyebrow: 'Painéis', title: 'Painel Ripado Amadeirado', price: 'R$ 189,90 m²', image: 'painel' },
  { id: 'sel-torneira', eyebrow: 'Metais', title: 'Torneira Monocomando Premium', price: 'R$ 749,90', image: 'torneira' },
  { id: 'sel-pendente', eyebrow: 'Iluminação', title: 'Pendente Circular LED Dourado', price: 'R$ 1.299,90', image: 'pendente' },
];

const MATERIALS = [
  { eyebrow: 'Revestimentos', title: 'Porcelanato Calacatta', text: 'Acabamento premium | 120 × 120 cm', image: '14', category: 'Acabamentos' },
  { eyebrow: 'Painéis ripados', title: 'MDF Amadeirado', text: 'Diversas tonalidades', image: 'painel', category: 'Planejados' },
  { eyebrow: 'Metais', title: 'Torneira Monocomando', text: 'Design moderno e alta durabilidade', image: 'torneira', category: 'Acabamentos' },
];

const clock = (seconds: number) => {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/* Um único vídeo, com controles desenhados na identidade G+ (sem os do navegador). */
function StoreTour({ storeName }: { storeName: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play()?.catch(() => undefined);
    else element.pause();
  };

  return (
    <div className="gpv-tour" ref={frame}>
      <video
        ref={video}
        src={assetUrl('assets/video/hero-topo-gmais.mp4')}
        poster={photo('14')}
        preload="metadata"
        playsInline
        muted={muted}
        aria-label={`Tour em vídeo pela loja ${storeName}`}
        onClick={toggle}
        onPlay={() => { setPlaying(true); setStarted(true); }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />
      {!started && <p className="gpv-tour-title">Tour pela<br />nossa loja</p>}
      {!playing && (
        <button type="button" className="gpv-play" aria-label="Reproduzir o tour em vídeo" onClick={toggle}>
          <Play aria-hidden="true" />
        </button>
      )}
      <div className="gpv-controls">
        {started && (
          <button type="button" aria-label={playing ? 'Pausar' : 'Continuar'} onClick={toggle}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
        )}
        <input
          type="range"
          min={0}
          max={duration || 1}
          step="any"
          value={time}
          aria-label="Posição do vídeo"
          style={{ '--gpv-progress': `${duration ? (time / duration) * 100 : 0}%` } as CSSProperties}
          onChange={(event) => {
            const next = Number(event.target.value);
            setTime(next);
            if (video.current) video.current.currentTime = next;
          }}
        />
        <span>{clock(time)} / {clock(duration)}</span>
        <button type="button" aria-label={muted ? 'Ativar o som' : 'Desativar o som'} onClick={() => setMuted((value) => !value)}>
          {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Tela cheia" onClick={() => void frame.current?.requestFullscreen?.()}>
          <Maximize aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type Props = {
  storeId: string;
  storeName: string;
  products: LegacyProduct[];
  favorites: string[];
  onCategory: (category: string) => void;
};

export default function StoreVitrine({ storeId, storeName, products, favorites, onCategory }: Props) {
  const [liked, setLiked] = useState<string[]>([]);
  const productsHref = `#/lojas/${storeId}/produtos`;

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

      <section aria-labelledby="gpv-estrutura">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Conheça mais</p>
            <h2 id="gpv-estrutura">Veja a nossa estrutura</h2>
          </div>
          <a className="gps-link-all" href={`#/lojas/${storeId}/sobre`}>
            <span>Ver mais</span>
            <ArrowRight width={14} height={14} aria-hidden="true" />
          </a>
        </div>
        <StoreTour storeName={storeName} />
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

      <section aria-labelledby="gpv-selecao">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Produtos em destaque</p>
            <h2 id="gpv-selecao">Seleção especial</h2>
          </div>
          <a className="gps-link-all" href={productsHref}>
            <span>Ver mais</span>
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

      <section className="gpv-card gpv-services" aria-labelledby="gpv-servicos">
        <img src={photo('plantas')} alt="Planta de projeto enrolada com uma caneta" />
        <div>
          <p className="gpv-kicker">Serviços da loja</p>
          <h2 id="gpv-servicos">Do material ao projeto.</h2>
          <p>Consultoria, especificação e acompanhamento para que tudo saia como planejado.</p>
        </div>
        <a className="gpv-outline-btn" href={`#/lojas/${storeId}/servicos`}>
          <span>Conhecer serviços</span><ArrowRight width={14} height={14} aria-hidden="true" />
        </a>
      </section>
    </>
  );
}
