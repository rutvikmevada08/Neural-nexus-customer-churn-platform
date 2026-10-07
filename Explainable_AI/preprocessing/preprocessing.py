import json
import sys
from pathlib import Path

import pandas as pd

import config
from utils.exceptions import ModelArtifactNotFoundError, InvalidCustomerInputError


# --------------------------------------------------------------------------- #
# XGBoost-side encoding (deterministic reindex, no new fitting)
# --------------------------------------------------------------------------- #

class XGBoostFeatureSchema:
    def __init__(self, schema_path: Path = config.XGBOOST_FEATURE_NAMES_PATH):
        if not schema_path.exists():
            raise ModelArtifactNotFoundError("XGBoost feature schema", schema_path)
        with open(schema_path) as f:
            schema = json.load(f)
        self.categorical_cols = schema["categorical_cols"]
        self.numeric_cols = schema["numeric_cols"]
        self.feature_names = schema["feature_names"]

    def transform(self, raw_df: pd.DataFrame) -> pd.DataFrame:
        missing = set(self.categorical_cols + self.numeric_cols) - set(raw_df.columns)
        if missing:
            raise InvalidCustomerInputError(
                f"Customer record is missing required raw columns: {sorted(missing)}"
            )

        encoded_cat = pd.get_dummies(raw_df[self.categorical_cols], drop_first=False)
        numeric = raw_df[self.numeric_cols].copy()
        X = pd.concat([numeric, encoded_cat], axis=1)

        # Reindex to the fitted model's exact column set: any category not
        # seen in this batch gets a 0 column; any unexpected column is
        # dropped. This mirrors Deep_Learning's Preprocessor.transform().
        X = X.reindex(columns=self.feature_names, fill_value=0)
        return X


# --------------------------------------------------------------------------- #
# MLP-side encoding (load the real fitted Preprocessor, never refit)
# --------------------------------------------------------------------------- #

def _import_real_mlp_module():
    scripts_dir = str(config.DEEP_LEARNING_SCRIPTS_DIR)
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    import model as dl_model  # Deep_Learning/scripts/model.py
    return dl_model


def load_mlp_preprocessor():
    dl_model = _import_real_mlp_module()
    path = config.MLP_PREPROCESSOR_PATH
    if not path.exists():
        raise ModelArtifactNotFoundError("MLP preprocessor", path)
    return dl_model.Preprocessor.load(path)


def mlp_transform(raw_df: pd.DataFrame):
    preprocessor = load_mlp_preprocessor()
    return preprocessor.transform(raw_df)


# --------------------------------------------------------------------------- #
# Shared reference/background data (reused in place, never duplicated)
# --------------------------------------------------------------------------- #

def load_dataset() -> pd.DataFrame:
    if not config.DATASET_PATH.exists():
        raise ModelArtifactNotFoundError("Reference dataset", config.DATASET_PATH)
    return pd.read_csv(config.DATASET_PATH)


def load_background_sample(n: int = None, seed: int = None) -> pd.DataFrame:
    n = n or config.BACKGROUND_SAMPLE_SIZE
    seed = seed if seed is not None else config.RANDOM_SEED
    df = load_dataset()
    sample = df.drop(columns=[config.TARGET_COL]).sample(
        n=min(n, len(df)), random_state=seed
    )
    return sample.reset_index(drop=True)


def get_customer_row(customer_index: int) -> pd.DataFrame:
    df = load_dataset()
    if customer_index < 0 or customer_index >= len(df):
        raise InvalidCustomerInputError(
            f"customer_index {customer_index} out of range (dataset has {len(df)} rows)"
        )
    row = df.drop(columns=[config.TARGET_COL]).iloc[[customer_index]].reset_index(drop=True)
    return row
