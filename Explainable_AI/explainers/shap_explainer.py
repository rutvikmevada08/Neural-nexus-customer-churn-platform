import pandas as pd
from explainers import tree_explainer, deep_explainer, linear_explainer
from utils.exceptions import ModelNotSupportedError

_DISPATCH = {
    "xgboost": tree_explainer,
    "mlp": deep_explainer,
    "logistic": linear_explainer,
}
def compute_shap_values(model_key: str, raw_df: pd.DataFrame):
    model_key = model_key.lower()
    module = _DISPATCH.get(model_key)
    if module is None:
        raise ModelNotSupportedError(model_key, reason=f"Supported models: {sorted(_DISPATCH)}")
    return module.compute_shap_values(raw_df)
