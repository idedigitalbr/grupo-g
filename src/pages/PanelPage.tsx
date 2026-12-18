import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { syncThemeToggleElements, type ThemeMode } from '../lib/theme';
import '../components/coupon-validity.css';

type LegacyWindow = Window & {
  renderApp?: () => void;
  pgInitPage?: () => void;
  lucide?: { createIcons?: () => void };
};

/**
 * Monta as telas internas (painéis por perfil, orçamento e validação de cupom)
 * dentro da árvore React. O motor legado segue como fonte dos templates e dos
 * dados mockados; o React controla rota, montagem e ciclo de vida.
 */
export default function PanelPage({ ready }: { ready: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const [html, setHtml] = useState('');
  const path = location.pathname;

  useEffect(() => {
    if (!ready) return;
    const app = document.getElementById('app');
    if (!app) return;
    const win = window as LegacyWindow;

    const sync = () => {
      setHtml(app.innerHTML);
      // O buffer fica oculto; remove os ids para que os seletores do legado
      // encontrem somente os elementos visíveis montados pelo React.
      app.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    };

    win.renderApp?.();
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(app, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ready, path]);

  useEffect(() => {
    if (!html) return;
    const win = window as LegacyWindow;
    win.pgInitPage?.();
    win.lucide?.createIcons?.();
    syncThemeToggleElements((document.documentElement.dataset.theme as ThemeMode) || 'light');
  }, [html]);

  return <div ref={hostRef} className="react-panel-host" dangerouslySetInnerHTML={{ __html: html }} />;
}
