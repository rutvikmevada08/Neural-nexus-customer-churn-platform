"""
real_data_bridge.py

Bridges the FastAPI backend with real ML/DL model artifacts from:
  - Deep_Learning/models/best_model.pt + preprocessor.pkl (PyTorch ChurnMLP)
  - Unsupervised_Learning/models/kmeans.joblib + scaler.joblib + segment_labels.json (K-Means Clustering)
  - Supervised_Learning/models/best_model.joblib (XGBoost Classifier)

Provides unified real inference for churn prediction, customer segmentation,
and SHAP feature explanations.
"""

import json
import sys
import logging
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import shap
import torch

logger = logging.getLogger(__name__)

# Ensure Deep_Learning/scripts is accessible for Preprocessor and ChurnMLP definitions
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent.parent
DEEP_LEARNING_SCRIPTS = PROJECT_ROOT / "Deep_Learning" / "scripts"
if str(DEEP_LEARNING_SCRIPTS) not in sys.path:
    sys.path.append(str(DEEP_LEARNING_SCRIPTS))

from model import ChurnMLP, Preprocessor, TARGET_COL, get_device

# Model artifact paths
DEEP_MODELS_DIR = PROJECT_ROOT / "Deep_Learning" / "models"
UNSUPERVISED_MODELS_DIR = PROJECT_ROOT / "Unsupervised_Learning" / "models"
SUPERVISED_MODELS_DIR = PROJECT_ROOT / "Supervised_Learning" / "models"

PREPROCESSOR_PATH = DEEP_MODELS_DIR / "preprocessor.pkl"
PYTORCH_MODEL_PATH = DEEP_MODELS_DIR / "best_model.pt"

KMEANS_PATH = UNSUPERVISED_MODELS_DIR / "kmeans.joblib"
SCALER_PATH = UNSUPERVISED_MODELS_DIR / "scaler.joblib"
SEGMENT_LABELS_PATH = UNSUPERVISED_MODELS_DIR / "segment_labels.json"

XGBOOST_MODEL_PATH = SUPERVISED_MODELS_DIR / "best_model.joblib"

# Cached model objects loaded lazily
_cached_preprocessor = None
_cached_pytorch_model = None
_cached_xgboost_model = None
_cached_kmeans = None
_cached_scaler = None
_cached_segment_labels = None


def _get_preprocessor_and_model():
    global _cached_preprocessor, _cached_pytorch_model
    if _cached_preprocessor is None or _cached_pytorch_model is None:
        device = get_device()
        _cached_preprocessor = Preprocessor.load(PREPROCESSOR_PATH)
        checkpoint = torch.load(PYTORCH_MODEL_PATH, map_location=device)
        model = ChurnMLP(checkpoint["input_dim"]).to(device)
        model.load_state_dict(checkpoint["model_state_dict"])
        model.eval()
        _cached_pytorch_model = model
    return _cached_preprocessor, _cached_pytorch_model


def _get_supervised_model():
    global _cached_xgboost_model
    if _cached_xgboost_model is None and XGBOOST_MODEL_PATH.exists():
        _cached_xgboost_model = joblib.load(XGBOOST_MODEL_PATH)
    return _cached_xgboost_model


def _get_kmeans_artifacts():
    global _cached_kmeans, _cached_scaler, _cached_segment_labels
    if _cached_kmeans is None:
        _cached_kmeans = joblib.load(KMEANS_PATH)
    if _cached_scaler is None:
        _cached_scaler = joblib.load(SCALER_PATH)
    if _cached_segment_labels is None:
        with open(SEGMENT_LABELS_PATH, "r") as f:
            _cached_segment_labels = json.load(f)
    return _cached_kmeans, _cached_scaler, _cached_segment_labels


def _prepare_input_df(customer_features: dict, preprocessor: Preprocessor) -> pd.DataFrame:
    df = pd.DataFrame([customer_features])
    df[TARGET_COL] = "No"

    for col in preprocessor.categorical_cols:
        if col not in df.columns:
            df[col] = "Unknown"
    for col in preprocessor.numeric_cols:
        if col not in df.columns:
            df[col] = 0
    return df


def predict_churn(customer_features: dict, model_type: str = "deep_learning") -> dict:
    """
    Predict churn probability and assign risk tier using either:
      - 'deep_learning' (PyTorch ChurnMLP model)
      - 'supervised' (XGBoost best_model.joblib)
    risk_tier: >= 0.7 high, >= 0.45 medium, else low.
    """
    preprocessor, pytorch_model = _get_preprocessor_and_model()
    df = _prepare_input_df(customer_features, preprocessor)
    X = preprocessor.transform(df)

    if model_type == "supervised":
        xgb_model = _get_supervised_model()
        if xgb_model is not None:
            probs = xgb_model.predict_proba(X)
            prob = float(probs[0][1])
        else:
            logger.warning("XGBoost model file not found, falling back to PyTorch Deep Learning model.")
            model_type = "deep_learning"

    if model_type != "supervised":
        device = get_device()
        X_tensor = torch.tensor(X, dtype=torch.float32).to(device)
        with torch.no_grad():
            logits = pytorch_model(X_tensor)
            prob = float(torch.sigmoid(logits).cpu().numpy().flatten()[0])

    churn_probability = round(prob, 4)
    if churn_probability >= 0.7:
        risk_tier = "high"
    elif churn_probability >= 0.45:
        risk_tier = "medium"
    else:
        risk_tier = "low"

    return {
        "churn_probability": churn_probability,
        "risk_tier": risk_tier,
        "model_used": model_type,
    }


