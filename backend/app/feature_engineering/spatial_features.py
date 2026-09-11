import math
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import is_sqlite
from app.models.industrial_site import IndustrialSite
from app.models.power_plant import PowerPlant
from app.models.fire_observation import FireObservation
from app.config import settings

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate spherical Haversine distance between two coordinate points in kilometers."""
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

class SpatialFeatureExtractor:
    """
    Geospatial Feature Extractor using PostGIS spatial functions (or Haversine fallback).
    Generates industrial site proximity, power plant proximity, and neighborhood density features.
    """

    def compute_spatial_features(self, db: Session, latitude: float, longitude: float) -> Dict[str, Any]:
        """Compute all spatial proximity and infrastructure features for a coordinate point."""
        all_sites = db.query(IndustrialSite).all()
        all_plants = db.query(PowerPlant).all()

        # 1. Distance to Nearest Industrial Site & Proximity Flags
        min_industry_dist = float('inf')
        nearest_site_type = "Unknown"
        nearby_industry_count_5km = 0

        for site in all_sites:
            dist = haversine_distance_km(latitude, longitude, site.latitude, site.longitude)
            if dist < min_industry_dist:
                min_industry_dist = dist
                nearest_site_type = site.type or "Industrial"
            if dist <= settings.INDUSTRIAL_NEARBY_RADIUS_KM:
                nearby_industry_count_5km += 1

        dist_industry_km = round(min_industry_dist, 2) if min_industry_dist != float('inf') else 999.0

        # 2. Distance to Nearest Power Plant & Proximity Flags
        min_plant_dist = float('inf')
        for plant in all_plants:
            dist = haversine_distance_km(latitude, longitude, plant.latitude, plant.longitude)
            if dist < min_plant_dist:
                min_plant_dist = dist

        dist_power_plant_km = round(min_plant_dist, 2) if min_plant_dist != float('inf') else 999.0

        # 3. Nearby Thermal Observations Count (within 5 km)
        all_obs = db.query(FireObservation.latitude, FireObservation.longitude).all()
        nearby_obs_count_5km = sum(
            1 for obs in all_obs
            if haversine_distance_km(latitude, longitude, obs.latitude, obs.longitude) <= 5.0
        )

        return {
            "distance_to_industry_km": dist_industry_km,
            "near_industry_1km": 1 if dist_industry_km <= 1.0 else 0,
            "near_industry_5km": 1 if dist_industry_km <= 5.0 else 0,
            "near_industry_10km": 1 if dist_industry_km <= 10.0 else 0,
            "industrial_site_type": nearest_site_type,
            "nearby_industry_count_5km": nearby_industry_count_5km,
            "distance_to_power_plant_km": dist_power_plant_km,
            "near_power_plant_5km": 1 if dist_power_plant_km <= 5.0 else 0,
            "nearby_observation_count_5km": nearby_obs_count_5km,
        }
