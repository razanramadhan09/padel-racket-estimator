import type { Language } from "@/app/i18n";

export type MaterialTier = "fiberglass" | "carbon" | "premium_carbon";

export interface CatalogRacket {
  name: string;
  brand: string;
  shape: string;
  year: number;
  material: MaterialTier;
  price: number;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  product_url: string;
}

export interface DealAssessment {
  status: "undervalued" | "fair" | "premium";
  diffPct: number;
  diffEur: number;
  fairValue: number;
  shortLabel: string;
  summary: string;
}

export const SITE_ORIGIN = "https://padel-racket-estimator.vercel.app";

export function getSafeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatMaterialLabel(material?: string, lang: Language = "id"): string {
  if (material === "premium_carbon") {
    return "Carbon 15K-24K";
  }
  if (material === "fiberglass") {
    return "Fiberglass";
  }
  if (material === "carbon") {
    return "Carbon 3K-12K";
  }
  return lang === "id" ? "Standar" : "Standard";
}

export function formatShapeLabel(shape: string, lang: Language = "id"): string {
  const s = shape.toLowerCase();
  if (s === "round") return lang === "id" ? "Round (Bulat)" : "Round";
  if (s === "teardrop") return "Teardrop";
  if (s === "diamond") return "Diamond";
  if (s === "hybrid") return "Hybrid";
  return shape;
}

export function computeDealAssessment(
  actualPrice: number,
  fairValue: number,
  lang: Language = "id"
): DealAssessment | null {
  if (!Number.isFinite(actualPrice) || actualPrice <= 0) return null;
  if (!Number.isFinite(fairValue) || fairValue <= 0) return null;

  const diffEur = Math.round((actualPrice - fairValue) * 100) / 100;
  const diffPct = Math.round(((actualPrice - fairValue) / fairValue) * 100);

  if (diffPct <= -12) {
    const savingPct = Math.abs(diffPct);
    return {
      status: "undervalued",
      diffPct,
      diffEur,
      fairValue,
      shortLabel: lang === "id" ? `Nilai Bagus (-${savingPct}%)` : `Great Value (-${savingPct}%)`,
      summary:
        lang === "id"
          ? `Harganya sekitar ${savingPct}% lebih murah dibanding raket lain dengan spek setara.`
          : `Priced roughly ${savingPct}% below rackets with similar specs.`,
    };
  }

  if (diffPct >= 15) {
    return {
      status: "premium",
      diffPct,
      diffEur,
      fairValue,
      shortLabel: lang === "id" ? `Premium (+${diffPct}%)` : `Premium (+${diffPct}%)`,
      summary:
        lang === "id"
          ? `Harganya sekitar ${diffPct}% lebih tinggi dibanding raket lain dengan spek setara.`
          : `Priced roughly ${diffPct}% above rackets with similar specs.`,
    };
  }

  return {
    status: "fair",
    diffPct,
    diffEur,
    fairValue,
    shortLabel: lang === "id" ? "Harga Wajar" : "Fair Value",
    summary:
      lang === "id"
        ? "Harganya sebanding dengan raket lain di kelas spek ini."
        : "Priced in line with similar rackets.",
  };
}
