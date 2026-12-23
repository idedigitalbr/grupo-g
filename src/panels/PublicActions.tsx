/* eslint-disable @typescript-eslint/no-explicit-any -- registros de demonstração, sem esquema fixo até o backend existir */
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { runAction, type Go } from './actions';
import { publishedProducts } from './demoEngine';
import { useEngine, type Engine } from './engine';
import Overlays, { type Overlay } from './Overlays';

/**
 * Botões `data-action` das telas públicas (seleção, comparação, favoritos e janelas).
 * Os painéis tratam os próprios cliques e não deixam o evento chegar até aqui.
 */
export function runPublicAction(engine: Engine, action: string, id: string, extra: DOMStringMap, go: Go, open: (overlay: Overlay) => void) {
  const state = engine.state as any;
  switch (action) {
    case 'pg-add':
    case 'pg-compare': {
      const key = action === 'pg-add' ? 'quoteSelection' : 'compareItems';
      state[key] = state[key] || [];
      if (state[key].includes(id)) {
        state[key] = state[key].filter((item: string) => item !== id);
        engine.toast('Item removido.');
      } else {
        if (key === 'compareItems' && state[key].length >= 4) { engine.toast('Compare até quatro itens por vez.', 'error'); return; }
        if (!publishedProducts().some((item) => item.id === id)) return;
        state[key].push(id);
        engine.toast(key === 'quoteSelection' ? 'Item adicionado à seleção.' : 'Item adicionado à comparação.');
      }
      break;
    }
    case 'favorite': {
      const saved = state.favorites.includes(id);
      state.favorites = saved ? state.favorites.filter((item: string) => item !== id) : [...state.favorites, id];
      engine.toast(saved ? 'Removido dos favoritos.' : 'Adicionado aos favoritos.');
      break;
    }
    case 'pg-product-image':
      state.productGallery = { ...state.productGallery, [id]: Number(extra.index) };
      break;
    case 'request-professional':
      state.projectDraft = { ...state.projectDraft, recipients: [id] };
      state.projectStep = 1;
      engine.commit();
      engine.toast('Profissional selecionado. Complete o briefing para enviar a solicitação.');
      go('/painel/cliente/projetos/novo');
      return;
    case 'event-public-rsvp': runAction(engine, 'event-rsvp', id, go); return;
    case 'role-menu':
    case 'open-role-from-benefit': open({ name: 'role-menu', id: '' }); return;
    case 'request-store-contact':
    case 'pg-copy-coupon': open({ name: action, id }); return;
    default: return;
  }
  engine.commit();
}

export default function PublicActions() {
  const engine = useEngine()!;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [overlay, setOverlay] = useState<Overlay | null>(null);

  useEffect(() => {
    setOverlay(null);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      runPublicAction(engine, target.dataset.action ?? '', target.dataset.id ?? '', target.dataset, navigate, setOverlay);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [engine, navigate]);

  return <Overlays engine={engine} overlay={overlay} go={navigate} onClose={() => setOverlay(null)} />;
}
