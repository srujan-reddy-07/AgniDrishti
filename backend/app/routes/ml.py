"""
FastAPI Router for AgniDrishti Machine Learning (ML) Inferences.
Exposes endpoints for model status, single feature prediction, and incident prediction.
"""
import os
import sys
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from app.config import settings
from app.database import get_db
from app.models.incident import Incident
from app.models.fire_observation import FireObservation

# Ensure root ML package is in python path
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from ml.inference import run_combined_ml_inference
from ml.classification.predict import load_classifier_model
from ml.anomaly_detection.predict import load_anomaly_model
from ml.classification.train import train_classifier_pipeline
from ml.anomaly_detection.train import train_anomaly_detector

router = APIRouter(prefix="/ml", tags=["Machine Learning"])
ARTIFACTS_DIR = os.path.join(ROOT_DIR, "ml", "artifacts")


@router.get("/status")
def get_ml_status():
    """Check whether classification and anomaly models are trained and ready on disk."""
    classifier_model = load_classifier_model(ARTIFACTS_DIR)
    anomaly_model = load_anomaly_model(ARTIFACTS_DIR)

    classifier_ready = classifier_model is not None
    anomaly_ready = anomaly_model is not None

    return {
        "status": "online",
        "model_version": settings.ML_MODEL_VERSION,
        "classifier_ready": classifier_ready,
        "anomaly_detector_ready": anomaly_ready,
        "artifacts_directory": "ml/artifacts",
        "thresholds": {
            "anomaly_low": settings.ANOMALY_THRESHOLD_LOW,
            "anomaly_high": settings.ANOMALY_THRESHOLD_HIGH
        }
    }


@router.post("/predict")
def predict_features(feature_dict: Dict[str, Any] = Body(...)):
    """
    Accept an arbitrary thermal observation feature record and return
    combined Random Forest classification and Isolation Forest anomaly telemetry.
    """
    prediction = run_combined_ml_inference(
        feature_dict,
        artifacts_dir=ARTIFACTS_DIR,
        model_version=settings.ML_MODEL_VERSION
    )
    return prediction


@router.get("/incidents/{incident_id}/prediction")
def get_incident_prediction(incident_id: str, db: Session = Depends(get_db)):
    """
    Fetch or compute live ML inference prediction for a specific operational incident.
    Traceable to incident's constituent satellite observations.
    """
    s = str(incident_id).strip()
    if s.isdigit():
        incident = db.query(Incident).filter((Incident.id == int(s)) | (Incident.incident_code == s)).first()
    else:
        incident = db.query(Incident).filter(Incident.incident_code == s).first()

    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    # Fetch associated observations to extract feature vector
    first_obs = db.query(FireObservation).filter(FireObservation.incident_id == incident.id).first()

    feature_record = {
        "frp": incident.peak_frp or (first_obs.frp if first_obs else 50.0),
        "brightness": incident.maximum_brightness or (first_obs.brightness if first_obs else 330.0),
        "bright_ti5": first_obs.bright_ti5 if first_obs else 290.0,
        "confidence": incident.average_confidence or (first_obs.confidence if first_obs else 80),
        "scan": first_obs.scan if first_obs else 0.5,
        "track": first_obs.track if first_obs else 0.5,
        "day_night": first_obs.day_night if first_obs else "D",
        "satellite": first_obs.satellite if first_obs else "VIIRS",
        "instrument": first_obs.instrument if first_obs else "VIIRS",
        "observation_count": incident.observation_count or 1,
        "duration_minutes": 0.0,
        "average_frp": incident.average_frp or incident.peak_frp or 50.0,
        "maximum_frp": incident.peak_frp or 50.0,
        "distance_to_industry_km": incident.nearest_industrial_distance or 0.0,
        "near_industry_1km": 1 if (incident.nearest_industrial_distance and incident.nearest_industrial_distance <= 1.0) else 0,
        "near_industry_5km": 1 if (incident.nearest_industrial_distance and incident.nearest_industrial_distance <= 5.0) else 0,
        "near_industry_10km": 1 if (incident.nearest_industrial_distance and incident.nearest_industrial_distance <= 10.0) else 0,
        "nearby_industry_count_5km": 1 if (incident.nearest_industrial_distance and incident.nearest_industrial_distance <= 5.0) else 0,
        "distance_to_power_plant_km": incident.nearest_power_plant_distance or 0.0,
        "near_power_plant_5km": 1 if (incident.nearest_power_plant_distance and incident.nearest_power_plant_distance <= 5.0) else 0,
        "nearby_observation_count_5km": incident.observation_count or 1,
        "hour_of_day": incident.first_seen.hour if incident.first_seen else 12,
        "day_of_week": incident.first_seen.weekday() if incident.first_seen else 0,
        "month": incident.first_seen.month if incident.first_seen else 9
    }

    prediction = run_combined_ml_inference(
        feature_record,
        artifacts_dir=ARTIFACTS_DIR,
        model_version=settings.ML_MODEL_VERSION
    )

    # Persist prediction fields on incident model if changed
    if prediction.get("status") == "ok":
        if prediction.get("classification"):
            incident.classification = prediction.get("classification")
        if prediction.get("ai_confidence") is not None:
            incident.ai_confidence = prediction.get("ai_confidence")
        if prediction.get("anomaly_score") is not None:
            incident.anomaly_score = prediction.get("anomaly_score")
        if prediction.get("anomaly_status"):
            incident.anomaly_status = prediction.get("anomaly_status")
        incident.model_version = settings.ML_MODEL_VERSION
        db.commit()

    return {
        "incident_id": incident.id,
        "incident_code": incident.incident_code,
        "prediction": prediction
    }


@router.post("/train")
def trigger_ml_training(allow_demo_labels: bool = False):
    """
    Trigger classifier and anomaly detector training pipeline.
    Rejects training if label safety checks fail (unless allow_demo_labels is explicitly true).
    """
    processed_dataset = os.path.join(ROOT_DIR, "backend", "data", "processed", "fire_features.csv")

    cls_res = train_classifier_pipeline(processed_dataset, artifacts_dir=ARTIFACTS_DIR, allow_demo_labels=allow_demo_labels)
    anom_res = train_anomaly_detector(processed_dataset, artifacts_dir=ARTIFACTS_DIR)

    return {
        "status": "completed",
        "classifier_training": cls_res,
        "anomaly_training": anom_res
    }
