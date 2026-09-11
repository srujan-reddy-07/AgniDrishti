"""
Training Script for AgniDrishti Random Forest Classifier.
Enforces strict label safety checks, time/group-based train-test splitting,
and model metadata recording.
"""
import os
import sys
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional, Tuple, List
import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import GroupShuffleSplit
from ml.classification.model import (
    build_random_forest_model,
    ALL_CLASSIFICATION_FEATURES,
    TARGET_CLASSES
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.classification.train")

DEFAULT_ARTIFACTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "artifacts")
MIN_TOTAL_SAMPLES = 10
MIN_SAMPLES_PER_CLASS = 3


def check_label_safety(df: pd.DataFrame) -> Tuple[bool, Dict[str, Any]]:
    """
    Inspect labelled records and report safety metrics.
    Distinguishes VERIFIED, WEAK, UNVERIFIED, and DEMO_LABEL sources.
    Returns (is_sufficient, summary_dict).
    """
    if "label" not in df.columns or df["label"].dropna().empty:
        return False, {
            "status": "INSUFFICIENT_LABELS",
            "message": "No 'label' column found in training dataset.",
            "total_labeled": 0
        }

    valid_mask = df["label"].isin(TARGET_CLASSES)
    labeled_df = df[valid_mask]
    total_labeled = len(labeled_df)

    # Class distribution
    class_dist = labeled_df["label"].value_counts().to_dict()

    # Label source distribution
    source_dist = {}
    if "label_source" in labeled_df.columns:
        source_dist = labeled_df["label_source"].value_counts().to_dict()
    else:
        source_dist = {"UNVERIFIED": total_labeled}

    # Minimum checks
    has_total = total_labeled >= MIN_TOTAL_SAMPLES
    has_per_class = all(class_dist.get(c, 0) >= MIN_SAMPLES_PER_CLASS for c in TARGET_CLASSES)
    is_sufficient = has_total and has_per_class

    summary = {
        "status": "SUFFICIENT" if is_sufficient else "INSUFFICIENT_LABELS",
        "total_labeled": total_labeled,
        "min_total_required": MIN_TOTAL_SAMPLES,
        "class_distribution": class_dist,
        "label_source_distribution": source_dist,
        "is_sufficient": is_sufficient
    }
    return is_sufficient, summary


def train_classifier_pipeline(
    data_filepath: str,
    artifacts_dir: str = DEFAULT_ARTIFACTS_DIR,
    allow_demo_labels: bool = False
) -> Dict[str, Any]:
    """
    Train Random Forest classifier on processed feature dataset.
    Requires data to pass label safety verification unless explicitly in demo mode.
    """
    os.makedirs(artifacts_dir, exist_ok=True)

    if not os.path.exists(data_filepath):
        logger.error(f"Dataset file not found at: {data_filepath}")
        return {
            "success": False,
            "reason": f"File not found: {data_filepath}",
            "status": "DATASET_NOT_FOUND"
        }

    # Load dataset
    df = pd.read_csv(data_filepath) if data_filepath.endswith('.csv') else pd.read_parquet(data_filepath)
    logger.info(f"Loaded dataset with {len(df)} total rows from {data_filepath}")

    # Safety Inspection
    is_sufficient, label_summary = check_label_safety(df)
    logger.info(f"Label Safety Inspection: {json.dumps(label_summary, indent=2)}")

    if not is_sufficient and not allow_demo_labels:
        logger.warning(
            "TRAINING ABORTED: Insufficient reliable ground truth labels. "
            "AgniDrishti strictly forbids training models on fabricated data. "
            "Import verified fire labels before invoking model training."
        )
        return {
            "success": False,
            "status": "ABORTED_INSUFFICIENT_LABELS",
            "reason": "Dataset fails label safety thresholds (insufficient verified labels).",
            "label_summary": label_summary
        }

    # Filter to labelled data
    labeled_df = df[df["label"].isin(TARGET_CLASSES)].copy()
    if labeled_df.empty:
        return {
            "success": False,
            "status": "ABORTED_NO_LABELS",
            "reason": "No rows contain valid target labels."
        }

    # Prepare features X and labels y
    missing_feats = [f for f in ALL_CLASSIFICATION_FEATURES if f not in labeled_df.columns]
    for mf in missing_feats:
        labeled_df[mf] = np.nan

    X = labeled_df[ALL_CLASSIFICATION_FEATURES]
    y = labeled_df["label"]

    # Incident-aware train-test split if incident_id is available
    if "incident_id" in labeled_df.columns and labeled_df["incident_id"].nunique() > 1:
        groups = labeled_df["incident_id"]
        gss = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
        train_idx, test_idx = next(gss.split(X, y, groups=groups))
        X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
        y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
        split_method = "Group-based Incident Split (GroupShuffleSplit)"
    else:
        # Time-based split if observed_at is available
        if "observed_at" in labeled_df.columns:
            labeled_df = labeled_df.sort_values("observed_at")
            X = labeled_df[ALL_CLASSIFICATION_FEATURES]
            y = labeled_df["label"]
        split_idx = int(len(X) * 0.75)
        X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
        y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]
        split_method = "Time-sequential Split (75/25)"

    logger.info(f"Train samples: {len(X_train)}, Test samples: {len(X_test)} ({split_method})")

    # Fit Model Pipeline
    model_pipeline = build_random_forest_model()
    model_pipeline.fit(X_train, y_train)

    # Save artifacts
    model_path = os.path.join(artifacts_dir, "fire_classifier.joblib")
    joblib.dump(model_pipeline, model_path)
    logger.info(f"Model saved to: {model_path}")

    # Build Metadata
    metadata = {
        "model_version": "rf-v1.0.0",
        "algorithm": "RandomForestClassifier",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "features_used": ALL_CLASSIFICATION_FEATURES,
        "target_classes": TARGET_CLASSES,
        "training_samples": len(X_train),
        "testing_samples": len(X_test),
        "split_method": split_method,
        "label_summary": label_summary
    }

    metadata_path = os.path.join(artifacts_dir, "model_metadata.json")
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)

    return {
        "success": True,
        "status": "TRAINED_SUCCESSFULLY",
        "model_path": model_path,
        "metadata_path": metadata_path,
        "metadata": metadata
    }


if __name__ == "__main__":
    dataset_file = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "backend", "data", "processed", "fire_features.csv")
    res = train_classifier_pipeline(dataset_file, allow_demo_labels=False)
    print("Training Output:", json.dumps(res, indent=2))
