from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class PriceRange(BaseModel):
    low: float
    high: float
    margin: float


class ModelMetrics(BaseModel):
    cv_folds: int
    cv_rmse: float
    cv_mae: float
    cv_r2: float


class PredictRequest(BaseModel):
    brand: str = Field(default="", description="Merek raket (kosong atau 'ALL' untuk semua brand)")
    shape: str = Field(..., description="Bentuk raket: 'diamond', 'hybrid', 'round', 'teardrop'")
    power: int = Field(..., ge=0, le=100, description="Nilai power (0-100)")
    control: int = Field(..., ge=0, le=100, description="Nilai control (0-100)")
    handling: int = Field(..., ge=0, le=100, description="Nilai handling (0-100)")
    forgiveness: int = Field(..., ge=0, le=100, description="Nilai forgiveness (0-100)")
    comfort: int = Field(..., ge=0, le=100, description="Nilai comfort (0-100)")
    year: Optional[int] = Field(default=2026, ge=2023, le=2027, description="Tahun rilis raket")
    material: Optional[str] = Field(default="auto", description="Tier material: 'auto', 'fiberglass', 'carbon', 'premium_carbon'")
    lang: Optional[str] = Field(default="id", description="Bahasa output: 'id' atau 'en'")
    max_budget: Optional[float] = Field(default=0, ge=0, description="Batas budget maksimal dalam EUR (0 = tanpa batas)")


class RacketRecommendation(BaseModel):
    slug: Optional[str] = None
    name: str
    brand: str
    shape: str
    year: int
    material: str
    price: float
    estimated_fair_price: Optional[float] = None
    deal_delta_pct: Optional[int] = None
    power: int
    control: int
    handling: int
    forgiveness: int
    comfort: int
    product_url: str
    similarity_percentage: float
    match_reason: str
    brand_match: bool
    shape_match: bool
    specs_sim: float


class ModelInfoSummary(BaseModel):
    model_type: str
    version: str
    trained_samples: int
    ensemble_weights: dict


class PredictResponse(BaseModel):
    predicted_price: float
    price_range: PriceRange
    confidence_level: Literal["high", "medium", "low"]
    confidence_reason: str
    price_factors: List[str]
    resolved_material: str
    resolved_year: int
    realism_score: int
    realism_warning: Optional[str] = None
    model_metrics: ModelMetrics
    model_info: Optional[ModelInfoSummary] = None
    currency: str = "EUR"
    recommendations: List[RacketRecommendation]


class MetadataResponse(BaseModel):
    brands: List[str]
    shapes: List[str]
    materials: List[str]
    years: List[int]
    total_rackets: int
    model_info: dict
