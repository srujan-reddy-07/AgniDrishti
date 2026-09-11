"""
Risk Thresholds and Configuration Parameters for AgniDrishti.
Defines default weights, risk level boundaries, and normalization thresholds.
"""
from typing import Dict, Any

# Initial interpretable expert-designed weights (Total = 1.0)
DEFAULT_RISK_WEIGHTS: Dict[str, float] = {
    "intensity": 0.30,
    "persistence": 0.20,
    "industrial_proximity": 0.20,
    "weather": 0.15,
    "population_exposure": 0.15
}

# Risk Level Boundaries
RISK_LEVEL_LOW_MAX: float = 29.0
RISK_LEVEL_MEDIUM_MAX: float = 59.0
RISK_LEVEL_HIGH_MAX: float = 79.0


def classify_risk_level(score: float) -> str:
    """Classify a 0-100 risk score into human-understandable risk levels."""
    if score <= RISK_LEVEL_LOW_MAX:
        return "LOW"
    elif score <= RISK_LEVEL_MEDIUM_MAX:
        return "MEDIUM"
    elif score <= RISK_LEVEL_HIGH_MAX:
        return "HIGH"
    else:
        return "CRITICAL"
