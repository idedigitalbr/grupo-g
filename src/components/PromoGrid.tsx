import { Children, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { campaigns as defaultCampaigns } from '../data/campaigns';
import { bannerPositions, eligibleCampaigns, type PromotionalCampaign } from '../lib/promo';
import './promo.css';
import { appHref } from '@/lib/routes';

type Props = {
  /** onde a lista está: 'lojas', 'catalogo', 'loja-perfil'... */
  placement: string;
  className?: string;
  as?: 'div' | 'ul' | 'ol';
  /** células ocupadas por um card, para mosaicos */
  spanOf?: (index: number, columns: number) => number;
  campaigns?: readonly PromotionalCampaign[];
  children: ReactNode;
};

/** Colunas que a grade realmente tem na tela; listas que não são grade contam 1. */
function readColumns(element: HTMLElement): number {
  const style = window.getComputedStyle(element);
  if (!style.display.includes('grid')) return 1;
  return style.gridTemplateColumns.split(' ').filter((track) => track.endsWith('px')).length || 1;
}

const assetPath = (path: string) => (/^https:/.test(path) ? path : `${import.meta.env.BASE_URL}${path}`);

/*
 * Ainda não há analytics no projeto: os eventos só são anunciados na página,
 * para uma ferramenta futura escutar. Nada é coletado hoje.
 */
function announce(name: 'promotion_impression' | 'promotion_click', detail: Record<string, unknown>) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function PromoBanner({ campaign, placement, slot }: { campaign: PromotionalCampaign; placement: string; slot: number }) {
  const ref = useRef<HTMLElement>(null);
  const [broken, setBroken] = useState(false);

  /* impressão = metade do banner visível por 1 segundo, uma vez */
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver !== 'function') return undefined;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry.intersectionRatio < 0.5) return;
      timer = window.setTimeout(() => {
        announce('promotion_impression', { campaignId: campaign.id, placement, slot });
        observer.disconnect();
      }, 1000);
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => { window.clearTimeout(timer); observer.disconnect(); };
  }, [campaign.id, placement, slot]);

  if (broken) return null;

  const external = /^https:/.test(campaign.destinationUrl);
  const label = campaign.sponsored ? `Publicidade${campaign.demo ? ' · demonstração' : ''}` : 'Grupo G+';

  return (
    <aside className="promo-banner" ref={ref} aria-label={`${campaign.sponsored ? 'Publicidade' : 'Grupo G+'}: ${campaign.title ?? campaign.name}`}>
      <a
        href={external ? campaign.destinationUrl : appHref(campaign.destinationUrl)}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={() => announce('promotion_click', { campaignId: campaign.id, placement, slot, destination: campaign.destinationUrl })}
      >
        <picture>
          {campaign.mobileImage && <source media="(max-width: 640px)" srcSet={assetPath(campaign.mobileImage)} />}
          <img src={assetPath(campaign.desktopImage)} alt={campaign.imageAlt} loading="lazy" onError={() => setBroken(true)} />
        </picture>
        <span className="promo-copy">
          <span className="promo-tag">{label}</span>
          {campaign.title && <strong>{campaign.title}</strong>}
          {campaign.description && <span className="promo-text">{campaign.description}</span>}
        </span>
        {campaign.ctaLabel && <span className="promo-cta">{campaign.ctaLabel} <span aria-hidden="true">→</span></span>}
      </a>
    </aside>
  );
}

/** Grade ou lista de cards que coloca um banner a cada 3 linhas completas. */
export default function PromoGrid({ placement, className, as: Tag = 'div', spanOf, campaigns = defaultCampaigns, children }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const [columns, setColumns] = useState(0);
  const setRef = useCallback((element: HTMLElement | null) => { ref.current = element; }, []);
  const measure = useCallback(() => { if (ref.current) setColumns(readColumns(ref.current)); }, []);

  /* a cada renderização (ex.: troca entre grade e lista) e a cada mudança de largura */
  useLayoutEffect(measure);
  useEffect(() => {
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'function' && ref.current ? new ResizeObserver(measure) : null;
    if (ref.current) observer?.observe(ref.current);
    return () => { window.removeEventListener('resize', measure); observer?.disconnect(); };
  }, [measure]);

  const eligible = useMemo(() => eligibleCampaigns(campaigns, placement), [campaigns, placement]);
  const cards = Children.toArray(children);
  const positions = columns && eligible.length
    ? bannerPositions(cards.length, columns, spanOf ? (index) => spanOf(index, columns) : undefined)
    : [];
  const Slot = Tag === 'div' ? 'div' : 'li';

  const entries: ReactNode[] = [...cards];
  for (let slot = positions.length - 1; slot >= 0; slot -= 1) {
    entries.splice(positions[slot] + 1, 0, (
      <Slot className="promo-slot" key={`promo-${slot}`}>
        <PromoBanner campaign={eligible[slot % eligible.length]} placement={placement} slot={slot} />
      </Slot>
    ));
  }

  return <Tag className={className} ref={setRef}>{entries}</Tag>;
}
