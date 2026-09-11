from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.database import get_db
from app.models.fire_observation import FireObservation
from app.schemas.fire_observation import FireObservationResponse

router = APIRouter(prefix="/fire-observations", tags=["Fire Observations"])

@router.get("", response_model=List[FireObservationResponse])
def get_fire_observations(
    source: Optional[str] = Query(None, description="Filter by data source (NASA_FIRMS, DEMO_SATELLITE)"),
    satellite: Optional[str] = Query(None, description="Satellite name filter (e.g. NOAA-20, MODIS)"),
    min_frp: Optional[float] = Query(None, description="Minimum FRP (MW) threshold"),
    start_date: Optional[datetime] = Query(None, description="Filter observations on or after this UTC timestamp"),
    end_date: Optional[datetime] = Query(None, description="Filter observations on or before this UTC timestamp"),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Retrieve satellite fire radiative observations from PostgreSQL / database."""
    query = db.query(FireObservation)

    if source:
        query = query.filter(FireObservation.source.ilike(f"%{source}%"))
    if satellite:
        query = query.filter(FireObservation.satellite.ilike(f"%{satellite}%"))
    if min_frp is not None:
        query = query.filter(FireObservation.frp >= min_frp)
    if start_date:
        query = query.filter(FireObservation.observed_at >= start_date)
    if end_date:
        query = query.filter(FireObservation.observed_at <= end_date)

    observations = query.order_by(FireObservation.observed_at.desc()).limit(limit).all()
    return observations


@router.get("/quality-report")
def get_data_quality_report_endpoint():
    """Retrieve dynamic NASA FIRMS / Satellite observation data quality report."""
    from app.ingestion.firms.quality_report import generate_data_quality_report
    return generate_data_quality_report()
