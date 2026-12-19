import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import './category-badge.css';

/**
 * Categoria de um card (Decoração, Painéis, Metais...): badge fino e minimalista.
 * Padrão da plataforma para toda categoria que aparece em card ou janela.
 * `onPhoto` = sobre foto escura (cards de materiais).
 */
export default function CategoryBadge({ children, onPhoto = false, className }: { children: ReactNode; onPhoto?: boolean; className?: string }) {
  return <Badge variant="category" data-tone={onPhoto ? 'photo' : undefined} className={className}>{children}</Badge>;
}
