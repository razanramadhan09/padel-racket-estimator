import racketsData from "@/data/rackets.json";
import { slugifyRacketName } from "@/lib/slug";
import type { CatalogRacket } from "@/lib/racketMeta";

export { slugifyRacketName } from "@/lib/slug";
export {
  SITE_ORIGIN,
  computeDealAssessment,
  formatMaterialLabel,
  formatShapeLabel,
  getSafeExternalUrl,
  type CatalogRacket,
  type DealAssessment,
  type MaterialTier,
} from "@/lib/racketMeta";

export const ALL_RACKETS: CatalogRacket[] = racketsData as CatalogRacket[];

const RACKET_BY_SLUG = new Map<string, CatalogRacket>();
const RACKET_BY_NAME = new Map<string, CatalogRacket>();

for (const racket of ALL_RACKETS) {
  RACKET_BY_SLUG.set(slugifyRacketName(racket.name), racket);
  RACKET_BY_NAME.set(racket.name.toLowerCase(), racket);
}

export function getRacketBySlug(slug: string): CatalogRacket | null {
  return RACKET_BY_SLUG.get(slug.trim().toLowerCase()) ?? null;
}

export function getRacketByName(name: string): CatalogRacket | null {
  return RACKET_BY_NAME.get(name.trim().toLowerCase()) ?? null;
}

export function getAllRacketSlugs(): string[] {
  return ALL_RACKETS.map((r) => slugifyRacketName(r.name));
}

export function getRelatedRackets(target: CatalogRacket, limit = 3): CatalogRacket[] {
  const targetSpecs = [
    target.power,
    target.control,
    target.handling,
    target.forgiveness,
    target.comfort,
  ];

  return ALL_RACKETS.filter((r) => r.name !== target.name)
    .map((r) => {
      const specs = [r.power, r.control, r.handling, r.forgiveness, r.comfort];
      const sq = targetSpecs.reduce((acc, v, idx) => acc + Math.pow((v - specs[idx]) / 100, 2), 0);
      const dist = Math.sqrt(sq / targetSpecs.length);
      const shapeBonus = r.shape === target.shape ? 0.12 : 0;
      const brandBonus = r.brand === target.brand ? 0.04 : 0;
      return { racket: r, score: 1 - dist + shapeBonus + brandBonus };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.racket);
}
