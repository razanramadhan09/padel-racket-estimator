import { NextResponse } from "next/server";
import {
  MODEL_INFO,
  MODEL_METRICS,
  VALID_SHAPES,
  checkInputRealism,
  parseSpec,
  parseYear,
  recommendTop3,
  resolveMaterial,
  runEnsembleModel,
} from "@/lib/valuationEngine";

const MAX_PREDICT_BODY_BYTES = 4096;

export async function POST(req: Request) {
  const declaredLen = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(declaredLen) && declaredLen > MAX_PREDICT_BODY_BYTES) {
    return NextResponse.json(
      { detail: "Data permintaan terlalu besar. Coba kirim ulang dengan parameter yang lebih ringkas." },
      { status: 413 }
    );
  }

  let rawBody: unknown;
  try {
    const rawText = await req.text();
    if (rawText.length > MAX_PREDICT_BODY_BYTES) {
      return NextResponse.json(
        { detail: "Data permintaan terlalu besar. Coba kirim ulang dengan parameter yang lebih ringkas." },
        { status: 413 }
      );
    }
    rawBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { detail: "Format data permintaan tidak valid. Coba ulangi lagi." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { detail: "Format data permintaan tidak sesuai. Coba ulangi lagi." },
      { status: 400 }
    );
  }

  try {
    const body = rawBody as Record<string, unknown>;
    const {
      brand,
      shape,
      power,
      control,
      handling,
      forgiveness,
      comfort,
      year,
      material = "auto",
      lang = "id",
      max_budget = 0,
    } = body;

    const targetLang: "id" | "en" = lang === "en" ? "en" : "id";

    if (
      !shape ||
      !(VALID_SHAPES as readonly string[]).includes(String(shape).trim().toLowerCase())
    ) {
      const msg =
        targetLang === "en"
          ? "Choose a valid head shape (diamond, teardrop, round, or hybrid)."
          : "Pilih bentuk kepala raket terlebih dulu (diamond, teardrop, round, atau hybrid).";
      return NextResponse.json({ detail: msg }, { status: 400 });
    }

    const safeBrand = typeof brand === "string" ? brand.trim().slice(0, 60) : "";
    const safeShape = String(shape).trim().toLowerCase();
    const pPower = parseSpec(power, 50);
    const pControl = parseSpec(control, 50);
    const pHandling = parseSpec(handling, 50);
    const pForgiveness = parseSpec(forgiveness, 50);
    const pComfort = parseSpec(comfort, 50);
    const pYear = parseYear(year);
    const budgetLimit =
      Number.isFinite(Number(max_budget)) && Number(max_budget) > 0 ? Number(max_budget) : 0;

    const { material: resolvedMaterial, isAuto: isMaterialAuto } = resolveMaterial(
      material,
      safeShape,
      pPower,
      pControl,
      pForgiveness,
      pComfort
    );

    const realism = checkInputRealism(pPower, pControl, pHandling, pForgiveness, pComfort, targetLang);

    const recommendations = recommendTop3(
      safeBrand,
      safeShape,
      pPower,
      pControl,
      pHandling,
      pForgiveness,
      pComfort,
      targetLang,
      budgetLimit,
      isMaterialAuto ? null : resolvedMaterial
    );

    const neighborPrices = recommendations.map((r) => r.price).filter((p) => p > 0);
    const prediction = runEnsembleModel(
      safeBrand,
      safeShape,
      pPower,
      pControl,
      pHandling,
      pForgiveness,
      pComfort,
      pYear,
      resolvedMaterial,
      realism.is_realistic,
      realism.nearest_spec_distance,
      targetLang,
      neighborPrices
    );

    return NextResponse.json({
      predicted_price: prediction.predicted_price,
      price_range: prediction.price_range,
      confidence_level: prediction.confidence_level,
      confidence_reason: prediction.confidence_reason,
      price_factors: prediction.price_factors,
      resolved_material: resolvedMaterial,
      resolved_year: pYear,
      realism_score: realism.realism_score,
      realism_warning: realism.warning,
      model_metrics: MODEL_METRICS,
      model_info: MODEL_INFO,
      currency: "EUR",
      recommendations,
    });
  } catch (err: unknown) {
    console.error("[/api/predict] unexpected error:", err);
    return NextResponse.json(
      { detail: "Terjadi kesalahan saat menghitung estimasi. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
