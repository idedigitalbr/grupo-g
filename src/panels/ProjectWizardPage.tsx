import { useLocation } from 'react-router-dom';
import DashboardShell from './DashboardShell';
import ProjectWizard from './ProjectWizard';
import { useEngine } from './engine';

export default function ProjectWizardPage({ ready }: { ready: boolean }) {
  const engine = useEngine(ready);
  const { pathname } = useLocation();
  if (!engine) return <p role="status">Carregando…</p>;
  const path = pathname === '/orcamento' ? '/cliente/projetos/novo' : pathname;
  return <DashboardShell engine={engine} role="cliente" path={path}><ProjectWizard engine={engine} /></DashboardShell>;
}
