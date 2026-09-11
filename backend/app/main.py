import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.seed import seed_demo_data
from app.routes.health import router as health_router
from app.routes.incidents import router as incidents_router
from app.routes.fire_observations import router as fire_obs_router
from app.routes.geospatial import router as geospatial_router
from app.routes.ml import router as ml_router
from app.routes.risk import router as risk_router
from app.routes.alerts import router as alerts_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.main")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AgniDrishti AI-Powered Industrial Fire Intelligence API Backend",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs"
)

# CORS Configuration for local React frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(health_router, prefix=settings.API_V1_STR)
app.include_router(incidents_router, prefix=settings.API_V1_STR)
app.include_router(fire_obs_router, prefix=settings.API_V1_STR)
app.include_router(geospatial_router, prefix=settings.API_V1_STR)
app.include_router(ml_router, prefix=settings.API_V1_STR)
app.include_router(risk_router, prefix=settings.API_V1_STR)
app.include_router(alerts_router, prefix=settings.API_V1_STR)



@app.on_event("startup")
def startup_event():
    """Initialize database schemas and seed demo records on server launch."""
    logger.info("Initializing AgniDrishti Backend Application...")
    try:
        init_db()
        seed_demo_data()
        logger.info("AgniDrishti Backend startup sequence completed successfully.")
    except Exception as e:
        logger.error(f"Startup initialization encountered warning: {e}")

from fastapi.responses import RedirectResponse

@app.get("/docs", include_in_schema=False)
def redirect_docs():
    return RedirectResponse(url=f"{settings.API_V1_STR}/docs")

@app.get("/openapi.json", include_in_schema=False)
def redirect_openapi():
    return RedirectResponse(url=f"{settings.API_V1_STR}/openapi.json")

@app.get("/")
def root():
    return {
        "name": settings.PROJECT_NAME,
        "status": "online",
        "docs": f"{settings.API_V1_STR}/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
