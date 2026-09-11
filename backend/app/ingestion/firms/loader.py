import hashlib
import logging
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.database import is_sqlite
from app.models.fire_observation import FireObservation

logger = logging.getLogger("agnidrishti.firms.loader")

class FIRMSLoader:
    """
    Database Loader for NASA FIRMS thermal observations.
    Computes spatial PostGIS point geometries and deduplicates incoming records safely.
    """

    @staticmethod
    def generate_dedup_hash(record: Dict[str, Any]) -> str:
        """
        Generate deterministic SHA-256 hash for deduplication.
        Key components: source, satellite, instrument, observed_at, latitude, longitude, frp.
        """
        source = str(record.get("source", "NASA_FIRMS"))
        satellite = str(record.get("satellite", ""))
        instrument = str(record.get("instrument", ""))
        observed_at = record.get("observed_at").isoformat() if hasattr(record.get("observed_at"), "isoformat") else str(record.get("observed_at"))
        lat = f"{float(record.get('latitude', 0.0)):.4f}"
        lon = f"{float(record.get('longitude', 0.0)):.4f}"
        frp = f"{float(record.get('frp', 0.0)):.1f}"

        raw_str = f"{source}|{satellite}|{instrument}|{observed_at}|{lat}|{lon}|{frp}"
        return hashlib.sha256(raw_str.encode('utf-8')).hexdigest()

    def load_records(self, db: Session, records: List[Dict[str, Any]]) -> Dict[str, int]:
        """
        Load parsed records into PostgreSQL/PostGIS (or SQLite dev database).
        Returns loading stats: {"inserted": count, "duplicates_skipped": count}.
        """
        stats = {
            "inserted": 0,
            "duplicates_skipped": 0
        }

        if not records:
            return stats

        # Fetch existing dedup_hashes for fast batch lookup
        existing_hashes = set(
            row[0] for row in db.query(FireObservation.dedup_hash).filter(FireObservation.dedup_hash.isnot(None)).all()
        )

        new_observations = []
        for rec in records:
            dedup_hash = self.generate_dedup_hash(rec)

            if dedup_hash in existing_hashes:
                stats["duplicates_skipped"] += 1
                continue

            existing_hashes.add(dedup_hash)

            obs = FireObservation(
                latitude=rec["latitude"],
                longitude=rec["longitude"],
                observed_at=rec["observed_at"],
                frp=rec["frp"],
                brightness=rec.get("brightness"),
                bright_ti5=rec.get("bright_ti5"),
                scan=rec.get("scan"),
                track=rec.get("track"),
                confidence=rec["confidence"],
                satellite=rec.get("satellite"),
                instrument=rec.get("instrument"),
                day_night=rec.get("day_night"),
                version=rec.get("version"),
                source=rec.get("source", "NASA_FIRMS"),
                dedup_hash=dedup_hash
            )

            # If PostgreSQL PostGIS environment is active, compute ST_SetSRID geometry
            if not is_sqlite:
                obs.geometry = f"SRID=4326;POINT({rec['longitude']} {rec['latitude']})"

            new_observations.append(obs)
            stats["inserted"] += 1

        if new_observations:
            db.add_all(new_observations)
            db.commit()

            # Update geometry column for PostgreSQL if ST_GeomFromText is needed
            if not is_sqlite:
                try:
                    db.execute(text("""
                        UPDATE fire_observations
                        SET geometry = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
                        WHERE geometry IS NULL;
                    """))
                    db.commit()
                except Exception as e:
                    logger.debug(f"PostGIS geometry batch update note: {e}")

        return stats
