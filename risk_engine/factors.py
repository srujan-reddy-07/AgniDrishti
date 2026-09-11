"""
Individual Risk Factor Calculators for AgniDrishti.
Computes intensity, persistence, industrial proximity, weather, and population exposure factors.
Each calculator returns score (0-100), detailed reason, and availability boolean.
"""
from typing import Dict, Any, Optional


def calculate_intensity_factor(
    frp: Optional[float] = None,
    brightness: Optional[float] = None,
    confidence: Optional[float] = None
) -> Dict[str, Any]:
    """
    Calculate thermal intensity risk factor (0-100).
    Uses logarithmic/min-max scaling to prevent extreme FRP values from destroying scale.
    """
    if frp is None and brightness is None and confidence is None:
        return {
            "score": None,
            "reason": "No thermal telemetry available for intensity calculation.",
            "available": False
        }

    frp_val = frp if frp is not None else 10.0
    bright_val = brightness if brightness is not None else 310.0
    conf_val = confidence if confidence is not None else 50.0

    # FRP Sub-score (5 MW to 250 MW scaled smoothly to 0-100)
    frp_score = min(100.0, max(0.0, (frp_val / 200.0) * 100.0))

    # Brightness Sub-score (300 K to 380 K scaled to 0-100)
    bright_score = min(100.0, max(0.0, ((bright_val - 300.0) / 80.0) * 100.0))

    # Confidence Sub-score
    conf_score = min(100.0, max(0.0, float(conf_val)))

    # Composite Intensity Score
    composite = (0.50 * frp_score) + (0.30 * bright_score) + (0.20 * conf_score)
    final_score = round(min(100.0, max(0.0, composite)), 1)

    reason = (
        f"FRP: {frp_val:.1f} MW (score {frp_score:.0f}/100), "
        f"Brightness: {bright_val:.1f} K (score {bright_score:.0f}/100), "
        f"Confidence: {conf_score:.0f}%"
    )

    return {
        "score": final_score,
        "reason": reason,
        "available": True
    }


def calculate_persistence_factor(
    observation_count: Optional[int] = 1,
    duration_minutes: Optional[float] = 0.0,
    average_frp: Optional[float] = None,
    maximum_frp: Optional[float] = None
) -> Dict[str, Any]:
    """
    Calculate persistence risk factor (0-100).
    Measures repeated hotspot detection over time across satellite passes.
    """
    count = observation_count if observation_count is not None else 1
    duration = duration_minutes if duration_minutes is not None else 0.0

    # Count score: 1 pass = 25, 2 passes = 50, 4+ passes = 100
    count_score = min(100.0, count * 25.0)

    # Duration score: 0 mins = 0, 360 mins (6 hrs) = 100
    duration_score = min(100.0, (duration / 360.0) * 100.0)

    composite = (0.60 * count_score) + (0.40 * duration_score)
    final_score = round(min(100.0, max(0.0, composite)), 1)

    reason = (
        f"Repeatedly detected across {count} satellite pass(es) over {duration:.0f} minute duration"
    )

    return {
        "score": final_score,
        "reason": reason,
        "available": True
    }


def calculate_industrial_proximity_factor(
    distance_to_industry_km: Optional[float] = None,
    nearby_industry_count_5km: Optional[int] = 0,
    distance_to_power_plant_km: Optional[float] = None
) -> Dict[str, Any]:
    """
    Calculate industrial proximity risk factor (0-100).
    Closer distance to high-hazard industrial infrastructure increases risk score.
    """
    if distance_to_industry_km is None and distance_to_power_plant_km is None:
        return {
            "score": None,
            "reason": "Spatial distance to industrial infrastructure is unknown.",
            "available": False
        }

    dist_ind = distance_to_industry_km if distance_to_industry_km is not None else 999.0
    dist_pwr = distance_to_power_plant_km if distance_to_power_plant_km is not None else 999.0
    count_5km = nearby_industry_count_5km if nearby_industry_count_5km is not None else 0

    # Distance score: 0km = 100, 1km = 85, 5km = 20, >10km = 0
    if dist_ind <= 0.2:
        ind_score = 100.0
    elif dist_ind <= 1.0:
        ind_score = 85.0
    elif dist_ind <= 5.0:
        ind_score = max(20.0, 85.0 - (dist_ind - 1.0) * 16.25)
    elif dist_ind <= 10.0:
        ind_score = max(0.0, 20.0 - (dist_ind - 5.0) * 4.0)
    else:
        ind_score = 0.0

    # Power plant score
    pwr_score = 0.0
    if dist_pwr <= 1.0:
        pwr_score = 30.0
    elif dist_pwr <= 5.0:
        pwr_score = 15.0

    # Industrial density bonus
    density_bonus = min(20.0, count_5km * 10.0)

    composite = ind_score + pwr_score + density_bonus
    final_score = round(min(100.0, max(0.0, composite)), 1)

    reason = (
        f"Distance to nearest industrial site: {dist_ind:.2f} km, "
        f"Power plant distance: {dist_pwr:.2f} km, "
        f"Industrial density in 5km: {count_5km} site(s)"
    )

    return {
        "score": final_score,
        "reason": reason,
        "available": True
    }


def calculate_weather_factor(weather_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Calculate weather risk factor (0-100).
    Modular interface: returns available=False when live weather telemetry is absent.
    """
    if not weather_data or not isinstance(weather_data, dict):
        return {
            "score": None,
            "reason": "Real-time weather telemetry not connected (Open-Meteo / ERA5).",
            "available": False
        }

    wind = weather_data.get("wind_speed_kmh")
    temp = weather_data.get("temperature_c")
    humidity = weather_data.get("humidity_pct")

    if wind is None and temp is None and humidity is None:
        return {
            "score": None,
            "reason": "Weather data structure provided but all telemetry values are NULL.",
            "available": False
        }

    wind_val = wind if wind is not None else 10.0
    temp_val = temp if temp is not None else 25.0
    hum_val = humidity if humidity is not None else 50.0

    # High wind + high temp + low humidity = extreme risk
    wind_score = min(100.0, (wind_val / 50.0) * 100.0)
    temp_score = min(100.0, max(0.0, (temp_val - 20.0) / 25.0 * 100.0))
    hum_score = min(100.0, max(0.0, (100.0 - hum_val)))

    composite = (0.50 * wind_score) + (0.30 * temp_score) + (0.20 * hum_score)
    final_score = round(min(100.0, max(0.0, composite)), 1)

    return {
        "score": final_score,
        "reason": f"Wind: {wind_val} km/h, Temp: {temp_val}°C, Humidity: {hum_val}%",
        "available": True
    }


def calculate_population_exposure_factor(population_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Calculate population exposure risk factor (0-100).
    Modular interface: returns available=False when population density raster data is absent.
    """
    if not population_data or not isinstance(population_data, dict):
        return {
            "score": None,
            "reason": "Population exposure raster data (LandScan / WorldPop) not integrated.",
            "available": False
        }

    density = population_data.get("density_per_sqkm")
    if density is None:
        return {
            "score": None,
            "reason": "Population data structure provided but density metric is NULL.",
            "available": False
        }

    density_score = min(100.0, (float(density) / 1000.0) * 100.0)
    final_score = round(density_score, 1)

    return {
        "score": final_score,
        "reason": f"Estimated population density: {density} people/km²",
        "available": True
    }
