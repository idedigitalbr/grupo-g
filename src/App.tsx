import { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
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

function AppRoutes() {
  const location = useLocation();
  useTheme(location.pathname, true);

  useEffect(() => {
    const openCard = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('a, button, input, select, textarea, label, summary, [role="button"], [contenteditable="true"]')) return;
      const card = target.closest<HTMLElement>('article, .card');
      if (!card) return;
      const link = card.querySelector<HTMLAnchorElement>('a[href^="#/"]');
      const href = link?.getAttribute('href');
      if (!href) return;
      window.location.hash = href.slice(1);
    };
    document.addEventListener('click', openCard);
    return () => document.removeEventListener('click', openCard);
  }, []);

  return (
    <>
      <div id="toast-root" role="status" aria-live="polite" />
      <PublicActions />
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
        <Route path="/cliente/*" element={<PanelGate role="CLIENTE"><ClientPanel ready /></PanelGate>} />
        <Route path="/profissional/*" element={<PanelGate role="ARQUITETO"><ArchitectPanel ready /></PanelGate>} />
        <Route path="/lojista/*" element={<PanelGate role="LOJISTA"><StorePanel ready /></PanelGate>} />
        <Route path="/parceiro/*" element={<PanelGate role="PARCEIRO"><PartnerPanel ready /></PanelGate>} />
        <Route path="/colaborador/*" element={<PanelGate role="COLABORADOR"><EmployeePanel ready /></PanelGate>} />
        <Route path="/admin/*" element={<PanelGate role="ADMIN"><AdminPanel ready /></PanelGate>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
