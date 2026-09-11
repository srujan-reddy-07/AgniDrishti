from datetime import datetime, timedelta
import logging
from app.database import SessionLocal, init_db
from app.models.fire_observation import FireObservation
from app.models.industrial_site import IndustrialSite
from app.models.power_plant import PowerPlant
from app.models.incident import Incident
from app.models.weather_observation import WeatherObservation
from app.models.risk_factor import RiskFactor
from app.models.label import Label

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agnidrishti.seed")

def seed_demo_data():
    """Populate backend database with sample Indian industrial corridor records."""
    init_db()
    db = SessionLocal()

    try:
        # Check if data already exists
        if db.query(Incident).first():
            logger.info("Demo data already seeded. Skipping initialization.")
            return

        logger.info("Seeding AgniDrishti backend demo dataset...")
        now = datetime.now()

        # 1. Industrial Sites
        industrial_sites = [
            IndustrialSite(site_code="FAC-01", name="Hazira Petrochemical Complex", type="Petrochemical & Refining", state="Gujarat", latitude=21.1147, longitude=72.6514),
            IndustrialSite(site_code="FAC-02", name="Angul Heavy Metallurgy Hub", type="Steel & Metallurgy", state="Odisha", latitude=20.8392, longitude=85.1511),
            IndustrialSite(site_code="FAC-03", name="Chandrapur MIDC Industrial Zone", type="Chemical & Smelting", state="Maharashtra", latitude=19.9615, longitude=79.2961),
            IndustrialSite(site_code="FAC-04", name="Haldia Bulk Chemical Dock", type="Port & Petrochemicals", state="West Bengal", latitude=22.0667, longitude=88.0698),
            IndustrialSite(site_code="FAC-05", name="Korba Alumina & Power Complex", type="Thermal Energy & Smelting", state="Chhattisgarh", latitude=22.3595, longitude=82.7501),
            IndustrialSite(site_code="FAC-06", name="Ramagundam Fertilizer Complex", type="Chemical & Fertilizers", state="Telangana", latitude=18.7997, longitude=79.5147),
            IndustrialSite(site_code="FAC-07", name="Vizag Petroleum Terminal", type="Petroleum Refining", state="Andhra Pradesh", latitude=17.6868, longitude=83.2185),
            IndustrialSite(site_code="FAC-08", name="Kota Synthetic Fiber Zone", type="Synthetic Chemicals", state="Rajasthan", latitude=25.2138, longitude=75.8648),
        ]
        db.add_all(industrial_sites)

        # 2. Power Plants
        power_plants = [
            PowerPlant(name="Korba Super Thermal Power Station", type="Thermal Power", capacity_mw=2600.0, latitude=22.3610, longitude=82.7480),
            PowerPlant(name="Ramagundam STPS", type="Thermal Power", capacity_mw=2600.0, latitude=18.8010, longitude=79.5120),
            PowerPlant(name="Hazira Captive Energy Station", type="Gas Turbine", capacity_mw=515.0, latitude=21.1160, longitude=72.6480),
        ]
        db.add_all(power_plants)

        # 3. Fire Observations (12 Thermal Detections)
        fire_obs = [
            FireObservation(latitude=21.1147, longitude=72.6514, observed_at=now - timedelta(hours=2), frp=148.5, brightness=354.2, confidence=91, satellite="MODIS Terra", instrument="MODIS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=20.8392, longitude=85.1511, observed_at=now - timedelta(hours=3), frp=112.0, brightness=346.8, confidence=88, satellite="VIIRS NOAA-20", instrument="VIIRS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=19.9615, longitude=79.2961, observed_at=now - timedelta(hours=1), frp=165.8, brightness=361.0, confidence=94, satellite="VIIRS SNPP", instrument="VIIRS", day_night="N", source="DEMO_SATELLITE"),
            FireObservation(latitude=22.0667, longitude=88.0698, observed_at=now - timedelta(hours=2), frp=129.4, brightness=349.5, confidence=89, satellite="VIIRS SNPP", instrument="VIIRS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=22.3595, longitude=82.7501, observed_at=now - timedelta(hours=5), frp=76.2, brightness=338.2, confidence=84, satellite="MODIS Aqua", instrument="MODIS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=18.7997, longitude=79.5147, observed_at=now - timedelta(hours=4), frp=63.8, brightness=332.6, confidence=81, satellite="MODIS Terra", instrument="MODIS", day_night="N", source="DEMO_SATELLITE"),
            FireObservation(latitude=17.6868, longitude=83.2185, observed_at=now - timedelta(hours=6), frp=42.1, brightness=328.0, confidence=79, satellite="MODIS Terra", instrument="MODIS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=16.9891, longitude=82.2475, observed_at=now - timedelta(hours=7), frp=28.5, brightness=322.4, confidence=72, satellite="VIIRS NOAA-20", instrument="VIIRS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=13.1668, longitude=80.2642, observed_at=now - timedelta(hours=8), frp=35.4, brightness=325.1, confidence=86, satellite="MODIS Aqua", instrument="MODIS", day_night="N", source="DEMO_SATELLITE"),
            FireObservation(latitude=22.3551, longitude=69.8519, observed_at=now - timedelta(hours=10), frp=21.0, brightness=318.9, confidence=98, satellite="VIIRS SNPP", instrument="VIIRS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=15.1394, longitude=76.9214, observed_at=now - timedelta(hours=2), frp=104.2, brightness=343.7, confidence=85, satellite="VIIRS SNPP", instrument="VIIRS", day_night="D", source="DEMO_SATELLITE"),
            FireObservation(latitude=25.2138, longitude=75.8648, observed_at=now - timedelta(hours=1), frp=138.6, brightness=352.0, confidence=92, satellite="MODIS Terra", instrument="MODIS", day_night="N", source="DEMO_SATELLITE"),
        ]
        db.add_all(fire_obs)

        # 4. Weather Observations
        weather_obs = [
            WeatherObservation(latitude=21.1147, longitude=72.6514, observed_at=now, temperature=34.0, humidity=42.0, wind_speed=18.0, wind_direction="NE", rainfall=0.0),
            WeatherObservation(latitude=20.8392, longitude=85.1511, observed_at=now, temperature=32.0, humidity=55.0, wind_speed=14.0, wind_direction="E", rainfall=0.0),
            WeatherObservation(latitude=19.9615, longitude=79.2961, observed_at=now, temperature=37.0, humidity=38.0, wind_speed=22.0, wind_direction="NW", rainfall=0.0),
        ]
        db.add_all(weather_obs)

        db.flush()

        # 5. Incidents
        inc1 = Incident(
            incident_code="AG-1042",
            location="Hazira Petrochemical Complex, Surat",
            state="Gujarat",
            district="Surat",
            latitude=21.1147,
            longitude=72.6514,
            first_seen=now - timedelta(hours=2, minutes=15),
            last_seen=now - timedelta(minutes=3),
            peak_frp=148.5,
            classification="Unplanned Industrial Fire",
            confidence=91,
            risk_score=87,
            risk_level="CRITICAL",
            status="HIGH RISK",
            duration="2h 15m (Persistent)",
            description="Unusually high radiative thermal output detected adjacent to pressurized hydrocarbon storage vessels."
        )

        inc2 = Incident(
            incident_code="AG-1045",
            location="Angul Heavy Metallurgy Hub",
            state="Odisha",
            district="Angul",
            latitude=20.8392,
            longitude=85.1511,
            first_seen=now - timedelta(hours=3, minutes=32),
            last_seen=now - timedelta(minutes=7),
            peak_frp=112.0,
            classification="Industrial Flare Anomaly",
            confidence=88,
            risk_score=79,
            risk_level="HIGH",
            status="HIGH RISK",
            duration="3h 32m (Intermittent)",
            description="Elevated thermal flare signature beyond standard operating envelope recorded at blast furnace stack."
        )

        inc3 = Incident(
            incident_code="AG-1048",
            location="Chandrapur MIDC Industrial Zone",
            state="Maharashtra",
            district="Chandrapur",
            latitude=19.9615,
            longitude=79.2961,
            first_seen=now - timedelta(hours=1, minutes=27),
            last_seen=now - timedelta(minutes=4),
            peak_frp=165.8,
            classification="Unplanned Industrial Fire",
            confidence=94,
            risk_score=89,
            risk_level="CRITICAL",
            status="HIGH RISK",
            duration="1h 27m (Rapid Expansion)",
            description="Active industrial structure fire reported with rapid thermal radiation surge."
        )

        inc4 = Incident(
            incident_code="AG-1052",
            location="Haldia Industrial Port Terminal",
            state="West Bengal",
            district="Purba Medinipur",
            latitude=22.0667,
            longitude=88.0698,
            first_seen=now - timedelta(hours=1, minutes=52),
            last_seen=now - timedelta(minutes=6),
            peak_frp=129.4,
            classification="Unplanned Industrial Fire",
            confidence=89,
            risk_score=82,
            risk_level="HIGH",
            status="HIGH RISK",
            duration="1h 52m (Active Fire)",
            description="Localized intense thermal anomaly detected near coastal naphtha pipeline terminal."
        )

        inc5 = Incident(
            incident_code="AG-1039",
            location="Korba Super Thermal Station",
            state="Chhattisgarh",
            district="Korba",
            latitude=22.3595,
            longitude=82.7501,
            first_seen=now - timedelta(hours=4, minutes=57),
            last_seen=now - timedelta(minutes=18),
            peak_frp=76.2,
            classification="Other Thermal Anomaly",
            confidence=84,
            risk_score=68,
            risk_level="MEDIUM",
            status="MEDIUM RISK",
            duration="4h 57m (Smoldering)",
            description="Smoldering thermal hotspot detected in raw coal yard feeder area."
        )

        db.add_all([inc1, inc2, inc3, inc4, inc5])
        db.flush()

        # 6. Risk Factors
        rf1 = RiskFactor(incident_id=inc1.id, industrial_proximity=0.4, persistence=4.0, weather_factor=78.0, population_exposure="14,500 people (within 3km)", anomaly_score=87.5)
        rf2 = RiskFactor(incident_id=inc2.id, industrial_proximity=0.8, persistence=3.0, weather_factor=65.0, population_exposure="8,200 people (within 3km)", anomaly_score=79.0)
        rf3 = RiskFactor(incident_id=inc3.id, industrial_proximity=0.3, persistence=2.0, weather_factor=82.0, population_exposure="19,200 people (within 3km)", anomaly_score=89.0)
        db.add_all([rf1, rf2, rf3])

        # 7. Labels
        lbl1 = Label(observation_id=fire_obs[0].id, label="Hydrocarbon Storage Fire", label_source="NDMA Operations Audit", label_confidence=0.95, verification_method="Ground Infrared Drone")
        lbl2 = Label(observation_id=fire_obs[1].id, label="Blast Furnace Stack Flare", label_source="Plant Operations Log", label_confidence=0.90, verification_method="Telemetry Log")
        db.add_all([lbl1, lbl2])

        db.commit()
        logger.info("AgniDrishti demo database successfully populated!")

    except Exception as e:
        db.rollback()
        logger.error(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_demo_data()
