/* Aba "Serviços" da loja: banner "Do material ao projeto", "Como funciona" e mosaico de destaques no topo,
   depois filtro por tipo de serviço, lista detalhada (3 cards + "Ver mais") e chamada para orçamento. */
import type { ComponentType } from 'react';
import { useState } from 'react';
import {
  ArrowRight, Building2, ClipboardCheck, ClipboardList, DraftingCompass, Droplets, FileCheck2, FileText, HardHat,
  Hammer, Lamp, MessagesSquare, PaintRoller, PencilRuler, Ruler, Sofa, Sprout, SquareCheckBig, Wrench, Zap,
  Layers, LayoutGrid,
} from 'lucide-react';
import PromoGrid from '../components/PromoGrid';
import CategoryBadge from '../components/CategoryBadge';
import { Button } from '@/components/ui/button';
import { assetUrl } from './useDemoData';
import { LIST_PAGE_SIZE, LoadMoreButton } from './LoadMore';
import type { CardDetail } from './StoreCardModal';
import './store-vitrine.css';
import './store-services.css';

export type ServiceItem = { id: string; title: string; category: string; description: string; image: string };

type Icon = ComponentType<{ 'aria-hidden'?: boolean }>;

/* Tipos de serviço (chips do filtro). O cadastro só tem "Serviço" e "Reformas"; aqui o serviço ganha um tipo mais útil para o cliente. */
const TYPE_BY_TITLE: Record<string, string> = {
  'Projeto Arquitetônico': 'Projeto',
  'Projeto Luminotécnico': 'Projeto',
  'Projeto de Paisagismo': 'Projeto',
  'Projeto de Interiores Completo': 'Projeto',
  'Projeto Executivo de Arquitetura': 'Projeto',
  'Consultoria de Interiores': 'Consultoria',
  'Personal Organizer': 'Consultoria',
  'Medição e Levantamento': 'Consultoria',
  'Aprovação na Prefeitura': 'Consultoria',
  'Acompanhamento de Obra': 'Obra',
  'Instalação de Planejados': 'Obra',
  'Instalação Elétrica Completa': 'Obra',
  'Impermeabilização de Lajes': 'Obra',
  'Gesso e Forro Rebaixado': 'Obra',
};
const typeOf = (item: ServiceItem) => TYPE_BY_TITLE[item.title] ?? (item.category === 'Serviço' ? 'Consultoria' : 'Reformas');

/* ícone dourado de cada serviço, pela palavra do título */
const ICONS: [RegExp, Icon][] = [
  [/lumino/i, Lamp],
  [/paisag/i, Sprout],
  [/executivo/i, DraftingCompass],
  [/arquitet/i, PencilRuler],
  [/interiores completo/i, Sofa],
  [/consultoria/i, MessagesSquare],
  [/organizer/i, LayoutGrid],
  [/medi/i, Ruler],
  [/aprova/i, FileCheck2],
  [/acompanhamento/i, HardHat],
  [/instala.*el[eé]trica|el[eé]trica/i, Zap],
  [/instala/i, Wrench],
  [/imperme/i, Droplets],
  [/gesso|forro/i, Layers],
  [/pintura/i, PaintRoller],
  [/fachada/i, Building2],
  [/reforma|retrofit/i, Hammer],
];
const iconOf = (title: string): Icon => ICONS.find(([pattern]) => pattern.test(title))?.[1] ?? Hammer;

/* mosaico de destaques (mesmos serviços demonstrativos da vitrine). [tipo, título, texto, foto do acervo] */
const FEATURED: [string, string, string, string][] = [
  ['Consultoria', 'Consultoria de Interiores', 'Visita técnica, moodboard e lista de compras', '09'],
  ['Projeto', 'Projeto Luminotécnico', 'Cenas de luz e especificação de luminárias', '01'],
  ['Obra', 'Acompanhamento de Obra', 'Visitas técnicas e relatório de andamento', '00'],
];

const PILLARS: { Icon: Icon; title: string; text: string }[] = [
  { Icon: MessagesSquare, title: 'Consultoria', text: 'Visita técnica e moodboard' },
  { Icon: ClipboardCheck, title: 'Especificação', text: 'Materiais e luminárias certos' },
  { Icon: HardHat, title: 'Acompanhamento', text: 'Da obra até a entrega' },
];

const STEPS: { Icon: Icon; title: string; text: string }[] = [
  { Icon: ClipboardList, title: 'Briefing', text: 'Entendemos suas necessidades, rotina e preferências.' },
  { Icon: FileText, title: 'Proposta', text: 'Apresentamos a solução ideal, com escopo e cronograma.' },
  { Icon: PencilRuler, title: 'Desenvolvimento', text: 'Criamos o projeto, com definições e acompanhamentos.' },
  { Icon: SquareCheckBig, title: 'Entrega', text: 'Você recebe o projeto final, pronto para ser executado.' },
];

const FIRST_PAGE = 3;

const photo = (id: string) => assetUrl(`assets/img/stitch/photo-${id}.webp`);

type Props = {
  storeId: string;
  storeName: string;
  items: ServiceItem[];
  onOpen: (detail: CardDetail) => void;
};

