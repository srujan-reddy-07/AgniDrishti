from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class FireObservationResponse(BaseModel):
    id: int
    latitude: float
    longitude: float
    observed_at: datetime
    frp: float
    brightness: Optional[float] = None
    confidence: int
    satellite: Optional[str] = None
    instrument: Optional[str] = None
    day_night: Optional[str] = None
    source: Optional[str] = None

    class Config:
        from_attributes = True
