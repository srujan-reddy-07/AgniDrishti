import logging
import urllib.request
import urllib.error
from typing import Optional, Dict, Any
from app.config import settings

logger = logging.getLogger("agnidrishti.firms.client")

class FIRMSConfigError(ValueError):
    """Raised when NASA_FIRMS_MAP_KEY environment variable is missing."""
    pass

class FIRMSAPIError(RuntimeError):
    """Raised when FIRMS HTTP request fails."""
    pass

class FIRMSClient:
    """
    NASA FIRMS API Client for downloading VIIRS & MODIS satellite thermal observations.
    NASA FIRMS API Documentation: https://firms.modaps.eosdis.nasa.gov/api/data_availability/
    """
    BASE_URL = "https://firms.modaps.eosdis.nasa.gov/api"

    # Supported satellite source products
    SUPPORTED_SOURCES = {
        "VIIRS_NOAA20": "VIIRS_NOAA20_NRT",
        "VIIRS_NOAA21": "VIIRS_NOAA21_NRT",
        "VIIRS_SNPP": "VIIRS_SNPP_NRT",
        "MODIS_NRT": "MODIS_NRT"
    }

    def __init__(self, map_key: Optional[str] = None):
        self.map_key = map_key or settings.NASA_FIRMS_MAP_KEY

    def validate_key(self):
        if not self.map_key or self.map_key.strip() == "":
            raise FIRMSConfigError(
                "\n========================================================================\n"
                "ERROR: NASA_FIRMS_MAP_KEY is missing or empty!\n"
                "Please register for a free NASA FIRMS API key at:\n"
                "  https://firms.modaps.eosdis.nasa.gov/api/map_key/\n"
                "and set NASA_FIRMS_MAP_KEY=<your_key> in your backend/.env file.\n"
                "========================================================================\n"
            )

    def fetch_country_observations(
        self,
        country_code: str = "IND",
        source: str = "VIIRS_NOAA20",
        days: int = 1,
        date_str: Optional[str] = None
    ) -> str:
        """
        Fetch satellite thermal observations for a country (e.g. IND for India).
        Endpoint format: /api/country/csv/{MAP_KEY}/{SOURCE}/{COUNTRY}/{DAYS}[/{DATE}]
        """
        self.validate_key()

        # Map friendly source name if applicable
        source_key = self.SUPPORTED_SOURCES.get(source, source)
        days = max(1, min(days, 10))  # FIRMS limits 1-10 days per query

        url = f"{self.BASE_URL}/country/csv/{self.map_key}/{source_key}/{country_code}/{days}"
        if date_str:
            url += f"/{date_str}"

        logger.info(f"Fetching NASA FIRMS data from URL: {url.replace(self.map_key, '***')}")

        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "AgniDrishti-FireIntelligence/1.0",
                "Accept": "text/csv,text/plain"
            }
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                content = response.read().decode('utf-8')
                logger.info(f"Successfully received NASA FIRMS response ({len(content)} bytes).")
                return content

        except urllib.error.HTTPError as e:
            if e.code == 403:
                raise FIRMSAPIError("NASA FIRMS 403 Forbidden: Invalid or expired NASA_FIRMS_MAP_KEY.")
            elif e.code == 400:
                raise FIRMSAPIError("NASA FIRMS 400 Bad Request: Invalid source, country code, or date parameter.")
            elif e.code == 429:
                raise FIRMSAPIError("NASA FIRMS 429 Rate Limit Exceeded: Please wait before retrying.")
            else:
                raise FIRMSAPIError(f"NASA FIRMS HTTP Error {e.code}: {e.reason}")

        except urllib.error.URLError as e:
            raise FIRMSAPIError(f"NASA FIRMS Connection Error: {e.reason}")
        except Exception as e:
            raise FIRMSAPIError(f"Unexpected error requesting NASA FIRMS data: {e}")
