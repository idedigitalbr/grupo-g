/* Aba "Serviços" da loja: uma abertura só ("Do material ao projeto" + "Como funciona", num cartão) no topo, depois o filtro por tipo de serviço
   (com título) e a lista de serviços no estilo do mosaico (foto grande com degradê), em ritmo de 11 cards: mosaico 1+2, linha de 3,
   linha de 2 e linha de 3 menores. Abre com um ritmo e o "Ver mais" carrega o próximo. Fecha com a chamada para orçamento. */
import type { ComponentType, CSSProperties } from 'react';
import { useState } from 'react';
import { ArrowRight, ClipboardList, FileText, PencilRuler, SquareCheckBig } from 'lucide-react';
import CategoryBadge from '../components/CategoryBadge';
import { Button } from '@/components/ui/button';
import { assetUrl } from './useDemoData';
import { LoadMoreButton } from './LoadMore';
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


const STEPS: { Icon: Icon; title: string; text: string }[] = [
  { Icon: ClipboardList, title: 'Briefing', text: 'Entendemos suas necessidades, rotina e preferências.' },
  { Icon: FileText, title: 'Proposta', text: 'Apresentamos a solução ideal, com escopo e cronograma.' },
  { Icon: PencilRuler, title: 'Desenvolvimento', text: 'Criamos o projeto, com definições e acompanhamentos.' },
  { Icon: SquareCheckBig, title: 'Entrega', text: 'Você recebe o projeto final, pronto para ser executado.' },
];

/* Ritmo da lista (repete a cada 11 cards): mosaico 1+2, linha de 3, linha de 2 grandes e linha de 3 menores.
   A lista abre com um ritmo completo e cada "Ver mais" carrega o próximo. */
const RHYTHM: { kind: 'mosaic' | 'row'; size: number; tone: string }[] = [
  { kind: 'mosaic', size: 3, tone: '' },
  { kind: 'row', size: 3, tone: 'is-medium' },
  { kind: 'row', size: 2, tone: 'is-wide' },
  { kind: 'row', size: 3, tone: 'is-small' },
];
const PAGE_SIZE = RHYTHM.reduce((total, step) => total + step.size, 0);

/* corta os cards em blocos, seguindo o ritmo e recomeçando quando ele acaba */
function chunkByRhythm<T>(list: T[]) {
  const chunks: { kind: 'mosaic' | 'row'; tone: string; items: T[] }[] = [];
  for (let at = 0, step = 0; at < list.length; step += 1) {
    const { kind, size, tone } = RHYTHM[step % RHYTHM.length];
    chunks.push({ kind, tone, items: list.slice(at, at + size) });
    at += size;
  }
  return chunks;
}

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
  const [paging, setPaging] = useState({ key: resetKey, limit: PAGE_SIZE });
  const limit = paging.key === resetKey ? paging.limit : PAGE_SIZE;
  const more = () => setPaging({ key: resetKey, limit: limit + PAGE_SIZE });
  const chunks = chunkByRhythm(visible.slice(0, limit));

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
      <section className="gpv-card gsv-hero" aria-labelledby="gsv-titulo" data-aside-anchor>
        <div className="gsv-banner">
          <img src={assetUrl('assets/img/loja/plantas.webp')} alt="Planta de projeto enrolada com uma caneta" />
          <div className="gsv-banner-copy">
            <p className="gpv-kicker">Serviços da loja</p>
            <h2 id="gsv-titulo">Do material ao projeto.</h2>
            <p>Consultoria, especificação e acompanhamento para que tudo saia como planejado.</p>
          </div>
        </div>

        <div className="gsv-steps" role="group" aria-labelledby="gsv-como">
          <div className="gsv-steps-head">
            <p className="gpv-kicker">Passo a passo</p>
            <h3 id="gsv-como">Como funciona</h3>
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
        </div>
      </section>

      <div className="gsv-filter">
      <h2 className="gsv-section-title" id="gsv-lista">Conheça alguns projetos</h2>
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
      </div>

      <section className="gsv-list-wrap" aria-labelledby="gsv-lista">
        {chunks.map((chunk, index) => (chunk.kind === 'mosaic'
          ? <div className="gpv-mosaic" key={index}>{chunk.items.map(tile)}</div>
          : (
            <div className={`gsv-grid ${chunk.tone}`} style={{ '--cols': chunk.items.length } as CSSProperties} key={index}>
              {chunk.items.map(tile)}
            </div>
          )))}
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
