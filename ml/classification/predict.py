"""
Inference & Prediction Pipeline for AgniDrishti Random Forest Classifier.
Loads trained joblib model artifacts and computes single-instance predictions
with class probabilities and confidence scores.
"""
import os
import logging
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np
import joblib

from ml.classification.model import ALL_CLASSIFICATION_FEATURES, TARGET_CLASSES

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.classification.predict")

DEFAULT_ARTIFACTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "artifacts")
MODEL_FILENAME = "fire_classifier.joblib"

_MODEL_CACHE_PATH: Optional[str] = None
_MODEL_CACHE: Optional[Any] = None


def load_classifier_model(artifacts_dir: str = DEFAULT_ARTIFACTS_DIR) -> Optional[Any]:
    """Load and cache Random Forest classifier artifact from disk."""
    global _MODEL_CACHE, _MODEL_CACHE_PATH
    model_path = os.path.abspath(os.path.join(artifacts_dir, MODEL_FILENAME))

    if not os.path.exists(model_path):
        logger.info(f"Model artifact not found at: {model_path}")
        return None

    if _MODEL_CACHE is not None and _MODEL_CACHE_PATH == model_path:
        return _MODEL_CACHE

    try:
        _MODEL_CACHE = joblib.load(model_path)
        _MODEL_CACHE_PATH = model_path
        logger.info(f"Successfully loaded classifier model from {model_path}")
        return _MODEL_CACHE
    except Exception as e:
        logger.error(f"Failed to load classifier model from {model_path}: {e}")
        return None



def predict_observation(
    feature_dict: Dict[str, Any],
    artifacts_dir: str = DEFAULT_ARTIFACTS_DIR,
    model_version: str = "rf-v1.0.0"
) -> Dict[str, Any]:
    """
    Predict thermal anomaly classification for a single observation or incident feature dictionary.
    Returns prediction status, classification, confidence, class probabilities, and model version.
    """
    model = load_classifier_model(artifacts_dir)
    if model is None:
        return {
            "status": "model_not_ready",
            "message": "Random Forest classifier model is not trained yet or unavailable.",
            "classification": None,
            "confidence": None,
            "probabilities": None,
            "model_version": model_version
        }

    # Format input row with expected features
    row_data = {}
    for feature in ALL_CLASSIFICATION_FEATURES:
        row_data[feature] = [feature_dict.get(feature, np.nan)]

    input_df = pd.DataFrame(row_data)

    try:
        pred_class = model.predict(input_df)[0]
        probs = model.predict_proba(input_df)[0]

        # Extract probability dict
        classes = getattr(model, "classes_", TARGET_CLASSES)
        prob_dict = {str(cls): float(prob) for cls, prob in zip(classes, probs)}
        
        # Max confidence float
        max_confidence = float(np.max(probs))

        return {
            "status": "ok",
            "classification": str(pred_class),
            "confidence": round(max_confidence, 4),
            "probabilities": {k: round(v, 4) for k, v in prob_dict.items()},
            "model_version": model_version
        }
    except Exception as e:
        logger.error(f"Prediction failed on feature input: {e}")
        return {
            "status": "error",
            "message": f"Inference execution failed: {str(e)}",
            "classification": None,
            "confidence": None,
            "probabilities": None,
            "model_version": model_version
        }
