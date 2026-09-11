"""
Configurable Alert Rules Engine for AgniDrishti.
Evaluates risk score, AI confidence, and anomaly status against configurable threshold rules.
"""
from typing import Dict, Any, List, Optional
from app.config import settings


def evaluate_alert_rules(
    incident_code: str,
    risk_score: int,
    risk_level: str,
    ai_confidence: Optional[float] = None,
    anomaly_status: Optional[str] = None,
    classification: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Evaluate incident metrics against configurable rule set.
    Returns list of candidate alert dictionaries.
    """
    alerts = []

    # Rule 1: CRITICAL_RISK (score >= RISK_HIGH_THRESHOLD e.g. 80)
    if risk_score >= settings.RISK_HIGH_THRESHOLD:
        alerts.append({
            "alert_type": "CRITICAL_RISK",
            "severity": "CRITICAL",
            "message": f"Critical incident {incident_code} reached risk score {risk_score}/100 ({risk_level}). Immediate dispatch required.",
            "source": "RISK_ENGINE"
        })
    # Rule 2: HIGH_RISK (score >= RISK_MEDIUM_THRESHOLD and confidence >= ALERT_CONFIDENCE_THRESHOLD)
    elif risk_score >= settings.RISK_MEDIUM_THRESHOLD:
        conf_val = ai_confidence if ai_confidence is not None else 0.80
        if conf_val >= settings.ALERT_CONFIDENCE_THRESHOLD:
            alerts.append({
                "alert_type": "HIGH_RISK",
                "severity": "HIGH",
                "message": f"High risk incident {incident_code} (risk score {risk_score}, confidence {conf_val*100:.0f}%). Priority monitoring active.",
                "source": "RISK_ENGINE"
            })

    # Rule 3: LOW_CONFIDENCE_REVIEW (confidence < ALERT_CONFIDENCE_THRESHOLD)
    if ai_confidence is not None and ai_confidence < settings.ALERT_CONFIDENCE_THRESHOLD:
        alerts.append({
            "alert_type": "LOW_CONFIDENCE_REVIEW",
            "severity": "MEDIUM",
            "message": f"Incident {incident_code} has low AI classification confidence ({ai_confidence*100:.0f}%). Human analyst review recommended.",
            "source": "ML_CLASSIFIER"
        })

    # Rule 4: UNUSUAL_THERMAL_ACTIVITY (anomaly_status == HIGHLY_UNUSUAL)
    if anomaly_status == "HIGHLY_UNUSUAL":
        alerts.append({
            "alert_type": "UNUSUAL_THERMAL_ACTIVITY",
            "severity": "HIGH",
            "message": f"Thermal telemetry for {incident_code} flagged as HIGHLY_UNUSUAL by Isolation Forest anomaly detector.",
            "source": "ANOMALY_DETECTOR"
        })

    return alerts
