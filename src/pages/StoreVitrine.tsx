/* Aba "Vitrine" da loja: segue a ordem de seções do layout de referência. */
import { useRef, useState } from 'react';
import {
  ArrowRight, Droplet, Heart, Layers, LayoutGrid, Lamp, Maximize, Pause, Play, Volume2, VolumeX, X,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Dialog, DialogClose, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { assetUrl, type ProductRecord } from './useDemoData';
import type { CardDetail } from './StoreCardModal';
import './store-vitrine.css';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import CategoryBadge from '../components/CategoryBadge';

/* número = foto do acervo; nome = recorte do layout de referência */
const photo = (id: string) => assetUrl(/^\d+$/.test(id) ? `assets/img/stitch/photo-${id}.webp` : `assets/img/loja/${id}.webp`);

/* categoria = filtro que abre na aba Produtos */
const CATEGORIES = [
  { label: 'Revestimentos', category: 'Acabamentos', image: 'porcelanato', Icon: Layers },
  { label: 'Painéis e MDF', category: 'Planejados', image: 'painel', Icon: LayoutGrid },
  { label: 'Metais e Louças', category: 'Acabamentos', image: 'torneira', Icon: Droplet },
  { label: 'Iluminação', category: 'Decoração', image: 'pendente', Icon: Lamp },
];

/* Vitrine one page: poucos cards, sem "Ver mais" nem banners no meio (a regra de 18 + Ver mais é só das listas).
   Itens demonstrativos da "Seleção especial" (completam os produtos reais da loja). [categoria, título, texto, foto] */
const SELECTION_DATA: [string, string, string, string][] = [
  ['Revestimentos', 'Porcelanato Marmorizado Calacatta Gold', 'Porcelanato de grande formato com veios dourados, acabamento premium para pisos e paredes.', 'porcelanato'],
  ['Painéis', 'Painel Ripado Amadeirado', 'Painel ripado em tom amadeirado para salas, halls e cabeceiras.', 'painel'],
  ['Metais', 'Torneira Monocomando Premium', 'Torneira monocomando em acabamento dourado, com design moderno e alta durabilidade.', 'torneira'],
  ['Iluminação', 'Pendente Circular LED Dourado', 'Pendente circular em LED com acabamento dourado, para mesas de jantar e ambientes de estar.', 'pendente'],
];

/* Mosaico de materiais: 3 cards, o primeiro grande e dois menores. [categoria, título, texto, foto] */
const MATERIALS_DATA: [string, string, string, string][] = [
  ['Revestimentos', 'Porcelanato Calacatta', 'Acabamento premium | 120 × 120 cm', '14'],
  ['Painéis ripados', 'MDF Amadeirado', 'Diversas tonalidades', 'painel'],
  ['Metais', 'Torneira Monocomando', 'Design moderno e alta durabilidade', 'torneira'],
];

const clock = (seconds: number) => {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const TOUR_VIDEO = 'assets/video/hero-topo-gmais.mp4';

const TourTitle = () => <span className="gpv-tour-title">Tour pela<br />nossa loja</span>;

/* Tocador da janela, com controles desenhados na identidade G+ (sem os do navegador). */
function TourPlayer({ storeName }: { storeName: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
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
    <div className="gpv-player" ref={frame}>
      <video
        ref={video}
        src={assetUrl(TOUR_VIDEO)}
        poster={photo('14')}
        autoPlay
        playsInline
        muted={muted}
        aria-label={`Tour em vídeo pela loja ${storeName}`}
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />
      {!playing && (
        <Button variant="bare" type="button" className="gpv-play" aria-label="Continuar o vídeo" onClick={toggle}>
          <Play aria-hidden="true" />
        </Button>
      )}
      <div className="gpv-controls">
        <Button variant="bare" type="button" aria-label={playing ? 'Pausar' : 'Reproduzir'} onClick={toggle}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
        <Slider
          min={0}
          max={duration || 1}
          step={0.01}
          value={[Math.min(time, duration || 1)]}
          aria-label="Posição do vídeo"
          onValueChange={([next]) => {
            setTime(next);
            if (video.current) video.current.currentTime = next;
          }}
        />
        <span>{clock(time)} / {clock(duration)}</span>
        <Button variant="bare" type="button" aria-label={muted ? 'Ativar o som' : 'Desativar o som'} onClick={() => setMuted((value) => !value)}>
          {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </Button>
        <Button variant="bare" type="button" aria-label="Tela cheia" onClick={() => void frame.current?.requestFullscreen?.()}>
          <Maximize aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

/* Capa do tour: o clique abre o vídeo numa janela quase em tela cheia. */
function StoreTour({ storeName }: { storeName: string }) {
  const [duration, setDuration] = useState(0);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="bare" type="button" className="gpv-tour" aria-label="Reproduzir o tour em vídeo">
          <video
            src={assetUrl(TOUR_VIDEO)}
            poster={photo('14')}
            preload="metadata"
            muted
            tabIndex={-1}
            aria-hidden="true"
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          />
          <span className="gpv-shade" aria-hidden="true" />
          <TourTitle />
          <span className="gpv-play" aria-hidden="true"><Play /></span>
          <span className="gpv-controls" aria-hidden="true">
            <span className="gpv-track" />
            <span>0:00 / {clock(duration)}</span>
            <Volume2 />
            <Maximize />
          </span>
        </Button>
      </DialogTrigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="gpv-modal-backdrop" />
        <DialogPrimitive.Content className="gpv-modal" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Tour pela loja {storeName}</DialogTitle>
          <DialogClose className="gpv-modal-close" aria-label="Fechar o vídeo"><X aria-hidden="true" /></DialogClose>
          <TourPlayer storeName={storeName} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </Dialog>
  );
}

type Props = {
  storeId: string;
  storeName: string;
  products: ProductRecord[];
  favorites: string[];
  onCategory: (category: string) => void;
  onOpen: (detail: CardDetail) => void;
};

export default function StoreVitrine({ storeId, storeName, products, favorites, onCategory, onOpen }: Props) {
  const [liked, setLiked] = useState<string[]>([]);
  const productsHref = `#/lojas/${storeId}/produtos`;

  const real = products.slice(0, 4).map((item) => ({
    id: item.id, eyebrow: item.category, title: item.name, image: assetUrl(item.img), real: true,
    text: item.description || `${item.category} com atendimento pela loja ${storeName}.`,
  }));
  const demo = SELECTION_DATA.slice(real.length).map(([eyebrow, title, text, image], index) => ({
    id: `sel-${index + real.length}`, eyebrow, title, text, image: photo(image), real: false,
  }));
  const selection = [...real, ...demo];
  const materials = MATERIALS_DATA.map(([eyebrow, title, text, image], index) => ({ id: `mat-${index}`, eyebrow, title, text, image: photo(image) }));

  const detailOf = (item: (typeof selection)[number]): CardDetail => ({
    image: item.image, eyebrow: item.eyebrow, title: item.title, text: item.text,
    productId: item.real ? item.id : undefined,
  });

  return (
    <>
      <section aria-labelledby="gps-categorias">
        <div className="gpv-head">
          <div>
            <p className="gpv-kicker">Categorias</p>
            <h2 id="gps-categorias">Explore nossas soluções</h2>
          </div>
        </div>
        <ul className="gpv-categories" data-aside-anchor>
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
        <Button variant="bare" type="button" className="gps-btn-gold" data-action="request-store-contact" data-id={storeId}>
          <span>Solicitar orçamento</span>
          <ArrowRight aria-hidden="true" />
        </Button>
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
              <article
                className="gpv-card gpv-product"
                key={item.id}
                onClick={(event) => { if (!(event.target as HTMLElement).closest('a, button')) onOpen(detailOf(item)); }}
              >
                <div className="gpv-product-photo">
                  <img src={item.image} alt={`Referência ilustrativa de ${item.title}`} />
                  <Button variant="bare"
                    type="button"
                    className={`gpv-heart${isLiked ? ' is-on' : ''}`}
                    aria-label={`${isLiked ? 'Remover dos' : 'Adicionar aos'} favoritos: ${item.title}`}
                    aria-pressed={isLiked}
                    {...(item.real
                      ? { 'data-action': 'favorite', 'data-id': item.id }
                      : { onClick: () => setLiked((list) => (isLiked ? list.filter((id) => id !== item.id) : [...list, item.id])) })}
                  >
                    <Heart aria-hidden="true" />
                  </Button>
                </div>
                <div className="gpv-product-body">
                  <CategoryBadge>{item.eyebrow}</CategoryBadge>
                  <h3>{item.title}</h3>
                  <Button variant="bare" type="button" className="gps-btn-soft" aria-haspopup="dialog" onClick={() => onOpen(detailOf(item))}>
                    <span>Saber mais</span><ArrowRight aria-hidden="true" />
                  </Button>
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
          {materials.map((item) => (
            <Button variant="bare"
              type="button"
              className="gpv-material"
              key={item.id}
              aria-haspopup="dialog"
              onClick={() => onOpen({ image: item.image, eyebrow: item.eyebrow, title: item.title, text: item.text })}
            >
              <img src={item.image} alt="" />
              <span className="gpv-material-copy">
                <CategoryBadge onPhoto>{item.eyebrow}</CategoryBadge>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </span>
              <span className="gpv-material-go" aria-hidden="true"><ArrowRight /></span>
            </Button>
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
