"""
For unseen data to predict
"""

import argparse
from pathlib import Path

import pandas as pd
import torch

from model import ChurnMLP, ChurnMLPImproved, Preprocessor, TARGET_COL, ID_COLS, get_device

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent
MODELS_DIR = PROJECT_ROOT / "models"

# Business risk bands -- deliberately separate from the classification
# threshold below. Changing one should not silently change the other.
RISK_LOW_MAX = 0.30
RISK_HIGH_MIN = 0.60


def risk_level(prob: float) -> str:
    if prob < RISK_LOW_MAX:
        return "LOW"
    if prob > RISK_HIGH_MIN:
        return "HIGH"
    return "MEDIUM"


def validate_required_features(df: pd.DataFrame, preprocessor: Preprocessor):
    required = set(preprocessor.categorical_cols or []) | set(preprocessor.numeric_cols or [])
    missing = sorted(required - set(df.columns))
    if missing:
        missing_list = "\n".join(f"  - {col}" for col in missing)
        raise ValueError(f"Missing required features:\n{missing_list}")


def load_model(checkpoint, device):
    input_dim = checkpoint["input_dim"]
    arch = checkpoint.get("architecture", "ChurnMLP")
    cfg = checkpoint.get("config", {})
    if arch == "ChurnMLPImproved":
        hidden = tuple(cfg.get("hidden_layers", (64, 32)))
        dropout = cfg.get("dropout", 0.3)
        model = ChurnMLPImproved(input_dim, hidden_dims=hidden, dropout=dropout)
    else:
        model = ChurnMLP(input_dim)
    model.load_state_dict(checkpoint["model_state_dict"])
    model.to(device)
    model.eval()
    return model


def main(args):
    device = get_device()

    # ---------------------- Load model + preprocessor ---------------------- #
    preprocessor = Preprocessor.load(args.preprocessor_path)

    checkpoint = torch.load(args.model_path, map_location=device, weights_only=False)
    model = load_model(checkpoint, device)

    cfg = checkpoint.get("config", {})
    threshold = args.threshold if args.threshold is not None else cfg.get("threshold", 0.5)
    print(f"Classification threshold in use: {threshold:.2f} "
          f"({'overridden via --threshold' if args.threshold is not None else 'from checkpoint config'})")

    # ---------------------- Load new data ---------------------- #
    df = pd.read_csv(args.input)

    if args.sample:
        df = df.sample(n=args.sample, random_state=42).reset_index(drop=True)

    true_labels = df[TARGET_COL].copy() if TARGET_COL in df.columns else None
    id_col_present = next((c for c in ID_COLS if c in df.columns), None)
    customer_ids = df[id_col_present].copy() if id_col_present else None

    df_for_transform = df.copy()
    if TARGET_COL not in df_for_transform.columns:
        df_for_transform[TARGET_COL] = "No"  # placeholder, never used in transform()

    validate_required_features(df_for_transform, preprocessor)

    X = preprocessor.transform(df_for_transform)
    X_tensor = torch.tensor(X, dtype=torch.float32).to(device)

    # ---------------------- Predict ---------------------- #
    with torch.no_grad():
        logits = model(X_tensor)
        probs = torch.sigmoid(logits).cpu().numpy().flatten()
    preds = (probs >= threshold).astype(int)
    pred_labels = ["Yes" if p == 1 else "No" for p in preds]
    risk_labels = [risk_level(p) for p in probs]

    results = pd.DataFrame({
        "churn_probability": probs.round(4),
        "predicted_churn": pred_labels,
        "risk_level": risk_labels,
        "threshold_used": round(threshold, 4),
    })
    if true_labels is not None:
        results["actual_churn"] = true_labels.values
    if customer_ids is not None:
        results.insert(0, id_col_present, customer_ids.values)
    else:
        print(f"\nNote: no {ID_COLS[0]!r} column found in --input; "
              f"predictions are returned without a customer identifier.")

    print(results.to_string(index=False))

    if args.output:
        results.to_csv(args.output, index=False)
        print(f"\nSaved predictions -> {args.output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Score new customer records for churn risk.")
    parser.add_argument("--input", type=str, required=True, help="CSV of raw customer records.")
    parser.add_argument("--output", type=str, default=None, help="Optional path to save predictions CSV.")
    parser.add_argument("--sample", type=int, default=None,
                         help="If set, randomly sample N rows from --input instead of scoring all of them.")
    parser.add_argument("--model_path", type=str, default=str(MODELS_DIR / "best_model.pt"))
    parser.add_argument("--preprocessor_path", type=str, default=str(MODELS_DIR / "preprocessor.pkl"))
    parser.add_argument("--threshold", type=float, default=None,
                         help="Override the classification threshold (default: tuned value from checkpoint).")
    args = parser.parse_args()
    main(args)
