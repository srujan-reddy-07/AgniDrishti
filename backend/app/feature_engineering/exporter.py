import os
import csv
import logging
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.fire_observation import FireObservation
from app.models.weather_observation import WeatherObservation
from app.feature_engineering.spatial_features import SpatialFeatureExtractor
from app.feature_engineering.temporal_features import TemporalFeatureExtractor

logger = logging.getLogger("agnidrishti.feature_engineering.exporter")

class MLFeatureExporter:
    """
    ML Feature Dataset Exporter.
    Combines satellite, temporal, spatial, persistence, and weather telemetry features
    into a clean ML-ready CSV dataset stored in data/processed/fire_features.csv.
    """

    def __init__(self, output_dir: str = "data/processed"):
        self.output_dir = output_dir
        self.spatial_extractor = SpatialFeatureExtractor()
        self.temporal_extractor = TemporalFeatureExtractor()

    def generate_feature_dataset(self, db: Session) -> str:
        """Extract features for all fire observations and save to CSV file."""
        os.makedirs(self.output_dir, exist_ok=True)
        file_path = os.path.join(self.output_dir, "fire_features.csv")

        observations = db.query(FireObservation).order_by(FireObservation.observed_at.asc()).all()
        features_list = []

        prev_observed_at = None

        for obs in observations:
            # 1. Spatial Features
            spatial = self.spatial_extractor.compute_spatial_features(db, obs.latitude, obs.longitude)

            # 2. Temporal Features
            first_seen = obs.incident.first_seen if obs.incident else obs.observed_at
            last_seen = obs.incident.last_seen if obs.incident else obs.observed_at
            temporal = self.temporal_extractor.compute_temporal_features(
                observed_at=obs.observed_at,
                prev_observed_at=prev_observed_at,
                first_seen=first_seen,
                last_seen=last_seen
            )
            prev_observed_at = obs.observed_at

            # 3. Weather Placeholder
            weather_obs = db.query(WeatherObservation).filter(
                WeatherObservation.observed_at == obs.observed_at
            ).first()

            weather_temp = weather_obs.temperature if weather_obs else None
            weather_humidity = weather_obs.humidity if weather_obs else None
            weather_wind = weather_obs.wind_speed if weather_obs else None

            feature_row = {
                "observation_id": obs.id,
                "incident_id": obs.incident_id if obs.incident_id else "",
                "latitude": obs.latitude,
                "longitude": obs.longitude,
                "observed_at": obs.observed_at.isoformat(),
                # Satellite Features
                "frp": obs.frp,
                "brightness": obs.brightness if obs.brightness is not None else "",
                "bright_ti5": obs.bright_ti5 if obs.bright_ti5 is not None else "",
                "scan": obs.scan if obs.scan is not None else "",
                "track": obs.track if obs.track is not None else "",
                "confidence": obs.confidence,
                "day_night": obs.day_night if obs.day_night else "",
                "satellite": obs.satellite if obs.satellite else "",
                "instrument": obs.instrument if obs.instrument else "",
                # Temporal / Persistence Features
                "hour_of_day": temporal["hour_of_day"],
                "day_of_week": temporal["day_of_week"],
                "month": temporal["month"],
                "time_since_prev_observation_mins": temporal["time_since_prev_observation_mins"] if temporal["time_since_prev_observation_mins"] is not None else "",
                "duration_minutes": temporal["duration_minutes"],
                "observation_count": obs.incident.observation_count if obs.incident else 1,
                # Spatial Proximity Features
                "distance_to_industry_km": spatial["distance_to_industry_km"],
                "near_industry_1km": spatial["near_industry_1km"],
                "near_industry_5km": spatial["near_industry_5km"],
                "near_industry_10km": spatial["near_industry_10km"],
                "industrial_site_type": spatial["industrial_site_type"],
                "nearby_industry_count_5km": spatial["nearby_industry_count_5km"],
                "distance_to_power_plant_km": spatial["distance_to_power_plant_km"],
                "near_power_plant_5km": spatial["near_power_plant_5km"],
                "nearby_observation_count_5km": spatial["nearby_observation_count_5km"],
                # Weather Features (Null Placeholder)
                "weather_temperature": weather_temp if weather_temp is not None else "",
                "weather_humidity": weather_humidity if weather_humidity is not None else "",
                "weather_wind_speed": weather_wind if weather_wind is not None else ""
            }

            features_list.append(feature_row)

        fieldnames = [
            "observation_id", "incident_id", "latitude", "longitude", "observed_at",
            "frp", "brightness", "bright_ti5", "scan", "track", "confidence",
            "day_night", "satellite", "instrument", "hour_of_day", "day_of_week",
            "month", "time_since_prev_observation_mins", "duration_minutes",
            "observation_count", "distance_to_industry_km", "near_industry_1km",
            "near_industry_5km", "near_industry_10km", "industrial_site_type",
            "nearby_industry_count_5km", "distance_to_power_plant_km",
            "near_power_plant_5km", "nearby_observation_count_5km",
            "weather_temperature", "weather_humidity", "weather_wind_speed"
        ]

        with open(file_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            if features_list:
                writer.writerows(features_list)

        logger.info(f"Exported {len(features_list)} ML feature rows to {file_path}")
        return file_path
