import { NextResponse } from "next/server";
import racketsData from "@/data/rackets.json";
import weightsData from "@/data/modelWeights.json";

export async function GET() {
  try {
    return NextResponse.json(
      {
        brands: weightsData.brands,
        shapes: weightsData.shapes,
        materials: weightsData.materials,
        years: weightsData.years,
        total_rackets: racketsData.length,
        model_info: {
          model_type: weightsData.model_type,
          version: weightsData.version,
          metrics: weightsData.metrics,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (err: unknown) {
    console.error("[/api/metadata] unexpected error:", err);
    return NextResponse.json(
      { detail: "Gagal memuat metadata katalog." },
      { status: 500 }
    );
  }
}
