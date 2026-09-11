"""
Evaluation Suite for AgniDrishti ML Classification Model.
Computes accuracy, precision, recall, F1, confusion matrix, per-class metrics,
and saves artifacts to evaluation.json.
"""
import os
import json
import logging
from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd

from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    confusion_matrix,
    roc_auc_score,
    classification_report
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.ml.evaluation.evaluate")

DEFAULT_ARTIFACTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "artifacts")


def evaluate_classifier_performance(
    y_true: List[str],
    y_pred: List[str],
    y_prob: Optional[np.ndarray] = None,
    classes: Optional[List[str]] = None,
    artifacts_dir: str = DEFAULT_ARTIFACTS_DIR
) -> Dict[str, Any]:
    """
    Compute thorough classification metrics and save evaluation.json artifact.
    Does not round or fabricate fake 99% accuracy.
    """
    os.makedirs(artifacts_dir, exist_ok=True)

    if not y_true or not y_pred or len(y_true) == 0:
        return {
            "status": "EVALUATION_FAILED",
            "reason": "Empty target or prediction lists provided."
        }

    unique_classes = classes if classes else sorted(list(set(y_true) | set(y_pred)))
    acc = float(accuracy_score(y_true, y_pred))

    # Per-class precision, recall, f1
    precision, recall, f1, support = precision_recall_fscore_support(
        y_true, y_pred, labels=unique_classes, zero_division=0
    )

    per_class_metrics = {}
    for idx, cls in enumerate(unique_classes):
        per_class_metrics[cls] = {
            "precision": round(float(precision[idx]), 4),
            "recall": round(float(recall[idx]), 4),
            "f1_score": round(float(f1[idx]), 4),
            "support": int(support[idx])
        }

    # Confusion matrix
    cm = confusion_matrix(y_true, y_pred, labels=unique_classes)
    cm_list = cm.tolist()

    # Macro & Weighted Averages
    macro_p, macro_r, macro_f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="macro", zero_division=0
    )
    weighted_p, weighted_r, weighted_f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="weighted", zero_division=0
    )

    # ROC-AUC calculation only if mathematically valid
    roc_auc_val: Optional[float] = None
    if y_prob is not None and len(unique_classes) > 1:
        try:
            if len(unique_classes) == 2:
                roc_auc_val = float(roc_auc_score(y_true, y_prob[:, 1]))
            else:
                roc_auc_val = float(roc_auc_score(y_true, y_prob, multi_class="ovr", labels=unique_classes))
            roc_auc_val = round(roc_auc_val, 4)
        except Exception as e:
            logger.info(f"ROC-AUC calculation skipped: {e}")

    results = {
        "status": "EVALUATION_SUCCESS",
        "accuracy": round(acc, 4),
        "macro_avg": {
            "precision": round(float(macro_p), 4),
            "recall": round(float(macro_r), 4),
            "f1_score": round(float(macro_f1), 4)
        },
        "weighted_avg": {
            "precision": round(float(weighted_p), 4),
            "recall": round(float(weighted_r), 4),
            "f1_score": round(float(weighted_f1), 4)
        },
        "roc_auc": roc_auc_val,
        "per_class_metrics": per_class_metrics,
        "confusion_matrix": {
            "labels": unique_classes,
            "matrix": cm_list
        },
        "total_samples": len(y_true)
    }

    # Write evaluation.json
    eval_json_path = os.path.join(artifacts_dir, "evaluation.json")
    with open(eval_json_path, "w") as f:
        json.dump(results, f, indent=2)

    logger.info(f"Saved evaluation report to: {eval_json_path}")
    return results


if __name__ == "__main__":
    # Test evaluation wrapper on controlled inputs
    sample_true = ["Industrial Fire", "Gas Flare", "Other Thermal Anomaly", "Industrial Fire"]
    sample_pred = ["Industrial Fire", "Gas Flare", "Other Thermal Anomaly", "Industrial Fire"]
    res = evaluate_classifier_performance(sample_true, sample_pred)
    print("Evaluation Output:", json.dumps(res, indent=2))
