import os
import unittest
from datetime import datetime, timezone
from app.database import SessionLocal, init_db
from app.seed import seed_demo_data
from app.models.fire_observation import FireObservation
from app.models.industrial_site import IndustrialSite
from app.models.power_plant import PowerPlant
from app.feature_engineering.spatial_features import SpatialFeatureExtractor, haversine_distance_km
from app.feature_engineering.temporal_features import TemporalFeatureExtractor
from app.feature_engineering.grouper import IncidentGroupingEngine
from app.feature_engineering.labeling import LabelManager
from app.feature_engineering.exporter import MLFeatureExporter

class TestFeatureEngineeringPipeline(unittest.TestCase):

    def setUp(self):
        init_db()
        seed_demo_data()
        self.db = SessionLocal()
        self.spatial_extractor = SpatialFeatureExtractor()
        self.temporal_extractor = TemporalFeatureExtractor()
        self.grouper = IncidentGroupingEngine()
        self.label_mgr = LabelManager()
        self.exporter = MLFeatureExporter(output_dir="data/test_output")

    def tearDown(self):
        self.db.close()

    def test_haversine_distance(self):
        # Hazira coordinates (21.1147, 72.6514) to same point -> 0.0 km
        dist_zero = haversine_distance_km(21.1147, 72.6514, 21.1147, 72.6514)
        self.assertAlmostEqual(dist_zero, 0.0, places=2)

        # Distance between Hazira (Surat) and Angul (Odisha) -> ~1300 km
        dist_angul = haversine_distance_km(21.1147, 72.6514, 20.8392, 85.1511)
        self.assertTrue(1200.0 <= dist_angul <= 1400.0)

    def test_temporal_feature_extraction(self):
        now = datetime(2026, 9, 5, 14, 22, 0, tzinfo=timezone.utc)
        prev = datetime(2026, 9, 5, 13, 22, 0, tzinfo=timezone.utc)
        feats = self.temporal_extractor.compute_temporal_features(now, prev_observed_at=prev, first_seen=prev, last_seen=now)

        self.assertEqual(feats["hour_of_day"], 14)
        self.assertEqual(feats["month"], 9)
        self.assertEqual(feats["time_since_prev_observation_mins"], 60.0)
        self.assertEqual(feats["duration_minutes"], 60.0)

    def test_incident_grouping(self):
        stats = self.grouper.run_grouping(self.db)
        self.assertIn("total_incidents", stats)
        self.assertGreaterEqual(stats["processed_observations"], 1)

    def test_label_manager(self):
        count = self.label_mgr.seed_initial_demo_labels(self.db)
        self.assertGreaterEqual(count, 0)

    def test_feature_dataset_export(self):
        file_path = self.exporter.generate_feature_dataset(self.db)
        self.assertTrue(os.path.exists(file_path))
        with open(file_path, "r", encoding="utf-8") as f:
            header = f.readline()
            self.assertIn("observation_id", header)
            self.assertIn("distance_to_industry_km", header)
            self.assertIn("frp", header)

if __name__ == "__main__":
    unittest.main()
