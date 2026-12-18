import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { runAction, type Go } from './actions';
import type { Engine, Role } from './engine';
import { modalConfig, type ModalConfig } from './modals';
import ProfileForm from './ProfileForm';
import { Icon } from './ui';

export type Overlay = { name: string; id: string };

/** Janela (Dialog do shadcn/ui) com o visual dos modais do G+; fecha no X, no fundo ou com Esc. */
function Modal({ engine, label, className = '', onClose, children }: { engine: Engine; label?: string; className?: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className={className} aria-describedby={undefined}>
        {label && <DialogTitle className="sr-only">{label}</DialogTitle>}
        <DialogClose className="modal-close float-right" aria-label="Fechar"><Icon engine={engine} name="x" /></DialogClose>
        {children}
      </DialogContent>
    </Dialog>
  );
}
function FormModal({ engine, config, onClose }: { engine: Engine; config: ModalConfig; onClose: () => void }) {
  return (
    <Modal engine={engine} onClose={onClose}>
      <div className="modal-top"><div><span className="section-kicker">G+ · AÇÃO DEMONSTRATIVA</span><DialogTitle className="display text-2xl text-gplus-plum mt-2">{config.title}</DialogTitle><p className="text-xs text-gray-500 mt-2 leading-5">{config.desc}</p></div></div>
      <ProfileForm engine={engine} type="modal" fields={config.fields} formClass="modal-form" onSave={(data) => { if (config.submit(data) !== false) onClose(); }}
        actions={<div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar <Icon engine={engine} name="check" /></Button></div>} />
    </Modal>
  );
}

const ROLE_ICONS: Record<Role, string> = { cliente: 'user-round', profissional: 'drafting-compass', lojista: 'store', parceiro: 'gift', colaborador: 'badge-percent', admin: 'shield-check' };

export default function Overlays({ engine, overlay, go, onClose }: { engine: Engine; overlay: Overlay | null; go: Go; onClose: () => void }) {
  if (!overlay) return null;
  if (overlay.name === 'role-menu') {
    return (
      <Modal engine={engine} className="role-modal" onClose={onClose}>
        <div className="modal-top"><div><span className="section-kicker">NAVEGAR NO PROTÓTIPO</span><DialogTitle className="display text-2xl text-gplus-plum mt-2">Escolha um perfil</DialogTitle><p className="text-xs text-gray-500 mt-2">Cada acesso apresenta uma jornada e um conjunto de permissões diferente.</p></div></div>
        <div className="role-grid">
          {(Object.keys(ROLE_ICONS) as Role[]).map((role) => (
            <a key={role} href={`#/${role}`} className="role-option" onClick={onClose}>
              <span className="role-icon"><Icon engine={engine} name={ROLE_ICONS[role]} /></span>
              <div><strong>{engine.roleInfo[role].label}</strong><small>{engine.roleInfo[role].sub}</small></div>
              <Icon engine={engine} name="arrow-up-right" />
            </a>
          ))}
        </div>
        <div className="modal-footnote">Os perfis e contas são exemplos criados para demonstrar o funcionamento da plataforma.</div>
      </Modal>
    );
  }
  if (overlay.name === 'notifications') {
    return (
      <Modal engine={engine} onClose={onClose}>
        <div className="modal-top"><div><span className="section-kicker">CENTRAL DE AVISOS</span><DialogTitle className="display text-2xl text-gplus-plum mt-2">Notificações</DialogTitle></div></div>
        <div className="notification-list">
          {engine.state.notifications.map((item) => (
            <div key={item.id} className={`notification-row${item.read ? ' read' : ''}`}><span className="notification-dot" /><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.date}</small></div></div>
          ))}
        </div>
        <Button type="button" variant="outline" className="w-full mt-5" onClick={() => { runAction(engine, 'mark-notifications-read', '', go); onClose(); }}>Marcar todas como lidas</Button>
      </Modal>
    );
  }
  if (overlay.name === 'pg-copy-coupon') {
    const coupon = engine.state.coupons.find((item) => item.id === overlay.id);
    return coupon ? (
      <Modal engine={engine} onClose={onClose}>
        <DialogTitle className="panel-title">Código demonstrativo</DialogTitle>
        <p className="pg-coupon-code">{coupon.code}</p><p>{coupon.rule}</p><p>Validade informada: {coupon.validity}</p>
        <p className="detail-side-note">Confirme as condições e elegibilidade com a loja.</p>
      </Modal>
    ) : null;
  }
  const config = modalConfig(engine, overlay.name, overlay.id);
  return config ? <FormModal key={`${overlay.name}-${overlay.id}`} engine={engine} config={config} onClose={onClose} /> : null;
}
