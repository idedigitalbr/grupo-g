import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useSession } from './session';
import { panelRouteFor, type ApiRole } from './types';
import ApprovalPending from './ApprovalPending';
import '../panels/onboarding.css';

/* O passo a passo só é baixado por quem precisa dele. */
const OnboardingModal = lazy(() => import('../panels/OnboardingModal'));

/**
 * Painel só para quem tem o perfil certo, quando a API está ligada.
 * Em modo demonstração (sem API, ou API fora do ar) o painel abre direto, como sempre abriu.
 * A administração pode abrir qualquer painel.
 * Arquiteto sem perfil, lojista sem loja, parceiro sem estabelecimento e colaborador sem vínculo só veem o passo a passo do cadastro:
 * o painel não abre antes de concluir. Parceiro e colaborador ainda esperam a aprovação da equipe G+ (o servidor também trava).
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
  if (user.role !== 'ADMIN' && user.onboarding?.required && user.onboarding.type) {
    return <div className="onb-page" data-testid="onboarding-gate">
      <Suspense fallback={null}><OnboardingModal type={user.onboarding.type} /></Suspense>
    </div>;
  }
  if ((user.role === 'PARCEIRO' || user.role === 'COLABORADOR') && !user.impersonatedBy && user.approval && !user.approval.approved) return <ApprovalPending kind={user.role} />;
  return <>{children}</>;
}
