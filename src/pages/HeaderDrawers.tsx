import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { assetUrl, type DemoSnapshot } from './useDemoData';
import './header-panels.css';
import { Button } from '@/components/ui/button';
import { appHref } from '@/lib/routes';

/* Painéis laterais do header: "Sua lista / Carrinho de cotação" e "Seus favoritos".
   Abrem pela direita, fecham no X, no fundo escuro ou com Esc. Ficam num portal no
   <body> para não herdar o transform do header que some ao rolar. */

export type DrawerKind = 'quote' | 'favorites';

export function QuoteIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7V6a3 3 0 0 1 6 0v1" /><path d="M9.5 12h5" /><path d="M9.5 15.5h3" /></svg>;
}

export function HeartIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" /></svg>;
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>;
}

type DrawerItem = { id: string; name: string; detail: string; img: string; href: string };

function quoteItems(data: DemoSnapshot | null): DrawerItem[] {
  if (!data) return [];
  return data.quoteSelection.flatMap((id) => {
    const product = data.products.find((item) => item.id === id);
    if (!product) return [];
    const store = data.stores.find((item) => item.id === product.store);
    return [{ id, name: product.name, detail: store?.name || 'Loja parceira', img: product.img, href: appHref(`/produto/${id}`) }];
  });
}

function favoriteItems(data: DemoSnapshot | null): DrawerItem[] {
  if (!data) return [];
  return data.favorites.flatMap((id) => {
    const professional = data.professionals.find((item) => item.id === id);
    if (professional) return [{ id, name: professional.name, detail: professional.role || 'Arquiteto', img: professional.img, href: appHref(`/profissionais/${id}`) }];
    const store = data.stores.find((item) => item.id === id);
    if (store) return [{ id, name: store.name, detail: store.segment || 'Loja', img: store.img, href: appHref(`/lojas/${id}`) }];
    const product = data.products.find((item) => item.id === id);
    if (product) return [{ id, name: product.name, detail: product.category || 'Produto', img: product.img, href: appHref(`/produto/${id}`) }];
    return [];
  });
}

function Drawer({ title, eyebrow, onClose, children, footer }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return createPortal(<div className="ghp-drawer-root">
    <div className="ghp-backdrop" onClick={onClose} aria-hidden="true" />
    <aside className="ghp-drawer lg-glass" role="dialog" aria-modal="true" aria-label={title}>
      <header className="ghp-drawer-head">
        <div>
          <span className="ghp-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <Button variant="bare" ref={closeRef} type="button" className="ghp-close lg-glass lg-glass--flat" aria-label="Fechar" onClick={onClose}><CloseIcon /></Button>
      </header>
      <div className="ghp-drawer-body">{children}</div>
      {footer && <footer className="ghp-drawer-foot">{footer}</footer>}
    </aside>
  </div>, document.body);
}

function EmptyState({ icon, title, copy, cta, href, onClose }: { icon: ReactNode; title: string; copy: string; cta: string; href: string; onClose: () => void }) {
  return <div className="ghp-empty">
    <span className="ghp-empty-icon">{icon}</span>
    <strong>{title}</strong>
    <p>{copy}</p>
    <a className="ghp-btn ghp-btn-primary" href={href} onClick={onClose}>{cta}</a>
  </div>;
}

function ItemList({ items, removeAction, removeLabel, onClose }: { items: DrawerItem[]; removeAction: string; removeLabel: string; onClose: () => void }) {
  return <ul className="ghp-list">
    {items.map((item) => <li key={item.id} className="ghp-item">
      <img src={assetUrl(item.img)} alt="" loading="lazy" />
      <a href={item.href} onClick={onClose}>
        <strong>{item.name}</strong>
        <span>{item.detail}</span>
      </a>
      <Button variant="bare" type="button" className="ghp-remove" data-action={removeAction} data-id={item.id} aria-label={`${removeLabel} ${item.name}`}><CloseIcon /></Button>
    </li>)}
  </ul>;
}

export function QuoteDrawer({ data, onClose }: { data: DemoSnapshot | null; onClose: () => void }) {
  const items = quoteItems(data);
  return <Drawer
    eyebrow="Sua lista"
    title="Carrinho de cotação"
    onClose={onClose}
    footer={items.length ? <>
      <p className="ghp-note">Sem pagamento aqui: enviamos sua lista às lojas e elas respondem com as condições.</p>
      <a className="ghp-btn ghp-btn-primary ghp-btn-block" href={appHref('/selecao')} onClick={onClose}>Solicitar cotação ({items.length})</a>
      <a className="ghp-btn ghp-btn-ghost ghp-btn-block" href={appHref('/catalogo')} onClick={onClose}>Continuar explorando</a>
    </> : undefined}
  >
    {items.length
      ? <ItemList items={items} removeAction="pg-add" removeLabel="Remover da cotação:" onClose={onClose} />
      : <EmptyState
        icon={<QuoteIcon />}
        title="Sua lista de cotação está vazia"
        copy="Adicione produtos do catálogo para montar sua lista e pedir uma cotação às lojas."
        cta="Ver catálogo"
        href={appHref('/catalogo')}
        onClose={onClose}
      />}
  </Drawer>;
}

export function FavoritesDrawer({ data, onClose }: { data: DemoSnapshot | null; onClose: () => void }) {
  const items = favoriteItems(data);
  return <Drawer
    eyebrow="Seus salvos"
    title="Favoritos"
    onClose={onClose}
    footer={items.length ? <a className="ghp-btn ghp-btn-ghost ghp-btn-block" href={appHref('/painel/cliente/favoritos')} onClick={onClose}>Ver todos os favoritos</a> : undefined}
  >
    {items.length
      ? <ItemList items={items} removeAction="favorite" removeLabel="Remover dos favoritos:" onClose={onClose} />
      : <EmptyState
        icon={<HeartIcon />}
        title="Nenhum favorito ainda"
        copy="Toque no coração de lojas, arquitetos e produtos para guardar tudo aqui."
        cta="Explorar lojas"
        href={appHref('/lojas')}
        onClose={onClose}
      />}
  </Drawer>;
}
