"""
FastAPI Router for AgniDrishti Risk Engine, XAI Explanations, and Human-in-the-Loop Review.
"""
import os
import sys
import json
from fastapi import APIRouter, Depends, HTTPException, Body, Query
from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional

from app.config import settings
from app.database import get_db
from app.models.incident import Incident
from app.models.fire_observation import FireObservation
from app.schemas.intelligence import (
    IncidentIntelligenceResponse,
    RiskDetailsResponse,
    ExplanationResponse,
    IncidentReviewUpdate
)

# Ensure root directory is in sys.path
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from risk_engine.calculator import compute_incident_risk_score
from risk_engine.explain import generate_risk_explanation
from ml.inference import run_combined_ml_inference
from alerts.service import process_incident_alerts

router = APIRouter(prefix="/incidents", tags=["Risk & Incident Intelligence"])
ARTIFACTS_DIR = os.path.join(ROOT_DIR, "ml", "artifacts")


def _get_incident_telemetry_dict(incident: Incident, db: Session) -> Dict[str, Any]:
    """Helper to extract telemetry dictionary for an incident."""
    first_obs = db.query(FireObservation).filter(FireObservation.incident_id == incident.id).first()

    telemetry = {
        "frp": incident.peak_frp or (first_obs.frp if first_obs else 50.0),
        "peak_frp": incident.peak_frp or 50.0,
        "average_frp": incident.average_frp or incident.peak_frp or 50.0,
        "maximum_frp": incident.peak_frp or 50.0,
        "brightness": incident.maximum_brightness or (first_obs.brightness if first_obs else 330.0),
        "maximum_brightness": incident.maximum_brightness or 330.0,
        "confidence": incident.average_confidence or (first_obs.confidence if first_obs else 80),
        "average_confidence": incident.average_confidence or 80.0,
        "observation_count": incident.observation_count or 1,
        "duration_minutes": 0.0,
        "distance_to_industry_km": incident.nearest_industrial_distance,
        "nearest_industrial_distance": incident.nearest_industrial_distance,
        "nearby_industry_count_5km": 1 if (incident.nearest_industrial_distance and incident.nearest_industrial_distance <= 5.0) else 0,
        "distance_to_power_plant_km": incident.nearest_power_plant_distance,
        "nearest_power_plant_distance": incident.nearest_power_plant_distance,
        "nearby_observation_count_5km": incident.observation_count or 1,
        "weather_data": None,      # Modular interface (returns available=False)
        "population_data": None    # Modular interface (returns available=False)
    }
    return telemetry


def _find_incident_by_code_or_id(incident_id_str: str, db: Session) -> Optional[Incident]:
    s = str(incident_id_str).strip()
    if s.isdigit():
        return db.query(Incident).filter((Incident.id == int(s)) | (Incident.incident_code == s)).first()
    return db.query(Incident).filter(Incident.incident_code == s).first()


@router.get("/{incident_id}/intelligence", response_model=IncidentIntelligenceResponse)
def get_incident_intelligence(incident_id: str, db: Session = Depends(get_db)):
    """
    Retrieve unified incident intelligence payload containing ML predictions,
    interpretable risk scores, XAI summary, and human review status.
    Supports both integer ID (e.g. 1) and string code (e.g. 'AG-1042').
    """
    incident = _find_incident_by_code_or_id(incident_id, db)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    telemetry = _get_incident_telemetry_dict(incident, db)

    # 1. Run ML Inference
    ml_res = run_combined_ml_inference(telemetry, artifacts_dir=ARTIFACTS_DIR, model_version=settings.ML_MODEL_VERSION)

    # 2. Compute Risk Score & Dynamic Weighting
    risk_res = compute_incident_risk_score(telemetry)

    # 3. Generate XAI Explanation
    explanation_res = generate_risk_explanation(risk_res, ml_res, artifacts_dir=ARTIFACTS_DIR)

    # Update Incident DB Fields if changed
    incident.risk_score = risk_res["risk_score"]
    incident.risk_level = risk_res["risk_level"]
    if ml_res.get("classification"):
        incident.classification = ml_res["classification"]
    if ml_res.get("ai_confidence") is not None:
        incident.ai_confidence = ml_res["ai_confidence"]
    if ml_res.get("anomaly_score") is not None:
        incident.anomaly_score = ml_res["anomaly_score"]
    if ml_res.get("anomaly_status"):
        incident.anomaly_status = ml_res["anomaly_status"]

    incident.explanation = json.dumps(explanation_res)
    incident.model_version = settings.ML_MODEL_VERSION

    # Determine Review Status if AUTO_FLAGGED or NEEDS_REVIEW
    if incident.review_status not in ["VERIFIED", "DISMISSED"]:
        if (incident.ai_confidence and incident.ai_confidence >= settings.ALERT_CONFIDENCE_THRESHOLD) and incident.risk_score >= settings.RISK_HIGH_THRESHOLD:
            incident.review_status = "AUTO_FLAGGED"
        else:
            incident.review_status = "NEEDS_REVIEW"

    db.commit()

    # Trigger potential alerts
    process_incident_alerts(incident, db)

    return IncidentIntelligenceResponse(
        incident_id=incident.id,
        incident_code=incident.incident_code,
        location=incident.location,
        state=incident.state,
        classification=incident.classification,
        ai_confidence=incident.ai_confidence,
        anomaly={
            "score": incident.anomaly_score,
            "status": incident.anomaly_status or "NORMAL"
        },
        risk={
            "score": incident.risk_score,
            "level": incident.risk_level,
            "effective_weights": risk_res["effective_weights"]
        },
        risk_factors=risk_res["factors"],
        explanation=explanation_res,
        review_status=incident.review_status,
        model_version=settings.ML_MODEL_VERSION
    )


