"""
Combined ML Inference Engine for AgniDrishti.
Combines Random Forest classification and Isolation Forest anomaly detection
into a single inference response.
"""
import os
import logging
from typing import Dict, Any
from ml.classification.predict import predict_observation
from ml.anomaly_detection.predict import predict_anomaly

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.inference")


def run_combined_ml_inference(
    feature_dict: Dict[str, Any],
    artifacts_dir: str = os.path.join(os.path.dirname(__file__), "artifacts"),
    model_version: str = "rf-v1.0.0"
) -> Dict[str, Any]:
    """
    Execute combined Random Forest classification and Isolation Forest anomaly detection.
    Does NOT calculate final risk score (reserved for risk engine).
    """
    cls_res = predict_observation(feature_dict, artifacts_dir=artifacts_dir, model_version=model_version)
    anom_res = predict_anomaly(feature_dict, artifacts_dir=artifacts_dir)

    is_cls_ready = cls_res.get("status") == "ok"
    is_anom_ready = anom_res.get("status") == "ok"

    return {
        "status": "ok" if (is_cls_ready or is_anom_ready) else "model_not_ready",
        "classification": cls_res.get("classification"),
        "ai_confidence": cls_res.get("confidence"),
        "probabilities": cls_res.get("probabilities"),
        "anomaly_score": anom_res.get("anomaly_score"),
        "anomaly_status": anom_res.get("anomaly_status", "NORMAL"),
        "model_version": model_version,
        "is_classification_ready": is_cls_ready,
        "is_anomaly_ready": is_anom_ready
    }
