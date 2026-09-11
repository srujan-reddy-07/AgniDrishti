from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

class RiskFactorSchema(BaseModel):
    id: int
    industrial_proximity: Optional[float] = None
    persistence: Optional[float] = None
    weather_factor: Optional[float] = None
    population_exposure: Optional[str] = None
    anomaly_score: Optional[float] = None

    class Config:
        from_attributes = True

class IncidentResponse(BaseModel):
    id: int
    incident_code: str = Field(..., example="AG-1042")
    latitude: float
    longitude: float
    location: str
    state: str
    district: Optional[str] = None
    classification: str
    confidence: Optional[int] = 80
    risk_score: int
    risk_level: str
    frp: Optional[float] = None
    peak_frp: Optional[float] = None
    average_frp: Optional[float] = None
    maximum_brightness: Optional[float] = None
    average_confidence: Optional[float] = None
    observation_count: Optional[int] = 1
    ai_confidence: Optional[float] = None
    anomaly_score: Optional[float] = None
    anomaly_status: Optional[str] = None
    review_status: Optional[str] = "NEEDS_REVIEW"
    first_seen: datetime
    last_seen: datetime
    duration: Optional[str] = None
    status: str
    description: Optional[str] = None
    model_version: Optional[str] = None

    class Config:
        from_attributes = True


class IncidentDetailResponse(IncidentResponse):
    risk_factors: List[RiskFactorSchema] = []
