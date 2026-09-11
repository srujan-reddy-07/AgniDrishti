import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings

logger = logging.getLogger("agnidrishti.database")

def get_engine():
    """Create SQLAlchemy engine with automatic PostgreSQL / SQLite fallback."""
    db_url = settings.DATABASE_URL
    is_sqlite = False

    try:
        if db_url.startswith("postgresql"):
            import psycopg2
            engine = create_engine(db_url, pool_pre_ping=True)
            # Test connection
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to PostgreSQL database.")
            return engine, False
    except Exception as e:
        logger.warning(f"PostgreSQL connection unavailable ({e}). Falling back to SQLite dev database.")

    # SQLite Fallback for local development/testing without live PostgreSQL instance
    sqlite_url = settings.DEFAULT_SQLITE_URL
    engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    logger.info(f"Using SQLite database: {sqlite_url}")
    return engine, True

engine, is_sqlite = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def init_db():
    """Ensure PostGIS extension (for Postgres) and create all metadata tables."""
    if not is_sqlite:
        try:
            with engine.connect() as connection:
                connection.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
                connection.commit()
                logger.info("PostGIS extension initialized successfully.")
        except Exception as e:
            logger.warning(f"Could not initialize PostGIS extension: {e}")

    # Import all models to register on Base metadata
    from app.models import (
        fire_observation,
        industrial_site,
        power_plant,
        incident,
        weather_observation,
        risk_factor,
        label
    )

    Base.metadata.create_all(bind=engine)
    logger.info("Database schema tables created.")

def get_db():
    """Dependency to acquire database session per API request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
