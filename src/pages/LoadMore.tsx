import { useState } from 'react';
import './load-more.css';
import { Button } from '@/components/ui/button';

/** Padrão da plataforma: toda lista mostra 18 cards de início e o "Ver mais" carrega os próximos 18 abaixo (nunca paginação). */
export const LIST_PAGE_SIZE = 18;

/**
 * Corta a lista em blocos de LIST_PAGE_SIZE.
 * Quando `resetKey` muda (filtro, busca, ordenação), a lista volta para o primeiro bloco.
 */
export function useLoadMore<T>(items: T[], resetKey = '', pageSize = LIST_PAGE_SIZE) {
  const { limit, more } = useListLimit(resetKey, pageSize);
  return {
    shown: items.slice(0, limit),
    hasMore: items.length > limit,
    more,
  };
}

/** Só o limite atual, para telas que montam a lista depois de retornos antecipados (hooks precisam vir antes). */
export function useListLimit(resetKey = '', pageSize = LIST_PAGE_SIZE) {
  const [state, setState] = useState({ key: resetKey, limit: pageSize });
  const limit = state.key === resetKey ? state.limit : pageSize;
  return { limit, more: () => setState({ key: resetKey, limit: limit + pageSize }) };
}

export function LoadMoreButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="g-load-more">
      <Button variant="bare" type="button" className="g-load-more-btn" onClick={onClick}>
        <span>Ver mais</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Button>
    </div>
  );
}
