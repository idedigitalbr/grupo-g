import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { ApiError, ROLE_LABEL, useSession } from '@/api';
import './impersonate.css';

/** Faixa fixa no topo enquanto a administração vê o painel de outra pessoa. */
export default function ImpersonationBanner() {
  const user = useSession((state) => state.user);
  const stop = useSession((state) => state.stopImpersonation);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = Boolean(user?.impersonatedBy);
  /* os menus fixos (lateral, barra do painel, cabeçalho do site) descem para não ficarem atrás da faixa */
  useEffect(() => {
    if (!active) return;
    document.documentElement.classList.add('is-impersonating');
    return () => document.documentElement.classList.remove('is-impersonating');
  }, [active]);
  if (!user?.impersonatedBy) return null;

  const back = async () => {
    setBusy(true);
    setError('');
    try {
      await stop();
      navigate('/painel/admin');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Não foi possível voltar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="imp-banner" role="status" data-testid="impersonation-banner">
      <Eye size={18} aria-hidden="true" />
      <span className="imp-banner-text">Você está vendo como <strong>{user.name}</strong> <em>({ROLE_LABEL[user.role]})</em><small> · acessando como {user.impersonatedBy.name}. As ações ficam registradas.</small></span>
      {error && <span className="imp-banner-error" role="alert">{error}</span>}
      <button type="button" className="imp-banner-btn" disabled={busy} onClick={() => void back()}>{busy ? 'Voltando…' : 'Voltar ao admin'}</button>
    </div>
  );
}
