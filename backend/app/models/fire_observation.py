from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from app.database import Base, is_sqlite

class FireObservation(Base):
    __tablename__ = "fire_observations"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    observed_at = Column(DateTime, nullable=False, index=True)
    frp = Column(Float, nullable=False)  # Fire Radiative Power (MW)
    brightness = Column(Float, nullable=True)  # Brightness Temp bright_ti4 / brightness (K)
    bright_ti5 = Column(Float, nullable=True)  # Brightness Temp bright_ti5 (K)
    scan = Column(Float, nullable=True)
    track = Column(Float, nullable=True)
    confidence = Column(Integer, nullable=False)  # 0 - 100
    satellite = Column(String(50), nullable=True)  # e.g. NOAA-20, NOAA-21, Suomi-NPP, Terra
    instrument = Column(String(50), nullable=True)  # e.g. VIIRS, MODIS
    day_night = Column(String(10), nullable=True)   # 'D' or 'N'
    version = Column(String(20), nullable=True)     # e.g. '1.0NRT'
    source = Column(String(50), nullable=False, default="NASA_FIRMS", index=True)  # 'NASA_FIRMS' vs 'DEMO_SATELLITE'

    # Composite Deduplication Hash: SHA-256(source + satellite + instrument + observed_at + lat + lon + frp)
    dedup_hash = Column(String(64), unique=True, index=True, nullable=True)

    if not is_sqlite:
        geometry = Column(Geometry("POINT", srid=4326), nullable=True)
    else:
        geometry = Column(String(100), nullable=True)

    # Relationships
    incident = relationship("Incident", back_populates="observations")
