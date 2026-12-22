/* Aba "Serviços" da loja: abre direto nos chips por tipo de serviço (sem título de seção), depois a lista no estilo do mosaico
   (foto grande com degradê), em ritmo de 11 cards: mosaico 1+2, linha de 3, linha de 2 e linha de 3 menores. O painel escuro "Como funciona"
   fica no meio, depois do mosaico e da primeira linha de 3 cards. Abre com um ritmo e o "Ver mais" carrega o próximo. */
import type { ComponentType, CSSProperties } from 'react';
import { Fragment, useEffect, useRef, useState } from 'react';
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
export const typeOf = (item: ServiceItem) => TYPE_BY_TITLE[item.title] ?? (item.category === 'Serviço' ? 'Consultoria' : 'Reformas');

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

/* os destaques vêm primeiro, o resto segue a ordem do cadastro */
const rankOf = (item: ServiceItem) => { const at = FEATURED_ORDER.indexOf(item.title); return at < 0 ? FEATURED_ORDER.length : at; };
const sortServices = (catalog: ServiceItem[]) => [...catalog].sort((a, b) => rankOf(a) - rankOf(b));
const serviceTypesOf = (items: ServiceItem[], getType = typeOf) => ['Todos', ...Array.from(new Set(items.map(getType)))];

/* Chips de filtro por tipo de serviço. Ficam na linha de cima da grade da página (como os da aba Produtos),
   acima dos cards e da barra lateral, por isso são um componente à parte e o tipo escolhido mora na página. */
export function ServiceChips({ catalog, type, onType, getType = typeOf, label = 'Filtrar por tipo de serviço' }: { catalog: ServiceItem[]; type: string; onType: (type: string) => void; getType?: (item: ServiceItem) => string; label?: string }) {
  const items = sortServices(catalog);
  const types = serviceTypesOf(items, getType);
  const activeType = types.includes(type) ? type : 'Todos';
  return (
    <div className="gps-filter-chips" role="group" aria-label={label}>
      {types.map((name) => {
        const count = name === 'Todos' ? items.length : items.filter((item) => getType(item) === name).length;
        const active = activeType === name;
        return (
          <Button variant="bare"
            key={name}
            type="button"
            aria-pressed={active}
            className={`gps-chip-btn${active ? ' is-active' : ''}`}
            onClick={() => onType(name)}
          >
            <span>{name}</span>
            <span className="gps-chip-count" aria-hidden="true">{count}</span>
          </Button>
        );
      })}
    </div>
  );
}
type Props = {
  storeId: string;
  storeName: string;
  items: ServiceItem[];
  type: string;
  onOpen: (detail: CardDetail) => void;
  /** perfil do arquiteto: outro jeito de agrupar os cards, sem o painel "Como funciona" (Portfólio) e com outro rótulo de leitor de tela */
  getType?: (item: ServiceItem) => string;
  showSteps?: boolean;
  label?: string;
  /** só vira o tipo do detalhe (serviço, projeto...) quando o chamador quer outro nome na janela */
  detailKind?: CardDetail['kind'];
};

export default function StoreServices({ storeId, items: catalog, type, onOpen, getType = typeOf, showSteps = true, label = 'Serviços da loja', detailKind }: Props) {
  const items = sortServices(catalog);

  /* entrada com fade e leve subida quando o cartão aparece; sem animação se a pessoa pediu menos movimento */
  const how = useRef<HTMLElement>(null);
  const [reveal, setReveal] = useState<'pending' | 'in'>('pending');
  useEffect(() => {
    const node = how.current;
    if (!node || typeof IntersectionObserver !== 'function') { setReveal('in'); return undefined; }
    const watcher = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setReveal('in'); watcher.disconnect(); } }, { threshold: 0.15 });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

  const activeType = serviceTypesOf(items, getType).includes(type) ? type : 'Todos';
  const visible = activeType === 'Todos' ? items : items.filter((item) => getType(item) === activeType);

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
      onClick={() => onOpen({ image: assetUrl(item.image), eyebrow: getType(item), title: item.title, text: item.description, kind: detailKind })}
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
      <section className="gsv-list-wrap" aria-label={label} data-aside-anchor>
        {chunks.map((chunk, index) => (
          <Fragment key={index}>
            {chunk.kind === 'mosaic'
              ? <div className="gpv-mosaic">{chunk.items.map(tile)}</div>
              : (
                <div className={`gsv-grid ${chunk.tone}`} style={{ '--cols': chunk.items.length } as CSSProperties}>
                  {chunk.items.map(tile)}
                </div>
              )}
            {/* "Como funciona" entra uma única vez, depois da linha de 3 cards (2º bloco); se a lista só tem o mosaico, vai depois dele */}
            {showSteps && index === Math.min(1, chunks.length - 1) && (
              <section className="gpv-card gsv-how" ref={how} data-reveal={reveal} aria-labelledby="gsv-como">
                <div className="gsv-steps-head">
                  <p className="gpv-kicker">Passo a passo</p>
                  <h2 id="gsv-como">Como funciona</h2>
                </div>
                <ol>
                  {STEPS.map(({ Icon, title, text }, step) => (
                    <li key={title} style={{ '--i': step } as CSSProperties}>
                      <span className="gsv-step-icon"><Icon aria-hidden /></span>
                      <strong>{step + 1}. {title}</strong>
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </Fragment>
        ))}
        {visible.length > limit && <LoadMoreButton onClick={more} />}
      </section>
    </>
  );
}
