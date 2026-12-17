import json
import math
from typing import Dict, Any, List, Tuple

VALID_SHAPES = ["diamond", "hybrid", "round", "teardrop"]
VALID_MATERIALS = ["fiberglass", "carbon", "premium_carbon"]


def is_any_brand(brand: str) -> bool:
    b = (brand or "").strip().lower()
    return not b or b in ("all", "semua brand")


def resolve_material(
    raw_material: str,
    shape: str,
    power: int,
    control: int,
    forgiveness: int,
    comfort: int,
) -> Tuple[str, bool]:
    m = (raw_material or "").strip().lower()
    if m in VALID_MATERIALS:
        return m, False
    if comfort >= 72 or forgiveness >= 75 or (power <= 45 and control >= 60):
        return "fiberglass", True
    if power >= 78 or (power >= 68 and comfort <= 55) or (shape == "diamond" and power >= 72):
        return "premium_carbon", True
    return "carbon", True


class HybridEnsemblePriceModel:
    """Pure-Python inference engine for the Hybrid GBDT + Random Forest ensemble exported to model_weights.json."""

    def __init__(self, weights_path: str):
        with open(weights_path, "r", encoding="utf-8") as f:
            self.artifact: Dict[str, Any] = json.load(f)

        self.brands: List[str] = self.artifact["brands"]
        self.shapes: List[str] = self.artifact["shapes"]
        self.materials: List[str] = self.artifact["materials"]
        self.years: List[int] = self.artifact["years"]
        self.default_year: int = self.artifact.get("default_year", 2026)
        self.global_mean_price: float = float(self.artifact["global_mean_price"])
        self.brand_target_means: Dict[str, float] = {
            k.lower(): float(v) for k, v in self.artifact["brand_target_means"].items()
        }
        self.gbdt_weight: float = float(self.artifact["ensemble_weights"]["gbdt"])
        self.rf_weight: float = float(self.artifact["ensemble_weights"]["rf"])
        self.metrics: Dict[str, Any] = self.artifact["metrics"]
        self.gbdt = self.artifact["gbdt"]
        self.rf = self.artifact["rf"]

    def _predict_tree(self, node: Dict[str, Any], x: List[float]) -> float:
        cur: Any = node
        steps = 0
        while isinstance(cur, dict) and "v" not in cur and steps < 32:
            feat_idx = cur.get("f")
            thresh = cur.get("t")
            if not isinstance(feat_idx, int) or feat_idx < 0 or feat_idx >= len(x) or not isinstance(thresh, (int, float)):
                return self.global_mean_price
            feat_val = x[feat_idx]
            if not math.isfinite(feat_val):
                return self.global_mean_price
            cur = cur.get("l") if feat_val <= thresh else cur.get("r")
            steps += 1
        if isinstance(cur, dict) and isinstance(cur.get("v"), (int, float)) and math.isfinite(cur["v"]):
            return float(cur["v"])
        return self.global_mean_price

    def _lookup_brand_target(self, brand: str) -> float:
        if is_any_brand(brand):
            return self.global_mean_price
        return self.brand_target_means.get(brand.strip().lower(), self.global_mean_price)

    def predict(
        self,
        brand: str,
        shape: str,
        power: int,
        control: int,
        handling: int,
        forgiveness: int,
        comfort: int,
        year: int,
        material: str,
        is_realistic: bool,
        nearest_spec_distance: float = 0.1,
        brand_sample_count: int = 20,
        lang: str = "id",
        nearest_prices: List[float] | None = None,
    ) -> Dict[str, Any]:
        b_enc = self._lookup_brand_target(brand)
        mat_num = 2 if material == "premium_carbon" else (1 if material == "carbon" else 0)
        shape_clean = shape.strip().lower()
        shp_oh = [1.0 if s == shape_clean else 0.0 for s in VALID_SHAPES]

        x = [
            float(power),
            float(control),
            float(handling),
            float(forgiveness),
            float(comfort),
            b_enc,
            float(year),
            float(mat_num),
            *shp_oh,
        ]

        gbdt_pred = float(self.gbdt["base"])
        lr = float(self.gbdt["lr"])
        for tree in self.gbdt["trees"]:
            gbdt_pred += lr * self._predict_tree(tree, x)

        rf_preds = [self._predict_tree(tree, x) for tree in self.rf["trees"]]
        if rf_preds:
            rf_mean = sum(rf_preds) / len(rf_preds)
            rf_var = sum((v - rf_mean) ** 2 for v in rf_preds) / len(rf_preds)
            rf_std = math.sqrt(rf_var)
        else:
            rf_mean = self.global_mean_price
            rf_std = 0.0

        raw_pred = self.gbdt_weight * gbdt_pred + self.rf_weight * rf_mean
        avg_spec = (power + control + handling + forgiveness + comfort) / 5.0
        if not is_realistic and avg_spec >= 82 and nearest_prices:
            valid_neighbors = sorted(p for p in nearest_prices if p > 0)
            if valid_neighbors:
                median_neighbor = valid_neighbors[len(valid_neighbors) // 2]
                anchor = max(median_neighbor, b_enc)
                raw_pred = max(raw_pred, 0.35 * raw_pred + 0.65 * anchor)
        predicted_price = max(45.0, min(520.0, round(raw_pred, 2)))

        any_brand = is_any_brand(brand)
        is_rare_brand = (not any_brand) and (0 < brand_sample_count < 3)

        if not is_realistic:
            confidence_level = "low"
            confidence_reason = (
                "Spec mix sits outside common real-world rackets, so the fair range is widened."
                if lang == "en"
                else "Kombinasi spek di luar pola raket padel umum, sehingga rentang estimasi diperlebar."
            )
        elif is_rare_brand:
            confidence_level = "medium"
            confidence_reason = (
                f"Limited catalog samples for {brand} ({brand_sample_count} model{'s' if brand_sample_count > 1 else ''})."
                if lang == "en"
                else f"Sampel katalog untuk {brand} masih terbatas ({brand_sample_count} model)."
            )
        elif nearest_spec_distance <= 0.17 and rf_std <= 78:
            confidence_level = "high"
            confidence_reason = (
                "Backed by closely matching rackets in our 227-model market database."
                if lang == "en"
                else "Didukung banyak pembanding raket serupa di database 227 model."
            )
        else:
            confidence_level = "medium"
            confidence_reason = (
                "Moderate market variance across similar rackets in this spec profile."
                if lang == "en"
                else "Variasi harga antar raket sekelas pada profil spek ini cukup beragam."
            )

        if confidence_level == "high":
            raw_margin = 0.32 * rf_std + 0.35 * float(self.metrics["cv_mae"])
        elif confidence_level == "medium":
            raw_margin = 0.42 * rf_std + 0.48 * float(self.metrics["cv_mae"]) + (8 if is_rare_brand else 0)
        else:
            raw_margin = 0.50 * rf_std + 0.55 * float(self.metrics["cv_mae"]) + 22

        margin = round(max(22.0, min(95.0, raw_margin)))
        low = max(40.0, round(predicted_price - margin))
        high = round(predicted_price + margin)

        factors: List[str] = []
        if material == "premium_carbon":
            factors.append("Premium Carbon 15K–24K (+)" if lang == "en" else "Material Carbon Pro 15K–24K (+)")
        elif material == "fiberglass":
            factors.append("Fiberglass / Hybrid Face (−)" if lang == "en" else "Material Fiberglass / Hybrid (−)")
        else:
            factors.append("Standard Carbon 3K–12K" if lang == "en" else "Material Carbon Standar 3K–12K")

        if year >= 2027:
            factors.append(f"Latest {year} Lineup (+)" if lang == "en" else f"Rilis Terbaru {year} (+)")
        elif year <= 2025:
            factors.append(
                f"Prior Season {year} Discount (−)" if lang == "en" else f"Seri {year} Harga Lebih Terjangkau (−)"
            )
        else:
            factors.append(f"Current {year} Season" if lang == "en" else f"Seri Rilis {year}")

        if not is_any_brand(brand):
            diff = b_enc - self.global_mean_price
            if diff >= 30:
                factors.append(f"Premium Brand Tier ({brand})" if lang == "en" else f"Segmen Brand Premium ({brand})")
            elif diff <= -30:
                factors.append(f"Value Brand Tier ({brand})" if lang == "en" else f"Segmen Brand Value ({brand})")

        if power >= 75 and comfort <= 55:
            factors.append("Stiff Pro-Attack Spec (+)" if lang == "en" else "Karakter Kaku / Pro-Attack (+)")
        elif comfort >= 75 and forgiveness >= 75:
            factors.append("Soft Arm-Friendly Spec (−)" if lang == "en" else "Karakter Empuk / Pemula (−)")

        return {
            "predicted_price": predicted_price,
            "price_range": {"low": low, "high": high, "margin": margin},
            "confidence_level": confidence_level,
            "confidence_reason": confidence_reason,
            "price_factors": factors,
        }
