"""
Unit Test Suite for AgniDrishti ML Layer.
Tests feature consistency, model loading, prediction output structure,
missing feature handling, model-not-ready state, and anomaly scoring.
"""
import os
import sys
import unittest
import json
import tempfile
import pandas as pd
import numpy as np

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.classification.model import (
    ALL_CLASSIFICATION_FEATURES,
    NUMERICAL_FEATURES,
    CATEGORICAL_FEATURES,
    TARGET_CLASSES,
    build_random_forest_model
)
from ml.classification.predict import predict_observation, load_classifier_model
from ml.classification.train import check_label_safety, train_classifier_pipeline
from ml.anomaly_detection.train import ANOMALY_FEATURES, train_anomaly_detector
from ml.anomaly_detection.predict import predict_anomaly, load_anomaly_model
from ml.evaluation.evaluate import evaluate_classifier_performance
from ml.inference import run_combined_ml_inference


class TestAgniDrishtiML(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.artifacts_dir = self.temp_dir.name

        # Create dummy sample feature dictionary
        self.sample_features = {
            "frp": 85.5,
            "brightness": 335.2,
            "bright_ti5": 295.0,
            "confidence": 88,
            "scan": 0.5,
            "track": 0.5,
            "day_night": "D",
            "satellite": "VIIRS",
            "instrument": "VIIRS",
            "observation_count": 2,
            "duration_minutes": 60.0,
            "average_frp": 75.0,
            "maximum_frp": 85.5,
            "distance_to_industry_km": 0.2,
            "near_industry_1km": 1,
            "near_industry_5km": 1,
            "near_industry_10km": 1,
            "nearby_industry_count_5km": 1,
            "distance_to_power_plant_km": 4.5,
            "near_power_plant_5km": 1,
            "nearby_observation_count_5km": 2,
            "hour_of_day": 14,
            "day_of_week": 2,
            "month": 9
        }

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_feature_list_consistency(self):
        """Verify explicit feature list definitions."""
        self.assertTrue(len(ALL_CLASSIFICATION_FEATURES) > 15)
        self.assertIn("frp", NUMERICAL_FEATURES)
        self.assertIn("distance_to_industry_km", NUMERICAL_FEATURES)
        self.assertIn("satellite", CATEGORICAL_FEATURES)
        self.assertEqual(len(ALL_CLASSIFICATION_FEATURES), len(NUMERICAL_FEATURES) + len(CATEGORICAL_FEATURES))

    def test_model_not_ready_state(self):
        """Verify predictable response when model artifacts are absent."""
        res = predict_observation(self.sample_features, artifacts_dir=self.artifacts_dir)
        self.assertEqual(res["status"], "model_not_ready")
        self.assertIsNone(res["classification"])
        self.assertIsNone(res["confidence"])
        self.assertIsNone(res["probabilities"])

    def test_label_safety_check_insufficient(self):
        """Verify label safety check aborts when ground truth labels are insufficient."""
        df_empty = pd.DataFrame({"frp": [10.0, 20.0]})
        is_sufficient, summary = check_label_safety(df_empty)
        self.assertFalse(is_sufficient)
        self.assertEqual(summary["status"], "INSUFFICIENT_LABELS")

    def test_label_safety_check_sufficient(self):
        """Verify label safety check passes when ground truth labels meet threshold."""
        data = []
        for i in range(12):
            cls = TARGET_CLASSES[i % len(TARGET_CLASSES)]
            data.append({"frp": 10.0 + i, "label": cls, "label_source": "VERIFIED"})
        df_good = pd.DataFrame(data)
        is_sufficient, summary = check_label_safety(df_good)
        self.assertTrue(is_sufficient)
        self.assertEqual(summary["total_labeled"], 12)

    def test_classifier_training_and_inference_flow(self):
        """Test complete training, artifact saving, model loading, and inference pipeline."""
        rows = []
        for i in range(15):
            cls = TARGET_CLASSES[i % len(TARGET_CLASSES)]
            row = self.sample_features.copy()
            row["label"] = cls
            row["label_source"] = "VERIFIED"
            row["incident_id"] = (i // 3) + 1
            rows.append(row)

        df = pd.DataFrame(rows)
        csv_path = os.path.join(self.artifacts_dir, "test_features.csv")
        df.to_csv(csv_path, index=False)

        # Train model
        train_res = train_classifier_pipeline(csv_path, artifacts_dir=self.artifacts_dir, allow_demo_labels=True)
        self.assertTrue(train_res["success"])
        self.assertTrue(os.path.exists(train_res["model_path"]))
        self.assertTrue(os.path.exists(train_res["metadata_path"]))

        # Run Prediction
        pred_res = predict_observation(self.sample_features, artifacts_dir=self.artifacts_dir)
        self.assertEqual(pred_res["status"], "ok")
        self.assertIn(pred_res["classification"], TARGET_CLASSES)
        self.assertGreaterEqual(pred_res["confidence"], 0.0)
        self.assertLessEqual(pred_res["confidence"], 1.0)
        self.assertIn("probabilities", pred_res)
        self.assertEqual(len(pred_res["probabilities"]), 3)

    def test_missing_feature_handling(self):
        """Verify prediction operates safely when input feature dict has missing keys."""
        partial_features = {"frp": 100.0, "brightness": 340.0}
        
        # Train quick dummy model
        rows = []
        for i in range(12):
            cls = TARGET_CLASSES[i % len(TARGET_CLASSES)]
            row = self.sample_features.copy()
            row["label"] = cls
            rows.append(row)
        df = pd.DataFrame(rows)
        csv_path = os.path.join(self.artifacts_dir, "test_features.csv")
        df.to_csv(csv_path, index=False)
        train_classifier_pipeline(csv_path, artifacts_dir=self.artifacts_dir, allow_demo_labels=True)

        res = predict_observation(partial_features, artifacts_dir=self.artifacts_dir)
        self.assertEqual(res["status"], "ok")
        self.assertIn(res["classification"], TARGET_CLASSES)

    def test_anomaly_detector_flow(self):
        """Test Isolation Forest training, scoring, and status assignment."""
        rows = [self.sample_features.copy() for _ in range(10)]
        df = pd.DataFrame(rows)
        csv_path = os.path.join(self.artifacts_dir, "test_features.csv")
        df.to_csv(csv_path, index=False)

        # Train anomaly model
        anom_train = train_anomaly_detector(csv_path, artifacts_dir=self.artifacts_dir)
        self.assertTrue(anom_train["success"])

        # Predict anomaly
        anom_res = predict_anomaly(self.sample_features, artifacts_dir=self.artifacts_dir)
        self.assertEqual(anom_res["status"], "ok")
        self.assertGreaterEqual(anom_res["anomaly_score"], 0.0)
        self.assertLessEqual(anom_res["anomaly_score"], 1.0)
        self.assertIn(anom_res["anomaly_status"], ["NORMAL", "UNUSUAL", "HIGHLY_UNUSUAL"])

    def test_combined_ml_inference(self):
        """Test combined classification and anomaly inference engine."""
        combined = run_combined_ml_inference(self.sample_features, artifacts_dir=self.artifacts_dir)
        self.assertIn("classification", combined)
        self.assertIn("anomaly_score", combined)
        self.assertIn("anomaly_status", combined)
        self.assertIn("model_version", combined)

    def test_evaluation_metrics_computation(self):
        """Verify evaluation module calculates realistic, unrounded metrics."""
        y_true = ["Industrial Fire", "Gas Flare", "Other Thermal Anomaly", "Industrial Fire"]
        y_pred = ["Industrial Fire", "Gas Flare", "Other Thermal Anomaly", "Other Thermal Anomaly"]

        eval_res = evaluate_classifier_performance(y_true, y_pred, artifacts_dir=self.artifacts_dir)
        self.assertEqual(eval_res["status"], "EVALUATION_SUCCESS")
        self.assertEqual(eval_res["accuracy"], 0.75)
        self.assertEqual(eval_res["total_samples"], 4)
        self.assertIn("confusion_matrix", eval_res)


if __name__ == "__main__":
    unittest.main()
