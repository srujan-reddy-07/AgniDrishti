"""
Unit Test Suite for AgniDrishti Alert Engine & Human-in-the-Loop Review System.
Tests configurable alert rules, deduplication, acknowledgement, and review status updates.
"""
import os
import sys
import unittest
import tempfile
from datetime import datetime, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from app.database import Base
from app.models.incident import Incident
from app.models.alert import Alert
from alerts.rules import evaluate_alert_rules
from alerts.service import process_incident_alerts, acknowledge_alert_service


class TestAgniDrishtiAlerts(unittest.TestCase):

    def setUp(self):
        # Create in-memory SQLite database for testing
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(bind=self.engine)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        self.db = SessionLocal()

        # Seed sample incident
        self.test_incident = Incident(
            incident_code="AG-TEST-01",
            location="Testing Plant",
            state="Gujarat",
            latitude=22.30,
            longitude=73.20,
            first_seen=datetime.now(timezone.utc),
            last_seen=datetime.now(timezone.utc),
            peak_frp=120.0,
            classification="Industrial Fire",
            confidence=90,
            risk_score=85,
            risk_level="CRITICAL",
            status="HIGH RISK",
            ai_confidence=0.85,
            anomaly_status="HIGHLY_UNUSUAL",
            review_status="NEEDS_REVIEW"
        )
        self.db.add(self.test_incident)
        self.db.commit()
        self.db.refresh(self.test_incident)

    def tearDown(self):
        self.db.close()

    def test_alert_rules_evaluation(self):
        """Test rule evaluation for critical risk, low confidence, and unusual anomaly status."""
        rules = evaluate_alert_rules(
            incident_code="AG-TEST-01",
            risk_score=85,
            risk_level="CRITICAL",
            ai_confidence=0.50, # Low confidence
            anomaly_status="HIGHLY_UNUSUAL"
        )

        alert_types = [r["alert_type"] for r in rules]
        self.assertIn("CRITICAL_RISK", alert_types)
        self.assertIn("LOW_CONFIDENCE_REVIEW", alert_types)
        self.assertIn("UNUSUAL_THERMAL_ACTIVITY", alert_types)

    def test_alert_generation_and_deduplication(self):
        """Verify process_incident_alerts saves alerts and avoids unacknowledged duplicates."""
        alerts_1 = process_incident_alerts(self.test_incident, self.db)
        self.assertTrue(len(alerts_1) > 0)

        # Run process again on same incident without acknowledging
        alerts_2 = process_incident_alerts(self.test_incident, self.db)
        self.assertEqual(len(alerts_2), 0) # Duplicates skipped

    def test_alert_acknowledgement(self):
        """Verify acknowledge_alert_service updates acknowledged state."""
        alerts = process_incident_alerts(self.test_incident, self.db)
        alert_id = alerts[0].id

        ack = acknowledge_alert_service(alert_id, self.db)
        self.assertIsNotNone(ack)
        self.assertTrue(ack.acknowledged)

    def test_human_review_status_values(self):
        """Test valid review statuses."""
        valid_statuses = ["AUTO_FLAGGED", "NEEDS_REVIEW", "VERIFIED", "DISMISSED"]
        for s in valid_statuses:
            self.test_incident.review_status = s
            self.db.commit()
            self.assertEqual(self.test_incident.review_status, s)


if __name__ == "__main__":
    unittest.main()
