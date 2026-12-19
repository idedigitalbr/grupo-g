/* Três páginas de conteúdo completo, cada uma com layout próprio: serviço (dossiê escuro com linha do tempo),
   produto (ficha com galeria fixa e especificações) e dica (artigo de blog com índice). Servem tanto ao modal grande
   da loja quanto às páginas /produto/:id e /dicas/:id. */
import type { ElementType, ReactNode } from 'react';
import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, Clock, Lightbulb, Minus } from 'lucide-react';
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

const Quote = ({ storeId, onAction, children = 'Solicitar orçamento' }: { storeId?: string; onAction?: () => void; children?: ReactNode }) => (
  <Button variant="bare" type="button" className="gdv-cta" data-action="request-store-contact" data-id={storeId} onClick={onAction}>
    <span>{children}</span><ArrowRight aria-hidden="true" />
  </Button>
);

/* ───────── Serviço: dossiê escuro, linha do tempo, incluso/não incluso, referências ───────── */
export type ViewProps = { title: string; eyebrow: string; text: string; image: string; level?: 1 | 2; storeId?: string; onAction?: () => void };

export function ServiceView({ title, eyebrow, text, image, level = 2, storeId, onAction }: ViewProps) {
  const c = buildServiceContent({ title, eyebrow, description: text });
  return (
    <div className="gdv gdv-service">
      <header className="gdv-s-hero">
        <div className="gdv-s-hero-copy">
          <CategoryBadge>{c.familyLabel}</CategoryBadge>
          <Title level={level} className="gdv-s-title">{title}</Title>
          <p className="gdv-lead">{c.lead}</p>
          <ul className="gdv-chips">{c.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
          <Quote storeId={storeId} onAction={onAction} />
        </div>
        <img className="gdv-s-hero-img" src={image} alt={title} />
      </header>
      <dl className="gdv-s-facts">{c.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>

      <section className="gdv-block">
        <p className="gdv-kicker">Passo a passo</p><h3 className="gdv-h">Como o serviço acontece</h3>
        <ol className="gdv-s-timeline">
          {c.steps.map((step, index) => (
            <li key={step.title}><span className="gdv-s-num">{index + 1}</span><div><strong>{step.title}</strong><p>{step.text}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="gdv-block gdv-s-scope">
        <div>
          <p className="gdv-kicker">Escopo</p><h3 className="gdv-h">O que está incluso</h3>
          <ul className="gdv-s-check">{c.included.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
        </div>
        <aside>
          <h4>Não está incluso</h4>
          <ul>{c.excluded.map((item) => <li key={item}><Minus aria-hidden="true" />{item}</li>)}</ul>
          <p>Qualquer item fora do escopo pode ser orçado à parte pela loja.</p>
        </aside>
      </section>

      <section className="gdv-block">
        <p className="gdv-kicker">Perfil</p><h3 className="gdv-h">Para quem é este serviço</h3>
        <div className="gdv-s-audience">{c.audience.map((item) => <article key={item.title}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div>
      </section>

      <section className="gdv-block">
        <p className="gdv-kicker">Inspiração</p><h3 className="gdv-h">Trabalhos de referência</h3>
        <div className="gdv-s-refs">
          {c.references.map((ref) => (
            <figure key={ref.title}><img src={`${import.meta.env.BASE_URL}${ref.image}`} alt="" loading="lazy" /><figcaption><strong>{ref.title}</strong><span>{ref.meta}</span></figcaption></figure>
          ))}
        </div>
        <p className="gdv-note">Imagens ilustrativas de demonstração.</p>
      </section>

      <section className="gdv-block"><p className="gdv-kicker">Dúvidas</p><h3 className="gdv-h">Perguntas frequentes</h3><Faq items={c.faq} /></section>

      <section className="gdv-s-cta"><div><h3>Vamos conversar sobre o seu projeto?</h3><p>{c.closing}</p></div><Quote storeId={storeId} onAction={onAction} /></section>
    </div>
  );
}

/* ───────── Produto: galeria + painel fixo, abas de seção, especificações e materiais ───────── */
export type ProductViewProps = ViewProps & { productId?: string; selected?: boolean; gallery?: string[]; related?: ReactNode; storeName?: string };

const PRODUCT_SECTIONS = [['descricao', 'Descrição'], ['caracteristicas', 'Características'], ['especificacoes', 'Especificações'], ['materiais', 'Materiais'], ['aplicacoes', 'Aplicações'], ['cuidados', 'Cuidados'], ['duvidas', 'Dúvidas']];

export function ProductView({ title, eyebrow, text, image, level = 2, storeId, onAction, productId, selected = false, gallery, related, storeName }: ProductViewProps) {
  const c = buildProductContent({ title, category: eyebrow, description: text });
  const photos = gallery?.length ? gallery : [image];
  const [index, setIndex] = useState(0);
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
          <p className="gdv-p-price">Valor sob consulta. A loja envia o orçamento para o seu projeto.</p>
          <div className="gdv-p-actions">
            <Quote storeId={storeId} onAction={onAction} />
            {productId && <Button variant="bare" type="button" className="gdv-ghost" data-action="pg-add" data-id={productId} aria-pressed={selected}>{selected ? 'Na seleção ✓' : 'Adicionar à seleção'}</Button>}
          </div>
        </div>
      </div>

      <nav className="gdv-p-tabs" aria-label="Seções da ficha">
        {PRODUCT_SECTIONS.map(([id, label]) => <button type="button" key={id} onClick={() => scrollToId(uid(id))}>{label}</button>)}
      </nav>

      <section className="gdv-p-sec" id={uid('descricao')}><h3 className="gdv-h">Sobre o produto</h3>{c.intro.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>

      <section className="gdv-p-sec" id={uid('caracteristicas')}>
        <h3 className="gdv-h">Características</h3>
        <div className="gdv-p-cards">{c.highlights.map((item, at) => <article key={item}><span>{String(at + 1).padStart(2, '0')}</span><strong>{item}</strong></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('especificacoes')}>
        <h3 className="gdv-h">Especificações técnicas</h3>
        <table className="gdv-p-specs"><tbody>{c.specs.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.value}</td></tr>)}</tbody></table>
      </section>

      <section className="gdv-p-sec" id={uid('materiais')}>
        <h3 className="gdv-h">Materiais e acabamentos</h3>
        <div className="gdv-p-swatches">{c.materials.map((item) => <article key={item.name}><span style={{ background: item.tone }} aria-hidden="true" /><strong>{item.name}</strong><p>{item.note}</p></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('aplicacoes')}>
        <h3 className="gdv-h">Onde usar</h3>
        <div className="gdv-p-apps">{c.applications.map((item) => <article key={item.title}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div>
      </section>

      <section className="gdv-p-sec" id={uid('cuidados')}>
        <h3 className="gdv-h">Cuidados e manutenção</h3>
        <ul className="gdv-p-care">{c.care.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <section className="gdv-p-sec" id={uid('duvidas')}><h3 className="gdv-h">Perguntas frequentes</h3><Faq items={c.faq} /></section>

      {related && <section className="gdv-p-sec"><h3 className="gdv-h">Produtos relacionados</h3>{related}</section>}
      <p className="gdv-note">Imagens e textos demonstrativos; negociação direta com a loja.</p>
    </div>
  );
}

/* ───────── Dica: artigo de blog, coluna estreita, índice lateral, citação e checklist ───────── */
export type TipViewProps = { id: string; title: string; text: string; image: string; level?: 1 | 2; related?: { id: string; title: string; image: string }[]; onAction?: () => void };

export function TipView({ id, title, text, image, level = 2, related = [], onAction }: TipViewProps) {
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
              <h3>{section.title}</h3>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {at === 0 && <blockquote>{a.quote}</blockquote>}
            </section>
          ))}
          <aside className="gdv-t-callout"><Lightbulb aria-hidden="true" /><div><strong>{a.callout.title}</strong><p>{a.callout.text}</p></div></aside>
          <section id={uid('checklist')} className="gdv-t-check">
            <h3>Checklist rápido</h3>
            <ul>{a.checklist.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
          </section>
          <footer className="gdv-t-author">
            <span aria-hidden="true">{a.author.slice(0, 1)}</span>
            <div><strong>{a.author}</strong><p>{a.role}. Conteúdo editorial ilustrativo; consulte um profissional para orientações específicas.</p></div>
          </footer>
        </div>
      </div>

      {related.length > 0 && (
        <section className="gdv-t-related">
          <h3>Leia também</h3>
          <div>{related.map((tip) => <a key={tip.id} href={`#/dicas/${tip.id}`} onClick={onAction}><img src={tip.image} alt="" loading="lazy" /><strong>{tip.title}</strong></a>)}</div>
        </section>
      )}
    </article>
  );
}
