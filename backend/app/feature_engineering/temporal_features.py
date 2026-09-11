from datetime import datetime
from typing import Dict, Any, Optional

class TemporalFeatureExtractor:
    """
    Temporal Feature Extractor.
    Extracts time-of-day, day-of-week, seasonality, and inter-observation time intervals.
    """

    def compute_temporal_features(
        self,
        observed_at: datetime,
        prev_observed_at: Optional[datetime] = None,
        first_seen: Optional[datetime] = None,
        last_seen: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """Compute temporal and interval features for a thermal observation or incident."""
        hour_of_day = observed_at.hour
        day_of_week = observed_at.weekday()  # 0=Monday, 6=Sunday
        month = observed_at.month

        # Time since previous satellite observation in minutes
        time_since_prev_mins = None
        if prev_observed_at:
            delta = (observed_at - prev_observed_at).total_seconds()
            time_since_prev_mins = round(max(0.0, delta / 60.0), 1)

        # Duration in minutes
        duration_minutes = 0.0
        if first_seen and last_seen:
            duration_minutes = round(max(0.0, (last_seen - first_seen).total_seconds() / 60.0), 1)

        return {
            "hour_of_day": hour_of_day,
            "day_of_week": day_of_week,
            "month": month,
            "time_since_prev_observation_mins": time_since_prev_mins,
            "duration_minutes": duration_minutes,
        }
