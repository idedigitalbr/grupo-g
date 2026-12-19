/* Três páginas de conteúdo completo, cada uma com layout próprio: serviço (dossiê escuro com linha do tempo),
   produto (ficha com galeria fixa e especificações) e dica (artigo de blog com índice). Servem tanto ao modal grande
   da loja quanto às páginas /produto/:id e /dicas/:id. */
import type { ElementType, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Lightbulb, Minus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CategoryBadge from '../CategoryBadge';
import { buildServiceContent } from '../../content/serviceContent';
import { buildProductContent } from '../../content/productContent';
import { buildTipArticle } from '../../content/tipContent';
import './detail-views.css';

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
const Title = ({ level, className, children }: { level: 1 | 2; className?: string; children: ReactNode }) => {
  const Tag: ElementType = level === 1 ? 'h1' : 'h2';
  return <Tag className={className}>{children}</Tag>;
};

function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="gdv-faq">
      {items.map((item, index) => (
        <div className="gdv-faq-item" key={item.q} data-open={open === index}>
          <button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? -1 : index)}>
            <span>{item.q}</span><ChevronDown aria-hidden="true" />
          </button>
          <div className="gdv-faq-a"><p>{item.a}</p></div>
        </div>
      ))}
    </div>
  );
}

/* ───────── Galeria: mosaico de 5 fotos (1 grande e 4 menores) com ampliação ───────── */
/* fora do sorteio: 04 (logotipo) e 16 (moedas), que não são fotos de ambiente */
const GALLERY_POOL = Array.from({ length: 21 }, (_, at) => String(at).padStart(2, '0')).filter((id) => id !== '04' && id !== '16');
export function galleryFor(seed: string, first?: string, count = 5): string[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  const url = (id: string) => `assets/img/stitch/photo-${id}.webp`;
  const photos: string[] = first ? [first] : [];
  for (let at = 0; photos.length < count && at < GALLERY_POOL.length; at += 1) {
    const photo = url(GALLERY_POOL[(hash + at * 4) % GALLERY_POOL.length]);
    if (!photos.includes(photo)) photos.push(photo);
  }
  return photos;
}

function Gallery({ title, photos, kicker = 'Fotos', sub = 'h3' }: { title: string; photos: string[]; kicker?: string; sub?: ElementType }) {
  const H = sub;
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); setOpen(null); }
      if (event.key === 'ArrowRight') setOpen((at) => ((at ?? 0) + 1) % photos.length);
      if (event.key === 'ArrowLeft') setOpen((at) => ((at ?? 0) - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, photos.length]);
  return (
    <section className="gdv-gallery" aria-label={title}>
      <p className="gdv-kicker">{kicker}</p>
      <H className="gdv-h">{title}</H>
      <div className="gdv-g-grid" data-count={photos.length}>
        {photos.map((photo, at) => (
          <button type="button" key={photo} aria-label={`Ampliar foto ${at + 1} de ${photos.length}`} onClick={() => setOpen(at)}><img src={photo} alt="" loading="lazy" /></button>
        ))}
      </div>
      {open !== null && (
        <div className="gdv-lightbox" role="dialog" aria-modal="true" aria-label={title} onClick={() => setOpen(null)}>
          <button type="button" className="gdv-lb-close" aria-label="Fechar foto" onClick={() => setOpen(null)}><X aria-hidden="true" /></button>
          <button type="button" className="gdv-lb-nav gdv-lb-prev" aria-label="Foto anterior" onClick={(event) => { event.stopPropagation(); setOpen((open - 1 + photos.length) % photos.length); }}><ChevronLeft aria-hidden="true" /></button>
          <img src={photos[open]} alt={`Foto ${open + 1} de ${photos.length}`} onClick={(event) => event.stopPropagation()} />
          <button type="button" className="gdv-lb-nav gdv-lb-next" aria-label="Próxima foto" onClick={(event) => { event.stopPropagation(); setOpen((open + 1) % photos.length); }}><ChevronRight aria-hidden="true" /></button>
          <span className="gdv-lb-count">{open + 1} / {photos.length}</span>
        </div>
      )}
    </section>
  );
}
const Quote = ({ storeId, onAction, contact = 'request-store-contact', children = 'Solicitar orçamento' }: { storeId?: string; onAction?: () => void; contact?: string; children?: ReactNode }) => (
  <Button variant="bare" type="button" className="gdv-cta" data-action={contact} data-id={storeId} onClick={onAction}>
    <span>{children}</span><ArrowRight aria-hidden="true" />
  </Button>
);

