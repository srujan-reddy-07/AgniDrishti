import logging
from typing import Dict, Any
from sqlalchemy.orm import Session
from app.models.fire_observation import FireObservation
from app.models.incident import Incident
from app.models.industrial_site import IndustrialSite
from app.models.power_plant import PowerPlant
from app.models.label import Label
from app.feature_engineering.spatial_features import SpatialFeatureExtractor, haversine_distance_km

logger = logging.getLogger("agnidrishti.feature_engineering.quality_report")

class DataQualityReporter:
    """
    Data Quality & Completeness Reporter.
    Calculates actual database metrics, spatial coverage, grouping stats, and missing value counts.
    """

    def generate_report(self, db: Session) -> Dict[str, Any]:
        """Compute data quality statistics from database tables."""
        total_obs = db.query(FireObservation).count()
        valid_coords = db.query(FireObservation).filter(
            FireObservation.latitude >= -90.0,
            FireObservation.latitude <= 90.0,
            FireObservation.longitude >= -180.0,
            FireObservation.longitude <= 180.0
        ).count()

        obs_with_frp = db.query(FireObservation).filter(FireObservation.frp.isnot(None), FireObservation.frp > 0).count()
        obs_with_conf = db.query(FireObservation).filter(FireObservation.confidence.isnot(None)).count()
        missing_brightness = db.query(FireObservation).filter(FireObservation.brightness.is_(None)).count()

        # Spatial Proximity Counts
        all_obs = db.query(FireObservation).all()
        all_sites = db.query(IndustrialSite).all()
        all_plants = db.query(PowerPlant).all()

        near_industry_count = 0
        near_power_plant_count = 0

        for obs in all_obs:
            near_ind = any(haversine_distance_km(obs.latitude, obs.longitude, s.latitude, s.longitude) <= 5.0 for s in all_sites)
            if near_ind:
                near_industry_count += 1

            near_pwr = any(haversine_distance_km(obs.latitude, obs.longitude, p.latitude, p.longitude) <= 5.0 for p in all_plants)
            if near_pwr:
                near_power_plant_count += 1

        # Incident Grouping Stats
        grouped_incidents = db.query(Incident).count()
        grouped_obs = db.query(FireObservation).filter(FireObservation.incident_id.isnot(None)).count()
        ungrouped_obs = total_obs - grouped_obs

        # Label Stats
        labeled_obs_count = db.query(Label).count()
        verified_labels = db.query(Label).filter(Label.label_source == "VERIFIED").count()
        weak_labels = db.query(Label).filter(Label.label_source == "WEAK").count()
        demo_labels = db.query(Label).filter(Label.label_source == "DEMO_LABEL").count()

        report = {
            "total_observations": total_obs,
            "observations_valid_coords": valid_coords,
            "observations_with_frp": obs_with_frp,
            "observations_with_confidence": obs_with_conf,
            "observations_near_industrial_sites_5km": near_industry_count,
            "observations_near_power_plants_5km": near_power_plant_count,
            "grouped_incidents": grouped_incidents,
            "grouped_observations": grouped_obs,
            "ungrouped_observations": ungrouped_obs,
            "total_labels": labeled_obs_count,
            "verified_labels": verified_labels,
            "weak_labels": weak_labels,
            "demo_labels": demo_labels,
            "missing_brightness_count": missing_brightness,
            "missing_weather_data_count": total_obs  # Weather API placeholder
        }

        print("\n====================================================")
        print(" AgniDrishti Feature Engineering Data Quality Report")
        print("====================================================")
        print(f" Total Satellite Observations  : {report['total_observations']}")
        print(f" Valid Coordinates (-90..90)  : {report['observations_valid_coords']}")
        print(f" Observations with FRP (>0 MW) : {report['observations_with_frp']}")
        print(f" Observations near Industry(5km): {report['observations_near_industrial_sites_5km']}")
        print(f" Observations near Power (5km)  : {report['observations_near_power_plants_5km']}")
        print(f" Grouped Operational Incidents  : {report['grouped_incidents']}")
        print(f" Ungrouped Observations        : {report['ungrouped_observations']}")
        print(f" Total Labeled Records         : {report['total_labels']} (Verified: {verified_labels}, Weak: {weak_labels}, Demo: {demo_labels})")
        print(f" Missing Weather Telemetry     : {report['missing_weather_data_count']} (NULL Placeholders)")
        print("====================================================\n")

        return report
