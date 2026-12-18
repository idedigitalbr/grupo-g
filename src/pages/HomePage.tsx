import { useEffect, useRef } from 'react';
import PublicLayout from './PublicLayout';
import { assetUrl } from './useLegacyData';
import './home-hero.css';

const heroVideo = assetUrl('assets/video/hero-topo-gmais.mp4');
const heroPoster = assetUrl('assets/video/hero-topo-gmais-poster.webp');
const heroLogo = assetUrl('assets/img/gplus-logo-transparent.webp');

export default function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      video.pause();
      return;
    }
    const playVideo = () => {
      video.muted = true;
      try {
        const request = video.play();
        if (request) void request.catch(() => {});
      } catch {
        /* se o navegador bloquear, o poster continua visível */
      }
    };
    playVideo();
    video.addEventListener('canplay', playVideo);
    return () => video.removeEventListener('canplay', playVideo);
  }, []);

  return <PublicLayout hideFooter><main className="pg-home pg-home-splash">
    <section className="pg-splash-stage" aria-label="Vídeo institucional do Grupo G+">
      <video
        ref={videoRef}
        className="pg-splash-video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={heroPoster}
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src={heroVideo} type="video/mp4" />
      </video>
      <div className="pg-splash-logo">
        <img src={heroLogo} alt="" />
        <span aria-hidden="true">Grupo <strong>G+</strong></span>
      </div>
    </section>
    <h1 className="sr-only">Grupo G+</h1>
  </main></PublicLayout>;
}
