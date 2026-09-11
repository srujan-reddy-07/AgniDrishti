"""
Data Quality Report Generator for AgniDrishti.
Analyzes satellite thermal observations in the database and produces dynamic quality metrics.
"""
import sys
import logging
from typing import Dict, Any
from sqlalchemy import func
from app.database import SessionLocal, init_db
from app.models.fire_observation import FireObservation

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.firms.quality_report")


def generate_data_quality_report() -> Dict[str, Any]:
    """
    Query database fire_observations table and aggregate metrics:
    - total, valid, rejected, missing fields, satellites, date range, source distribution.
    """
    init_db()
    db = SessionLocal()

    total_obs = db.query(FireObservation).count()

    if total_obs == 0:
        db.close()
        return {
            "status": "empty",
            "message": "No fire observations found in database."
        }

    # Field completeness checks
    missing_coords = db.query(FireObservation).filter(
        (FireObservation.latitude == None) | (FireObservation.longitude == None)
    ).count()

    missing_frp = db.query(FireObservation).filter(
        (FireObservation.frp == None) | (FireObservation.frp <= 0.0)
    ).count()

    missing_confidence = db.query(FireObservation).filter(
        FireObservation.confidence == None
    ).count()

    missing_timestamps = db.query(FireObservation).filter(
        FireObservation.observed_at == None
    ).count()

    valid_obs = total_obs - missing_coords - missing_timestamps

    # Satellites & Sources
    satellites_res = db.query(FireObservation.satellite).distinct().all()
    satellites = [s[0] for s in satellites_res if s[0]]

    sources_res = db.query(
        FireObservation.source, func.count(FireObservation.id)
    ).group_by(FireObservation.source).all()
    source_distribution = {s[0] or "UNKNOWN": count for s, count in sources_res}

    # Date Range
    min_date = db.query(func.min(FireObservation.observed_at)).scalar()
    max_date = db.query(func.max(FireObservation.observed_at)).scalar()

    date_range = {
        "start": min_date.isoformat() if min_date else None,
        "end": max_date.isoformat() if max_date else None
    }

    db.close()

    report = {
        "total_observations": total_obs,
        "valid_observations": valid_obs,
        "rejected_observations": missing_coords + missing_timestamps,
        "missing_coordinates": missing_coords,
        "missing_frp": missing_frp,
        "missing_confidence": missing_confidence,
        "missing_timestamps": missing_timestamps,
        "supported_satellites": satellites,
        "date_range": date_range,
        "source_distribution": source_distribution
    }

    return report


def print_data_quality_report():
    """Print formatted Data Quality Report to console."""
    report = generate_data_quality_report()

    print("\n====================================================")
    print("      AgniDrishti Satellite Data Quality Report      ")
    print("====================================================")
    print(f" Total Observations     : {report.get('total_observations', 0)}")
    print(f" Valid Records          : {report.get('valid_observations', 0)}")
    print(f" Rejected Records       : {report.get('rejected_observations', 0)}")
    print(f" Missing Coordinates    : {report.get('missing_coordinates', 0)}")
    print(f" Missing FRP Values     : {report.get('missing_frp', 0)}")
    print(f" Missing Confidence     : {report.get('missing_confidence', 0)}")
    print(f" Missing Timestamps     : {report.get('missing_timestamps', 0)}")
    print(f" Satellites Detected    : {', '.join(report.get('supported_satellites', []))}")
    print(f" Date Range             : {report.get('date_range', {}).get('start')} to {report.get('date_range', {}).get('end')}")
    print(" Source Distribution    :")
    for src, count in report.get("source_distribution", {}).items():
        print(f"   - {src:<20}: {count}")
    print("====================================================\n")


if __name__ == "__main__":
    print_data_quality_report()
