import csv
import io
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any, Tuple

logger = logging.getLogger("agnidrishti.firms.parser")

class FIRMSParser:
    """
    CSV Parser & Validator for NASA FIRMS satellite thermal observations.
    Normalizes timestamps, coordinates, radiative power, and confidence indicators.
    """

    @staticmethod
    def parse_confidence(val: Any) -> int:
        """Convert VIIRS categorical ('l','n','h') or MODIS numeric (0-100) confidence into integer percentage."""
        if val is None or val == '':
            return 50
        val_str = str(val).strip().lower()
        if val_str == 'l' or val_str == 'low':
            return 30
        elif val_str == 'n' or val_str == 'nominal':
            return 70
        elif val_str == 'h' or val_str == 'high':
            return 90
        try:
            c = int(float(val_str))
            return max(0, min(100, c))
        except ValueError:
            return 50

    @staticmethod
    def parse_datetime(acq_date_str: str, acq_time_str: str) -> datetime:
        """
        Combine acq_date (YYYY-MM-DD) and acq_time (HHMM string e.g. '1422' or '930') into UTC datetime.
        """
        date_str = str(acq_date_str).strip()
        time_str = str(acq_time_str).strip().zfill(4)  # Pad '930' -> '0930'
        dt_str = f"{date_str} {time_str}"

        try:
            dt = datetime.strptime(dt_str, "%Y-%m-%d %H%M")
            return dt.replace(tzinfo=timezone.utc)
        except ValueError:
            # Fallback for date-only parse
            dt = datetime.strptime(date_str, "%Y-%m-%d")
            return dt.replace(tzinfo=timezone.utc)

    def parse_csv_content(self, csv_content: str, default_source: str = "NASA_FIRMS") -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
        """
        Parse raw FIRMS CSV content into a list of validated observation dictionaries.
        Returns: (valid_records, stats)
        """
        stats = {
            "received": 0,
            "valid": 0,
            "rejected": 0
        }
        valid_records = []

        if not csv_content or not csv_content.strip():
            logger.warning("Empty CSV content passed to FIRMSParser.")
            return valid_records, stats

        f = io.StringIO(csv_content.strip())
        reader = csv.DictReader(f)

        for row_idx, row in enumerate(reader):
            stats["received"] += 1
            try:
                # 1. Coordinate Validation
                lat_raw = row.get("latitude") or row.get("lat")
                lon_raw = row.get("longitude") or row.get("lon")
                if lat_raw is None or lon_raw is None:
                    stats["rejected"] += 1
                    continue

                lat = float(lat_raw)
                lon = float(lon_raw)
                if not (-90.0 <= lat <= 90.0) or not (-180.0 <= lon <= 180.0):
                    stats["rejected"] += 1
                    logger.debug(f"Row {row_idx}: Invalid coordinates ({lat}, {lon})")
                    continue

                # 2. Timestamp Validation & Parsing
                acq_date = row.get("acq_date")
                acq_time = row.get("acq_time", "0000")
                if not acq_date:
                    stats["rejected"] += 1
                    continue

                observed_at = self.parse_datetime(acq_date, acq_time)

                # 3. Numeric FRP & Brightness Validation
                frp_raw = row.get("frp", "0.0")
                frp = float(frp_raw) if frp_raw != "" else 0.0
                if frp < 0.0:
                    frp = 0.0

                bright_ti4_raw = row.get("bright_ti4") or row.get("brightness")
                brightness = float(bright_ti4_raw) if bright_ti4_raw and bright_ti4_raw != "" else None

                bright_ti5_raw = row.get("bright_ti5")
                bright_ti5 = float(bright_ti5_raw) if bright_ti5_raw and bright_ti5_raw != "" else None

                scan_raw = row.get("scan")
                scan = float(scan_raw) if scan_raw and scan_raw != "" else None

                track_raw = row.get("track")
                track = float(track_raw) if track_raw and track_raw != "" else None

                # 4. Confidence Normalization
                confidence = self.parse_confidence(row.get("confidence"))

                # 5. Satellite & Instrument Fields
                satellite = row.get("satellite") or row.get("sat", "VIIRS/MODIS")
                instrument = row.get("instrument", "VIIRS")
                day_night = row.get("daynight") or row.get("day_night", "D")
                version = row.get("version", "1.0NRT")

                record = {
                    "latitude": lat,
                    "longitude": lon,
                    "observed_at": observed_at,
                    "frp": frp,
                    "brightness": brightness,
                    "bright_ti5": bright_ti5,
                    "scan": scan,
                    "track": track,
                    "confidence": confidence,
                    "satellite": str(satellite).strip(),
                    "instrument": str(instrument).strip(),
                    "day_night": str(day_night).strip(),
                    "version": str(version).strip(),
                    "source": default_source
                }

                valid_records.append(record)
                stats["valid"] += 1

            except Exception as e:
                stats["rejected"] += 1
                logger.debug(f"Row {row_idx} rejected due to parsing error: {e}")

        return valid_records, stats
