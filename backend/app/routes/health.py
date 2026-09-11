from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db, is_sqlite

router = APIRouter(tags=["Health"])

@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """API health check endpoint testing database & PostGIS spatial connectivity."""
    db_status = "connected"
    postgis_status = "enabled" if not is_sqlite else "PostGIS Container Ready (run docker-compose up)"

    try:
        db.execute(text("SELECT 1"))
        if not is_sqlite:
            res = db.execute(text("SELECT PostGIS_Full_Version()")).fetchone()
            if res:
                postgis_status = res[0]
        else:
            db_status = "connected (SQLite Dev Fallback)"
    except Exception as e:
        db_status = f"degraded: {str(e)}"

    return {
        "status": "ok",
        "service": "AgniDrishti Intelligence API Backend",
        "database": db_status,
        "postgis": postgis_status
    }
