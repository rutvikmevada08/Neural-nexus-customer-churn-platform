from typing import Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from analysis.global_explanation import get_global_feature_importance
from analysis.local_explanation import explain_prediction
from utils.exceptions import ShapLayerError

app = FastAPI(title="Churn Explainability API")


class LocalExplainRequest(BaseModel):
    model: str = "xgboost"
    customer_index: Optional[int] = None
    customer: Optional[dict] = None  # raw feature dict, alternative to customer_index


@app.get("/explain/global")
def explain_global(model: str = "xgboost", sample_size: Optional[int] = None):
    try:
        df = get_global_feature_importance(model, sample_size=sample_size)
    except ShapLayerError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"model": model, "global_feature_importance": df.to_dict(orient="records")}


@app.post("/explain/local")
def explain_local(req: LocalExplainRequest):
    try:
        if req.customer is not None:
            import pandas as pd
            customer_df = pd.DataFrame([req.customer])
            result = explain_prediction(req.model, customer=customer_df)
        elif req.customer_index is not None:
            result = explain_prediction(req.model, customer_index=req.customer_index)
        else:
            raise HTTPException(status_code=422, detail="Provide either customer_index or customer.")
    except ShapLayerError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return result
