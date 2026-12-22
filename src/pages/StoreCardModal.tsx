/* Janela grande dos cards da loja: página completa com rolagem, no layout do tipo do card
   (serviço, produto ou dica). O cliente lê tudo sem sair da loja. */
import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Dialog, DialogClose, DialogDescription, DialogTitle } from '../components/ui/dialog';
import { ProductView, ServiceView, TipView } from '../components/detail/DetailViews';
import { photoUrl, tips } from './TipsPage';
import './store-card-modal.css';

export type CardDetail = {
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  /** produto cadastrado: permite juntar à seleção de orçamento */
  productId?: string;
  /** tipo do conteúdo; se faltar, é deduzido pela categoria */
  kind?: 'service' | 'product' | 'tip';
};

type Props = {
  detail: CardDetail | null;
  storeId: string;
  selection: string[];
  onClose: () => void;
  /** perfil do arquiteto: troca a ação do botão de orçamento e o texto 'a loja' */
  contact?: string;
  owner?: 'loja' | 'profissional';
};

const SERVICE_TYPES = ['serviço', 'servico', 'projeto', 'consultoria', 'obra', 'reformas', 'instalação'];

export const kindOf = (detail: CardDetail): 'service' | 'product' | 'tip' => {
  if (detail.kind) return detail.kind;
  const eyebrow = detail.eyebrow.toLowerCase();
  if (eyebrow.startsWith('guia')) return 'tip';
  return SERVICE_TYPES.includes(eyebrow) ? 'service' : 'product';
};

export default function StoreCardModal({ detail, storeId, selection, onClose, contact, owner }: Props) {
  const selected = detail?.productId ? selection.includes(detail.productId) : false;
  const kind = detail ? kindOf(detail) : 'product';
  const tip = detail ? tips.find((item) => item.title === detail.title) : undefined;
  const view = detail && (
    kind === 'tip' && tip
      ? <TipView id={tip.id} title={tip.title} text={tip.text} image={photoUrl(tip.photo)} onAction={onClose}
          related={tips.filter((item) => item.id !== tip.id).slice(0, 3).map((item) => ({ id: item.id, title: item.title, image: photoUrl(item.photo) }))} />
      : kind === 'service'
        ? <ServiceView title={detail.title} eyebrow={detail.eyebrow} text={detail.text} image={detail.image} storeId={storeId} onAction={onClose} contact={contact} owner={owner} />
        : <ProductView title={detail.title} eyebrow={detail.eyebrow} text={detail.text} image={detail.image} storeId={storeId} onAction={onClose} contact={contact} owner={owner} productId={detail.productId} selected={selected} />
  );

  return (
    <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {detail && (
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="gcm-backdrop" />
          <DialogPrimitive.Content className="gcm" data-kind={kind}>
            <DialogClose className="gcm-close lg-glass" aria-label="Fechar"><X aria-hidden="true" /></DialogClose>
            <DialogTitle className="sr-only">{detail.title}</DialogTitle>
            <DialogDescription className="sr-only">{detail.text}</DialogDescription>
            <div className="gcm-scroll">{view}</div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </Dialog>
  );
}
