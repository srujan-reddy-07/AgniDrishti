from pydantic import BaseModel, Field
from typing import Optional

class SpatialLocation(BaseModel):
    latitude: float
    longitude: float

class IndustrialSiteSimple(BaseModel):
    id: int
    name: str
    type: str
    state: Optional[str] = None
    latitude: float
    longitude: float

    class Config:
        from_attributes = True

class NearestIndustrialSiteResponse(BaseModel):
    fire_observation_id: int
    fire_latitude: float
    fire_longitude: float
    nearest_industrial_site: IndustrialSiteSimple
    distance_km: float
    distance_meters: float
