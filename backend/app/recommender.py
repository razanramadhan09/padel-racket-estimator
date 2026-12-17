import math
import pandas as pd
from typing import List, Dict, Any, Optional

GBP_TO_EUR = 1.18
VALID_SHAPES = {"diamond", "hybrid", "round", "teardrop"}


def infer_shape(row: pd.Series) -> str:
    raw_shape = str(row.get("shape", "") or "").strip().lower()
    if raw_shape in VALID_SHAPES:
        return raw_shape
    name = str(row.get("name", "") or "").lower()
    if any(k in name for k in ("ctrl", "control", "round", "comfort")):
        return "round"
    if "hybrid" in name:
        return "hybrid"
    if any(k in name for k in ("attack", "diamond", "power", "hrd", "xplo", "fury")):
        return "diamond"
    power = float(row.get("power", 50) or 50)
    control = float(row.get("control", 50) or 50)
    if power - control >= 15:
        return "diamond"
    if control - power >= 15:
        return "round"
    return "teardrop"


def extract_material_tier(face: Any, name: Any) -> str:
    text = f"{face or ''} {name or ''}".lower()
    if any(k in text for k in ("24k", "18k", "16k", "15k", "aluminized", "alum", "hes", "12k xtreme", "cork")):
        return "premium_carbon"
    if any(k in text for k in ("fiber", "fibreglass", "fiberglass", "glass", "fibrix", "polyglass", "glaphite", "flex")):
        return "fiberglass"
    return "carbon"


