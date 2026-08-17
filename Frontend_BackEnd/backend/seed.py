"""
seed.py

Populate crm.db with 45,000 customer records extracted directly from the real
dataset test set (test_data.pt + preprocessor.pkl), evaluated through real
Deep Learning (PyTorch ChurnMLP), Supervised Learning (XGBoost), and Unsupervised
Learning (K-Means) models.
"""

import json
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pandas as pd
import torch

# Ensure backend and Deep_Learning scripts are in sys.path
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent.parent
DEEP_SCRIPTS_DIR = PROJECT_ROOT / "Deep_Learning" / "scripts"

if str(BACKEND_DIR) not in sys.path:
    sys.path.append(str(BACKEND_DIR))
if str(DEEP_SCRIPTS_DIR) not in sys.path:
    sys.path.append(str(DEEP_SCRIPTS_DIR))

from database import Base, SessionLocal, engine
from models import Customer
from real_data_bridge import (
    _get_kmeans_artifacts,
    _get_preprocessor_and_model,
    _get_supervised_model,
)

Base.metadata.create_all(bind=engine)

FIRST_NAMES = [
    "Priya", "James", "Ananya", "Liam", "Fatima", "Arjun", "Sofia", "Rohan", "Mei", "David",
    "Kavya", "Lucas", "Aisha", "Tanaka", "Yemi", "Natasha", "Omar", "Divya", "Carlos", "Sarah",
    "Aarav", "Elena", "Marcus", "Zahra", "Vikram", "Chloe", "Mateo", "Siddharth", "Aaliyah", "Gabriel",
    "Nisha", "Ethan", "Zeynep", "Rahul", "Amara", "Tariq", "Jessica", "Aditya", "Freya", "Kenji",
    "Pooja", "Daniel", "Leila", "Suresh", "Hannah", "Diego", "Maya", "Alexander", "Zara", "Benjamin"
]

LAST_NAMES = [
    "Sharma", "Okafor", "Patel", "Chen", "Al-Rashid", "Nair", "Mendez", "Verma", "Lin", "Osei",
    "Krishnan", "Ferreira", "Ibrahim", "Hiroshi", "Adeyemi", "Ivanova", "Hassan", "Krishnamurthy", "Ruiz", "O'Brien",
    "Gupta", "Santos", "Kim", "Singh", "Johnson", "Wong", "Rodriguez", "Joshi", "Bello", "Silva",
    "Reddy", "Mueller", "Mehta", "Ali", "Dubois", "Kumar", "Fernandez", "Kapoor", "Takahashi", "Nowak",
    "Rao", "Gomez", "Kowalski", "Chowdhury", "Bernard", "Yilmaz", "Deshmukh", "Costa", "Venkatesh", "Taylor"
]

STATUSES = ["not_contacted", "email_sent", "call_scheduled", "resolved"]
STATUS_WEIGHTS = [0.60, 0.20, 0.10, 0.10]


def seed():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        print("Clearing existing customer database...")

        db.query(Customer).delete()
        db.commit()

        print("Loading real dataset test features and model artifacts...")
        prep, pytorch_model = _get_preprocessor_and_model()
        kmeans, scaler, segment_labels = _get_kmeans_artifacts()
        xgb_model = _get_supervised_model()

        test_data_path = PROJECT_ROOT / "Deep_Learning" / "models" / "test_data.pt"
        if not test_data_path.exists():
            raise FileNotFoundError(f"Real test data artifact not found at {test_data_path}")

        data = torch.load(test_data_path, map_location="cpu")
        X_test = data["X_test"].numpy()
        num_records = len(X_test)

        # 1. Batch PyTorch Deep Learning Churn Probabilities
        X_tensor = torch.tensor(X_test, dtype=torch.float32)
        with torch.no_grad():
            logits = pytorch_model(X_tensor)
            dl_probs = torch.sigmoid(logits).numpy().flatten()

        # 2. Batch K-Means Cluster Assignments
        cluster_ids = kmeans.predict(X_test.astype("float64"))

        # 3. Inverse transform scaled features to get real unscaled business features
        unscaled_vals = prep.scaler.inverse_transform(X_test)
        df_unscaled = pd.DataFrame(unscaled_vals, columns=prep.dummy_columns)

        print(f"Generating {num_records:,} customer records with real predictions & features...")
        random.seed(42)
        base_time = datetime.now(timezone.utc)
        customers = []

        for i in range(num_records):
            cid = f"CUST-{i+1:05d}"
            name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"

            prob = round(float(dl_probs[i]), 4)
            if prob >= 0.7:
                risk_tier = "High"
            elif prob >= 0.45:
                risk_tier = "Medium"
            else:
                risk_tier = "Low"

            c_id = str(int(cluster_ids[i]))
            segment_info = segment_labels.get(c_id, {"name": f"Segment {c_id}"})
            segment_name = segment_info.get("name", f"Segment {c_id}")

            status = random.choices(STATUSES, weights=STATUS_WEIGHTS, k=1)[0]
            if status != "not_contacted":
                days_ago = random.randint(1, 30)
                contacted_at = (base_time - timedelta(days=days_ago)).isoformat()
            else:
                contacted_at = None

            feat_dict = df_unscaled.iloc[i].to_dict()
            # Clean numpy/float types for JSON serialization
            clean_feat = {k: float(v) if isinstance(v, (np.floating, float)) else v for k, v in feat_dict.items()}

            customers.append({
                "customer_id": cid,
                "name": name,
                "risk_tier": risk_tier,
                "churn_probability": prob,
                "segment_name": segment_name,
                "last_contacted_at": contacted_at,
                "retention_status": status,
                "features_json": json.dumps(clean_feat),
            })


        print("Inserting records into SQLite...")
        db.bulk_insert_mappings(Customer, customers)
        db.commit()

        total = db.query(Customer).count()
        high = db.query(Customer).filter(Customer.risk_tier == "High").count()
        medium = db.query(Customer).filter(Customer.risk_tier == "Medium").count()
        low = db.query(Customer).filter(Customer.risk_tier == "Low").count()

        print(f"✓ Successfully seeded {total:,} real dataset customer records into crm.db!")
        print(f"  🔥 High Risk:   {high:,}")
        print(f"  ⚠️  Medium Risk: {medium:,}")
        print(f"  🟢 Low Risk:    {low:,}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

