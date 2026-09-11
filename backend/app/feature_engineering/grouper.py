import logging
from datetime import datetime
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.config import settings
from app.models.fire_observation import FireObservation
from app.models.incident import Incident
from app.models.industrial_site import IndustrialSite
from app.models.power_plant import PowerPlant
from app.feature_engineering.spatial_features import SpatialFeatureExtractor, haversine_distance_km

logger = logging.getLogger("agnidrishti.feature_engineering.grouper")

class IncidentGroupingEngine:
    """
    Incident Grouping & Aggregation Engine.
    Clusters raw satellite thermal observations within INCIDENT_RADIUS_KM (5.0 km)
    and INCIDENT_TIME_WINDOW_HOURS (12.0 hrs) into operational Incident entities.
    """

    def __init__(self):
        self.spatial_extractor = SpatialFeatureExtractor()

    def run_grouping(self, db: Session) -> Dict[str, int]:
        """
        Execute incident grouping across all unassigned or demo observations.
        Returns summary stats: {"processed_observations": X, "total_incidents": Y, "new_incidents_created": Z}.
        """
        observations = db.query(FireObservation).order_by(FireObservation.observed_at.asc()).all()
        existing_incidents = db.query(Incident).all()

        if not observations:
            logger.info("No fire observations found for incident grouping.")
            return {
                "processed_observations": 0,
                "total_incidents": len(existing_incidents),
                "new_incidents_created": 0
            }

        clusters = []

        # Map existing incidents to initial clusters
        for inc in existing_incidents:
            clusters.append({
                "incident": inc,
                "lat": inc.latitude,
                "lon": inc.longitude,
                "last_seen": inc.last_seen,
                "first_seen": inc.first_seen,
                "observations": list(inc.observations) if inc.observations else []
            })

        processed_count = len(observations)
        updated_incidents_count = 0

        # Cluster observations using spatial + temporal thresholds
        for obs in observations:
            matched_cluster = None
            min_dist = float('inf')

            for cluster in clusters:
                dist = haversine_distance_km(obs.latitude, obs.longitude, cluster["lat"], cluster["lon"])
                time_diff_hrs = abs((obs.observed_at - cluster["last_seen"]).total_seconds()) / 3600.0

                if dist <= settings.INCIDENT_RADIUS_KM and time_diff_hrs <= settings.INCIDENT_TIME_WINDOW_HOURS:
                    if dist < min_dist:
                        min_dist = dist
                        matched_cluster = cluster

            if matched_cluster:
                # Add observation to matched incident cluster
                if obs not in matched_cluster["observations"]:
                    matched_cluster["observations"].append(obs)
                obs.incident = matched_cluster["incident"]
                matched_cluster["last_seen"] = max(matched_cluster["last_seen"], obs.observed_at)
                matched_cluster["first_seen"] = min(matched_cluster["first_seen"], obs.observed_at)
            else:
                # Create a new operational incident for unassigned observation
                inc_code = f"AG-{2000 + len(clusters) + 1}"
                spatial_feats = self.spatial_extractor.compute_spatial_features(db, obs.latitude, obs.longitude)

                # Determine location description based on nearest site
                nearest_site = db.query(IndustrialSite).first()
                loc_name = nearest_site.name if nearest_site else f"Sector ({obs.latitude:.2f}, {obs.longitude:.2f})"

                # Initial risk heuristic
                risk_score = min(99, int(obs.frp * 0.4 + obs.confidence * 0.4 + 20))
                risk_level = "CRITICAL" if risk_score >= 85 else ("HIGH" if risk_score >= 75 else "MEDIUM")
                status = "HIGH RISK" if risk_level in ["CRITICAL", "HIGH"] else "MEDIUM RISK"

                new_inc = Incident(
                    incident_code=inc_code,
                    location=loc_name,
                    state="Gujarat" if obs.longitude < 75.0 else ("Odisha" if obs.longitude > 84.0 else "Sector Zone"),
                    latitude=obs.latitude,
                    longitude=obs.longitude,
                    first_seen=obs.observed_at,
                    last_seen=obs.observed_at,
                    peak_frp=obs.frp,
                    average_frp=obs.frp,
                    maximum_brightness=obs.brightness,
                    average_confidence=float(obs.confidence),
                    observation_count=1,
                    classification="Unplanned Industrial Fire" if obs.frp > 100 else "Industrial Flare Anomaly",
                    confidence=obs.confidence,
                    risk_score=risk_score,
                    risk_level=risk_level,
                    status=status,
                    duration="Active Pass",
                    nearest_industrial_distance=spatial_feats["distance_to_industry_km"],
                    nearest_power_plant_distance=spatial_feats["distance_to_power_plant_km"]
                )

                db.add(new_inc)
                db.flush()

                obs.incident_id = new_inc.id
                obs.incident = new_inc

                new_cluster = {
                    "incident": new_inc,
                    "lat": new_inc.latitude,
                    "lon": new_inc.longitude,
                    "last_seen": new_inc.last_seen,
                    "first_seen": new_inc.first_seen,
                    "observations": [obs]
                }
                clusters.append(new_cluster)
                updated_incidents_count += 1

        # Re-aggregate all clusters
        for cluster in clusters:
            inc = cluster["incident"]
            obs_list = cluster["observations"]
            if obs_list:
                inc.observation_count = len(obs_list)
                inc.first_seen = min(o.observed_at for o in obs_list)
                inc.last_seen = max(o.observed_at for o in obs_list)
                inc.peak_frp = max(o.frp for o in obs_list)
                inc.average_frp = round(sum(o.frp for o in obs_list) / len(obs_list), 1)

                b_vals = [o.brightness for o in obs_list if o.brightness is not None]
                inc.maximum_brightness = max(b_vals) if b_vals else None

                c_vals = [o.confidence for o in obs_list if o.confidence is not None]
                inc.average_confidence = round(sum(c_vals) / len(c_vals), 1) if c_vals else float(inc.confidence)

                duration_mins = int((inc.last_seen - inc.first_seen).total_seconds() / 60)
                inc.duration = f"{duration_mins // 60}h {duration_mins % 60}m" if duration_mins >= 60 else f"{duration_mins}m (Persistent)"

        db.commit()

        logger.info(f"Grouped {processed_count} observations into {len(clusters)} incidents ({updated_incidents_count} new incidents created).")
        return {
            "processed_observations": processed_count,
            "total_incidents": len(clusters),
            "new_incidents_created": updated_incidents_count
        }
