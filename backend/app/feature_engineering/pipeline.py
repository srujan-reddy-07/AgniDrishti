import logging
from app.database import SessionLocal, init_db
from app.seed import seed_demo_data
from app.feature_engineering.grouper import IncidentGroupingEngine
from app.feature_engineering.labeling import LabelManager
from app.feature_engineering.exporter import MLFeatureExporter
from app.feature_engineering.quality_report import DataQualityReporter

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("agnidrishti.feature_engineering.pipeline")

def run_feature_engineering_pipeline():
    """Run full feature engineering, incident grouping, label seeding, dataset export, and reporting."""
    init_db()
    seed_demo_data()

    db = SessionLocal()
    try:
        logger.info("Step 1: Running Incident Spatial & Temporal Grouping...")
        grouper = IncidentGroupingEngine()
        group_stats = grouper.run_grouping(db)

        logger.info("Step 2: Initializing Supervised Label Manager...")
        label_mgr = LabelManager()
        label_count = label_mgr.seed_initial_demo_labels(db)

        logger.info("Step 3: Exporting ML Feature Dataset (data/processed/fire_features.csv)...")
        exporter = MLFeatureExporter()
        output_file = exporter.generate_feature_dataset(db)

        logger.info("Step 4: Generating Feature Data Quality Report...")
        reporter = DataQualityReporter()
        report_stats = reporter.generate_report(db)

        logger.info(f"Feature engineering pipeline completed successfully. ML Dataset saved to: {output_file}")
        return {
            "output_file": output_file,
            "group_stats": group_stats,
            "report_stats": report_stats
        }

    except Exception as e:
        logger.error(f"Error executing feature engineering pipeline: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    run_feature_engineering_pipeline()
