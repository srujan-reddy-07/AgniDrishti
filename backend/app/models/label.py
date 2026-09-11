from sqlalchemy import Column, Integer, Float, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class Label(Base):
    __tablename__ = "labels"

    id = Column(Integer, primary_key=True, index=True)
    observation_id = Column(Integer, ForeignKey("fire_observations.id"), nullable=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=True)
    label = Column(String(100), nullable=False)  # "Industrial Fire", "Gas Flare", "Other Thermal Anomaly"
    label_source = Column(String(100), nullable=False, default="UNVERIFIED")  # "VERIFIED", "WEAK", "UNVERIFIED", "DEMO_LABEL"
    label_confidence = Column(Float, nullable=True)     # 0.0 to 1.0
    verification_method = Column(String(150), nullable=True) # e.g. "Infrared Ground Inspection", "NDMA Audit", "Baseline Heuristic"

    observation = relationship("FireObservation")
    incident = relationship("Incident")
