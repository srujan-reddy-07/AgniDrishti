"""
Training script for AgniDrishti Isolation Forest Anomaly Detector.
Trains an unsupervised model on physical & spatial thermal observation telemetry.
"""
import os
import json
import logging
from typing import Dict, Any, List
import pandas as pd
import numpy as np
import joblib

from sklearn.ensemble import IsolationForest
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.anomaly_detection.train")

DEFAULT_ARTIFACTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "artifacts")

ANOMALY_FEATURES: List[str] = [
    "frp",
    "brightness",
    "duration_minutes",
    "distance_to_industry_km",
    "observation_count",
    "average_frp",
    "maximum_frp"
]


def build_anomaly_pipeline(contamination: float = 0.1, random_state: int = 42) -> Pipeline:
    """Build preprocessing and Isolation Forest pipeline for anomaly detection."""
    pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("model", IsolationForest(
            contamination=contamination,
            random_state=random_state,
            n_jobs=-1
        ))
    ])
    return pipeline


def train_anomaly_detector(
    data_filepath: str,
    artifacts_dir: str = DEFAULT_ARTIFACTS_DIR,
    contamination: float = 0.1
) -> Dict[str, Any]:
    """Train Isolation Forest model on unlabelled or all available feature dataset rows."""
    os.makedirs(artifacts_dir, exist_ok=True)

    if not os.path.exists(data_filepath):
        logger.error(f"Dataset file not found at: {data_filepath}")
        return {
            "success": False,
            "status": "DATASET_NOT_FOUND",
            "reason": f"File not found: {data_filepath}"
        }

    df = pd.read_csv(data_filepath) if data_filepath.endswith('.csv') else pd.read_parquet(data_filepath)
    logger.info(f"Training anomaly detector on {len(df)} rows from {data_filepath}")

    # Ensure required feature columns exist
    for feat in ANOMALY_FEATURES:
        if feat not in df.columns:
            df[feat] = np.nan

    X = df[ANOMALY_FEATURES]

    if len(X) < 3:
        return {
            "success": False,
            "status": "INSUFFICIENT_DATA",
            "reason": "Anomaly detection requires at least 3 observation rows for fitting."
        }

    # Fit pipeline
    pipeline = build_anomaly_pipeline(contamination=contamination)
    pipeline.fit(X)

    # Save model artifact
    model_path = os.path.join(artifacts_dir, "anomaly_model.joblib")
    joblib.dump(pipeline, model_path)
    logger.info(f"Anomaly model saved to: {model_path}")

    metadata = {
        "model_type": "IsolationForest",
        "contamination": contamination,
        "features_used": ANOMALY_FEATURES,
        "sample_count": len(X),
        "created_at": pd.Timestamp.now().isoformat()
    }
    meta_path = os.path.join(artifacts_dir, "anomaly_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)

    return {
        "success": True,
        "status": "TRAINED_SUCCESSFULLY",
        "model_path": model_path,
        "sample_count": len(X),
        "metadata": metadata
    }


if __name__ == "__main__":
    dataset_file = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "backend", "data", "processed", "fire_features.csv")
    res = train_anomaly_detector(dataset_file)
    print("Anomaly Detector Training Output:", json.dumps(res, indent=2))
