import logging
import os
import re
import unicodedata
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

logger = logging.getLogger(__name__)


def slugify_racket_name(name: str) -> str:
    normalized = unicodedata.normalize("NFD", name)
    stripped = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    lowered = stripped.lower().replace("+", "-plus")
    slug = re.sub(r"[^a-z0-9]+", "-", lowered)
    return re.sub(r"-+", "-", slug).strip("-")

from app.model import HybridEnsemblePriceModel, VALID_SHAPES, resolve_material
from app.schemas import PredictRequest, PredictResponse, MetadataResponse
from app.recommender import RacketRecommender

model: HybridEnsemblePriceModel | None = None
recommender: RacketRecommender | None = None

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(BASE_DIR)
WEIGHTS_PATH = os.path.join(ROOT_DIR, "model_weights.json")
DATASET_PATH = os.path.join(BASE_DIR, "rackets.csv")


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model, recommender
    print("Loading Hybrid GBDT + Random Forest ensemble model...")
    if not os.path.exists(WEIGHTS_PATH):
        raise FileNotFoundError(f"Model weights not found at {WEIGHTS_PATH}")
    if not os.path.exists(DATASET_PATH):
        raise FileNotFoundError(f"Dataset file not found at {DATASET_PATH}")

    model = HybridEnsemblePriceModel(WEIGHTS_PATH)
    recommender = RacketRecommender(DATASET_PATH)

    print("Hybrid ensemble model and recommender loaded successfully!")
    yield
    print("Shutting down application...")


app = FastAPI(
    title="Smart Padel Racket Price Estimator & Recommendation API",
    description="API estimasi harga raket padel berbasis Hybrid GBDT + Random Forest Ensemble (5-Fold CV) & rekomendasi raket serupa",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3010",
        "https://padel-racket-estimator.vercel.app",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": "Smart Padel Racket Price Estimator & Recommendation API",
        "version": "2.0.0",
        "model_type": model.artifact["model_type"] if model else "unloaded",
    }


@app.get("/metadata", response_model=MetadataResponse)
def get_metadata():
    if recommender is None or model is None:
        raise HTTPException(status_code=503, detail="Service belum siap")
    meta = recommender.get_metadata()
    return MetadataResponse(
        brands=model.brands,
        shapes=model.shapes,
        materials=model.materials,
        years=model.years,
        total_rackets=meta["total_rackets"],
        model_info={
            "model_type": model.artifact["model_type"],
            "version": model.artifact["version"],
            "metrics": model.metrics,
        },
    )


@app.post("/predict", response_model=PredictResponse)
def predict_price(payload: PredictRequest):
    if model is None or recommender is None:
        raise HTTPException(status_code=503, detail="Model atau recommender belum siap")

    shape_clean = payload.shape.strip().lower()
    target_lang = "en" if (payload.lang or "id").lower() == "en" else "id"

    if shape_clean not in VALID_SHAPES:
        msg = (
            "Valid frame shape is required (diamond, teardrop, round, or hybrid)."
            if target_lang == "en"
            else "Bentuk rangka raket wajib dipilih (diamond, teardrop, round, atau hybrid)."
        )
        raise HTTPException(status_code=400, detail=msg)

    try:
        resolved_year = payload.year or model.default_year
        resolved_material, is_mat_auto = resolve_material(
            payload.material or "auto",
            shape_clean,
            payload.power,
            payload.control,
            payload.forgiveness,
            payload.comfort,
        )

        realism = recommender.check_realism(
            power=payload.power,
            control=payload.control,
            handling=payload.handling,
            forgiveness=payload.forgiveness,
            comfort=payload.comfort,
            lang=target_lang,
        )

        brand_str = payload.brand or ""
        brand_count = (
            len(recommender.df)
            if not brand_str.strip() or brand_str.strip().lower() in ("all", "semua brand")
            else int((recommender.df["brand"].str.strip().str.lower() == brand_str.strip().lower()).sum())
        )

        recommendations = recommender.recommend_top_3(
            brand=payload.brand or "",
            shape=shape_clean,
            power=payload.power,
            control=payload.control,
            handling=payload.handling,
            forgiveness=payload.forgiveness,
            comfort=payload.comfort,
            lang=target_lang,
            max_budget=float(payload.max_budget or 0),
            explicit_material=None if is_mat_auto else resolved_material,
        )

        neighbor_prices = [float(r["price"]) for r in recommendations if float(r["price"]) > 0]
        pred = model.predict(
            brand=brand_str,
            shape=shape_clean,
            power=payload.power,
            control=payload.control,
            handling=payload.handling,
            forgiveness=payload.forgiveness,
            comfort=payload.comfort,
            year=resolved_year,
            material=resolved_material,
            is_realistic=realism["is_realistic"],
            nearest_spec_distance=realism["nearest_spec_distance"],
            brand_sample_count=brand_count,
            lang=target_lang,
            nearest_prices=neighbor_prices,
        )

        enriched_recommendations = []
        for rec in recommendations:
            fair = model.predict(
                brand=rec["brand"],
                shape=rec["shape"],
                power=rec["power"],
                control=rec["control"],
                handling=rec["handling"],
                forgiveness=rec["forgiveness"],
                comfort=rec["comfort"],
                year=rec["year"],
                material=rec["material"],
                is_realistic=True,
                nearest_spec_distance=0.0,
                brand_sample_count=len(recommender.df),
                lang=target_lang,
            )
            fair_price = fair["predicted_price"]
            deal_delta = (
                round(((rec["price"] - fair_price) / fair_price) * 100)
                if rec["price"] > 0 and fair_price > 0
                else 0
            )
            enriched_recommendations.append(
                {
                    **rec,
                    "slug": slugify_racket_name(rec["name"]),
                    "estimated_fair_price": fair_price,
                    "deal_delta_pct": deal_delta,
                }
            )

        return PredictResponse(
            predicted_price=pred["predicted_price"],
            price_range=pred["price_range"],
            confidence_level=pred["confidence_level"],
            confidence_reason=pred["confidence_reason"],
            price_factors=pred["price_factors"],
            resolved_material=resolved_material,
            resolved_year=resolved_year,
            realism_score=realism["realism_score"],
            realism_warning=realism["warning"],
            model_metrics=model.metrics,
            model_info={
                "model_type": model.artifact["model_type"],
                "version": model.artifact["version"],
                "trained_samples": model.artifact.get("trained_samples", len(recommender.df)),
                "ensemble_weights": model.artifact.get("ensemble_weights", {"gbdt": 0.65, "rf": 0.35}),
            },
            currency="EUR",
            recommendations=enriched_recommendations,
        )
    except Exception:
        logger.exception("[/predict] unexpected inference error")
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat menghitung estimasi. Silakan coba lagi.",
        )
