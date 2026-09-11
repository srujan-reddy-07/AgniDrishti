"""
Alert Service Layer for AgniDrishti.
Handles alert generation, database persistence, deduplication, and acknowledgement.
"""
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models.alert import Alert
from app.models.incident import Incident
from alerts.rules import evaluate_alert_rules

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.alerts.service")


def process_incident_alerts(incident: Incident, db: Session) -> List[Alert]:
    """
    Evaluate alert rules for an incident and save new unacknowledged alerts to DB.
    Prevents duplicate unacknowledged alerts of the same alert_type.
    """
    candidate_alerts = evaluate_alert_rules(
        incident_code=incident.incident_code,
        risk_score=incident.risk_score or 0,
        risk_level=incident.risk_level or "LOW",
        ai_confidence=incident.ai_confidence,
        anomaly_status=incident.anomaly_status,
        classification=incident.classification
    )

    created_alerts = []

    for cand in candidate_alerts:
        # Check if an unacknowledged alert of this type already exists for this incident
        existing = db.query(Alert).filter(
            Alert.incident_id == incident.id,
            Alert.alert_type == cand["alert_type"],
            Alert.acknowledged == False
        ).first()

        if not existing:
            new_alert = Alert(
                incident_id=incident.id,
                alert_type=cand["alert_type"],
                severity=cand["severity"],
                message=cand["message"],
                created_at=datetime.now(timezone.utc),
                acknowledged=False,
                source=cand["source"],
                risk_score=incident.risk_score,
                ai_confidence=incident.ai_confidence
            )
            db.add(new_alert)
            created_alerts.append(new_alert)

    if created_alerts:
        db.commit()
        for a in created_alerts:
            db.refresh(a)
        logger.info(f"Generated {len(created_alerts)} new alert(s) for incident #{incident.id} ({incident.incident_code})")

    return created_alerts


def acknowledge_alert_service(alert_id: int, db: Session) -> Optional[Alert]:
    """Mark an alert as acknowledged in the database."""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        return None

    alert.acknowledged = True
    db.commit()
    db.refresh(alert)
    logger.info(f"Alert #{alert_id} acknowledged.")
    return alert


def get_alerts_service(
    db: Session,
    acknowledged: Optional[bool] = None,
    severity: Optional[str] = None,
    limit: int = 50
) -> List[Alert]:
    """Retrieve list of system alerts with optional filtering."""
    query = db.query(Alert)

    if acknowledged is not None:
        query = query.filter(Alert.acknowledged == acknowledged)
    if severity:
        query = query.filter(Alert.severity.ilike(f"%{severity}%"))

    return query.order_by(Alert.created_at.desc()).limit(limit).all()
