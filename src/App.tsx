import { useEffect, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import AboutPage from './pages/AboutPage';
import PublicInfoPage from './pages/PublicInfoPage';
import HelpPage from './pages/HelpPage';
import TipsPage from './pages/TipsPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';
import CatalogPage from './pages/CatalogPage';
import ExplorePage from './pages/ExplorePage';
import { BenefitsPage, BusinessPage, CampaignsPage, ConnectPage, EventsPage } from './pages/NetworkPages';
import ProfilePage from './pages/ProfilePage';
import { ComparePage, ProductDetailPage, SelectionPage } from './pages/ProductPages';
import HomePage from './pages/HomePage';
import PanelPage from './pages/PanelPage';

const legacyScripts = ['icons.js', 'premium.js', 'app.js', 'react-bridge.js'];

function LegacyExperience() {
  const [loadError, setLoadError] = useState('');
  const [legacyReady, setLegacyReady] = useState(false);
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const isReactPage = ['/', '/sobre', '/termos', '/privacidade', '/divulgue-sua-marca', '/ajuda', '/contatos', '/entrar', '/cadastro', '/dicas', '/catalogo', '/lojas', '/explorar-lojas', '/profissionais', '/explorar', '/explorar-profissionais', '/beneficios', '/business', '/campanhas', '/eventos', '/connect', '/comparar', '/selecao', '/carrinho', '/checkout'].includes(path)
    || /^\/dicas\/[^/]+$/.test(path)
    || /^\/produto\/[^/]+$/.test(path)
    || /^\/(lojas|profissionais)\/[^/]+(?:\/[^/]+)?$/.test(path)
    || /^\/(cliente|profissional|lojista|parceiro|colaborador|admin)(?:\/|$)/.test(path)
    || path === '/orcamento'
    || path === '/validar-cupom'
    || path.startsWith('/evolucao/');

  useEffect(() => {
    let cancelled = false;
    const scripts: HTMLScriptElement[] = [];

    const loadScripts = async () => {
      for (const file of legacyScripts) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = `${import.meta.env.BASE_URL}assets/js/${file}`;
          script.async = false;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error(`Não foi possível carregar ${file}.`));
          scripts.push(script);
          document.body.appendChild(script);
        });
      }
    };

    void loadScripts().then(() => {
      if (!cancelled) setLegacyReady(true);
    }).catch((error: unknown) => {
      if (!cancelled) {
        setLoadError(error instanceof Error ? error.message : 'Falha ao iniciar a demonstração.');
      }
    });

    return () => {
      cancelled = true;
      scripts.forEach((script) => script.remove());
    };
  }, []);

  return (
    <>
      <div id="app" hidden={isReactPage} />
      <div id="modal-root" />
      <div id="toast-root" role="status" aria-live="polite" />
      <Routes>
        <Route path="/" element={<HomePage ready={legacyReady} />} />
        <Route path="/sobre" element={<AboutPage />} />
        <Route path="/termos" element={<PublicInfoPage type="termos" />} />
        <Route path="/privacidade" element={<PublicInfoPage type="privacidade" />} />
        <Route path="/divulgue-sua-marca" element={<PublicInfoPage type="marca" />} />
        <Route path="/ajuda" element={<HelpPage />} />
        <Route path="/contatos" element={<ContactPage ready={legacyReady} />} />
        <Route path="/entrar" element={<AuthPage register={false} ready={legacyReady} />} />
        <Route path="/cadastro" element={<AuthPage register ready={legacyReady} />} />
        <Route path="/dicas" element={<TipsPage />} />
        <Route path="/dicas/:id" element={<TipsPage />} />
        <Route path="/catalogo" element={<CatalogPage ready={legacyReady} />} />
        <Route path="/lojas" element={<ExplorePage key="lojas" kind="lojas" ready={legacyReady} />} />
        <Route path="/explorar-lojas" element={<ExplorePage key="lojas" kind="lojas" ready={legacyReady} />} />
        <Route path="/profissionais" element={<ExplorePage key="profissionais" kind="profissionais" ready={legacyReady} />} />
        <Route path="/explorar" element={<ExplorePage key="profissionais" kind="profissionais" ready={legacyReady} />} />
        <Route path="/explorar-profissionais" element={<ExplorePage key="profissionais" kind="profissionais" ready={legacyReady} />} />
        <Route path="/beneficios" element={<BenefitsPage ready={legacyReady} />} />
        <Route path="/business" element={<BusinessPage />} />
        <Route path="/campanhas" element={<CampaignsPage ready={legacyReady} />} />
        <Route path="/eventos" element={<EventsPage ready={legacyReady} />} />
        <Route path="/connect" element={<ConnectPage ready={legacyReady} />} />
        <Route path="/lojas/:id" element={<ProfilePage kind="lojas" ready={legacyReady} />} />
        <Route path="/lojas/:id/:tab" element={<ProfilePage kind="lojas" ready={legacyReady} />} />
        <Route path="/profissionais/:id" element={<ProfilePage kind="profissionais" ready={legacyReady} />} />
        <Route path="/profissionais/:id/:tab" element={<ProfilePage kind="profissionais" ready={legacyReady} />} />
        <Route path="/produto/:id" element={<ProductDetailPage ready={legacyReady} />} />
        <Route path="/comparar" element={<ComparePage ready={legacyReady} />} />
        <Route path="/selecao" element={<SelectionPage ready={legacyReady} />} />
        <Route path="/carrinho" element={<SelectionPage ready={legacyReady} />} />
        <Route path="/checkout" element={<SelectionPage ready={legacyReady} />} />
        <Route path="/orcamento" element={<PanelPage ready={legacyReady} />} />
        <Route path="/validar-cupom" element={<PanelPage ready={legacyReady} />} />
        <Route path="/evolucao/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/cliente/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/profissional/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/lojista/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/parceiro/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/colaborador/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="/admin/*" element={<PanelPage ready={legacyReady} />} />
        <Route path="*" element={null} />
      </Routes>
      {loadError && <p role="alert">{loadError}</p>}
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <LegacyExperience />
    </HashRouter>
  );
}
