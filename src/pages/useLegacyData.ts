import { useEffect, useReducer } from 'react';

export type LegacyStore = { id: string; name: string; segment: string; rep: string; instagram: string; img: string; city: string; status: string; description: string; score?: string | number | null };
export type LegacyProfessional = { id: string; name: string; role: string; specialty: string; place: string; img: string; cover: string; score: string; projects: number; description: string };
export type LegacyProduct = { id: string; name: string; category: string; store: string; img: string; description?: string };
export type LegacyBenefit = { id: string; name: string; category: string; partner: string; img: string; stars: number; validity: string; rule: string };
export type LegacyEvent = { id: string; name: string; date: string; time: string; place: string; status: string };
export type LegacyCampaign = { id: string; name: string; audience: string; period: string; status: string; store: string; channels: string[] };
export type LegacyCoupon = { id: string; name: string; store: string; status: string; rule: string; validity: string };
export type LegacyPortfolio = { id: string; title: string; category: string; year: string; image: string; description: string };

export type LegacySnapshot = {
  stores: LegacyStore[]; professionals: LegacyProfessional[]; products: LegacyProduct[];
  favorites: string[]; quoteSelection: string[]; compareItems: string[];
  benefits: LegacyBenefit[]; events: LegacyEvent[]; campaigns: LegacyCampaign[]; banners: { image: string; title: string; subtitle: string; placement: string; status: string }[];
  coupons: LegacyCoupon[]; portfolioProjects: LegacyPortfolio[];
  productGallery: Record<string, number>;
  heroSlide: number;
};

declare global {
  interface Window { gplusLegacyBridge?: { snapshot: () => LegacySnapshot } }
}

export function useLegacyData(ready: boolean): LegacySnapshot | null {
  const [, refresh] = useReducer((value: number) => value + 1, 0);
  useEffect(() => {
    window.addEventListener('gplus:legacy-change', refresh);
    return () => window.removeEventListener('gplus:legacy-change', refresh);
  }, []);
  return ready ? window.gplusLegacyBridge?.snapshot() ?? null : null;
}

export function assetUrl(path: string): string {
  if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path}`;
}
