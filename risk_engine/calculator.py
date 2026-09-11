"""
Core Risk Engine Calculator for AgniDrishti.
Computes interpretable risk scores with dynamic weight re-normalization
when telemetry factors (e.g. weather or population) are unavailable.
"""
from typing import Dict, Any, Optional, List
from risk_engine.thresholds import DEFAULT_RISK_WEIGHTS, classify_risk_level
from risk_engine.factors import (
    calculate_intensity_factor,
    calculate_persistence_factor,
    calculate_industrial_proximity_factor,
    calculate_weather_factor,
    calculate_population_exposure_factor
)


def compute_incident_risk_score(
    telemetry_dict: Dict[str, Any],
    custom_weights: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Compute multi-factor interpretable risk score (0-100) for an incident or observation.
    Dynamically re-normalizes available factor weights when telemetry parameters are missing.
    """
    weights = custom_weights if custom_weights else DEFAULT_RISK_WEIGHTS

    # 1. Compute Individual Factors
    intensity_res = calculate_intensity_factor(
        frp=telemetry_dict.get("frp") or telemetry_dict.get("peak_frp"),
        brightness=telemetry_dict.get("brightness") or telemetry_dict.get("maximum_brightness"),
        confidence=telemetry_dict.get("confidence") or telemetry_dict.get("average_confidence")
    )

    persistence_res = calculate_persistence_factor(
        observation_count=telemetry_dict.get("observation_count", 1),
        duration_minutes=telemetry_dict.get("duration_minutes", 0.0),
        average_frp=telemetry_dict.get("average_frp"),
        maximum_frp=telemetry_dict.get("maximum_frp") or telemetry_dict.get("peak_frp")
    )

    proximity_res = calculate_industrial_proximity_factor(
        distance_to_industry_km=telemetry_dict.get("distance_to_industry_km") if telemetry_dict.get("distance_to_industry_km") is not None else telemetry_dict.get("nearest_industrial_distance"),
        nearby_industry_count_5km=telemetry_dict.get("nearby_industry_count_5km", 0),
        distance_to_power_plant_km=telemetry_dict.get("distance_to_power_plant_km") if telemetry_dict.get("distance_to_power_plant_km") is not None else telemetry_dict.get("nearest_power_plant_distance")
    )

    weather_res = calculate_weather_factor(telemetry_dict.get("weather_data"))
    population_res = calculate_population_exposure_factor(telemetry_dict.get("population_data"))

    factors_dict = {
        "intensity": intensity_res,
        "persistence": persistence_res,
        "industrial_proximity": proximity_res,
        "weather": weather_res,
        "population_exposure": population_res
    }

    # 2. Separate Available vs Missing Factors
    factors_used = [k for k, v in factors_dict.items() if v.get("available") and v.get("score") is not None]
    factors_missing = [k for k, v in factors_dict.items() if not v.get("available") or v.get("score") is None]

    # 3. Dynamic Weight Re-normalization
    total_avail_weight = sum(weights.get(k, 0.0) for k in factors_used)
    effective_weights = {}

    if total_avail_weight > 0.0:
        for k in factors_used:
            effective_weights[k] = round(weights.get(k, 0.0) / total_avail_weight, 4)
    else:
        effective_weights = {k: 0.0 for k in factors_used}

    # 4. Calculate Final Composite Risk Score
    raw_composite_score = 0.0
    for k in factors_used:
        score_val = factors_dict[k]["score"]
        raw_composite_score += effective_weights[k] * score_val

    clamped_score = min(100.0, max(0.0, raw_composite_score))
    final_score = int(round(clamped_score))
    risk_level = classify_risk_level(final_score)

    return {
        "risk_score": final_score,
        "raw_score": round(raw_composite_score, 2),
        "risk_level": risk_level,
        "factors": factors_dict,
        "factors_used": factors_used,
        "factors_missing": factors_missing,
        "original_weights": weights,
        "effective_weights": effective_weights
    }
