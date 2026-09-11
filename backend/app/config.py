import os
from typing import List

class Settings:
    PROJECT_NAME: str = "AgniDrishti Backend API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Database Settings
    POSTGRES_SERVER: str = os.getenv("POSTGRES_SERVER", "localhost")
    POSTGRES_PORT: str = os.getenv("POSTGRES_PORT", "5432")
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "agnidrishti")
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "agnidrishti_user")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "agnidrishti_pass_dev")

    # SQLite fallback for local development testing without docker daemon
    DEFAULT_SQLITE_URL: str = "sqlite:///./agnidrishti_dev.db"

    @property
    def DATABASE_URL(self) -> str:
        env_url = os.getenv("DATABASE_URL")
        if env_url:
            return env_url
        env_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
        if os.path.exists(env_file):
            with open(env_file, "r") as f:
                for line in f:
                    if line.startswith("DATABASE_URL="):
                        return line.split("=", 1)[1].strip()
        return self.DEFAULT_SQLITE_URL

    # NASA FIRMS API Settings
    NASA_FIRMS_MAP_KEY: str = os.getenv("NASA_FIRMS_MAP_KEY", "")
    FIRMS_SOURCE: str = os.getenv("FIRMS_SOURCE", "VIIRS_NOAA20")  # VIIRS_NOAA20, VIIRS_NOAA21, VIIRS_SNPP, MODIS_NRT
    FIRMS_COUNTRY: str = os.getenv("FIRMS_COUNTRY", "IND")         # India Country Code
    FIRMS_BBOX: str = os.getenv("FIRMS_BBOX", "68.7,8.0,97.2,37.1")  # India Bounding Box (west,south,east,north)
    FIRMS_DAYS: int = int(os.getenv("FIRMS_DAYS", "1"))           # Days range (1-10)

    # Feature Engineering & Spatial Grouping Configuration
    INCIDENT_RADIUS_KM: float = float(os.getenv("INCIDENT_RADIUS_KM", "5.0"))            # Spatial clustering radius (km)
    INCIDENT_TIME_WINDOW_HOURS: float = float(os.getenv("INCIDENT_TIME_WINDOW_HOURS", "12.0")) # Temporal clustering window (hrs)
    INDUSTRIAL_NEARBY_RADIUS_KM: float = float(os.getenv("INDUSTRIAL_NEARBY_RADIUS_KM", "5.0")) # Industrial proximity radius (km)

    # ML & Anomaly Detection Configuration
    ML_MODEL_VERSION: str = os.getenv("ML_MODEL_VERSION", "rf-v1.0.0")
    ANOMALY_THRESHOLD_LOW: float = float(os.getenv("ANOMALY_THRESHOLD_LOW", "0.45"))
    ANOMALY_THRESHOLD_HIGH: float = float(os.getenv("ANOMALY_THRESHOLD_HIGH", "0.70"))
    MIN_TRAINING_SAMPLES_PER_CLASS: int = int(os.getenv("MIN_TRAINING_SAMPLES_PER_CLASS", "5"))
    MIN_TOTAL_TRAINING_SAMPLES: int = int(os.getenv("MIN_TOTAL_TRAINING_SAMPLES", "15"))
    ML_ARTIFACTS_DIR: str = os.getenv("ML_ARTIFACTS_DIR", "ml/artifacts")

    # Risk Engine Configuration & Weights
    RISK_WEIGHT_INTENSITY: float = float(os.getenv("RISK_WEIGHT_INTENSITY", "0.30"))
    RISK_WEIGHT_PERSISTENCE: float = float(os.getenv("RISK_WEIGHT_PERSISTENCE", "0.20"))
    RISK_WEIGHT_INDUSTRIAL: float = float(os.getenv("RISK_WEIGHT_INDUSTRIAL", "0.20"))
    RISK_WEIGHT_WEATHER: float = float(os.getenv("RISK_WEIGHT_WEATHER", "0.15"))
    RISK_WEIGHT_POPULATION: float = float(os.getenv("RISK_WEIGHT_POPULATION", "0.15"))

    RISK_LOW_THRESHOLD: float = float(os.getenv("RISK_LOW_THRESHOLD", "30.0"))
    RISK_MEDIUM_THRESHOLD: float = float(os.getenv("RISK_MEDIUM_THRESHOLD", "60.0"))
    RISK_HIGH_THRESHOLD: float = float(os.getenv("RISK_HIGH_THRESHOLD", "80.0"))
    ALERT_CONFIDENCE_THRESHOLD: float = float(os.getenv("ALERT_CONFIDENCE_THRESHOLD", "0.70"))

    # CORS Origins
    CORS_ORIGINS: List[str] = [


        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000"
    ]

settings = Settings()