/* ───────── Serviço: dossiê escuro, linha do tempo, incluso/não incluso, referências ───────── */
export type ViewProps = { title: string; eyebrow: string; text: string; image: string; level?: 1 | 2; storeId?: string; onAction?: () => void; contact?: string; owner?: 'loja' | 'profissional' };

export function ServiceView({ title, eyebrow, text, image, level = 2, storeId, onAction, contact, owner = 'loja' }: ViewProps) {
  const H: ElementType = level === 1 ? 'h2' : 'h3';
  const c = buildServiceContent({ title, eyebrow, description: text });
  return (
    <div className="gdv gdv-service">
      <header className="gdv-s-hero">
        <div className="gdv-s-hero-copy">
          <CategoryBadge>{c.familyLabel}</CategoryBadge>
          <Title level={level} className="gdv-s-title">{title}</Title>
          <p className="gdv-lead">{c.lead}</p>
          <ul className="gdv-chips">{c.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
          <Quote storeId={storeId} onAction={onAction} contact={contact} />
        </div>
        <img className="gdv-s-hero-img" src={image} alt={title} />
      </header>
      <dl className="gdv-s-facts">{c.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>

      <section className="gdv-block">
        <p className="gdv-kicker">Passo a passo</p><H className="gdv-h">Como o serviço acontece</H>
        <ol className="gdv-s-timeline">
          {c.steps.map((step, index) => (
            <li key={step.title}><span className="gdv-s-num">{index + 1}</span><div><strong>{step.title}</strong><p>{step.text}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="gdv-block gdv-s-scope">
        <div>
          <p className="gdv-kicker">Escopo</p><H className="gdv-h">O que está incluso</H>
          <ul className="gdv-s-check">{c.included.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
        </div>
        <aside>
          <h4>Não está incluso</h4>
          <ul>{c.excluded.map((item) => <li key={item}><Minus aria-hidden="true" />{item}</li>)}</ul>
          <p>Qualquer item fora do escopo pode ser orçado à parte {owner === 'loja' ? 'pela loja' : 'pelo profissional'}.</p>
        </aside>
      </section>

      <Gallery sub={H} title="Galeria do serviço" photos={galleryFor(title, image)} kicker="Veja o trabalho" />

      <section className="gdv-block">
        <p className="gdv-kicker">Perfil</p><H className="gdv-h">Para quem é este serviço</H>
        <div className="gdv-s-audience">{c.audience.map((item) => <article key={item.title}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div>
      </section>

      <section className="gdv-block">
        <p className="gdv-kicker">Inspiração</p><H className="gdv-h">Trabalhos de referência</H>
        <div className="gdv-s-refs">
          {c.references.map((ref) => (
            <figure key={ref.title}><img src={`${import.meta.env.BASE_URL}${ref.image}`} alt="" loading="lazy" /><figcaption><strong>{ref.title}</strong><span>{ref.meta}</span></figcaption></figure>
          ))}
        </div>
        <p className="gdv-note">Imagens ilustrativas de demonstração.</p>
      </section>

      <section className="gdv-block"><p className="gdv-kicker">Dúvidas</p><H className="gdv-h">Perguntas frequentes</H><Faq items={c.faq} /></section>

      <section className="gdv-s-cta"><div><H>Vamos conversar sobre o seu projeto?</H><p>{c.closing}</p></div><Quote storeId={storeId} onAction={onAction} contact={contact} /></section>
    </div>
  );
}

/* ───────── Produto: galeria + painel fixo, abas de seção, especificações e materiais ───────── */
export type ProductViewProps = ViewProps & { productId?: string; selected?: boolean; gallery?: string[]; related?: ReactNode; storeName?: string };

const PRODUCT_SECTIONS = [['descricao', 'Descrição'], ['caracteristicas', 'Características'], ['especificacoes', 'Especificações'], ['galeria', 'Galeria'], ['materiais', 'Materiais'], ['aplicacoes', 'Aplicações'], ['cuidados', 'Cuidados'], ['duvidas', 'Dúvidas']];

export function ProductView({ title, eyebrow, text, image, level = 2, storeId, onAction, contact, owner = 'loja', productId, selected = false, gallery, related, storeName }: ProductViewProps) {
  const H: ElementType = level === 1 ? 'h2' : 'h3';
  const c = buildProductContent({ title, category: eyebrow, description: text });
  const photos = gallery?.length ? gallery : [image];
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState('descricao');
  const uid = (name: string) => `gdv-p-${name}`;
  return (
    <div className="gdv gdv-product">
      <div className="gdv-p-top">
        <div className="gdv-p-gallery">
          <img className="gdv-p-main" src={photos[index] ?? image} alt={title} />
          {photos.length > 1 && (
            <div className="gdv-p-thumbs">
              {photos.map((photo, at) => (
                <button type="button" key={`${photo}-${at}`} aria-label={`Imagem ${at + 1}`} aria-pressed={at === index} onClick={() => setIndex(at)}><img src={photo} alt="" /></button>
              ))}
            </div>
          )}
        </div>
        <div className="gdv-p-info">
          <CategoryBadge>{eyebrow}</CategoryBadge>
          <Title level={level} className="gdv-p-title">{title}</Title>
          {storeName && <p className="gdv-p-store">Disponível em {storeName}</p>}
          <p className="gdv-p-summary">{c.intro[0]}</p>
          <ul className="gdv-p-bullets">{c.highlights.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
          <p className="gdv-p-price">Valor sob consulta. {owner === 'loja' ? 'A loja' : 'O profissional'} envia o orçamento para o seu projeto.</p>
          <div className="gdv-p-actions">
            <Quote storeId={storeId} onAction={onAction} contact={contact} />
            {productId && <Button variant="bare" type="button" className="gdv-ghost" data-action="pg-add" data-id={productId} aria-pressed={selected}>{selected ? 'Na seleção ✓' : 'Adicionar à seleção'}</Button>}
          </div>
        </div>
      </div>

      <div className="gdv-p-tabs" role="tablist" aria-label="Seções da ficha">
        {PRODUCT_SECTIONS.map(([id, label]) => <button type="button" role="tab" id={uid(`tab-${id}`)} key={id} aria-selected={tab === id} aria-controls={uid(id)} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      <section className="gdv-p-sec" id={uid('descricao')} role="tabpanel" aria-labelledby={uid('tab-descricao')} hidden={tab !== 'descricao'}><H className="gdv-h">Sobre o produto</H>{c.intro.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>

      <section className="gdv-p-sec" id={uid('caracteristicas')} role="tabpanel" aria-labelledby={uid('tab-caracteristicas')} hidden={tab !== 'caracteristicas'}>
        <H className="gdv-h">Características</H>
        <div className="gdv-p-cards">{c.highlights.map((item, at) => <article key={item}><span>{String(at + 1).padStart(2, '0')}</span><strong>{item}</strong></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('especificacoes')} role="tabpanel" aria-labelledby={uid('tab-especificacoes')} hidden={tab !== 'especificacoes'}>
        <H className="gdv-h">Especificações técnicas</H>
        <table className="gdv-p-specs"><tbody>{c.specs.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.value}</td></tr>)}</tbody></table>
      </section>

      <section className="gdv-p-sec" id={uid('galeria')} role="tabpanel" aria-labelledby={uid('tab-galeria')} hidden={tab !== 'galeria'}><Gallery sub={H} title="Galeria do produto" photos={galleryFor(title, photos[0])} kicker="Fotos" /></section>

      <section className="gdv-p-sec" id={uid('materiais')} role="tabpanel" aria-labelledby={uid('tab-materiais')} hidden={tab !== 'materiais'}>
        <H className="gdv-h">Materiais e acabamentos</H>
        <div className="gdv-p-swatches">{c.materials.map((item) => <article key={item.name}><span style={{ background: item.tone }} aria-hidden="true" /><strong>{item.name}</strong><p>{item.note}</p></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('aplicacoes')} role="tabpanel" aria-labelledby={uid('tab-aplicacoes')} hidden={tab !== 'aplicacoes'}>
        <H className="gdv-h">Onde usar</H>
        <div className="gdv-p-apps">{c.applications.map((item) => <article key={item.title}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('cuidados')} role="tabpanel" aria-labelledby={uid('tab-cuidados')} hidden={tab !== 'cuidados'}>
        <H className="gdv-h">Cuidados e manutenção</H>
        <ul className="gdv-p-care">{c.care.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <section className="gdv-p-sec" id={uid('duvidas')} role="tabpanel" aria-labelledby={uid('tab-duvidas')} hidden={tab !== 'duvidas'}><H className="gdv-h">Perguntas frequentes</H><Faq items={c.faq} /></section>

      {related && <section className="gdv-p-sec"><H className="gdv-h">Produtos relacionados</H>{related}</section>}
      <p className="gdv-note">Imagens e textos demonstrativos; negociação direta com a loja.</p>
    </div>
  );
}

/* ───────── Dica: artigo de blog, coluna estreita, índice lateral, citação e checklist ───────── */
export type TipViewProps = { id: string; title: string; text: string; image: string; level?: 1 | 2; related?: { id: string; title: string; image: string }[]; onAction?: () => void };

export function TipView({ id, title, text, image, level = 2, related = [], onAction }: TipViewProps) {
  const H: ElementType = level === 1 ? 'h2' : 'h3';
  const a = buildTipArticle({ id, title, text });
  const uid = (name: string) => `gdv-t-${name}`;
  return (
    <article className="gdv gdv-tip">
      <header className="gdv-t-head">
        <p className="gdv-kicker">Guia G+ · Dicas e conteúdos</p>
        <Title level={level} className="gdv-t-title">{title}</Title>
        <p className="gdv-t-by"><strong>{a.author}</strong> · {a.role}<span aria-hidden="true"> · </span><span>{a.date}</span><span aria-hidden="true"> · </span><span className="gdv-t-time"><Clock aria-hidden="true" />{a.readMin} min de leitura</span></p>
      </header>
      <img className="gdv-t-cover" src={image} alt="" />

      <div className="gdv-t-layout">
        <nav className="gdv-t-toc" aria-label="Neste artigo">
          <strong>Neste artigo</strong>
          <ol>
            {a.sections.map((section) => <li key={section.id}><button type="button" onClick={() => scrollToId(uid(section.id))}>{section.title}</button></li>)}
            <li><button type="button" onClick={() => scrollToId(uid('checklist'))}>Checklist rápido</button></li>
          </ol>
        </nav>
        <div className="gdv-t-body">
          <p className="gdv-t-lead">{a.lead}</p>
          {a.sections.map((section, at) => (
            <section key={section.id} id={uid(section.id)}>
              <H>{section.title}</H>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {at === 0 && <blockquote>{a.quote}</blockquote>}
            </section>
          ))}
          <aside className="gdv-t-callout"><Lightbulb aria-hidden="true" /><div><strong>{a.callout.title}</strong><p>{a.callout.text}</p></div></aside>
          <section id={uid('checklist')} className="gdv-t-check">
            <H>Checklist rápido</H>
            <ul>{a.checklist.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
          </section>
          <footer className="gdv-t-author">
            <span aria-hidden="true">{a.author.slice(0, 1)}</span>
            <div><strong>{a.author}</strong><p>{a.role}. Conteúdo editorial ilustrativo; consulte um profissional para orientações específicas.</p></div>
          </footer>
        </div>
      </div>

      <Gallery sub={H} title="Galeria da dica" photos={galleryFor(id, image)} kicker="Imagens do artigo" />

      {related.length > 0 && (
        <section className="gdv-t-related">
          <H>Leia também</H>
          <div>{related.map((tip) => <a key={tip.id} href={`#/dicas/${tip.id}`} onClick={onAction}><img src={tip.image} alt="" loading="lazy" /><strong>{tip.title}</strong></a>)}</div>
        </section>
      )}
    </article>
  );
}
