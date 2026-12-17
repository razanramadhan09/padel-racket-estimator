"""
Zero-leakage 5-Fold CV trainer & exporter for the Hybrid GBDT + Random Forest padel racket price model.
Matches scripts/train_and_export.mjs so Python and Node.js pipelines stay 100% consistent.
"""

import json
import os
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from app.recommender import GBP_TO_EUR, extract_material_tier, infer_shape

SHAPES = ["diamond", "hybrid", "round", "teardrop"]


def load_clean_dataset(csv_path: str) -> pd.DataFrame:
    df = pd.read_csv(csv_path)
    df["price"] = pd.to_numeric(df["price"], errors="coerce")
    df = df.dropna(subset=["price"]).copy()
    df = df[df["price"] > 0].copy()

    if "currency" in df.columns:
        is_gbp = df["currency"].astype(str).str.upper().str.strip() == "GBP"
        df.loc[is_gbp, "price"] = (df.loc[is_gbp, "price"] * GBP_TO_EUR).round(2)

    for col in ("power", "control", "handling", "forgiveness", "comfort"):
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(50).round().astype(int)

    df["brand"] = df["brand"].fillna("Other").astype(str)
    df["name"] = df["name"].fillna("Unnamed Racket").astype(str)
    df["product_url"] = df["product_url"].fillna("#").astype(str)
    df["shape"] = df.apply(infer_shape, axis=1)
    df["year"] = pd.to_numeric(df.get("year", 2026), errors="coerce").fillna(2026).clip(2023, 2027).astype(int)
    df["material"] = df.apply(lambda r: extract_material_tier(r.get("face", ""), r.get("name", "")), axis=1)
    return df.reset_index(drop=True)


def fit_brand_target_encoding(train_df: pd.DataFrame, m_smooth: float = 4.0):
    global_mean = float(train_df["price"].mean())
    stats = train_df.groupby("brand")["price"].agg(["sum", "count"])
    mapping = {
        brand: round(float((row["sum"] + m_smooth * global_mean) / (row["count"] + m_smooth)), 2)
        for brand, row in stats.iterrows()
    }
    return round(global_mean, 2), mapping


def build_features(df: pd.DataFrame, global_mean: float, brand_map: dict) -> np.ndarray:
    mat_map = {"fiberglass": 0.0, "carbon": 1.0, "premium_carbon": 2.0}
    rows = []
    for _, r in df.iterrows():
        b_enc = brand_map.get(r["brand"], global_mean)
        shp_oh = [1.0 if r["shape"] == s else 0.0 for s in SHAPES]
        rows.append([
            float(r["power"]),
            float(r["control"]),
            float(r["handling"]),
            float(r["forgiveness"]),
            float(r["comfort"]),
            float(b_enc),
            float(r["year"]),
            mat_map.get(r["material"], 1.0),
            *shp_oh,
        ])
    return np.asarray(rows, dtype=np.float64)


def export_sklearn_tree(tree_obj) -> dict:
    t = tree_obj.tree_

    def recurse(node_id: int) -> dict:
        if t.children_left[node_id] == t.children_right[node_id]:
            return {"v": round(float(t.value[node_id].ravel()[0]), 2)}
        return {
            "f": int(t.feature[node_id]),
            "t": round(float(t.threshold[node_id]), 3),
            "l": recurse(int(t.children_left[node_id])),
            "r": recurse(int(t.children_right[node_id])),
        }

    return recurse(0)


