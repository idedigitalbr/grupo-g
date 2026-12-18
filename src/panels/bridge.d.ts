import type { Engine } from './engine';
import type { LegacySnapshot } from '../pages/useLegacyData';

declare global {
  interface Window { gplusLegacyBridge?: { snapshot: () => LegacySnapshot; engine?: Engine } }
}
