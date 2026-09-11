from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.incident import Incident
from app.schemas.incident import IncidentResponse, IncidentDetailResponse

router = APIRouter(prefix="/incidents", tags=["Incidents"])

from app.models.fire_observation import FireObservation

@router.get("", response_model=List[IncidentResponse])
def get_incidents(
    risk_level: Optional[str] = Query(None, description="Filter by risk level (e.g. CRITICAL, HIGH, MEDIUM, LOW)"),
    classification: Optional[str] = Query(None, description="Filter by incident classification"),
    state: Optional[str] = Query(None, description="Filter by Indian state sector"),
    source: Optional[str] = Query(None, description="Filter by telemetry source (e.g. NASA_FIRMS, DEMO_SATELLITE)"),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Retrieve list of industrial fire and thermal anomaly incidents."""
    query = db.query(Incident)

    if risk_level:
        query = query.filter(Incident.risk_level.ilike(f"%{risk_level}%"))
    if classification:
        query = query.filter(Incident.classification.ilike(f"%{classification}%"))
    if state:
        query = query.filter(Incident.state.ilike(f"%{state}%"))
    if source:
        query = query.join(FireObservation, FireObservation.incident_id == Incident.id).filter(FireObservation.source.ilike(f"%{source}%")).distinct()

    incidents = query.order_by(Incident.risk_score.desc()).limit(limit).all()
    return incidents

@router.get("/{incident_id}", response_model=IncidentDetailResponse)
def get_incident_by_id(incident_id: str, db: Session = Depends(get_db)):
    """Retrieve a single incident by its integer ID or code (e.g. 'AG-1042' or '1')."""
    query = db.query(Incident)

    if incident_id.isdigit():
        incident = query.filter((Incident.id == int(incident_id)) | (Incident.incident_code == incident_id)).first()
    else:
        incident = query.filter(Incident.incident_code == incident_id).first()

    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found")

    return incident
