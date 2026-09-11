from sqlalchemy import Column, Integer, Float, String
from geoalchemy2 import Geometry
from app.database import Base, is_sqlite

class PowerPlant(Base):
    __tablename__ = "power_plants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    type = Column(String(100), nullable=False)
    capacity_mw = Column(Float, nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)

    if not is_sqlite:
        geometry = Column(Geometry("POINT", srid=4326), nullable=True)
    else:
        geometry = Column(String(100), nullable=True)
