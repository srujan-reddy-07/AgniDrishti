"""
FastAPI Router for AgniDrishti System Alerts.
Handles alert querying and analyst acknowledgement.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.schemas.intelligence import AlertResponse
from alerts.service import get_alerts_service, acknowledge_alert_service

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("", response_model=List[AlertResponse])
def list_alerts(
    acknowledged: Optional[bool] = Query(None, description="Filter by acknowledgement state"),
    severity: Optional[str] = Query(None, description="Filter by alert severity (CRITICAL, HIGH, MEDIUM, LOW)"),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Retrieve system-generated alerts with optional filters."""
    alerts = get_alerts_service(db, acknowledged=acknowledged, severity=severity, limit=limit)
    return alerts


@router.post("/{alert_id}/acknowledge", response_model=AlertResponse)
def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    """Mark a system alert as acknowledged by analyst."""
    alert = acknowledge_alert_service(alert_id, db)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert #{alert_id} not found")
    return alert
