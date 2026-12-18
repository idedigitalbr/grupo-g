import { useEffect, useRef } from 'react';
import PublicLayout from './PublicLayout';
import { assetUrl } from './useLegacyData';
import './home-hero.css';

const heroVideo = assetUrl('assets/video/hero-topo-gmais.mp4');
const heroPoster = assetUrl('assets/video/hero-topo-gmais-poster.webp');
const heroLogo = assetUrl('assets/img/gplus-logo-gold.webp');

function GoldLightEffects() {
  return <svg
    className="pg-splash-arcs"
    viewBox="0 0 1920 1080"
    fill="none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="pg-gold-grad">
        <stop stopColor="#a45b0b" stopOpacity="0" />
        <stop offset=".35" stopColor="#ffae32" />
        <stop offset=".58" stopColor="#fff2b5" />
        <stop offset=".8" stopColor="#e9a33c" />
        <stop offset="1" stopColor="#a45b0b" stopOpacity="0" />
      </linearGradient>
      <filter id="pg-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
      <filter id="pg-soft" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="25" />
      </filter>
      <path id="pg-arc" d="M -80 430 Q 120 75 590 -30" />
      <path id="pg-arc2" d="M -60 490 Q 155 40 680 -20" />
      <g id="pg-corner">
        <use href="#pg-arc" stroke="#ff9900" strokeWidth="35" opacity=".24" filter="url(#pg-soft)" />
        <use href="#pg-arc" stroke="url(#pg-gold-grad)" strokeWidth="12" filter="url(#pg-glow)" />
        <use href="#pg-arc" stroke="url(#pg-gold-grad)" strokeWidth="2.6" />
        <use href="#pg-arc2" stroke="url(#pg-gold-grad)" strokeWidth="1.2" opacity=".6" />
        <g>
          <ellipse rx="38" ry="5" fill="#ffb83d" filter="url(#pg-glow)" />
          <ellipse rx="13" ry="2" fill="#fff4ca" />
          <animateMotion dur="5s" repeatCount="indefinite" rotate="auto" path="M -80 430 Q 120 75 590 -30" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.2;.8;1" dur="5s" repeatCount="indefinite" />
        </g>
      </g>
    </defs>
    <use href="#pg-corner" />
    <use href="#pg-corner" transform="translate(1920 1080) rotate(180)" />
  </svg>;
}

export default function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');

    const playVideo = () => {
      if (!video.paused) return;
      try {
        const request = video.play();
        if (request) void request.catch(() => {});
      } catch {
        /* se o navegador bloquear, o poster continua visível e a tentativa seguinte insiste */
      }
    };

    playVideo();
    const mediaEvents = ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough'] as const;
    mediaEvents.forEach((name) => video.addEventListener(name, playVideo));
    document.addEventListener('visibilitychange', playVideo);
    window.addEventListener('pointerdown', playVideo);
    window.addEventListener('keydown', playVideo);
    window.addEventListener('touchstart', playVideo);
    const watchdog = window.setInterval(playVideo, 1500);

    return () => {
      mediaEvents.forEach((name) => video.removeEventListener(name, playVideo));
      document.removeEventListener('visibilitychange', playVideo);
      window.removeEventListener('pointerdown', playVideo);
      window.removeEventListener('keydown', playVideo);
      window.removeEventListener('touchstart', playVideo);
      window.clearInterval(watchdog);
    };
  }, []);

  return <PublicLayout hideFooter overlay>
    <main className="pg-home pg-home-splash">
      <section className="pg-splash-stage" aria-label="Grupo G+ em breve">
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
        <div className="pg-splash-shade" aria-hidden="true" />
        <GoldLightEffects />
        <div className="pg-splash-content">
          <div className="pg-splash-logo">
            <img src={heroLogo} alt="" draggable={false} />
          </div>
          <div className="pg-coming-soon">
            <span className="pg-coming-line" aria-hidden="true" />
            <p className="pg-coming-text">Em breve<span className="pg-coming-dots">...</span></p>
            <span className="pg-coming-line" aria-hidden="true" />
          </div>
        </div>
      </section>
      <h1 className="sr-only">Grupo G+ em breve</h1>
    </main>
  </PublicLayout>;
}
