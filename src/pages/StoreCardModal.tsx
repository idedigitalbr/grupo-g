/* Janela de detalhes dos cards da loja: o cliente vê mais sem sair da página. */
import { ArrowRight, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Dialog, DialogClose, DialogDescription, DialogTitle } from '../components/ui/dialog';
import './store-card-modal.css';
import { Button } from '@/components/ui/button';

export type CardDetail = {
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  price?: string;
  /** produto cadastrado: permite juntar à seleção de orçamento */
  productId?: string;
};

type Props = {
  detail: CardDetail | null;
  storeId: string;
  selection: string[];
  onClose: () => void;
};

export default function StoreCardModal({ detail, storeId, selection, onClose }: Props) {
  const selected = detail?.productId ? selection.includes(detail.productId) : false;

  return (
    <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {detail && (
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="gcm-backdrop" />
          <DialogPrimitive.Content className="gcm">
            <DialogClose className="gcm-close" aria-label="Fechar"><X aria-hidden="true" /></DialogClose>
            <img className="gcm-photo" src={detail.image} alt={detail.title} />
            <div className="gcm-body">
              <p className="gcm-kicker">{detail.eyebrow}</p>
              <DialogTitle className="gcm-title">{detail.title}</DialogTitle>
              <DialogDescription className="gcm-text">{detail.text}</DialogDescription>
              {detail.price && <strong className="gcm-price">{detail.price}</strong>}
              <div className="gcm-actions">
                <Button variant="bare" type="button" className="gcm-gold" data-action="request-store-contact" data-id={storeId} onClick={onClose}>
                  <span>Solicitar orçamento</span>
                  <ArrowRight aria-hidden="true" />
                </Button>
                {detail.productId && (
                  <Button variant="bare" type="button" className="gcm-ghost" data-action="pg-add" data-id={detail.productId} aria-pressed={selected}>
                    {selected ? 'Na seleção ✓' : 'Adicionar à seleção'}
                  </Button>
                )}
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </Dialog>
  );
}
