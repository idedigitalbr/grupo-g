import { allStores, demoEngine, publishedProducts } from '../panels/demoEngine';
import { useDemoStore } from '../stores/demoStore';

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

/** Retrato dos dados de demonstração para as telas públicas; atualiza a cada gravação. */
export function useLegacyData(ready: boolean): LegacySnapshot | null {
  useDemoStore((store) => store.version);
  if (!ready) return null;
  const { data } = useDemoStore.getState();
  return {
    stores: allStores(),
    professionals: demoEngine.professionals,
    products: publishedProducts(),
    favorites: data.favorites,
    quoteSelection: data.quoteSelection || [],
    compareItems: data.compareItems || [],
    benefits: data.benefits,
    campaigns: data.campaigns,
    banners: data.banners,
    events: data.events,
    coupons: data.coupons,
    portfolioProjects: data.portfolioProjects,
    productGallery: data.productGallery || {},
    heroSlide: data.heroSlide || 0,
  };
}
export function assetUrl(path: string): string {
  if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path}`;
}
