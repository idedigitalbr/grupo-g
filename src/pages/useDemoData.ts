import { allStores, demoEngine, publishedProducts } from '../panels/demoEngine';
import { useDemoStore } from '../stores/demoStore';

export type StoreRecord = {
  id: string; name: string; segment: string; rep: string; instagram: string; img: string; city: string; status: string; description: string; score?: string | number | null; verified?: boolean;
  /* apresentação completa gravada no banco (opcional: lojas novas começam só com o básico) */
  logo?: string; gallery?: string[]; tagline?: string; about?: string[]; mission?: string; vision?: string; values?: string; perks?: string[];
  phone?: string; whatsapp?: string; contactEmail?: string; address?: string; hours?: string;
};
export type ProfessionalRecord = { id: string; name: string; role: string; specialty: string; place: string; img: string; cover: string; score: string; projects: number; description: string; verified?: boolean; phone?: string; contactEmail?: string; instagram?: string; cau?: string; about?: string; services?: { title: string; note: string }[] };
export type ProductRecord = { id: string; name: string; category: string; store: string; img: string; description?: string };
export type BenefitRecord = { id: string; name: string; category: string; partner: string; img: string; stars: number; validity: string; rule: string };
export type EventRecord = { id: string; name: string; date: string; time: string; place: string; status: string };
export type CampaignRecord = { id: string; name: string; audience: string; period: string; status: string; store: string; channels: string[] };
export type CouponRecord = { id: string; name: string; store: string; status: string; rule: string; validity: string };
export type PortfolioRecord = { id: string; title: string; category: string; year: string; image: string; description: string; professionalId?: string };

export type DemoSnapshot = {
  stores: StoreRecord[]; professionals: ProfessionalRecord[]; products: ProductRecord[];
  favorites: string[]; quoteSelection: string[]; compareItems: string[];
  benefits: BenefitRecord[]; events: EventRecord[]; campaigns: CampaignRecord[]; banners: { image: string; title: string; subtitle: string; placement: string; status: string }[];
  coupons: CouponRecord[]; portfolioProjects: PortfolioRecord[];
  productGallery: Record<string, number>;
  heroSlide: number;
};

/** Retrato dos dados de demonstração para as telas públicas; atualiza a cada gravação. */
export function useDemoData(ready: boolean): DemoSnapshot | null {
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
