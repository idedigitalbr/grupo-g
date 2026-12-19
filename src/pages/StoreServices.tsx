/* Aba "Serviços" da loja: uma abertura só ("Do material ao projeto" + "Como funciona", num cartão) no topo, depois o filtro por tipo de serviço
   (com título) e a lista de serviços no estilo do mosaico (foto grande com degradê), em ritmo de 11 cards: mosaico 1+2, linha de 3,
   linha de 2 e linha de 3 menores. Abre com um ritmo e o "Ver mais" carrega o próximo. */
import type { ComponentType, CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ClipboardList, FileText, PencilRuler, SquareCheckBig } from 'lucide-react';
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
/* borda curva do painel escuro (sobe à esquerda, desce à direita) */
const WAVE = 'M0 66 C 180 44, 340 14, 560 12 S 860 20, 1000 -4';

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

  /* entrada com fade e leve subida quando o cartão aparece; sem animação se a pessoa pediu menos movimento */
  const hero = useRef<HTMLElement>(null);
  const [reveal, setReveal] = useState<'pending' | 'in'>('pending');
  useEffect(() => {
    const node = hero.current;
    if (!node || typeof IntersectionObserver !== 'function') { setReveal('in'); return undefined; }
    const watcher = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setReveal('in'); watcher.disconnect(); } }, { threshold: 0.15 });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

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
        <strong>{item.title}</strong>
        <span>{shortText(item)}</span>
      </span>
      <span className="gpv-material-go" aria-hidden="true"><ArrowRight /></span>
    </Button>
  );

  return (
    <>
      <section className="gpv-card gsv-hero" ref={hero} data-reveal={reveal} aria-labelledby="gsv-titulo" data-aside-anchor>
        <div className="gsv-banner">
          <img src={assetUrl('assets/img/loja/plantas.webp')} alt="Planta de projeto enrolada com uma caneta" />
          <div className="gsv-banner-copy">
            <p className="gpv-kicker">Serviços da loja</p>
            <h2 id="gsv-titulo">Do material ao projeto.</h2>
            <p>Consultoria, especificação e acompanhamento para que tudo saia como planejado.</p>
          </div>
        </div>

        <div className="gsv-steps" role="group" aria-labelledby="gsv-como">
          {/* borda de cima em onda: o painel escuro sobe à esquerda e desce à direita, com fio dourado e um brilho que percorre a curva */}
          <svg className="gsv-wave" viewBox="0 -6 1000 86" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="gsv-gold" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#E5B842" stopOpacity="0.15" />
                <stop offset="0.35" stopColor="#F2CB5C" />
                <stop offset="0.75" stopColor="#E5B842" stopOpacity="0.8" />
                <stop offset="1" stopColor="#F2CB5C" />
              </linearGradient>
            </defs>
            <path className="gsv-wave-fill" d={`${WAVE} L1000 80 L0 80 Z`} />
            <path className="gsv-wave-line" d={WAVE} />
            <path className="gsv-wave-glint" d={WAVE} pathLength="1000" />
          </svg>
          <div className="gsv-steps-head">
            <p className="gpv-kicker">Passo a passo</p>
            <h3 id="gsv-como">Como funciona</h3>
          </div>
          <ol>
            {STEPS.map(({ Icon, title, text }, index) => (
              <li key={title} style={{ '--i': index } as CSSProperties}>
                <span className="gsv-step-icon"><Icon aria-hidden /></span>
                <strong>{index + 1}. {title}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div className="gsv-filter">
      <header className="gps-sec-head">
        <p className="gpv-kicker">O que fazemos</p>
        <h2 id="gsv-lista">Conheça nossos serviços</h2>
      </header>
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
    </>
  );
}
