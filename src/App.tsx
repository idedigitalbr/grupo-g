import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import AboutPage from './pages/AboutPage';
import PublicInfoPage from './pages/PublicInfoPage';
import HelpPage from './pages/HelpPage';
import TipsPage from './pages/TipsPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';
import CatalogPage from './pages/CatalogPage';
import { ProfessionalsDirectoryPage, StoresDirectoryPage } from './pages/DirectoryPages';
import { BenefitsPage, BusinessPage, CampaignsPage, ConnectPage, EventsPage } from './pages/NetworkPages';
import StoreProfilePage from './pages/StoreProfilePage';
import ProfessionalProfilePage from './pages/ProfessionalProfilePage';
import { ComparePage, ProductDetailPage, SelectionPage } from './pages/ProductPages';
import HomePage from './pages/HomePage';
import ValidateCouponPage from './pages/ValidateCouponPage';
import ClientPanel from './panels/ClientPanel';
import ArchitectPanel from './panels/ArchitectPanel';
import StorePanel from './panels/StorePanel';
import { PartnerPanel, EmployeePanel } from './panels/PartnerPanels';
import AdminPanel, { EvolutionPanel } from './panels/AdminPanel';
import PanelGate from './api/PanelGate';
import { useTheme } from './lib/theme';
import NotFoundPage from './pages/NotFoundPage';
import PublicActions from './panels/PublicActions';
import './pages/theme.css';
import { BASE, PANEL_ROLES, panelPath, routeFromLegacyHash, stripBase, type PanelRole } from '@/lib/routes';
import { panelRouteFor, useSession } from './api';
import { rememberRoleFromPath, useDemoRole } from './pages/demoSession';
import ImpersonationBanner from './panels/ImpersonationBanner';
import ImpersonateDialog from './panels/ImpersonateDialog';

/** Rota do app (sem o prefixo do site) para onde um link aponta; null se o link vai para fora do app. */
function routeOfLink(link: HTMLAnchorElement): string | null {
  const raw = link.getAttribute('href');
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  const url = new URL(raw, window.location.origin);
  const route = stripBase(url.pathname);
  return route === null ? null : `${route}${url.search}${url.hash}`;
}

/** /painel sozinho leva ao painel de quem está logado (ou do perfil de demonstração), senão à tela de entrar. */
function PanelIndex() {
  const status = useSession((state) => state.status);
  const user = useSession((state) => state.user);
  const init = useSession((state) => state.init);
  const demoRole = useDemoRole();
  useEffect(() => { void init(); }, [init]);
  if (status === 'checking') return null;
  return <Navigate to={user ? panelRouteFor(user.role) : demoRole ? panelPath(demoRole) : '/entrar'} replace />;
}

/** Endereços antigos dos painéis (/lojista/leads) levam ao novo (/painel/lojista/leads). */
function LegacyPanelRedirect({ role }: { role: PanelRole }) {
  const rest = useParams()['*'] ?? '';
  const { search } = useLocation();
  return <Navigate to={`${panelPath(role, rest)}${search}`} replace />;
}

