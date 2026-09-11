from sqlalchemy import Column, Integer, Float, String
from geoalchemy2 import Geometry
from app.database import Base, is_sqlite

class IndustrialSite(Base):
    __tablename__ = "industrial_sites"

    id = Column(Integer, primary_key=True, index=True)
    site_code = Column(String(50), unique=True, index=True, nullable=True)
    name = Column(String(150), nullable=False)
    type = Column(String(100), nullable=False)
    state = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)

    if not is_sqlite:
        geometry = Column(Geometry("POINT", srid=4326), nullable=True)
    else:
        geometry = Column(String(100), nullable=True)
