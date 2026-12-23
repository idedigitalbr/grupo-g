import type { ReactNode } from 'react';
import { assetUrl, type ProfessionalRecord } from '../pages/useDemoData';
import { flyIn, rememberCard } from './cardFlight';
import '../pages/directory.css';
import '../pages/store-card.css';
import { Button } from '@/components/ui/button';
import VerifiedSeal from './VerifiedSeal';
import { appHref } from '@/lib/routes';

function Ico({ children, className }: { children: ReactNode; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}
const PinIcon = () => <Ico><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Ico>;
const MonitorIcon = () => <Ico><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8" /><path d="M12 16v4" /></Ico>;
const ArrowRightIcon = () => <Ico><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></Ico>;
const StarIcon = () => <svg className="is-gold" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z" /></svg>;
const BookmarkIcon = ({ filled }: { filled: boolean }) => <Ico><path d="M6 4.6A1.6 1.6 0 0 1 7.6 3h8.8A1.6 1.6 0 0 1 18 4.6V21l-6-3.8L6 21z" fill={filled ? 'currentColor' : 'none'} /></Ico>;

const TYPES = [['residencia', 'Residencial'], ['comercia', 'Comercial'], ['interior', 'Interiores'], ['reforma', 'Reforma'], ['paisag', 'Paisagismo'], ['consult', 'Consultoria']] as const;

function tagsOf(item: ProfessionalRecord): string[] {
  const text = `${item.role} ${item.specialty} ${item.description}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const types = TYPES.filter(([term]) => text.includes(term)).map(([, label]) => label);
  return types.length ? types : [item.specialty];
}

/* O mesmo card do diretório é o topo do perfil (variante "hero") */
export default function ProfessionalCard({ item, hero = false, favorite = false }: { item: ProfessionalRecord; hero?: boolean; favorite?: boolean }) {
  const Title = hero ? 'h1' : 'h3';
  return (
    <article
      className={`gpd-card gpd-pro-card${hero ? ' gpd-pro-hero lg-glass' : ''}`}
      ref={hero ? (element) => flyIn(element, item.id) : undefined}
      onClickCapture={hero ? undefined : (event) => {
        if (!(event.target as HTMLElement).closest('button')) rememberCard(event.currentTarget, item.id);
      }}
    >
      {item.cover && !hero && <img className="gpd-pro-bg" src={assetUrl(item.cover)} alt="" aria-hidden="true" loading="lazy" />}
      <div className="gpd-card-media gpd-pro-media">
        <img src={assetUrl(item.img)} alt={`Foto de ${item.name}`} loading={hero ? undefined : 'lazy'} />
      </div>
      <div className="gpd-card-body">
        <Title className="gpd-pro-name">{item.name}{item.verified === true && <> <VerifiedSeal size={hero ? 20 : 16} className="gpd-pro-seal" /></>}</Title>
        <span className="gpd-pro-kicker">{item.role}</span>
        <p className="gpd-pro-desc">{item.specialty}</p>
        <div className="gpd-pro-meta">
          <span><PinIcon />{item.place}</span>
          <span><MonitorIcon />Presencial e online</span>
          <span><StarIcon /><strong>{item.score}</strong> (demonstrativa)</span>
        </div>
        <div className="gpd-pro-tags">{tagsOf(item).map((tag) => <span className="gpd-pro-tag" key={tag}>{tag}</span>)}</div>
        <div className="gpd-pro-actions">
          {hero ? (
            <>
              <Button variant="bare" className="gpd-card-btn gpd-pro-btn" type="button" data-action="request-professional" data-id={item.id}>Solicitar contato <ArrowRightIcon /></Button>
              <Button variant="bare" className="gpd-pro-ghost gpd-pro-save" type="button" data-action="favorite" data-id={item.id} aria-pressed={favorite}>
                <BookmarkIcon filled={favorite} /> {favorite ? 'Perfil salvo' : 'Salvar perfil'}
              </Button>
            </>
          ) : (
            <>
              <a className="gpd-card-btn gpd-pro-btn" href={appHref(`/profissionais/${item.id}`)} aria-label={`Ver perfil de ${item.name}`}>Ver perfil <ArrowRightIcon /></a>
              <Button variant="bare" className="gpd-pro-ghost" type="button" data-action="request-professional" data-id={item.id}>Solicitar contato</Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