@router.get("/{incident_id}/risk", response_model=RiskDetailsResponse)
def get_incident_risk_details(incident_id: str, db: Session = Depends(get_db)):
    """Retrieve detailed risk calculation breakdown with effective weights."""
    incident = _find_incident_by_code_or_id(incident_id, db)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    telemetry = _get_incident_telemetry_dict(incident, db)
    risk_res = compute_incident_risk_score(telemetry)

    return RiskDetailsResponse(
        incident_id=incident.id,
        incident_code=incident.incident_code,
        risk_score=risk_res["risk_score"],
        risk_level=risk_res["risk_level"],
        factors=risk_res["factors"],
        factors_used=risk_res["factors_used"],
        factors_missing=risk_res["factors_missing"],
        original_weights=risk_res["original_weights"],
        effective_weights=risk_res["effective_weights"]
    )


@router.get("/{incident_id}/explanation", response_model=ExplanationResponse)
def get_incident_explanation(incident_id: str, db: Session = Depends(get_db)):
    """Retrieve Explainable AI (XAI) summary and ranked impact factors."""
    incident = _find_incident_by_code_or_id(incident_id, db)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    telemetry = _get_incident_telemetry_dict(incident, db)
    risk_res = compute_incident_risk_score(telemetry)
    ml_res = run_combined_ml_inference(telemetry, artifacts_dir=ARTIFACTS_DIR)
    explanation_res = generate_risk_explanation(risk_res, ml_res, artifacts_dir=ARTIFACTS_DIR)

    return ExplanationResponse(
        incident_id=incident.id,
        incident_code=incident.incident_code,
        summary=explanation_res["summary"],
        risk_score=explanation_res["risk_score"],
        risk_level=explanation_res["risk_level"],
        top_factors=explanation_res["top_factors"],
        model_feature_importances=explanation_res["model_feature_importances"],
        disclaimer=explanation_res["disclaimer"]
    )


@router.post("/{incident_id}/review")
def update_incident_review_status(
    incident_id: str,
    payload: IncidentReviewUpdate,
    db: Session = Depends(get_db)
):
    """Update human review status for an incident (VERIFIED, DISMISSED, or NEEDS_REVIEW)."""
    incident = _find_incident_by_code_or_id(incident_id, db)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    valid_statuses = ["VERIFIED", "DISMISSED", "NEEDS_REVIEW", "AUTO_FLAGGED"]
    status_upper = payload.review_status.upper()
    if status_upper not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid review_status. Allowed values: {', '.join(valid_statuses)}"
        )

    incident.review_status = status_upper
    if payload.reviewer_notes:
        incident.description = f"{incident.description or ''}\n[Reviewer Note]: {payload.reviewer_notes}".strip()

    db.commit()
    db.refresh(incident)

    return {
        "status": "success",
        "incident_id": incident.id,
        "incident_code": incident.incident_code,
        "review_status": incident.review_status,
        "message": f"Review status updated to {incident.review_status}"
    }
