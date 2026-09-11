from sqlalchemy import Column, Integer, Float, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class RiskFactor(Base):
    __tablename__ = "risk_factors"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    industrial_proximity = Column(Float, nullable=True)  # km
    persistence = Column(Float, nullable=True)           # hours / passes
    weather_factor = Column(Float, nullable=True)
    population_exposure = Column(String(100), nullable=True)
    anomaly_score = Column(Float, nullable=True)

    incident = relationship("Incident", back_populates="risk_factors")
