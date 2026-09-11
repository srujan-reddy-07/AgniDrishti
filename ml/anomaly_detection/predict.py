"""
Prediction & Scoring Pipeline for AgniDrishti Isolation Forest Anomaly Detector.
Computes normalized anomaly score (0.0 to 1.0) and status (NORMAL, UNUSUAL, HIGHLY_UNUSUAL).
"""
import os
import logging
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np
import joblib

from ml.anomaly_detection.train import ANOMALY_FEATURES

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.anomaly_detection.predict")

DEFAULT_ARTIFACTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "artifacts")
MODEL_FILENAME = "anomaly_model.joblib"

_ANOMALY_MODEL_CACHE_PATH: Optional[str] = None
_ANOMALY_MODEL_CACHE: Optional[Any] = None


def load_anomaly_model(artifacts_dir: str = DEFAULT_ARTIFACTS_DIR) -> Optional[Any]:
    """Load and cache Isolation Forest anomaly model artifact."""
    global _ANOMALY_MODEL_CACHE, _ANOMALY_MODEL_CACHE_PATH
    model_path = os.path.abspath(os.path.join(artifacts_dir, MODEL_FILENAME))

    if not os.path.exists(model_path):
        logger.info(f"Anomaly model artifact not found at: {model_path}")
        return None

    if _ANOMALY_MODEL_CACHE is not None and _ANOMALY_MODEL_CACHE_PATH == model_path:
        return _ANOMALY_MODEL_CACHE

    try:
        _ANOMALY_MODEL_CACHE = joblib.load(model_path)
        _ANOMALY_MODEL_CACHE_PATH = model_path
        logger.info(f"Loaded anomaly detector model from {model_path}")
        return _ANOMALY_MODEL_CACHE
    except Exception as e:
        logger.error(f"Failed to load anomaly detector from {model_path}: {e}")
        return None



def predict_anomaly(
    feature_dict: Dict[str, Any],
    artifacts_dir: str = DEFAULT_ARTIFACTS_DIR,
    threshold_low: float = 0.45,
    threshold_high: float = 0.70
) -> Dict[str, Any]:
    """
    Predict anomaly score and status for a single observation or incident feature dict.
    Returns anomaly_score (0.0 to 1.0) and anomaly_status (NORMAL, UNUSUAL, HIGHLY_UNUSUAL).
    """
    model = load_anomaly_model(artifacts_dir)
    if model is None:
        return {
            "status": "model_not_ready",
            "message": "Isolation Forest anomaly model is not trained yet or unavailable.",
            "anomaly_score": None,
            "anomaly_status": "NORMAL"
        }

    # Extract required features
    row_data = {}
    for feat in ANOMALY_FEATURES:
        row_data[feat] = [feature_dict.get(feat, np.nan)]

    input_df = pd.DataFrame(row_data)

    try:
        # Isolation Forest score_samples: smaller values indicate higher anomaly degree
        decision_score = model.score_samples(input_df)[0]  # typically -0.8 to +0.2

        # Map to 0.0 .. 1.0 range where 1.0 is extremely anomalous
        raw_score = float(np.clip(0.5 - (decision_score), 0.0, 1.0))
        anomaly_score = round(raw_score, 4)

        if anomaly_score >= threshold_high:
            anomaly_status = "HIGHLY_UNUSUAL"
        elif anomaly_score >= threshold_low:
            anomaly_status = "UNUSUAL"
        else:
            anomaly_status = "NORMAL"

        return {
            "status": "ok",
            "anomaly_score": anomaly_score,
            "anomaly_status": anomaly_status,
            "thresholds": {
                "low": threshold_low,
                "high": threshold_high
            }
        }
    except Exception as e:
        logger.error(f"Anomaly scoring failed: {e}")
        return {
            "status": "error",
            "message": f"Anomaly scoring failed: {str(e)}",
            "anomaly_score": None,
            "anomaly_status": "NORMAL"
        }
