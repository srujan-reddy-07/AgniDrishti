from app.routes.health import router as health_router
from app.routes.incidents import router as incidents_router
from app.routes.fire_observations import router as fire_obs_router
from app.routes.geospatial import router as geospatial_router

__all__ = [
    "health_router",
    "incidents_router",
    "fire_obs_router",
    "geospatial_router",
]
