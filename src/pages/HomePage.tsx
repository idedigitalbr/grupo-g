import PublicLayout from './PublicLayout';
import { assetUrl } from './useLegacyData';
import './home-hero.css';

const heroLogo = assetUrl('assets/img/gplus-logo-gold.webp');
const heroBg = assetUrl('assets/img/home-em-breve-bg.webp');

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
  return <PublicLayout hideFooter overlay>
    <main className="pg-home pg-home-splash">
      <section className="pg-splash-stage" aria-label="Grupo G+ em breve">
        <img
          className="pg-splash-bg"
          src={heroBg}
          alt=""
          aria-hidden="true"
          draggable={false}
          fetchPriority="high"
        />
        <div className="pg-splash-shade" aria-hidden="true" />
        <GoldLightEffects />
        <div className="pg-splash-glow" aria-hidden="true" />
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
