import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useSession } from './session';
import { panelRouteFor, type ApiRole } from './types';

/**
 * Painel só para quem tem o perfil certo, quando a API está ligada.
 * Em modo demonstração (sem API, ou API fora do ar) o painel abre direto, como sempre abriu.
 * A administração pode abrir qualquer painel.
 */
export default function PanelGate({ role, children }: { role: ApiRole; children: ReactNode }) {
  const status = useSession((state) => state.status);
  const user = useSession((state) => state.user);
  const init = useSession((state) => state.init);
  useEffect(() => { void init(); }, [init]);

  if (status === 'demo' || status === 'offline') return <>{children}</>;
  if (status === 'checking') return null;
  if (status === 'anonymous' || !user) return <Navigate to="/entrar" replace />;
  if (user.role !== role && user.role !== 'ADMIN') return <Navigate to={panelRouteFor(user.role)} replace />;
  return <>{children}</>;
}
