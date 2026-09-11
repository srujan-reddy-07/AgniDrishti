from sqlalchemy import Column, Integer, Float, String, DateTime, Text
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from app.database import Base, is_sqlite

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_code = Column(String(50), unique=True, index=True, nullable=False)  # e.g. AG-1042
    location = Column(String(200), nullable=False)
    state = Column(String(100), nullable=False)
    district = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)

    first_seen = Column(DateTime, nullable=False)
    last_seen = Column(DateTime, nullable=False)
    peak_frp = Column(Float, nullable=False)         # Peak FRP MW
    average_frp = Column(Float, nullable=True)        # Mean FRP MW
    maximum_brightness = Column(Float, nullable=True) # Max Brightness Temp K
    average_confidence = Column(Float, nullable=True) # Mean AI Confidence %
    observation_count = Column(Integer, default=1)   # Count of grouped satellite passes

    classification = Column(String(100), nullable=False)
    confidence = Column(Integer, nullable=False)
    risk_score = Column(Integer, nullable=False)
    risk_level = Column(String(50), nullable=False)  # CRITICAL, HIGH, MEDIUM, LOW
    status = Column(String(50), nullable=False)      # HIGH RISK, MEDIUM RISK, NEEDS REVIEW, MONITORING, RESOLVED
    duration = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)

    # ML Inference & Anomaly Detection Telemetry
    ai_confidence = Column(Float, nullable=True)    # RF model class probability (0.0 to 1.0)
    anomaly_score = Column(Float, nullable=True)    # Isolation forest anomaly score (0.0 to 1.0)
    anomaly_status = Column(String(50), nullable=True) # NORMAL, UNUSUAL, HIGHLY_UNUSUAL
    model_version = Column(String(50), nullable=True)  # Version string e.g. rf-v1.0.0

    # Risk Engine & Human Review Telemetry
    explanation = Column(Text, nullable=True)         # JSON text explanation summary and top factors
    review_status = Column(String(50), default="NEEDS_REVIEW", nullable=True) # AUTO_FLAGGED, NEEDS_REVIEW, VERIFIED, DISMISSED



    # Spatial Proximity Features
    nearest_industrial_distance = Column(Float, nullable=True) # km
    nearest_power_plant_distance = Column(Float, nullable=True) # km

    if not is_sqlite:
        geometry = Column(Geometry("POINT", srid=4326), nullable=True)
    else:
        geometry = Column(String(100), nullable=True)

    # Relationships
    observations = relationship("FireObservation", back_populates="incident")
    risk_factors = relationship("RiskFactor", back_populates="incident", cascade="all, delete-orphan")
