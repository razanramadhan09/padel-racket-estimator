import { slugifyRacketName } from "@/lib/slug";

export type MaterialOption = "auto" | "fiberglass" | "carbon" | "premium_carbon";

export interface ShareablePredictionParams {
  brand: string;
  shape: string;
  material: MaterialOption;
  year: number;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  maxBudget: number;
}

const VALID_SHAPES = new Set(["diamond", "teardrop", "round", "hybrid"]);
const VALID_MATERIALS = new Set<MaterialOption>([
  "auto",
  "fiberglass",
  "carbon",
  "premium_carbon",
]);

function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function buildPredictionQueryString(params: ShareablePredictionParams): string {
  const sp = new URLSearchParams();
  if (params.brand.trim()) sp.set("brand", params.brand.trim());
  if (VALID_SHAPES.has(params.shape.toLowerCase())) {
    sp.set("shape", params.shape.toLowerCase());
  }
  if (params.material !== "auto") sp.set("mat", params.material);
  if (params.year >= 2023 && params.year <= 2027) sp.set("yr", String(params.year));
  sp.set("p", String(Math.round(params.power)));
  sp.set("c", String(Math.round(params.control)));
  sp.set("h", String(Math.round(params.handling)));
  sp.set("f", String(Math.round(params.forgiveness)));
  sp.set("cm", String(Math.round(params.comfort)));
  if (params.maxBudget > 0) sp.set("b", String(Math.round(params.maxBudget)));
  return sp.toString();
}

export function parsePredictionQueryString(
  search: string
): ShareablePredictionParams | null {
  const sp = new URLSearchParams(search);
  const hasCoreMetric = sp.has("p") && sp.has("c") && sp.has("h");
  if (!hasCoreMetric) return null;

  const rawShape = (sp.get("shape") || "teardrop").toLowerCase();
  const shape = VALID_SHAPES.has(rawShape) ? rawShape : "teardrop";

  const rawMat = (sp.get("mat") || "auto") as MaterialOption;
  const material: MaterialOption = VALID_MATERIALS.has(rawMat) ? rawMat : "auto";

  return {
    brand: (sp.get("brand") || "").slice(0, 60),
    shape,
    material,
    year: clampInt(sp.get("yr"), 2023, 2027, 2026),
    power: clampInt(sp.get("p"), 0, 100, 70),
    control: clampInt(sp.get("c"), 0, 100, 70),
    handling: clampInt(sp.get("h"), 0, 100, 70),
    forgiveness: clampInt(sp.get("f"), 0, 100, 65),
    comfort: clampInt(sp.get("cm"), 0, 100, 65),
    maxBudget: clampInt(sp.get("b"), 0, 1000, 0),
  };
}

export function buildCompareQueryString(nameOrSlugA: string, nameOrSlugB: string): string {
  const slugA = slugifyRacketName(nameOrSlugA);
  const slugB = slugifyRacketName(nameOrSlugB);
  const sp = new URLSearchParams();
  sp.set("compare", `${slugA},${slugB}`);
  return sp.toString();
}

export function parseCompareQueryString(search: string): [string, string] | null {
  const sp = new URLSearchParams(search);
  const raw = sp.get("compare");
  if (!raw) return null;
  const parts = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length < 2) return null;
  return [parts[0], parts[1]];
}

const PREDICTION_QUERY_KEYS = [
  "brand",
  "shape",
  "mat",
  "yr",
  "p",
  "c",
  "h",
  "f",
  "cm",
  "b",
] as const;

export function stripPredictionQueryParams(search: string): string {
  const sp = new URLSearchParams(search);
  for (const key of PREDICTION_QUERY_KEYS) {
    sp.delete(key);
  }
  return sp.toString();
}

export function parseOpenModalQuery(
  search: string
): "calculator" | "catalog" | "quiz" | "compare" | "shortlist" | null {
  const sp = new URLSearchParams(search);
  const raw = (sp.get("open") || "").trim().toLowerCase();
  if (
    raw === "calculator" ||
    raw === "catalog" ||
    raw === "quiz" ||
    raw === "compare" ||
    raw === "shortlist"
  ) {
    return raw;
  }
  return null;
}
