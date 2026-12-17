import os
import json
import pandas as pd

GBP_TO_EUR = 1.18
VALID_SHAPES = {"diamond", "hybrid", "round", "teardrop"}


def infer_shape(row):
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


def extract_material_tier(face, name):
    text = f"{face or ''} {name or ''}".lower()
    if any(k in text for k in ("24k", "18k", "16k", "15k", "aluminized", "alum", "hes", "12k xtreme", "cork")):
        return "premium_carbon"
    if any(k in text for k in ("fiber", "fibreglass", "fiberglass", "glass", "fibrix", "polyglass", "glaphite", "flex")):
        return "fiberglass"
    return "carbon"


def main():
    os.makedirs("frontend/src/data", exist_ok=True)
    df = pd.read_csv("rackets.csv")
    df["name"] = df["name"].fillna("Unnamed Racket")
    df["brand"] = df["brand"].fillna("Other")
    df["product_url"] = df["product_url"].fillna("#")
    for col in ("power", "control", "handling", "forgiveness", "comfort"):
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(50).round().astype(int)
    df["price"] = pd.to_numeric(df["price"], errors="coerce").fillna(0.0).astype(float)
    if "currency" in df.columns:
        is_gbp = df["currency"].astype(str).str.upper().str.strip() == "GBP"
        df.loc[is_gbp, "price"] = (df.loc[is_gbp, "price"] * GBP_TO_EUR).round(2)
    df = df[df["price"] > 0].copy()
    df["shape"] = df.apply(infer_shape, axis=1)
    df["year"] = pd.to_numeric(df.get("year", 2026), errors="coerce").fillna(2026).clip(2023, 2027).astype(int)
    df["material"] = df.apply(lambda r: extract_material_tier(r.get("face", ""), r.get("name", "")), axis=1)

    rackets = df[
        ["name", "brand", "shape", "year", "material", "price", "power", "control", "handling", "forgiveness", "comfort", "product_url"]
    ].to_dict(orient="records")

    with open("frontend/src/data/rackets.json", "w", encoding="utf-8") as f:
        json.dump(rackets, f, indent=2)

    with open("model_weights.json", "r", encoding="utf-8") as f:
        weights = json.load(f)

    with open("frontend/src/data/modelWeights.json", "w", encoding="utf-8") as f:
        json.dump(weights, f)

    print("SUCCESS: exported clean EUR rackets & unified ensemble model weights")


if __name__ == "__main__":
    main()