class RacketRecommender:
    def __init__(self, csv_path: str):
        self.csv_path = csv_path
        df = pd.read_csv(csv_path)
        for col in ("power", "control", "handling", "forgiveness", "comfort"):
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(50).round().astype(int)
        df["price"] = pd.to_numeric(df["price"], errors="coerce").fillna(0.0)
        if "currency" in df.columns:
            is_gbp = df["currency"].astype(str).str.upper().str.strip() == "GBP"
            df.loc[is_gbp, "price"] = (df.loc[is_gbp, "price"] * GBP_TO_EUR).round(2)
        df = df[df["price"] > 0].copy()
        df["shape"] = df.apply(infer_shape, axis=1)
        df["year"] = pd.to_numeric(df.get("year", 2026), errors="coerce").fillna(2026).astype(int)
        df["material"] = df.apply(lambda r: extract_material_tier(r.get("face", ""), r.get("name", "")), axis=1)
        df["brand"] = df["brand"].fillna("Other").astype(str)
        df["name"] = df["name"].fillna("Unnamed Racket").astype(str)
        df["product_url"] = df["product_url"].fillna("#").astype(str)
        self.df = df.reset_index(drop=True)

    def get_metadata(self) -> Dict[str, Any]:
        brands = sorted(self.df["brand"].dropna().unique().tolist())
        shapes = sorted(self.df["shape"].dropna().unique().tolist())
        return {
            "brands": brands,
            "shapes": shapes,
            "total_rackets": len(self.df),
        }

    def check_realism(
        self,
        power: int,
        control: int,
        handling: int,
        forgiveness: int,
        comfort: int,
        lang: str = "id",
    ) -> Dict[str, Any]:
        user_specs = [power, control, handling, forgiveness, comfort]
        min_dist = float("inf")
        for _, row in self.df.iterrows():
            row_specs = [
                float(row["power"]),
                float(row["control"]),
                float(row["handling"]),
                float(row["forgiveness"]),
                float(row["comfort"]),
            ]
            sq_diffs = sum(((u - r) / 100.0) ** 2 for u, r in zip(user_specs, row_specs))
            dist = math.sqrt(sq_diffs / 5.0)
            if dist < min_dist:
                min_dist = dist

        avg_spec = sum(user_specs) / 5.0
        extreme_all_high = avg_spec >= 82 or (power >= 80 and forgiveness >= 80 and comfort >= 80)
        extreme_all_low = avg_spec <= 20
        impossible_tradeoff = power >= 85 and control >= 85 and comfort >= 75
        ood_specs = min_dist >= 0.28

        realism_score = max(0, min(100, round((1.0 - min(1.0, min_dist / 0.45)) * 100)))
        warning: Optional[str] = None

        if extreme_all_high or impossible_tradeoff:
            warning = (
                "Unusual spec combination: in real padel rackets, very high Power normally trades off against Forgiveness and Comfort. Price uncertainty is higher."
                if lang == "en"
                else "Kombinasi spek tidak umum: pada raket padel nyata, Power sangat tinggi biasanya mengurangi Forgiveness dan Comfort. Rentang ketidakpastian estimasi diperlebar."
            )
        elif extreme_all_low:
            warning = (
                "Extremely low specs across all axes do not match real market rackets. Showing closest realistic market estimate with wider uncertainty."
                if lang == "en"
                else "Nilai spek yang terlalu rendah di semua sisi jarang ditemukan di pasar nyata. Estimasi ditampilkan dengan rentang ketidakpastian lebih lebar."
            )
        elif ood_specs:
            warning = (
                "This spec profile sits outside typical real-world racket distributions. Consider checking the nearest matched models below."
                if lang == "en"
                else "Profil spek ini berada di luar distribusi mayoritas raket nyata. Pertimbangkan membandingkan langsung dengan rekomendasi terdekat di bawah."
            )

        return {
            "is_realistic": warning is None,
            "realism_score": realism_score,
            "nearest_spec_distance": round(min_dist, 3),
            "warning": warning,
        }

    def recommend_top_3(
        self,
        brand: str,
        shape: str,
        power: int,
        control: int,
        handling: int,
        forgiveness: int,
        comfort: int,
        lang: str = "id",
        max_budget: float = 0.0,
        explicit_material: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        target_brand = (brand or "").strip().lower()
        is_any_brand = not target_brand or target_brand in ("all", "semua brand")
        target_shape = (shape or "").strip().lower()

        eligible = self.df[self.df["price"] <= max_budget] if max_budget > 0 else self.df
        scores = []
        user_specs = [power, control, handling, forgiveness, comfort]

        for _, row in eligible.iterrows():
            row_brand = str(row["brand"]).strip().lower()
            row_shape = str(row["shape"]).strip().lower()
            row_specs = [
                float(row["power"]),
                float(row["control"]),
                float(row["handling"]),
                float(row["forgiveness"]),
                float(row["comfort"]),
            ]

            sq_diffs = sum(((u - r) / 100.0) ** 2 for u, r in zip(user_specs, row_specs))
            norm_dist = math.sqrt(sq_diffs / len(user_specs))
            specs_sim = max(0.0, 1.0 - norm_dist)

            is_brand_match = (not is_any_brand) and (row_brand == target_brand)
            is_shape_match = row_shape == target_shape
            is_material_match = explicit_material is not None and str(row["material"]) == explicit_material

            brand_score = 1.0 if is_brand_match else 0.0
            shape_score = 1.0 if is_shape_match else 0.0

            if is_any_brand:
                composite_score = 0.72 * specs_sim + 0.28 * shape_score
            else:
                composite_score = 0.50 * specs_sim + 0.30 * brand_score + 0.20 * shape_score

            if explicit_material is not None:
                composite_score = min(1.0, composite_score * 0.94 + (0.06 if is_material_match else 0.0))

            sim_percentage = round(composite_score * 100, 1)

            reasons = []
            if is_brand_match:
                reasons.append(f"Same brand ({row['brand']})" if lang == "en" else f"Merek sama ({row['brand']})")
            if is_shape_match:
                reasons.append(
                    f"Same frame shape ({row['shape']})" if lang == "en" else f"Bentuk sama ({row['shape']})"
                )
            if specs_sim >= 0.85:
                reasons.append(
                    "Highly accurate spec alignment" if lang == "en" else "Spesifikasi performa sangat presisi"
                )
            elif specs_sim >= 0.70:
                reasons.append("Similar playing dynamics" if lang == "en" else "Karakteristik permainan mirip")

            default_reason = (
                "Closest match to your playstyle profile"
                if lang == "en"
                else "Karakteristik paling mendekati profil pilihanmu"
            )
            reason_str = " & ".join(reasons) if reasons else default_reason

            scores.append(
                {
                    "name": str(row["name"]),
                    "brand": str(row["brand"]),
                    "shape": str(row["shape"]),
                    "year": int(row["year"]),
                    "material": str(row["material"]),
                    "price": round(float(row["price"]), 2),
                    "power": int(row["power"]),
                    "control": int(row["control"]),
                    "handling": int(row["handling"]),
                    "forgiveness": int(row["forgiveness"]),
                    "comfort": int(row["comfort"]),
                    "product_url": str(row["product_url"]),
                    "similarity_percentage": sim_percentage,
                    "match_reason": reason_str,
                    "brand_match": is_brand_match,
                    "shape_match": is_shape_match,
                    "specs_sim": round(specs_sim, 3),
                    "_composite": composite_score,
                }
            )

        scores.sort(key=lambda x: x["_composite"], reverse=True)
        return [{k: v for k, v in item.items() if k != "_composite"} for item in scores[:3]]
