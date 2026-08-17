"""
mock_shap_data.py

Connects customer record data directly to real ML/DL model inference
from real_data_bridge.py across:
  - Deep Learning PyTorch model (best_model.pt)
  - Supervised XGBoost classifier (best_model.joblib)
  - Unsupervised K-Means clustering (kmeans.joblib)
  - Real SHAP feature explanations (shap.DeepExplainer / shap.TreeExplainer)
"""

import json
from real_data_bridge import (
    predict_churn,
    get_customer_segment,
    explain_prediction,
)


def get_full_customer_context(
    customer_id: str,
    churn_probability: float = None,
    risk_tier: str = None,
    segment_name: str = None,
    customer_features: dict = None,
) -> dict:
    """
    Assembles real predictions, real segmentation, and real SHAP explanations
    directly from real trained model artifacts.
    """
    if customer_features is None:
        customer_features = {"customer_id": customer_id}

    # 1. Real Predictions (Deep Learning PyTorch + Supervised XGBoost)
    dl_pred = predict_churn(customer_features, model_type="deep_learning")
    sup_pred = predict_churn(customer_features, model_type="supervised")

    prediction = {
        "customer_id": customer_id,
        "churn_probability": dl_pred["churn_probability"],
        "risk_tier": dl_pred["risk_tier"],
        "model_used": "deep_learning",
        "deep_learning_probability": dl_pred["churn_probability"],
        "deep_learning_risk_tier": dl_pred["risk_tier"],
        "supervised_probability": sup_pred["churn_probability"],
        "supervised_risk_tier": sup_pred["risk_tier"],
    }

    # 2. Real Customer Segment (Unsupervised K-Means Clustering)
    segment = get_customer_segment(customer_features)

    # 3. Real SHAP Explanation (PyTorch / XGBoost feature attribution)
    real_factors = explain_prediction(customer_features, top_n=5)
    explanation = {
        "customer_id": customer_id,
        "top_factors": real_factors,
    }

    return {
        "prediction": prediction,
        "explanation": explanation,
        "segment": segment,
    }


if __name__ == "__main__":
    context = get_full_customer_context("CUST-00001")
    print(json.dumps(context, indent=2))