def get_customer_segment(customer_features: dict) -> dict:
    """
    Predict customer segment using K-Means model from Unsupervised_Learning.
    Looks up segment name and description from segment_labels.json.
    """
    kmeans, scaler, segment_labels = _get_kmeans_artifacts()
    preprocessor, _ = _get_preprocessor_and_model()

    df = _prepare_input_df(customer_features, preprocessor)
    X = preprocessor.transform(df)

    cluster_id = int(kmeans.predict(X)[0])
    str_cluster_id = str(cluster_id)

    if str_cluster_id in segment_labels:
        return segment_labels[str_cluster_id]
    else:
        return {
            "id": cluster_id,
            "name": f"Segment {cluster_id}",
            "description": "Customer segment based on usage and behavioral metrics.",
        }


# Comprehensive feature business meanings lookup dictionary
BUSINESS_MEANINGS = {
    # Core numerical features
    "MonthlyCharges": "high monthly billing amount",
    "Tenure_Months": "customer tenure in months",
    "NumComplaints": "number of customer complaints",
    "LatePaymentsCount": "number of late payments",
    "CustomerSatisfactionScore": "low customer satisfaction rating",
    "MonthlyCallMinutes": "monthly call voice usage",
    "MonthlyDataUsageGB": "monthly data consumption (GB)",
    "OutstandingBalance": "unpaid outstanding account balance",
    "Age": "customer age",
    "Dependents": "number of dependents",
    "MonthlySMS": "monthly SMS messaging volume",
    "PeakHourUsagePct": "high peak hour network usage ratio",
    "RoamingUsageMinutes": "roaming service usage minutes",
    "InternationalCallsCount": "international call frequency",
    "NightUsagePct": "nighttime usage percentage",
    "WeekendUsagePct": "weekend usage percentage",
    "AvgSessionDurationMin": "average session duration",
    "ActiveDaysPerMonth": "active days per month",
    "DiscountReceivedPct": "applied promotional discount percentage",
    "RechargeFrequency": "recharge frequency rate",
    "LastRechargeAmount": "recent recharge amount",
    "PaymentDelayDays": "payment delay duration in days",
    "BillingComplaintsCount": "number of billing disputes",
    "ComplaintResolutionTimeHrs": "long complaint resolution time",
    "SupportCallsCount": "support call frequency",
    "TicketEscalationsCount": "escalated support tickets count",
    "AvgSignalStrengthPct": "average network signal strength",
    "CallDropRatePct": "high call drop rate percentage",
    "NetworkDowntimeHrs": "network downtime hours experienced",
    "AvgInternetSpeedMbps": "average internet speed (Mbps)",
    "CoverageRating": "network coverage satisfaction rating",
    "MobileAppSessionsPerMonth": "mobile app session activity",
    "WebsiteLoginFrequency": "website portal login activity",
    "RewardPoints": "accumulated reward points",
    "ReferralCount": "customer referral count",
    "MarketingEmailOpenRatePct": "marketing email open engagement",
}


def explain_prediction(customer_features: dict, model=None, top_n: int = 5) -> list:
    """
    Generate SHAP explanations for prediction across Deep Learning PyTorch
    or Supervised XGBoost models.
    """
    preprocessor, pytorch_model = _get_preprocessor_and_model()
    target_model = model if model is not None else pytorch_model

    df = _prepare_input_df(customer_features, preprocessor)
    X = preprocessor.transform(df)

    shap_vals = None

    # Try XGBoost TreeExplainer if XGBoost model passed
    xgb_model = _get_supervised_model()
    if target_model == xgb_model and xgb_model is not None:
        try:
            explainer = shap.TreeExplainer(xgb_model)
            raw_shap = explainer.shap_values(X)
            shap_vals = np.array(raw_shap).squeeze()
        except Exception as e:
            logger.warning(f"TreeExplainer failed: {e}")

    # Fallback to PyTorch DeepExplainer / Explainer
    if shap_vals is None:
        device = get_device()
        X_tensor = torch.tensor(X, dtype=torch.float32).to(device)
        bg_tensor = torch.zeros((5, X_tensor.shape[1]), dtype=torch.float32).to(device)
        try:
            explainer = shap.DeepExplainer(pytorch_model, bg_tensor)
            raw_shap = explainer.shap_values(X_tensor)
            shap_vals = np.array(raw_shap).squeeze()
        except Exception:
            explainer = shap.Explainer(pytorch_model, bg_tensor.cpu().numpy())
            raw_shap = explainer(X_tensor.cpu().numpy())
            shap_vals = np.array(raw_shap.values).squeeze()

    feature_names = preprocessor.dummy_columns
    factors = []

    for idx, impact in enumerate(shap_vals):
        feat_name = feature_names[idx] if idx < len(feature_names) else f"feature_{idx}"
        b_meaning = BUSINESS_MEANINGS.get(feat_name, feat_name.replace("_", " ").lower())
        factors.append({
            "feature": feat_name,
            "impact": round(float(impact), 4),
            "business_meaning": b_meaning,
        })

    # Sort by magnitude of impact, top_n factors
    factors.sort(key=lambda x: abs(x["impact"]), reverse=True)
    return factors[:top_n]