function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  useTheme(location.pathname, true);

  useEffect(() => { rememberRoleFromPath(location.pathname); }, [location.pathname]);

  /* Links antigos com # (/#/lojista, #/lojas?q=x) continuam funcionando: viram o endereço novo. */
  useEffect(() => {
    const fromHash = () => {
      const route = routeFromLegacyHash(window.location.hash);
      if (route) navigate(route, { replace: true });
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [navigate]);

  useEffect(() => {
    const plain = (event: MouseEvent) => event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

    /* Links do site navegam dentro do app, sem recarregar a página. */
    const followLink = (event: MouseEvent) => {
      if (plain(event)) return;
      const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const route = routeOfLink(link);
      if (route === null) return;
      event.preventDefault();
      navigate(route);
    };

    /* Clicar num card abre o primeiro link dele. */
    const openCard = (event: MouseEvent) => {
      if (plain(event)) return;
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('a, button, input, select, textarea, label, summary, [role="button"], [contenteditable="true"]')) return;
      const card = target.closest<HTMLElement>('article, .card');
      const link = card?.querySelector<HTMLAnchorElement>('a[href^="/"]');
      const route = link ? routeOfLink(link) : null;
      if (route !== null) navigate(route);
    };
    document.addEventListener('click', followLink);
    document.addEventListener('click', openCard);
    return () => {
      document.removeEventListener('click', followLink);
      document.removeEventListener('click', openCard);
    };
  }, [navigate]);

  return (
    <>
      <div id="toast-root" role="status" aria-live="polite" />
      <PublicActions />
      <ImpersonationBanner />
      <ImpersonateDialog />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/sobre" element={<AboutPage />} />
        <Route path="/termos" element={<PublicInfoPage type="termos" />} />
        <Route path="/privacidade" element={<PublicInfoPage type="privacidade" />} />
        <Route path="/divulgue-sua-marca" element={<PublicInfoPage type="marca" />} />
        <Route path="/ajuda" element={<HelpPage />} />
        <Route path="/contatos" element={<ContactPage ready />} />
        <Route path="/entrar" element={<AuthPage register={false} ready />} />
        <Route path="/cadastro" element={<AuthPage register ready />} />
        <Route path="/dicas" element={<TipsPage />} />
        <Route path="/dicas/:id" element={<TipsPage />} />
        <Route path="/catalogo" element={<CatalogPage ready />} />
        <Route path="/lojas" element={<StoresDirectoryPage ready />} />
        <Route path="/explorar-lojas" element={<StoresDirectoryPage ready />} />
        <Route path="/profissionais" element={<ProfessionalsDirectoryPage ready />} />
        <Route path="/explorar" element={<ProfessionalsDirectoryPage ready />} />
        <Route path="/explorar-profissionais" element={<ProfessionalsDirectoryPage ready />} />
        <Route path="/beneficios" element={<BenefitsPage ready />} />
        <Route path="/business" element={<BusinessPage />} />
        <Route path="/campanhas" element={<CampaignsPage ready />} />
        <Route path="/eventos" element={<EventsPage ready />} />
        <Route path="/connect" element={<ConnectPage ready />} />
        <Route path="/lojas/:id" element={<StoreProfilePage ready />} />
        <Route path="/lojas/:id/:tab/:item?" element={<StoreProfilePage ready />} />
        <Route path="/profissionais/:id" element={<ProfessionalProfilePage ready />} />
        <Route path="/profissionais/:id/:tab/:item?" element={<ProfessionalProfilePage ready />} />
        <Route path="/produto/:id" element={<ProductDetailPage ready />} />
        <Route path="/comparar" element={<ComparePage ready />} />
        <Route path="/selecao" element={<SelectionPage ready />} />
        <Route path="/carrinho" element={<SelectionPage ready />} />
        <Route path="/checkout" element={<SelectionPage ready />} />
        <Route path="/orcamento" element={<ClientPanel ready />} />
        <Route path="/validar-cupom" element={<ValidateCouponPage ready />} />
        <Route path="/evolucao/*" element={<EvolutionPanel ready />} />
        <Route path="/painel/cliente/*" element={<PanelGate role="CLIENTE"><ClientPanel ready /></PanelGate>} />
        <Route path="/painel/profissional/*" element={<PanelGate role="ARQUITETO"><ArchitectPanel ready /></PanelGate>} />
        <Route path="/painel/lojista/*" element={<PanelGate role="LOJISTA"><StorePanel ready /></PanelGate>} />
        <Route path="/painel/parceiro/*" element={<PanelGate role="PARCEIRO"><PartnerPanel ready /></PanelGate>} />
        <Route path="/painel/colaborador/*" element={<PanelGate role="COLABORADOR"><EmployeePanel ready /></PanelGate>} />
        <Route path="/painel/admin/*" element={<PanelGate role="ADMIN"><AdminPanel ready /></PanelGate>} />
        <Route path="/painel" element={<PanelIndex />} />
        {PANEL_ROLES.map((role) => <Route key={role} path={`/${role}/*`} element={<LegacyPanelRedirect role={role} />} />)}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={BASE || undefined}>
      <AppRoutes />
    </BrowserRouter>
  );
}
