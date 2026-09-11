import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.label import Label
from app.models.incident import Incident
from app.models.fire_observation import FireObservation

logger = logging.getLogger("agnidrishti.feature_engineering.labeling")

VALID_TARGET_CLASSES = [
    "Industrial Fire",
    "Gas Flare",
    "Other Thermal Anomaly"
]

LABEL_SOURCES = [
    "VERIFIED",    # Verified by government fire authority or ground inspection
    "WEAK",        # Heuristic weak label (e.g. persistent flare stack threshold)
    "UNVERIFIED",  # Unverified raw satellite observation
    "DEMO_LABEL"   # Prototype demonstration label
]

class LabelManager:
    """
    Supervised Label Pipeline Manager.
    Maintains clean separation between ground-truth VERIFIED labels, WEAK heuristic labels, and DEMO labels.
    """

    def add_label(
        self,
        db: Session,
        label_name: str,
        label_source: str = "DEMO_LABEL",
        label_confidence: float = 0.85,
        verification_method: str = "Initial Pipeline Setup",
        incident_id: Optional[int] = None,
        observation_id: Optional[int] = None
    ) -> Label:
        """Create and store a label record in the database."""
        if label_name not in VALID_TARGET_CLASSES:
            logger.warning(f"Label '{label_name}' not in standard classes {VALID_TARGET_CLASSES}. Storing as custom.")

        lbl = Label(
            incident_id=incident_id,
            observation_id=observation_id,
            label=label_name,
            label_source=label_source if label_source in LABEL_SOURCES else "UNVERIFIED",
            label_confidence=label_confidence,
            verification_method=verification_method
        )
        db.add(lbl)
        db.commit()
        return lbl

    def seed_initial_demo_labels(self, db: Session) -> int:
        """Seed a small set of sample labels for pipeline verification (clearly marked DEMO_LABEL)."""
        if db.query(Label).first():
            return 0

        incidents = db.query(Incident).all()
        added_count = 0

        for inc in incidents:
            if inc.classification == "Unplanned Industrial Fire":
                lbl_name = "Industrial Fire"
                source = "DEMO_LABEL"
            elif "Flare" in inc.classification:
                lbl_name = "Gas Flare"
                source = "WEAK"
            else:
                lbl_name = "Other Thermal Anomaly"
                source = "DEMO_LABEL"

            lbl = Label(
                incident_id=inc.id,
                label=lbl_name,
                label_source=source,
                label_confidence=0.88,
                verification_method="Proximity & Radiative Output Heuristic"
            )
            db.add(lbl)
            added_count += 1

        db.commit()
        logger.info(f"Initialized {added_count} demo labels (marked DEMO_LABEL / WEAK).")
        return added_count
