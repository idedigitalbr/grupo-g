import { useEffect } from 'react';
import './header-autohide.css';

/* Header público que some ao rolar para baixo e volta ao rolar para cima.
   A classe fica no <html> para que as barras laterais presas (sticky) também
   subam quando o header some. No topo da página o header fica sempre visível. */
const HIDDEN_CLASS = 'gp-header-hidden';
const TOP_ZONE = 80; // perto do topo: sempre visível
const MIN_DELTA = 6; // ignora tremidas pequenas do scroll

export function useHeaderAutoHide(paused = false) {
  useEffect(() => {
    const root = document.documentElement;
    if (paused) {
      root.classList.remove(HIDDEN_CLASS);
      return undefined;
    }
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(window.scrollY, 0);
      if (y <= TOP_ZONE) {
        root.classList.remove(HIDDEN_CLASS);
        lastY = y;
        return;
      }
      const delta = y - lastY;
      if (Math.abs(delta) < MIN_DELTA) return;
      root.classList.toggle(HIDDEN_CLASS, delta > 0);
      lastY = y;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      root.classList.remove(HIDDEN_CLASS);
    };
  }, [paused]);
}
