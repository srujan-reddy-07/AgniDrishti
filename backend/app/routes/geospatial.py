import math
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import get_db, is_sqlite
from app.models.fire_observation import FireObservation
from app.models.industrial_site import IndustrialSite
from app.schemas.spatial import NearestIndustrialSiteResponse, IndustrialSiteSimple

router = APIRouter(prefix="/fire-observations", tags=["Geospatial"])

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Spherical Haversine distance in kilometers for fallback."""
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@router.get("/{observation_id}/nearest-industrial-site", response_model=NearestIndustrialSiteResponse)
def get_nearest_industrial_site(observation_id: int, db: Session = Depends(get_db)):
    """
    Geospatial Endpoint: Find the nearest industrial site to a given fire observation
    using PostGIS spatial ST_Distance / ST_DistanceSphere functions.
    """
    fire_obs = db.query(FireObservation).filter(FireObservation.id == observation_id).first()
    if not fire_obs:
        raise HTTPException(status_code=404, detail=f"Fire observation #{observation_id} not found")

    nearest_site = None
    min_distance_meters = 0.0

    if not is_sqlite:
        try:
            # PostGIS ST_DistanceSphere query for spatial proximity
            sql_query = text("""
                SELECT id, site_code, name, type, state, latitude, longitude,
                       ST_DistanceSphere(
                           ST_MakePoint(:lon, :lat),
                           ST_MakePoint(longitude, latitude)
                       ) as dist_meters
                FROM industrial_sites
                ORDER BY ST_MakePoint(:lon, :lat) <-> ST_MakePoint(longitude, latitude)
                LIMIT 1;
            """)
            result = db.execute(sql_query, {"lon": fire_obs.longitude, "lat": fire_obs.latitude}).fetchone()
            if result:
                site_id, site_code, name, site_type, state, lat, lon, dist_m = result
                nearest_site = IndustrialSiteSimple(
                    id=site_id,
                    name=name,
                    type=site_type,
                    state=state,
                    latitude=lat,
                    longitude=lon
                )
                min_distance_meters = float(dist_m)
        except Exception as e:
            # Fall back to python spatial calculation if PostGIS extension is not present in session
            pass

    # Fallback if PostGIS query was skipped or SQLite environment
    if not nearest_site:
        all_sites = db.query(IndustrialSite).all()
        if not all_sites:
            raise HTTPException(status_code=404, detail="No industrial sites registered in database")

        best_site = None
        min_dist_km = float('inf')

        for site in all_sites:
            dist = haversine_distance_km(fire_obs.latitude, fire_obs.longitude, site.latitude, site.longitude)
            if dist < min_dist_km:
                min_dist_km = dist
                best_site = site

        nearest_site = IndustrialSiteSimple.model_validate(best_site)
        min_distance_meters = min_dist_km * 1000.0

    distance_km = round(min_distance_meters / 1000.0, 2)

    return NearestIndustrialSiteResponse(
        fire_observation_id=fire_obs.id,
        fire_latitude=fire_obs.latitude,
        fire_longitude=fire_obs.longitude,
        nearest_industrial_site=nearest_site,
        distance_km=distance_km,
        distance_meters=round(min_distance_meters, 1)
    )