export default function StoreServices({ storeId, items, onOpen }: Props) {
  const [type, setType] = useState('Todos');
  const types = ['Todos', ...Array.from(new Set(items.map(typeOf)))];
  const activeType = types.includes(type) ? type : 'Todos';
  const visible = activeType === 'Todos' ? items : items.filter((item) => typeOf(item) === activeType);
  /* a lista abre com só 3 cards (pedido do cliente); cada "Ver mais" carrega mais 18 */
  const resetKey = `${storeId}|${activeType}`;
  const [paging, setPaging] = useState({ key: resetKey, limit: FIRST_PAGE });
  const limit = paging.key === resetKey ? paging.limit : FIRST_PAGE;
  const more = () => setPaging({ key: resetKey, limit: limit === FIRST_PAGE ? LIST_PAGE_SIZE : limit + LIST_PAGE_SIZE });
  const shown = visible.slice(0, limit);

  const detailOf = (item: ServiceItem): CardDetail => ({
    image: assetUrl(item.image), eyebrow: typeOf(item), title: item.title, text: item.description,
  });

  return (
    <>
      {/* Topo: o banner é o título da aba e o mosaico fica colado nele */}
      <div className="gsv-top" data-aside-anchor>
        <section className="gpv-card gsv-banner" aria-labelledby="gsv-titulo">
          <img src={assetUrl('assets/img/loja/plantas.webp')} alt="Planta de projeto enrolada com uma caneta" />
          <div className="gsv-banner-copy">
            <p className="gpv-kicker">Serviços da loja</p>
            <h2 id="gsv-titulo">Do material ao projeto.</h2>
            <p>Consultoria, especificação e acompanhamento para que tudo saia como planejado.</p>
          </div>
          <ul className="gsv-pillars" aria-label="O que a loja entrega">
            {PILLARS.map(({ Icon, title, text }) => (
              <li key={title}>
                <Icon aria-hidden />
                <span><strong>{title}</strong>{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="gpv-card gsv-steps" aria-labelledby="gsv-como">
          <div className="gsv-steps-head">
            <p className="gpv-kicker">Passo a passo</p>
            <h2 id="gsv-como">Como funciona</h2>
          </div>
          <ol>
            {STEPS.map(({ Icon, title, text }, index) => (
              <li key={title}>
                <span className="gsv-step-icon"><Icon aria-hidden /></span>
                <strong>{index + 1}. {title}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="gpv-mosaic">
          {FEATURED.map(([eyebrow, title, text, image]) => (
            <Button variant="bare"
              type="button"
              className="gpv-material"
              key={title}
              aria-haspopup="dialog"
              onClick={() => onOpen({ image: photo(image), eyebrow, title, text })}
            >
              <img src={photo(image)} alt="" />
              <span className="gpv-material-copy">
                <CategoryBadge onPhoto>{eyebrow}</CategoryBadge>
                <strong>{title}</strong>
                <span>{text}</span>
              </span>
              <span className="gpv-material-go" aria-hidden="true"><ArrowRight /></span>
            </Button>
          ))}
        </div>
      </div>


      <div className="gps-filter-chips" role="group" aria-label="Filtrar por tipo de serviço">
        {types.map((name) => {
          const count = name === 'Todos' ? items.length : items.filter((item) => typeOf(item) === name).length;
          const active = activeType === name;
          return (
            <Button variant="bare"
              key={name}
              type="button"
              aria-pressed={active}
              className={`gps-chip-btn${active ? ' is-active' : ''}`}
              onClick={() => setType(name)}
            >
              <span>{name}</span>
              <span className="gps-chip-count" aria-hidden="true">{count}</span>
            </Button>
          );
        })}
      </div>

      <section className="gsv-list-wrap" aria-labelledby="gsv-lista">
        <h2 id="gsv-lista" className="sr-only">Lista de serviços</h2>
        <PromoGrid placement="loja-perfil" className="gsv-list">
          {shown.map((item) => {
            const Icon = iconOf(item.title);
            const open = () => onOpen(detailOf(item));
            return (
              <article
                className="gsv-card"
                key={item.id}
                onClick={(event) => { if (!(event.target as HTMLElement).closest('a, button')) open(); }}
              >
                <div className="gsv-card-main">
                  <div className="gsv-card-top">
                    <span className="gsv-icon"><Icon aria-hidden /></span>
                    <CategoryBadge>{typeOf(item)}</CategoryBadge>
                  </div>
                  <h3><Button variant="bare" type="button" className="gps-title-btn" aria-haspopup="dialog" onClick={open}>{item.title}</Button></h3>
                  <p>{item.description}</p>
                  <div className="gsv-card-cta">
                    <Button variant="bare" type="button" className="gps-btn-soft" data-action="request-store-contact" data-id={storeId}>
                      <span>Solicitar orçamento</span><ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <img className="gsv-card-photo" src={assetUrl(item.image)} alt={`Referência ilustrativa de ${item.title}`} loading="lazy" />
              </article>
            );
          })}
        </PromoGrid>
        {visible.length > limit && <LoadMoreButton onClick={more} />}
      </section>

      <section className="gpv-help gsv-cta" aria-labelledby="gsv-orcamento">
        <img src={photo('10')} alt="" />
        <h2 id="gsv-orcamento">Vamos conversar sobre o <em>seu projeto?</em></h2>
        <p>Envie uma solicitação e receba uma proposta personalizada, de acordo com as suas necessidades.</p>
        <Button variant="bare" type="button" className="gps-btn-gold" data-action="request-store-contact" data-id={storeId}>
          <span>Solicitar orçamento</span>
          <ArrowRight aria-hidden="true" />
        </Button>
      </section>
    </>
  );
}
