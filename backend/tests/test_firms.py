import unittest
from datetime import datetime, timezone
from app.database import SessionLocal, init_db
from app.ingestion.firms.parser import FIRMSParser
from app.ingestion.firms.loader import FIRMSLoader
from app.models.fire_observation import FireObservation

class TestFIRMSIngestionPipeline(unittest.TestCase):

    def setUp(self):
        init_db()
        self.db = SessionLocal()
        self.db.query(FireObservation).filter(FireObservation.source == "TEST_SUITE").delete()
        self.db.commit()
        self.parser = FIRMSParser()
        self.loader = FIRMSLoader()

    def tearDown(self):
        self.db.query(FireObservation).filter(FireObservation.source == "TEST_SUITE").delete()
        self.db.commit()
        self.db.close()

    def test_confidence_parsing(self):
        self.assertEqual(self.parser.parse_confidence('l'), 30)
        self.assertEqual(self.parser.parse_confidence('nominal'), 70)
        self.assertEqual(self.parser.parse_confidence('h'), 90)
        self.assertEqual(self.parser.parse_confidence('85'), 85)

    def test_datetime_parsing(self):
        dt = self.parser.parse_datetime('2026-09-05', '1422')
        self.assertEqual(dt.year, 2026)
        self.assertEqual(dt.month, 9)
        self.assertEqual(dt.day, 5)
        self.assertEqual(dt.hour, 14)
        self.assertEqual(dt.minute, 22)
        self.assertEqual(dt.tzinfo, timezone.utc)

    def test_firms_csv_parsing(self):
        sample_csv = """latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight
28.6139,77.2090,354.2,0.4,0.4,2026-09-05,1422,N20,VIIRS,n,1.0NRT,295.1,148.5,D
999.0,72.6514,354.2,0.4,0.4,2026-09-05,1422,N20,VIIRS,n,1.0NRT,295.1,148.5,D
"""
        records, stats = self.parser.parse_csv_content(sample_csv)
        self.assertEqual(stats["received"], 2)
        self.assertEqual(stats["valid"], 1)
        self.assertEqual(stats["rejected"], 1)

        rec = records[0]
        self.assertAlmostEqual(rec["latitude"], 28.6139)
        self.assertAlmostEqual(rec["longitude"], 77.2090)
        self.assertEqual(rec["frp"], 148.5)
        self.assertEqual(rec["confidence"], 70)

    def test_deduplication_loader(self):
        # Unique test coordinate to avoid collision with seeded demo data
        sample_csv = """latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight
26.9124,75.7873,346.8,0.5,0.4,2026-09-05,2359,N20,VIIRS,h,1.0NRT,290.4,199.9,D
"""
        records, _ = self.parser.parse_csv_content(sample_csv, default_source="TEST_SUITE")

        # Load first time -> Should insert 1
        load_stats_1 = self.loader.load_records(self.db, records)
        self.assertEqual(load_stats_1["inserted"], 1)
        self.assertEqual(load_stats_1["duplicates_skipped"], 0)

        # Load second time (same records) -> Should skip duplicate
        load_stats_2 = self.loader.load_records(self.db, records)
        self.assertEqual(load_stats_2["inserted"], 0)
        self.assertEqual(load_stats_2["duplicates_skipped"], 1)

if __name__ == "__main__":
    unittest.main()
