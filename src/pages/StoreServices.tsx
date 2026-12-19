/* Aba "Serviços" da loja: banner "Do material ao projeto" e "Como funciona" no topo, depois o filtro por tipo de serviço
   e a lista de serviços no estilo do mosaico (foto grande com degradê): os 3 primeiros em mosaico (um grande e dois menores),
   os próximos em linhas de 3. Abre com 6 cards e o "Ver mais" carrega o resto. Fecha com a chamada para orçamento. */
import type { ComponentType } from 'react';
import { useState } from 'react';
import { ArrowRight, ClipboardCheck, ClipboardList, FileText, HardHat, MessagesSquare, PencilRuler, SquareCheckBig } from 'lucide-react';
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

/* Destaques que abrem a lista, na ordem do mosaico, com o texto curto que aparece sobre a foto. */
const FEATURED_SHORT: Record<string, string> = {
  'Consultoria de Interiores': 'Visita técnica, moodboard e lista de compras',
  'Projeto Luminotécnico': 'Cenas de luz e especificação de luminárias',
  'Acompanhamento de Obra': 'Visitas técnicas e relatório de andamento',
};
const FEATURED_ORDER = Object.keys(FEATURED_SHORT);

/* o cadastro acrescenta "Atendimento pela loja X." ao texto; sobre a foto fica só o serviço */
const shortText = (item: ServiceItem) => FEATURED_SHORT[item.title] ?? item.description.replace(/\s*Atendimento pela loja .*$/, '');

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

/* a lista abre com o mosaico (3) + uma linha de 3; cada "Ver mais" carrega mais 18 */
const MOSAIC_SIZE = 3;
const FIRST_PAGE = 6;

const photo = (id: string) => assetUrl(`assets/img/stitch/photo-${id}.webp`);

type Props = {
  storeId: string;
  storeName: string;
  items: ServiceItem[];
  onOpen: (detail: CardDetail) => void;
};

export default function StoreServices({ storeId, items: catalog, onOpen }: Props) {
  /* os destaques vêm primeiro, o resto segue a ordem do cadastro */
  const rank = (item: ServiceItem) => { const at = FEATURED_ORDER.indexOf(item.title); return at < 0 ? FEATURED_ORDER.length : at; };
  const items = [...catalog].sort((a, b) => rank(a) - rank(b));

  const [type, setType] = useState('Todos');
  const types = ['Todos', ...Array.from(new Set(items.map(typeOf)))];
  const activeType = types.includes(type) ? type : 'Todos';
  const visible = activeType === 'Todos' ? items : items.filter((item) => typeOf(item) === activeType);

  const resetKey = `${storeId}|${activeType}`;
  const [paging, setPaging] = useState({ key: resetKey, limit: FIRST_PAGE });
  const limit = paging.key === resetKey ? paging.limit : FIRST_PAGE;
  const more = () => setPaging({ key: resetKey, limit: limit + LIST_PAGE_SIZE });
  const shown = visible.slice(0, limit);
  const mosaic = shown.slice(0, MOSAIC_SIZE);
  const rest = shown.slice(MOSAIC_SIZE);

  const tile = (item: ServiceItem) => (
    <Button variant="bare"
      type="button"
      className="gpv-material"
      key={item.id}
      aria-haspopup="dialog"
      onClick={() => onOpen({ image: assetUrl(item.image), eyebrow: typeOf(item), title: item.title, text: item.description })}
    >
      <img src={assetUrl(item.image)} alt="" loading="lazy" />
      <span className="gpv-material-copy">
        <CategoryBadge onPhoto>{typeOf(item)}</CategoryBadge>
        <strong>{item.title}</strong>
        <span>{shortText(item)}</span>
      </span>
      <span className="gpv-material-go" aria-hidden="true"><ArrowRight /></span>
    </Button>
  );

  return (
    <>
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
        <div className="gpv-mosaic">{mosaic.map(tile)}</div>
        {rest.length > 0 && (
          <PromoGrid placement="loja-perfil" className="gsv-grid">
            {rest.map(tile)}
          </PromoGrid>
        )}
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
