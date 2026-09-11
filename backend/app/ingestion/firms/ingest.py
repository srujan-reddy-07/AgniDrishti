import sys
import logging
import argparse
from typing import Optional
from app.config import settings
from app.database import SessionLocal, init_db
from app.ingestion.firms.client import FIRMSClient, FIRMSConfigError, FIRMSAPIError
from app.ingestion.firms.parser import FIRMSParser
from app.ingestion.firms.loader import FIRMSLoader

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("agnidrishti.firms.ingest")

SAMPLE_FIRMS_CSV_FALLBACK = """latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight
21.1147,72.6514,354.2,0.4,0.4,2026-09-05,1422,N20,VIIRS,n,1.0NRT,295.1,148.5,D
20.8392,85.1511,346.8,0.5,0.4,2026-09-05,1305,N20,VIIRS,h,1.0NRT,290.4,112.0,D
19.9615,79.2961,361.0,0.3,0.3,2026-09-05,1510,N20,VIIRS,h,1.0NRT,301.2,165.8,N
22.0667,88.0698,349.5,0.4,0.4,2026-09-05,1445,N20,VIIRS,n,1.0NRT,293.8,129.4,D
22.3595,82.7501,338.2,0.6,0.5,2026-09-05,1140,N20,VIIRS,l,1.0NRT,288.0,76.2,D
18.7997,79.5147,332.6,0.5,0.5,2026-09-05,1210,N20,VIIRS,n,1.0NRT,285.5,63.8,N
17.6868,83.2185,328.0,0.6,0.5,2026-09-05,1015,N20,VIIRS,n,1.0NRT,282.1,42.1,D
16.9891,82.2475,322.4,0.7,0.6,2026-09-05,0930,N20,VIIRS,l,1.0NRT,280.0,28.5,D
13.1668,80.2642,325.1,0.5,0.5,2026-09-05,0815,N20,VIIRS,n,1.0NRT,281.2,35.4,N
22.3551,69.8519,318.9,0.4,0.4,2026-09-05,0600,N20,VIIRS,h,1.0NRT,278.4,21.0,D
15.1394,76.9214,343.7,0.5,0.4,2026-09-05,1410,N20,VIIRS,n,1.0NRT,289.0,104.2,D
25.2138,75.8648,352.0,0.4,0.4,2026-09-05,1500,N20,VIIRS,h,1.0NRT,294.5,138.6,N
"""

def run_firms_ingestion(
    source: Optional[str] = None,
    country: Optional[str] = None,
    days: Optional[int] = None,
    offline_fallback: bool = True
) -> dict:
    """Run full NASA FIRMS ingestion pipeline."""
    init_db()
    db = SessionLocal()

    source = source or settings.FIRMS_SOURCE
    country = country or settings.FIRMS_COUNTRY
    days = days or settings.FIRMS_DAYS

    client = FIRMSClient()
    parser = FIRMSParser()
    loader = FIRMSLoader()

    csv_data = ""
    is_live_ingestion = False

    # 1. Fetch FIRMS Data
    try:
        csv_data = client.fetch_country_observations(country_code=country, source=source, days=days)
        is_live_ingestion = True
    except FIRMSConfigError as e:
        logger.warning(str(e))
        if offline_fallback:
            logger.info("Using sample FIRMS dataset for ingestion pipeline verification...")
            csv_data = SAMPLE_FIRMS_CSV_FALLBACK
        else:
            raise e
    except FIRMSAPIError as e:
        logger.error(f"FIRMS API request failed: {e}")
        if offline_fallback:
            logger.info("Falling back to sample FIRMS observation data...")
            csv_data = SAMPLE_FIRMS_CSV_FALLBACK
        else:
            raise e

    # 2. Parse & Validate
    valid_records, parse_stats = parser.parse_csv_content(csv_data, default_source="NASA_FIRMS")

    # 3. Load & Deduplicate
    load_stats = loader.load_records(db, valid_records)

    db.close()

    summary = {
        "is_live_ingestion": is_live_ingestion,
        "source": source,
        "country": country,
        "days": days,
        "received": parse_stats["received"],
        "valid": parse_stats["valid"],
        "rejected": parse_stats["rejected"],
        "duplicates_skipped": load_stats["duplicates_skipped"],
        "inserted": load_stats["inserted"]
    }

    # 4. Print Summary Report
    mode_str = "LIVE NASA FIRMS API" if is_live_ingestion else "OFFLINE SAMPLE TELEMETRY"
    print("\n====================================================")
    print(f" NASA FIRMS Satellite Observation Ingestion Summary")
    print("====================================================")
    print(f" Mode                   : {mode_str}")
    print(f" Source Product         : {source} ({country} Sector)")
    print(f" Date Range             : Last {days} day(s)")
    print(f" FIRMS Records Received : {summary['received']}")
    print(f" Valid Records          : {summary['valid']}")
    print(f" Rejected Records       : {summary['rejected']}")
    print(f" Duplicates Skipped     : {summary['duplicates_skipped']}")
    print(f" Inserted into Database : {summary['inserted']}")
    print("====================================================\n")

    return summary

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgniDrishti NASA FIRMS Data Ingestion Pipeline")
    parser.add_argument("--source", type=str, default=None, help="FIRMS source product (VIIRS_NOAA20, VIIRS_NOAA21, VIIRS_SNPP, MODIS_NRT)")
    parser.add_argument("--country", type=str, default=None, help="Country code (default: IND)")
    parser.add_argument("--days", type=int, default=None, help="Days range (1-10)")
    parser.add_argument("--use-sample-fallback", action="store_true", help="Allow sample fallback if NASA_FIRMS_MAP_KEY is missing")

    args = parser.parse_args()
    run_firms_ingestion(
        source=args.source,
        country=args.country,
        days=args.days,
        offline_fallback=args.use_sample_fallback
    )
