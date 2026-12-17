import weightsData from "@/data/modelWeights.json";
import {
  ALL_RACKETS,
  type CatalogRacket,
  type MaterialTier,
  slugifyRacketName,
} from "@/lib/rackets";

interface TreeNode {
  v?: number;
  f?: number;
  t?: number;
  l?: TreeNode;
  r?: TreeNode;
}

export interface ModelMetrics {
  cv_folds: number;
  cv_rmse: number;
  cv_mae: number;
  cv_r2: number;
}

export interface ModelInfo {
  model_type: string;
  version: string;
  trained_samples: number;
  ensemble_weights: { gbdt: number; rf: number };
}

interface EnsembleArtifact extends ModelInfo {
  currency: string;
  brands: string[];
  shapes: string[];
  materials: MaterialTier[];
  years: number[];
  default_year: number;
  global_mean_price: number;
  brand_target_means: Record<string, number>;
  spec_stats: { means: number[]; stds: number[] };
  metrics: ModelMetrics;
  gbdt: {
    base: number;
    lr: number;
    trees: TreeNode[];
  };
  rf: {
    trees: TreeNode[];
  };
}

const model = weightsData as unknown as EnsembleArtifact;

export const VALID_SHAPES = ["diamond", "hybrid", "round", "teardrop"] as const;
export const VALID_MATERIALS: MaterialTier[] = ["fiberglass", "carbon", "premium_carbon"];

export const MODEL_INFO: ModelInfo = {
  model_type: model.model_type,
  version: model.version,
  trained_samples: model.trained_samples,
  ensemble_weights: model.ensemble_weights,
};

export const MODEL_METRICS: ModelMetrics = model.metrics;

