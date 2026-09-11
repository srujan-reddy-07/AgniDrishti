"""
Pydantic Schemas for AgniDrishti Risk Engine, Intelligence Objects, Alerts, and Human Review.
"""
from typing import Dict, Any, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class IncidentReviewUpdate(BaseModel):
    review_status: str = Field(..., description="Target status: VERIFIED, DISMISSED, or NEEDS_REVIEW")
    reviewer_notes: Optional[str] = Field(None, description="Optional notes from human reviewer")


class AlertResponse(BaseModel):
    id: int
    incident_id: int
    alert_type: str
    severity: str
    message: str
    created_at: datetime
    acknowledged: bool
    source: str
    risk_score: Optional[int] = None
    ai_confidence: Optional[float] = None

    class Config:
        from_attributes = True


class RiskDetailsResponse(BaseModel):
    incident_id: int
    incident_code: str
    risk_score: int
    risk_level: str
    factors: Dict[str, Any]
    factors_used: List[str]
    factors_missing: List[str]
    original_weights: Dict[str, float]
    effective_weights: Dict[str, float]


class ExplanationResponse(BaseModel):
    incident_id: int
    incident_code: str
    summary: str
    risk_score: int
    risk_level: str
    top_factors: List[Dict[str, Any]]
    model_feature_importances: Optional[List[Dict[str, Any]]] = None
    disclaimer: str


class IncidentIntelligenceResponse(BaseModel):
    incident_id: int
    incident_code: str
    location: str
    state: str
    classification: str
    ai_confidence: Optional[float] = None

    anomaly: Dict[str, Any]
    risk: Dict[str, Any]
    risk_factors: Dict[str, Any]
    explanation: Dict[str, Any]
    
    review_status: str
    model_version: str
