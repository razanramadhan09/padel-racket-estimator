import asyncio
from app.main import lifespan, app, predict_price, get_metadata, root
from app.schemas import PredictRequest


async def test_direct():
    async with lifespan(app):
        print("Root:", root())
        meta = get_metadata()
        print(f"Metadata: {meta.total_rackets} rackets, {len(meta.brands)} brands, model={meta.model_info}")
        req = PredictRequest(
            brand="Adidas",
            shape="diamond",
            power=80,
            control=70,
            handling=65,
            forgiveness=50,
            comfort=60,
            year=2026,
            material="premium_carbon",
            lang="id",
        )
        res = predict_price(req)
        print("Prediction result:")
        print(
            f"Predicted price: €{res.predicted_price} {res.currency} "
            f"(Range: €{res.price_range.low}–€{res.price_range.high}, confidence={res.confidence_level})"
        )
        print(f"Price factors: {res.price_factors}")
        print(f"Realism score: {res.realism_score}, warning: {res.realism_warning}")
        print("Top 3 recommendations:")
        for r in res.recommendations:
            print(f"- {r.name} ({r.brand} - {r.shape} - {r.year}): €{r.price} [{r.similarity_percentage}% match]")
            print(f"  Reason: {r.match_reason}")


if __name__ == "__main__":
    asyncio.run(test_direct())