def train_and_export():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(base_dir)
    csv_path = os.path.join(base_dir, "rackets.csv")
    df = load_clean_dataset(csv_path)
    print(f"Loaded clean dataset: {len(df)} rackets (all EUR, consistent shapes).")

    # Stratified-by-price 5-fold CV (zero data leakage)
    sorted_indices = np.argsort(df["price"].values)
    folds = [sorted_indices[i::5] for i in range(5)]

    oof_preds = np.zeros(len(df), dtype=np.float64)
    for f in range(5):
        val_idx = folds[f]
        tr_idx = np.concatenate([folds[k] for k in range(5) if k != f])
        tr_df, val_df = df.iloc[tr_idx], df.iloc[val_idx]

        g_mean, b_map = fit_brand_target_encoding(tr_df, m_smooth=4.0)
        X_tr, y_tr = build_features(tr_df, g_mean, b_map), tr_df["price"].values
        X_val = build_features(val_df, g_mean, b_map)

        gbdt = GradientBoostingRegressor(
            n_estimators=85, learning_rate=0.045, max_depth=3, min_samples_leaf=4, subsample=0.8, random_state=42
        )
        rf = RandomForestRegressor(
            n_estimators=60, max_depth=6, min_samples_leaf=3, max_features=5, random_state=101
        )
        gbdt.fit(X_tr, y_tr)
        rf.fit(X_tr, y_tr)

        oof_preds[val_idx] = 0.65 * gbdt.predict(X_val) + 0.35 * rf.predict(X_val)

    y_all = df["price"].values
    cv_rmse = round(float(np.sqrt(mean_squared_error(y_all, oof_preds))), 2)
    cv_mae = round(float(mean_absolute_error(y_all, oof_preds)), 2)
    cv_r2 = round(float(r2_score(y_all, oof_preds)), 4)
    print(f"Zero-Leakage 5-Fold CV -> RMSE: €{cv_rmse} | MAE: €{cv_mae} | R²: {cv_r2}")

    # Train final production ensemble on full clean data
    g_mean_full, b_map_full = fit_brand_target_encoding(df, m_smooth=4.0)
    X_full = build_features(df, g_mean_full, b_map_full)
    gbdt_full = GradientBoostingRegressor(
        n_estimators=85, learning_rate=0.045, max_depth=3, min_samples_leaf=4, subsample=0.8, random_state=42
    )
    rf_full = RandomForestRegressor(
        n_estimators=60, max_depth=6, min_samples_leaf=3, max_features=5, random_state=101
    )
    gbdt_full.fit(X_full, y_all)
    rf_full.fit(X_full, y_all)

    artifact = {
        "model_type": "hybrid_gbdt_rf_ensemble_v2",
        "version": "2.0.0",
        "trained_samples": int(len(df)),
        "currency": "EUR",
        "gbp_to_eur_rate": GBP_TO_EUR,
        "brands": sorted(df["brand"].unique().tolist()),
        "shapes": SHAPES,
        "materials": ["fiberglass", "carbon", "premium_carbon"],
        "years": [2024, 2025, 2026, 2027],
        "default_year": 2026,
        "ensemble_weights": {"gbdt": 0.65, "rf": 0.35},
        "global_mean_price": g_mean_full,
        "brand_target_means": b_map_full,
        "spec_stats": {
            "means": [round(float(df[c].mean()), 2) for c in ("power", "control", "handling", "forgiveness", "comfort")],
            "stds": [round(float(df[c].std(ddof=0)), 2) for c in ("power", "control", "handling", "forgiveness", "comfort")],
        },
        "metrics": {
            "cv_folds": 5,
            "cv_rmse": cv_rmse,
            "cv_mae": cv_mae,
            "cv_r2": cv_r2,
        },
        "gbdt": {
            "base": round(float(gbdt_full.init_.constant_.ravel()[0]), 2),
            "lr": 0.045,
            "trees": [export_sklearn_tree(est[0]) for est in gbdt_full.estimators_],
        },
        "rf": {
            "trees": [export_sklearn_tree(est) for est in rf_full.estimators_],
        },
    }

    root_weights = os.path.join(root_dir, "model_weights.json")
    fe_data_dir = os.path.join(root_dir, "frontend", "src", "data")
    os.makedirs(fe_data_dir, exist_ok=True)
    fe_weights = os.path.join(fe_data_dir, "modelWeights.json")
    fe_rackets = os.path.join(fe_data_dir, "rackets.json")

    with open(root_weights, "w", encoding="utf-8") as f:
        json.dump(artifact, f)
    with open(fe_weights, "w", encoding="utf-8") as f:
        json.dump(artifact, f)

    rackets_out = df[
        ["name", "brand", "shape", "year", "material", "price", "power", "control", "handling", "forgiveness", "comfort", "product_url"]
    ].to_dict(orient="records")
    with open(fe_rackets, "w", encoding="utf-8") as f:
        json.dump(rackets_out, f, indent=2)

    print(f"Exported unified ensemble model & clean catalog to {fe_data_dir}")


if __name__ == "__main__":
    train_and_export()
