import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { runAction, type Go } from './actions';
import type { Engine, Role } from './engine';
import { modalConfig, type ModalConfig } from './modals';
import ProfileForm from './ProfileForm';
import { Icon } from './ui';

export type Overlay = { name: string; id: string };

/** Fundo e cartão de uma janela; fecha no X, no fundo ou com Esc. */
function Dialog({ engine, label, className = '', onClose, children }: { engine: Engine; label: string; className?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} onClick={(event) => event.stopPropagation()}>
      <div className={`modal-card ${className}`.trim()} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="modal-close float-right" onClick={onClose} aria-label="Fechar"><Icon engine={engine} name="x" /></button>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function FormModal({ engine, config, onClose }: { engine: Engine; config: ModalConfig; onClose: () => void }) {
  return (
    <Dialog engine={engine} label={config.title} onClose={onClose}>
      <div className="modal-top"><div><span className="section-kicker">G+ · AÇÃO DEMONSTRATIVA</span><h2 className="display text-2xl text-gplus-plum mt-2">{config.title}</h2><p className="text-xs text-gray-500 mt-2 leading-5">{config.desc}</p></div></div>
      <ProfileForm engine={engine} type="modal" fields={config.fields} formClass="modal-form" onSave={(data) => { if (config.submit(data) !== false) onClose(); }}
        actions={<div className="modal-actions"><button type="button" className="pill-btn pill-outline" onClick={onClose}>Cancelar</button><button type="submit" className="pill-btn pill-primary">Salvar <Icon engine={engine} name="check" /></button></div>} />
    </Dialog>
  );
}

const ROLE_ICONS: Record<Role, string> = { cliente: 'user-round', profissional: 'drafting-compass', lojista: 'store', parceiro: 'gift', colaborador: 'badge-percent', admin: 'shield-check' };

export default function Overlays({ engine, overlay, go, onClose }: { engine: Engine; overlay: Overlay | null; go: Go; onClose: () => void }) {
  if (!overlay) return null;
  if (overlay.name === 'role-menu') {
    return (
      <Dialog engine={engine} label="Escolha um perfil" className="role-modal" onClose={onClose}>
        <div className="modal-top"><div><span className="section-kicker">NAVEGAR NO PROTÓTIPO</span><h2 className="display text-2xl text-gplus-plum mt-2">Escolha um perfil</h2><p className="text-xs text-gray-500 mt-2">Cada acesso apresenta uma jornada e um conjunto de permissões diferente.</p></div></div>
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
      </Dialog>
    );
  }
  if (overlay.name === 'notifications') {
    return (
      <Dialog engine={engine} label="Notificações" onClose={onClose}>
        <div className="modal-top"><div><span className="section-kicker">CENTRAL DE AVISOS</span><h2 className="display text-2xl text-gplus-plum mt-2">Notificações</h2></div></div>
        <div className="notification-list">
          {engine.state.notifications.map((item) => (
            <div key={item.id} className={`notification-row${item.read ? ' read' : ''}`}><span className="notification-dot" /><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.date}</small></div></div>
          ))}
        </div>
        <button type="button" className="pill-btn pill-outline w-full mt-5" onClick={() => { runAction(engine, 'mark-notifications-read', '', go); onClose(); }}>Marcar todas como lidas</button>
      </Dialog>
    );
  }
  const config = modalConfig(engine, overlay.name, overlay.id);
  return config ? <FormModal key={`${overlay.name}-${overlay.id}`} engine={engine} config={config} onClose={onClose} /> : null;
}
