/* Aba "Vitrine" da loja: segue a ordem de seções do layout de referência. */
import { useRef, useState } from 'react';
import {
  ArrowRight, Building, Droplet, HardHat, Heart, House, Layers, LayoutGrid, Lamp, Maximize, Pause, Play, Sofa, Volume2, VolumeX, X, type LucideIcon,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Dialog, DialogClose, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { assetUrl, type ProductRecord } from './useDemoData';
import type { CardDetail } from './StoreCardModal';
import './store-vitrine.css';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import CategoryBadge from '../components/CategoryBadge';
import { appHref } from '@/lib/routes';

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

/* Mosaico de serviços da loja (logo abaixo do banner "Do material ao projeto"): 3 cards, o primeiro grande e dois menores.
   Mesmos serviços demonstrativos da aba Serviços. [categoria, título, texto, foto] */
const SERVICES_DATA: [string, string, string, string][] = [
  ['Consultoria', 'Consultoria de Interiores', 'Visita técnica, moodboard e lista de compras', '09'],
  ['Projeto', 'Projeto Luminotécnico', 'Cenas de luz e especificação de luminárias', '01'],
  ['Obra', 'Acompanhamento de Obra', 'Visitas técnicas e relatório de andamento', '00'],
];

const clock = (seconds: number) => {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const TOUR_VIDEO = 'assets/video/hero-topo-gmais.mp4';

/* Textos do tour; o perfil do arquiteto troca "loja" por "escritório". */
export type TourText = { first: string; second: string; dialog: string; label: string };

const TourTitle = ({ text }: { text: TourText }) => <span className="gpv-tour-title">{text.first}<br />{text.second}</span>;

/* Tocador da janela, com controles desenhados na identidade G+ (sem os do navegador). */
function TourPlayer({ label }: { label: string }) {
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
        aria-label={label}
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
export function StoreTour({ text }: { text: TourText }) {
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
          <TourTitle text={text} />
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
          <DialogTitle className="sr-only">{text.dialog}</DialogTitle>
          <DialogClose className="gpv-modal-close" aria-label="Fechar o vídeo"><X aria-hidden="true" /></DialogClose>
          <TourPlayer label={text.label} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </Dialog>
  );
}

/* Perfil do arquiteto: a mesma Vitrine, só trocando o que é da loja (produtos, categorias, serviços) pelo que é do profissional. */
const PRO_CATEGORIES: { label: string; image: string; Icon: LucideIcon }[] = [
  { label: 'Projetos Residenciais', image: '05', Icon: House },
  { label: 'Projetos Comerciais', image: '17', Icon: Building },
  { label: 'Design de Interiores', image: '15', Icon: Sofa },
  { label: 'Reforma e Obra', image: '00', Icon: HardHat },
];

/* [categoria, título, texto, foto] */
const PRO_SERVICES_DATA: [string, string, string, string][] = [
  ['Projeto', 'Projetos Residenciais', 'Casas, apartamentos e áreas externas', '05'],
  ['Interiores', 'Design de Interiores', 'Ambientes, mobiliário e curadoria', '09'],
  ['Obra', 'Reforma e Ampliação', 'Acompanhamento técnico de obra', '00'],
];

export type VitrineItem = { id: string; eyebrow: string; title: string; text: string; image: string };

type Props = {
  storeId: string;
  storeName: string;
  products: ProductRecord[];
  favorites: string[];
  onCategory: (category: string) => void;
  onOpen: (detail: CardDetail) => void;
  /** perfil do arquiteto: endereço base do perfil e os projetos em destaque (no lugar dos produtos da loja) */
  profile?: { home: string; projects: VitrineItem[] };
  /** loja vinda do banco: só mostra o que ela cadastrou (sem itens, categorias e tour de exemplo); `services` = seus serviços */
  live?: boolean;
  services?: ProductRecord[];
};

export default function StoreVitrine({ storeId, storeName, products, favorites, onCategory, onOpen, profile, live = false, services: ownServices = [] }: Props) {
  const [liked, setLiked] = useState<string[]>([]);
  const pro = Boolean(profile);
  const base = profile?.home ?? appHref(`/lojas/${storeId}`);
  const productsHref = pro ? `${base}/projetos` : `${base}/produtos`;
  const servicesHref = pro ? `${base}/produtos` : `${base}/servicos`;
  const contact = pro ? 'request-professional' : 'request-store-contact';
  const kind = pro ? ('service' as const) : undefined;

  const real = products.slice(0, 4).map((item) => ({
    id: item.id, eyebrow: item.category, title: item.name, image: assetUrl(item.img), real: true,
    text: item.description || `${item.category} com atendimento pela loja ${storeName}.`,
  }));
  const demo = live ? [] : SELECTION_DATA.slice(real.length).map(([eyebrow, title, text, image], index) => ({
    id: `sel-${index + real.length}`, eyebrow, title, text, image: photo(image), real: false,
  }));
  const selection = pro
    ? (profile?.projects ?? []).map((item) => ({ ...item, image: assetUrl(item.image), real: false }))
    : [...real, ...demo];
  const services = live
    ? ownServices.slice(0, 3).map((item) => ({ id: item.id, eyebrow: item.category, title: item.name, text: item.description || `${item.category} com atendimento pela loja ${storeName}.`, image: assetUrl(item.img) }))
    : (pro ? PRO_SERVICES_DATA : SERVICES_DATA).map(([eyebrow, title, text, image], index) => ({ id: `srv-${index}`, eyebrow, title, text, image: photo(image) }));
  const categories = pro
    ? PRO_CATEGORIES.map((item) => ({ ...item, category: '', href: servicesHref }))
    : CATEGORIES.map((item) => ({ ...item, href: productsHref }));

  const tourText: TourText = pro
    ? { first: 'Tour pelo', second: 'nosso escritório', dialog: 'Tour pelo escritório', label: 'Tour em vídeo pelo escritório' }
    : { first: 'Tour pela', second: 'nossa loja', dialog: `Tour pela loja ${storeName}`, label: `Tour em vídeo pela loja ${storeName}` };

  const detailOf = (item: (typeof selection)[number]): CardDetail => ({
    image: item.image, eyebrow: item.eyebrow, title: item.title, text: item.text,
    productId: item.real ? item.id : undefined,
    kind,
  });

  return (
    <>
      {!live && <section aria-labelledby="gps-categorias">
        <div className="gpv-head">
          <div>
            
            <h2 id="gps-categorias">{pro ? 'Explore o que fazemos' : 'Explore nossas soluções'}</h2>
          </div>
        </div>
        <ul className="gpv-categories" data-aside-anchor>
          {categories.map(({ label, category, href, image, Icon }) => (
            <li key={label}>
              <a className="gpv-card gpv-category" href={href} onClick={() => { if (category) onCategory(category); }}>
                <img src={photo(image)} alt="" />
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>}

      {!live && <section aria-labelledby="gpv-estrutura">
        <div className="gpv-head">
          <div>
            
            <h2 id="gpv-estrutura">{pro ? 'Veja o nosso escritório' : 'Veja a nossa estrutura'}</h2>
          </div>
          <a className="gps-link-all" href={`${base}/sobre`}>
            <span>Ver mais</span>
            <ArrowRight width={14} height={14} aria-hidden="true" />
          </a>
        </div>
        <StoreTour text={tourText} />
      </section>}

      <section className="gpv-help" aria-labelledby="gpv-ajuda">
        <img src={photo('05')} alt="" />
        <h2 id="gpv-ajuda">Precisa de ajuda para o <em>seu projeto?</em></h2>
        <p>Fale com nossa equipe e receba uma proposta personalizada, de acordo com suas necessidades.</p>
        <Button variant="bare" type="button" className="gps-btn-gold" data-action={contact} data-id={storeId}>
          <span>Solicitar orçamento</span>
          <ArrowRight aria-hidden="true" />
        </Button>
      </section>

      {selection.length > 0 && <section aria-labelledby="gpv-selecao">
        <div className="gpv-head">
          <div>
            
            <h2 id="gpv-selecao">{pro ? 'Conheça alguns projetos' : 'Seleção especial'}</h2>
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
      </section>}

      {services.length > 0 && <section className="gpv-card gpv-services" aria-labelledby="gpv-servicos">
        <img src={photo('plantas')} alt="Planta de projeto enrolada com uma caneta" />
        <div>
          
          <h2 id="gpv-servicos">{pro ? 'Do projeto à obra.' : 'Do material ao projeto.'}</h2>
          <p>{pro ? 'Briefing, projeto e acompanhamento para que tudo saia como planejado.' : 'Consultoria, especificação e acompanhamento para que tudo saia como planejado.'}</p>
        </div>
        <a className="gpv-outline-btn" href={servicesHref}>
          <span>Conhecer serviços</span><ArrowRight width={14} height={14} aria-hidden="true" />
        </a>
      </section>}

      {services.length > 0 && <section className="gpv-service-mosaic" aria-labelledby="gpv-servicos">
        <div className="gpv-mosaic">
          {services.map((item) => (
            <Button variant="bare"
              type="button"
              className="gpv-material"
              key={item.id}
              aria-haspopup="dialog"
              onClick={() => onOpen({ image: item.image, eyebrow: item.eyebrow, title: item.title, text: item.text, kind })}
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
      </section>}
    </>
  );
}
