"""
SQLAlchemy Alert Model for AgniDrishti.
Stores system-generated alerts with severity levels, acknowledgement status, and telemetry.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, String, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False, index=True)
    
    alert_type = Column(String(100), nullable=False) # CRITICAL_RISK, HIGH_RISK, LOW_CONFIDENCE_REVIEW, UNUSUAL_THERMAL_ACTIVITY
    severity = Column(String(50), nullable=False)    # CRITICAL, HIGH, MEDIUM, LOW
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    acknowledged = Column(Boolean, default=False, nullable=False)
    source = Column(String(100), default="RISK_ENGINE", nullable=False)

    risk_score = Column(Integer, nullable=True)
    ai_confidence = Column(Float, nullable=True)

    # Relationship back to Incident
    incident = relationship("Incident")
