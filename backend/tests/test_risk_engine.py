"""
Unit Test Suite for AgniDrishti Risk Engine and XAI Explanations.
Tests risk factor calculators, dynamic missing-data re-weighting, threshold boundaries,
and explanation generation.
"""
import os
import sys
import unittest

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from risk_engine.thresholds import classify_risk_level, DEFAULT_RISK_WEIGHTS
from risk_engine.factors import (
    calculate_intensity_factor,
    calculate_persistence_factor,
    calculate_industrial_proximity_factor,
    calculate_weather_factor,
    calculate_population_exposure_factor
)
from risk_engine.calculator import compute_incident_risk_score
from risk_engine.explain import generate_risk_explanation


class TestAgniDrishtiRiskEngine(unittest.TestCase):

    def test_risk_level_boundaries(self):
        """Test exact score boundary classification into LOW, MEDIUM, HIGH, CRITICAL."""
        self.assertEqual(classify_risk_level(0.0), "LOW")
        self.assertEqual(classify_risk_level(29.0), "LOW")
        self.assertEqual(classify_risk_level(30.0), "MEDIUM")
        self.assertEqual(classify_risk_level(59.0), "MEDIUM")
        self.assertEqual(classify_risk_level(60.0), "HIGH")
        self.assertEqual(classify_risk_level(79.0), "HIGH")
        self.assertEqual(classify_risk_level(80.0), "CRITICAL")
        self.assertEqual(classify_risk_level(100.0), "CRITICAL")

    def test_intensity_factor_calculation(self):
        """Test intensity factor calculation and score normalization."""
        factor = calculate_intensity_factor(frp=100.0, brightness=340.0, confidence=90.0)
        self.assertTrue(factor["available"])
        self.assertGreaterEqual(factor["score"], 0.0)
        self.assertLessEqual(factor["score"], 100.0)

    def test_missing_weather_and_population_handling(self):
        """Verify missing weather and population factors return available=False."""
        w_factor = calculate_weather_factor(None)
        self.assertFalse(w_factor["available"])
        self.assertIsNone(w_factor["score"])

        p_factor = calculate_population_exposure_factor(None)
        self.assertFalse(p_factor["available"])
        self.assertIsNone(p_factor["score"])

    def test_dynamic_weight_renormalization(self):
        """Test weight re-normalization when weather and population factors are missing."""
        telemetry = {
            "frp": 120.0,
            "brightness": 345.0,
            "confidence": 85.0,
            "observation_count": 3,
            "duration_minutes": 180.0,
            "distance_to_industry_km": 0.5,
            "nearby_industry_count_5km": 2
        }

        res = compute_incident_risk_score(telemetry)
        self.assertIn("intensity", res["factors_used"])
        self.assertIn("persistence", res["factors_used"])
        self.assertIn("industrial_proximity", res["factors_used"])
        self.assertIn("weather", res["factors_missing"])
        self.assertIn("population_exposure", res["factors_missing"])

        # Check sum of effective weights equals 1.0
        sum_eff_weights = sum(res["effective_weights"].values())
        self.assertAlmostEqual(sum_eff_weights, 1.0, places=3)

    def test_single_factor_available_edge_case(self):
        """Verify risk calculator works when only one factor is available."""
        telemetry = {"frp": 10.0} # only intensity
        res = compute_incident_risk_score(telemetry)
        self.assertEqual(len(res["factors_used"]), 2) # intensity & persistence default to 1
        self.assertAlmostEqual(sum(res["effective_weights"].values()), 1.0, places=3)

    def test_explanation_generation(self):
        """Test deterministic XAI explanation generation and top factor sorting."""
        telemetry = {
            "frp": 150.0,
            "brightness": 350.0,
            "confidence": 95.0,
            "observation_count": 4,
            "duration_minutes": 240.0,
            "distance_to_industry_km": 0.1
        }
        risk_res = compute_incident_risk_score(telemetry)
        explanation = generate_risk_explanation(risk_res)

        self.assertIn("summary", explanation)
        self.assertIn("top_factors", explanation)
        self.assertTrue(len(explanation["top_factors"]) > 0)
        
        # Verify top factors are sorted by contribution descending
        top_factors = explanation["top_factors"]
        for i in range(len(top_factors) - 1):
            self.assertGreaterEqual(top_factors[i]["contribution"], top_factors[i+1]["contribution"])


if __name__ == "__main__":
    unittest.main()
