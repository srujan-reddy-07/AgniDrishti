from sqlalchemy import Column, Integer, Float, String, DateTime
from geoalchemy2 import Geometry
from app.database import Base, is_sqlite

class WeatherObservation(Base):
    __tablename__ = "weather_observations"

    id = Column(Integer, primary_key=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    observed_at = Column(DateTime, nullable=False)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    wind_speed = Column(Float, nullable=True)
    wind_direction = Column(String(50), nullable=True)
    rainfall = Column(Float, nullable=True)

    if not is_sqlite:
        geometry = Column(Geometry("POINT", srid=4326), nullable=True)
    else:
        geometry = Column(String(100), nullable=True)