export function parseSpec(value: unknown, fallback = 50): number {
  if (value === null || value === undefined || value === "") return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function parseYear(value: unknown): number {
  if (value === null || value === undefined || value === "") return model.default_year || 2026;
  const num = Number(value);
  if (!Number.isFinite(num)) return model.default_year || 2026;
  return Math.max(2023, Math.min(2027, Math.round(num)));
}

export function resolveMaterial(
  rawMaterial: unknown,
  shape: string,
  power: number,
  control: number,
  forgiveness: number,
  comfort: number
): { material: MaterialTier; isAuto: boolean } {
  const m = typeof rawMaterial === "string" ? rawMaterial.trim().toLowerCase() : "";
  if (VALID_MATERIALS.includes(m as MaterialTier)) {
    return { material: m as MaterialTier, isAuto: false };
  }
  if (comfort >= 72 || forgiveness >= 75 || (power <= 45 && control >= 60)) {
    return { material: "fiberglass", isAuto: true };
  }
  if (power >= 78 || (power >= 68 && comfort <= 55) || (shape === "diamond" && power >= 72)) {
    return { material: "premium_carbon", isAuto: true };
  }
  return { material: "carbon", isAuto: true };
}

function predictTree(tree: TreeNode, x: number[]): number {
  let node: TreeNode | undefined = tree;
  let steps = 0;
  while (node && node.v === undefined && steps < 32) {
    if (typeof node.f !== "number" || typeof node.t !== "number") {
      return model.global_mean_price;
    }
    const featIdx: number = node.f;
    const thresh: number = node.t;
    const featVal: number | undefined = x[featIdx];
    if (typeof featVal !== "number" || !Number.isFinite(featVal)) {
      return model.global_mean_price;
    }
    node = featVal <= thresh ? node.l : node.r;
    steps += 1;
  }
  return node && typeof node.v === "number" && Number.isFinite(node.v)
    ? node.v
    : model.global_mean_price;
}

function isAnyBrandValue(brand: string): boolean {
  const b = brand.trim().toLowerCase();
  return !b || b === "all" || b === "semua brand";
}

function lookupBrandTarget(brand: string): number {
  if (isAnyBrandValue(brand)) return model.global_mean_price;
  const targetLower = brand.trim().toLowerCase();
  for (const [key, val] of Object.entries(model.brand_target_means)) {
    if (key.toLowerCase() === targetLower) return val;
  }
  return model.global_mean_price;
}

function computeRawEnsemblePrice(
  brand: string,
  shape: string,
  power: number,
  control: number,
  handling: number,
  forgiveness: number,
  comfort: number,
  year: number,
  material: MaterialTier
): { rawPred: number; rfStd: number; bEnc: number } {
  const bEnc = lookupBrandTarget(brand);
  const matNum = material === "premium_carbon" ? 2 : material === "carbon" ? 1 : 0;
  const shapeClean = shape.trim().toLowerCase();
  const shpOH = VALID_SHAPES.map((s) => (s === shapeClean ? 1 : 0));

  const x = [power, control, handling, forgiveness, comfort, bEnc, year, matNum, ...shpOH];

  let gbdtPred = model.gbdt.base;
  for (const tree of model.gbdt.trees) {
    gbdtPred += model.gbdt.lr * predictTree(tree, x);
  }

  const rfPreds = model.rf.trees.map((tree) => predictTree(tree, x));
  const rfMean = rfPreds.reduce((a, b) => a + b, 0) / rfPreds.length;
  const rfVar = rfPreds.reduce((a, v) => a + (v - rfMean) ** 2, 0) / rfPreds.length;
  const rfStd = Math.sqrt(rfVar);

  const rawPred = model.ensemble_weights.gbdt * gbdtPred + model.ensemble_weights.rf * rfMean;
  return { rawPred, rfStd, bEnc };
}

export function predictRacketFairValue(racket: CatalogRacket): {
  predictedPrice: number;
  low: number;
  high: number;
} {
  const { rawPred, rfStd } = computeRawEnsemblePrice(
    racket.brand,
    racket.shape,
    racket.power,
    racket.control,
    racket.handling,
    racket.forgiveness,
    racket.comfort,
    racket.year || 2026,
    racket.material || "carbon"
  );
  const predictedPrice = Math.max(45.0, Math.min(520.0, Math.round(rawPred * 100) / 100));
  const margin = Math.round(Math.max(22, Math.min(95, 0.34 * rfStd + 0.38 * model.metrics.cv_mae)));
  return {
    predictedPrice,
    low: Math.max(40, Math.round(predictedPrice - margin)),
    high: Math.round(predictedPrice + margin),
  };
}

export function checkInputRealism(
  power: number,
  control: number,
  handling: number,
  forgiveness: number,
  comfort: number,
  lang: "id" | "en"
) {
  const userSpecs = [power, control, handling, forgiveness, comfort];
  let minDist = Infinity;

  for (const r of ALL_RACKETS) {
    const rowSpecs = [r.power, r.control, r.handling, r.forgiveness, r.comfort];
    const sqDiffs = userSpecs.reduce((acc, u, i) => acc + Math.pow((u - rowSpecs[i]) / 100.0, 2), 0);
    const dist = Math.sqrt(sqDiffs / userSpecs.length);
    if (dist < minDist) minDist = dist;
  }

  const avgSpec = userSpecs.reduce((a, b) => a + b, 0) / userSpecs.length;
  const extremeAllHigh = avgSpec >= 82 || (power >= 80 && forgiveness >= 80 && comfort >= 80);
  const extremeAllLow = avgSpec <= 20;
  const impossibleTradeoff = power >= 85 && control >= 85 && comfort >= 75;
  const oodSpecs = minDist >= 0.28;

  const realismScore = Math.max(0, Math.min(100, Math.round((1 - Math.min(1, minDist / 0.45)) * 100)));

  let warning: string | null = null;
  if (extremeAllHigh || impossibleTradeoff) {
    warning =
      lang === "en"
        ? "Rare spec mix: in real rackets, very high power usually trades off against forgiveness and comfort, so the price range is wider."
        : "Kombinasi ini jarang ada di raket sungguhan: power tinggi biasanya mengurangi forgiveness dan comfort, jadi kisaran harganya lebih lebar.";
  } else if (extremeAllLow) {
    warning =
      lang === "en"
        ? "Very low scores across all 5 axes are rare on the market. Showing the closest estimate with a wider price range."
        : "Skor serendah ini di semua sisi jarang ditemukan di pasaran. Kisaran estimasi harganya dibuat lebih lebar.";
  } else if (oodSpecs) {
    warning =
      lang === "en"
        ? "This spec mix is rare in real rackets. Compare directly with the closest matches below."
        : "Kombinasi spek ini jarang ditemukan di pasaran. Bandingkan langsung dengan rekomendasi terdekat di bawah.";
  }

  return {
    is_realistic: warning === null,
    realism_score: realismScore,
    nearest_spec_distance: Math.round(minDist * 1000) / 1000,
    warning,
  };
}

export function runEnsembleModel(
  brand: string,
  shape: string,
  power: number,
  control: number,
  handling: number,
  forgiveness: number,
  comfort: number,
  year: number,
  material: MaterialTier,
  isRealistic: boolean,
  nearestSpecDistance: number,
  lang: "id" | "en",
  nearestPrices: number[] = []
) {
  const { rawPred: initialPred, rfStd, bEnc } = computeRawEnsemblePrice(
    brand,
    shape,
    power,
    control,
    handling,
    forgiveness,
    comfort,
    year,
    material
  );

  let rawPred = initialPred;
  const avgSpec = (power + control + handling + forgiveness + comfort) / 5;
  if (!isRealistic && avgSpec >= 82 && nearestPrices.length > 0) {
    const sorted = [...nearestPrices].sort((a, b) => a - b);
    const medianNeighbor = sorted[Math.floor(sorted.length / 2)];
    const anchor = Math.max(medianNeighbor, bEnc);
    rawPred = Math.max(rawPred, 0.35 * rawPred + 0.65 * anchor);
  }
  const predictedPrice = Math.max(45.0, Math.min(520.0, Math.round(rawPred * 100) / 100));

  const anyBrand = isAnyBrandValue(brand);
  const brandSampleCount = anyBrand
    ? ALL_RACKETS.length
    : ALL_RACKETS.filter((r) => r.brand.trim().toLowerCase() === brand.trim().toLowerCase()).length;
  const isRareBrand = !anyBrand && brandSampleCount > 0 && brandSampleCount < 3;

  let confidenceLevel: "high" | "medium" | "low";
  let confidenceReason: string;

  if (!isRealistic) {
    confidenceLevel = "low";
    confidenceReason =
      lang === "en"
        ? "Spec mix sits outside common real-world rackets, so the fair range is widened."
        : "Kombinasi spek di luar pola raket padel umum, sehingga rentang estimasi diperlebar.";
  } else if (isRareBrand) {
    confidenceLevel = "medium";
    confidenceReason =
      lang === "en"
        ? `Limited catalog samples for ${brand} (${brandSampleCount} model${brandSampleCount > 1 ? "s" : ""}).`
        : `Sampel katalog untuk ${brand} masih terbatas (${brandSampleCount} model).`;
  } else if (nearestSpecDistance <= 0.17 && rfStd <= 78) {
    confidenceLevel = "high";
    confidenceReason =
      lang === "en"
        ? "Backed by closely matching rackets in our 227-model market database."
        : "Didukung banyak pembanding raket serupa di database 227 model.";
  } else {
    confidenceLevel = "medium";
    confidenceReason =
      lang === "en"
        ? "Moderate market variance across similar rackets in this spec profile."
        : "Variasi harga antar raket sekelas pada profil spek ini cukup beragam.";
  }

  const rawMargin =
    confidenceLevel === "high"
      ? 0.32 * rfStd + 0.35 * model.metrics.cv_mae
      : confidenceLevel === "medium"
      ? 0.42 * rfStd + 0.48 * model.metrics.cv_mae + (isRareBrand ? 8 : 0)
      : 0.50 * rfStd + 0.55 * model.metrics.cv_mae + 22;

  const margin = Math.round(Math.max(22, Math.min(95, rawMargin)));
  const low = Math.max(40, Math.round(predictedPrice - margin));
  const high = Math.round(predictedPrice + margin);

  const factors: string[] = [];
  if (material === "premium_carbon") {
    factors.push(lang === "en" ? "Premium Carbon 15K-24K (+)" : "Material Carbon Pro 15K-24K (+)");
  } else if (material === "fiberglass") {
    factors.push(lang === "en" ? "Fiberglass / Hybrid Face (-)" : "Material Fiberglass / Hybrid (-)");
  } else {
    factors.push(lang === "en" ? "Standard Carbon 3K-12K" : "Material Carbon Standar 3K-12K");
  }

  if (year >= 2027) {
    factors.push(lang === "en" ? `Latest ${year} Lineup (+)` : `Rilis Terbaru ${year} (+)`);
  } else if (year <= 2025) {
    factors.push(lang === "en" ? `Prior Season ${year} Discount (-)` : `Seri ${year} Harga Lebih Terjangkau (-)`);
  } else {
    factors.push(lang === "en" ? `Current ${year} Season` : `Seri Rilis ${year}`);
  }

  if (!isAnyBrandValue(brand)) {
    const diff = bEnc - model.global_mean_price;
    if (diff >= 30) {
      factors.push(lang === "en" ? `Premium Brand Tier (${brand})` : `Segmen Brand Premium (${brand})`);
    } else if (diff <= -30) {
      factors.push(lang === "en" ? `Value Brand Tier (${brand})` : `Segmen Brand Value (${brand})`);
    }
  }

  if (power >= 75 && comfort <= 55) {
    factors.push(lang === "en" ? "Stiff Pro-Attack Spec (+)" : "Karakter Kaku / Pro-Attack (+)");
  } else if (comfort >= 75 && forgiveness >= 75) {
    factors.push(lang === "en" ? "Soft Arm-Friendly Spec (-)" : "Karakter Empuk / Pemula (-)");
  }

  return {
    predicted_price: predictedPrice,
    price_range: { low, high, margin },
    confidence_level: confidenceLevel,
    confidence_reason: confidenceReason,
    price_factors: factors,
  };
}

export function recommendTop3(
  brand: string,
  shape: string,
  power: number,
  control: number,
  handling: number,
  forgiveness: number,
  comfort: number,
  lang: "id" | "en" = "id",
  maxBudget: number = 0,
  explicitMaterial: MaterialTier | null = null
) {
  const isAnyBrand = isAnyBrandValue(brand);
  const targetBrand = brand ? brand.trim().toLowerCase() : "";
  const targetShape = shape ? shape.trim().toLowerCase() : "";
  const userSpecs = [power, control, handling, forgiveness, comfort];

  const eligibleRackets = maxBudget > 0 ? ALL_RACKETS.filter((r) => r.price <= maxBudget) : ALL_RACKETS;

  const scored = eligibleRackets.map((r) => {
    const rowSpecs = [r.power, r.control, r.handling, r.forgiveness, r.comfort];
    const sqDiffs = userSpecs.reduce((acc, u, i) => acc + Math.pow((u - rowSpecs[i]) / 100.0, 2), 0);
    const normDist = Math.sqrt(sqDiffs / userSpecs.length);
    const specsSim = Math.max(0.0, 1.0 - normDist);

    const isBrandMatch = !isAnyBrand && r.brand.trim().toLowerCase() === targetBrand;
    const isShapeMatch = r.shape.trim().toLowerCase() === targetShape;
    const isMaterialMatch = explicitMaterial !== null && r.material === explicitMaterial;

    const shapeMatchScore = isShapeMatch ? 1.0 : 0.0;
    const brandMatchScore = isBrandMatch ? 1.0 : 0.0;

    let compositeScore = isAnyBrand
      ? 0.72 * specsSim + 0.28 * shapeMatchScore
      : 0.50 * specsSim + 0.30 * brandMatchScore + 0.20 * shapeMatchScore;

    if (explicitMaterial !== null) {
      compositeScore = Math.min(1.0, compositeScore * 0.94 + (isMaterialMatch ? 0.06 : 0.0));
    }

    const simPercentage = Math.round(compositeScore * 1000) / 10;

    const reasons: string[] = [];
    if (isBrandMatch) {
      reasons.push(lang === "en" ? `Same brand (${r.brand})` : `Brand sama (${r.brand})`);
    }
    if (isShapeMatch) {
      reasons.push(lang === "en" ? `Same frame shape (${r.shape})` : `Bentuk sama (${r.shape})`);
    }
    if (specsSim >= 0.85) {
      reasons.push(lang === "en" ? "Close power and control match" : "Skor power dan kontrol sangat dekat");
    } else if (specsSim >= 0.7) {
      reasons.push(lang === "en" ? "Similar court feel" : "Karakter ayunan mirip");
    }

    const defaultReason =
      lang === "en" ? "Closest match to your playstyle profile" : "Karakteristik paling mendekati profil pilihanmu";
    const matchReason = reasons.length > 0 ? reasons.join(" & ") : defaultReason;

    return {
      racket: r,
      similarity_percentage: simPercentage,
      match_reason: matchReason,
      brand_match: isBrandMatch,
      shape_match: isShapeMatch,
      specs_sim: Math.round(specsSim * 1000) / 1000,
      _composite: compositeScore,
    };
  });

  scored.sort((a, b) => b._composite - a._composite);

  return scored.slice(0, 3).map((item) => {
    const r = item.racket;
    const fair = predictRacketFairValue(r);
    const dealDeltaPct =
      r.price > 0 && fair.predictedPrice > 0
        ? Math.round(((r.price - fair.predictedPrice) / fair.predictedPrice) * 100)
        : 0;

    return {
      slug: slugifyRacketName(r.name),
      name: r.name,
      brand: r.brand,
      shape: r.shape,
      year: r.year,
      material: r.material,
      price: Math.round(r.price * 100) / 100,
      estimated_fair_price: fair.predictedPrice,
      deal_delta_pct: dealDeltaPct,
      power: r.power,
      control: r.control,
      handling: r.handling,
      forgiveness: r.forgiveness,
      comfort: r.comfort,
      product_url: r.product_url,
      similarity_percentage: item.similarity_percentage,
      match_reason: item.match_reason,
      brand_match: item.brand_match,
      shape_match: item.shape_match,
      specs_sim: item.specs_sim,
    };
  });
}
