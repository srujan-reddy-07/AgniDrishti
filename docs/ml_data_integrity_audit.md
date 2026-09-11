# AgniDrishti Real Data and Real ML Verification Audit

**Audit date:** 2026-09-07  
**Scope:** Read-only forensic audit of the repository and the currently running local FastAPI service.  
**Mutation policy:** No model was trained, no label or production record was created, no database was reseeded, and no existing file or artifact was replaced. The only file created by this audit is this report.

## 1. Executive Summary

AgniDrishti contains a real NASA FIRMS ingestion implementation, a real persisted SQLite database, and a committed Isolation Forest artifact. The currently running service is using SQLite and returns 24 observations: 12 rows marked `NASA_FIRMS` and 12 rows marked `DEMO_SATELLITE`.

The database is not source-pure. Incidents 1 through 12 each join to both demo and NASA observations, so the current schema does not support an honest clean split between NASA-derived incidents and demo-derived incidents. The frontend calls the backend in the root Vite app, but hardcoded demo arrays and a separate legacy bundle remain in the repository.

The Random Forest classifier is **not currently trained or available to the application**. The runtime endpoint reports `classifier_ready: false`; `ml/artifacts/fire_classifier.joblib` and classifier metadata are absent. The only committed ML artifact is an Isolation Forest anomaly detector trained on 14 feature rows. No production evaluation result is present.

There are two database label rows, but neither label uses one of the classifier target classes. They are operational descriptions (`Hydrocarbon Storage Fire` and `Blast Furnace Stack Flare`) with sources `NDMA Operations Audit` and `Plant Operations Log`. They are not demonstrated verified ground-truth labels for the Random Forest task.

## 2. Real Data Verification

### NASA FIRMS implementation

The client is implemented in `backend/app/ingestion/firms/client.py`.

- Base URL: `https://firms.modaps.eosdis.nasa.gov/api`
- Endpoint shape: `/country/csv/{MAP_KEY}/{SOURCE}/{COUNTRY}/{DAYS}[/{DATE}]`
- Default source mapping: `VIIRS_NOAA20` to `VIIRS_NOAA20_NRT`
- Default country: `IND`
- Default range: 1 day
- Parser: `backend/app/ingestion/firms/parser.py`
- Loader and deduplication: `backend/app/ingestion/firms/loader.py`

The checked-in runtime environment contains `NASA_FIRMS_MAP_KEY=dev_dummy_key`. No successful live NASA request was performed during this audit. Therefore the API client is real and implemented, but live credential validity and live retrieval are **not verified**.

### Runtime observation evidence

The running `GET /api/fire-observations` endpoint returned 24 records:

| Source | Count | Interpretation |
|---|---:|---|
| `NASA_FIRMS` | 12 | Rows currently marked as NASA FIRMS by the loader/database |
| `DEMO_SATELLITE` | 12 | Seeded demo rows |
| Other sources | 0 | No other source value observed |

Runtime date range: `2026-09-05 00:40:05.106908` through `2026-09-05 15:10:00.000000`.

Runtime satellites:

| Satellite value | Count |
|---|---:|
| `N20` | 12 |
| `MODIS Aqua` | 2 |
| `MODIS Terra` | 4 |
| `VIIRS NOAA-20` | 2 |
| `VIIRS SNPP` | 4 |

The 12 `NASA_FIRMS` rows contain coordinates, timestamps, FRP, brightness, confidence, satellite, instrument, and day/night values consistent with the FIRMS parser output. However, database provenance is based on the `source` field; the audit cannot independently prove that the rows came from NASA rather than the repository's sample CSV without preserved HTTP response or ingestion log evidence.

### Fallback and demo paths

`backend/app/ingestion/firms/ingest.py` contains a hardcoded 12-row FIRMS-shaped CSV named `SAMPLE_FIRMS_CSV_FALLBACK`. Failed API calls use it when `offline_fallback=True`. The CLI only enables that behavior with `--use-sample-fallback`, but callers can invoke `run_firms_ingestion()` with its default `offline_fallback=True`.

FastAPI startup calls `init_db()` and `seed_demo_data()`. The seed creates demo observations, incidents, sites, plants, weather rows, and labels. This means demo data can enter the active database without an explicit frontend demo toggle.

**Data classification:**

- **Real implementation:** NASA FIRMS client, parser, validation, deduplication loader.
- **Currently marked NASA data:** 12 persisted rows, but live HTTP provenance is not independently proven.
- **Demo data:** 12 seeded `DEMO_SATELLITE` observations and seeded related records.
- **Synthetic/test data:** hardcoded fallback CSV and the 15-row ML test fixture.
- **Hardcoded UI data:** `src/data/dummyIncidents.js` and the embedded data in `src/bundle.jsx`.

## 3. Database Verification

### Active database

The running `GET /api/health` response reported:

```text
database: connected (SQLite Dev Fallback)
```

The local runtime configuration resolves `DATABASE_URL` from the process environment, then `backend/.env`, then `sqlite:///./agnidrishti_dev.db`. The checked-in `backend/.env` selects SQLite. The active file verified during this audit was:

`backend/agnidrishti_dev.db`

Docker Compose separately configures PostgreSQL/PostGIS at `db:5432`. Therefore local non-Docker and Docker execution can read different databases.

### Read-only SQLite counts

| Table or measure | Count/result |
|---|---:|
| Fire observations | 24 |
| `NASA_FIRMS` observations | 12 |
| `DEMO_SATELLITE` observations | 12 |
| Incidents | 13 |
| Labels | 2 |
| Other observation sources | 0 |

Incident source lineage is contaminated: incidents 1 through 12 each join to both `DEMO_SATELLITE` and `NASA_FIRMS` observations. Incident 13 has no linked observation. Consequently:

- NASA-derived incidents: **not cleanly countable** from current relationships.
- Demo-derived incidents: **not cleanly countable** from current relationships.
- Mixed-source incidents: at least 12.

The live API does read from this same SQLite-backed service: `/api/health`, `/api/incidents`, and `/api/fire-observations` all responded from the running FastAPI process, which reported the SQLite fallback.

## 4. Model Artifact Verification

### Artifacts found

| Path | Type | Size | Timestamp | Loaded by app | Used for predictions |
|---|---|---:|---|---|---|
| `ml/artifacts/anomaly_model.joblib` | scikit-learn `Pipeline` containing Isolation Forest | 182,784 bytes | 2026-09-05 10:28:08 | Yes | Yes |
| `ml/artifacts/anomaly_metadata.json` | Metadata | 315 bytes | 2026-09-05 10:28:08 | Read alongside artifact | Describes anomaly artifact |
| `ml/artifacts/fire_classifier.joblib` | Random Forest classifier | Not found | N/A | No | No |
| `ml/artifacts/model_metadata.json` | Classifier metadata | Not found | N/A | No | No |
| Evaluation artifact | None found | N/A | N/A | No | No |

The anomaly metadata records:

- Algorithm: `IsolationForest`
- Contamination: `0.1`
- Training sample count: `14`
- Features: `frp`, `brightness`, `duration_minutes`, `distance_to_industry_km`, `observation_count`, `average_frp`, `maximum_frp`
- Recorded creation time: `2026-09-05T10:28:08.650976`

The anomaly training code uses `SimpleImputer(strategy="median")`, `StandardScaler`, and `IsolationForest(random_state=42, contamination=0.1)`. The classifier architecture defines 21 numeric plus 3 categorical features, uses a 100-tree balanced Random Forest, and uses `random_state=42`, but no fitted classifier artifact exists.

## 5. Random Forest Verification

**Current status: NOT READY / ARTIFACT ABSENT.**

The runtime `/api/ml/status` response was:

```json
{
  "classifier_ready": false,
  "anomaly_detector_ready": true,
  "model_version": "rf-v1.0.0"
}
```

Classifier training is guarded by `ml/classification/train.py`:

- Requires a `label` column.
- Requires at least 10 total valid target labels.
- Requires at least 3 samples per target class.
- Target classes are `Industrial Fire`, `Gas Flare`, and `Other Thermal Anomaly`.
- Uses incident-group `GroupShuffleSplit` when possible, otherwise a time-sequential 75/25 split.
- `allow_demo_labels=True` can bypass the safety gate, but that is an explicit demo-only escape hatch.

`backend/data/processed/fire_features.csv` has 14 rows but no `label` or `label_source` columns. It therefore cannot train the classifier through the normal guarded path. There is no current classifier training sample count, class distribution, accuracy, precision, recall, F1, or confusion matrix to report.

The existing database labels are not valid target labels for this classifier and are not exported into the processed feature CSV by the exporter.

## 6. Label Provenance

The active database contains exactly two label rows:

| ID | Label | Source | Confidence | Verification method | Classification status |
|---:|---|---|---:|---|---|
| 1 | `Hydrocarbon Storage Fire` | `NDMA Operations Audit` | 0.95 | `Ground Infrared Drone` | Weak/unmapped to classifier target |
| 2 | `Blast Furnace Stack Flare` | `Plant Operations Log` | 0.90 | `Telemetry Log` | Weak/unmapped to classifier target |

Neither row is one of the declared Random Forest target classes. The label-generation code also creates `DEMO_LABEL` or `WEAK` labels from incident classifications in the feature-engineering pipeline. No verified production ground-truth chain from a label to an original FIRMS observation was demonstrated.

**Counts:**

- Total operational label rows: 2
- `Industrial Fire`: 0 valid classifier labels
- `Gas Flare`: 0 valid classifier labels
- `Other Thermal Anomaly`: 0 valid classifier labels
- Verified production classifier labels: 0 demonstrated
- Weak/unmapped operational labels: 2
- Synthetic/demo labels in the test fixture: separate from production and not counted above

## 7. Hardcoding and Forgery Checks

### Confirmed demo/static paths

- `backend/app/seed.py` hardcodes demo database records and runs on FastAPI startup.
- `backend/app/ingestion/firms/ingest.py` contains a hardcoded 12-row fallback CSV.
- `src/data/dummyIncidents.js` contains frontend demo incidents.
- `src/bundle.jsx` contains another embedded demo dataset and fallback behavior.
- A duplicate `frontend/` application tree exists alongside the root `src/` tree.

### Prediction path

The root frontend calls backend endpoints through `src/api/*.js`. The backend prediction path is:

`React -> /api/ml/* or /api/incidents/{id}/intelligence -> backend/app/routes/ml.py or risk.py -> ml/inference.py -> classification/predict.py and anomaly_detection/predict.py -> loaded artifact`

The anomaly branch reaches `model.predict()` and `decision_function()` on the loaded Isolation Forest pipeline. The classifier branch returns not-ready when `fire_classifier.joblib` is absent. The combined inference response can still report overall `status: "ok"` when only the anomaly detector is ready.

The incident API currently exposes `confidence` and `classification` values that are persisted incident fields. Those values are not evidence of a live Random Forest prediction; the runtime reports classifier readiness as false and `ai_confidence` is null in the observed incident responses.

**Hardcoded/forged prediction detected:** No direct evidence of a hardcoded Random Forest prediction was found. However, hardcoded incident classifications/confidences and demo data are present, and the classifier is not active, so the UI must not present those fields as trained-model output.

## 8. Dynamic Prediction Test

The existing anomaly artifact was loaded without retraining or persistence. In-memory vectors produced different outputs:

| Input | Change | Decision score | Prediction |
|---|---|---:|---:|
| A | Baseline vector | 0.05418 | `1` normal |
| B | Different FRP/brightness vector | -0.01639 | `-1` anomaly |
| C | Low-FRP vector | -0.01445 | `-1` anomaly |
| A modified | Baseline FRP increased by 50 | 0.02722 | `1` normal |

This verifies dynamic behavior for the existing anomaly detector. The test used temporary in-memory vectors only. It does not verify the absent classifier.

The artifact emitted warnings because the supplied array lacked valid feature names and the fitted imputer had no observed values for `average_frp` and `maximum_frp` in the check. That is a model/data-quality limitation, not evidence of a valid classifier.

## 9. Probability Verification

The Isolation Forest artifact does not expose `predict_proba()`. Its output is a decision score and `predict()` result, not a class probability.

The Random Forest prediction code supports `predict_proba()`, but no classifier artifact exists and no probability distribution can currently be verified. Runtime incident `confidence` values are persisted incident fields; they are not demonstrated current Random Forest probabilities.

**Current confidence classification:**

- Anomaly score: actual loaded Isolation Forest decision output, transformed by application logic for display.
- Random Forest probability: unavailable because classifier artifact is absent.
- Persisted incident confidence: stored application data; provenance as model probability is not established.

## 10. Train/Test Leakage

No trained Random Forest artifact or evaluation result exists, so empirical train/test overlap cannot be measured for the current classifier.

The training code intends to use incident-group splitting. However, feature export includes incident-derived aggregates such as observation count, incident duration, first/last seen values, and grouped spatial features. The grouping step aggregates observations before export. If the intended task is prediction at observation time, these full-incident features can expose future information. The exporter also calculates previous-observation timing globally rather than explicitly per incident.

**Leakage verdict:** No measured classifier leakage because no classifier is trained; material design risk exists and production safety is not demonstrated.

## 11. Synthetic Benchmark Separation

The prior 15-row benchmark is an in-memory fixture in `backend/tests/test_ml.py`.

- It creates 15 synthetic rows.
- It cycles through the three target classes.
- It invokes training with `allow_demo_labels=True`.
- It checks artifact creation/prediction structure.
- It does not calculate an accuracy, recall, F1, or confusion matrix for the trained model.
- It is not persisted as a production dataset.

The separate metric unit test uses manually supplied labels and predictions and asserts an accuracy of `0.75`; that tests the metric function, not model performance. It must not be reported as production model accuracy.

The benchmark is separated from the active production database by location and test code, but the demo training bypass remains available if explicitly invoked.

## 12. End-to-End Data Flow

| Stage | Implementation | Status | Evidence |
|---|---|---|---|
| NASA FIRMS | `backend/app/ingestion/firms/client.py` | [REAL] implementation; live access unverified | Real HTTPS client, dummy checked-in key |
| Ingestion | `backend/app/ingestion/firms/ingest.py` | [REAL]/[SYNTHETIC] | Live path plus fallback CSV |
| Parser | `backend/app/ingestion/firms/parser.py` | [REAL] | Validates FIRMS fields |
| Database load | `backend/app/ingestion/firms/loader.py` | [REAL] | Deduplication and SQLAlchemy insert |
| Active database | `backend/app/database.py` | [REAL]/[DEMO] | Running service reports SQLite fallback |
| Fire observations | `fire_observations` | [REAL]/[DEMO] mixed | 12 NASA-marked + 12 demo rows |
| Feature engineering | `backend/app/feature_engineering/*` | [REAL] code; mixed inputs | Grouping/export implemented |
| Incident grouping | `grouper.py` | [REAL] code; source mixing | Incidents 1-12 contain both sources |
| Approved labels | `labels` table and `labeling.py` | [DEMO]/[WEAK] | 2 unmapped operational labels |
| Random Forest | `ml/classification/*` | [NOT CONNECTED] | Artifact absent; runtime not ready |
| Anomaly model | `ml/anomaly_detection/*` | [REAL] artifact; quality limited | Artifact loaded and responds dynamically |
| Risk engine | `risk_engine/*` and `backend/app/routes/risk.py` | [REAL] | Dynamic calculation; weather/population absent |
| FastAPI | `backend/app/main.py`, routes | [REAL]/[DEMO] | API is live and reads SQLite |
| React dashboard | root `src/` | [REAL]/[HARDCODED] | API calls plus demo arrays/legacy bundle |

## 13. Evidence Table

| Component | Status | Evidence |
|---|---|---|
| NASA FIRMS API | NOT VERIFIED LIVE | Client exists; checked-in key is `dev_dummy_key`; no successful live request audited |
| Real NASA records | PARTIAL | 12 records are marked `NASA_FIRMS`; independent HTTP provenance unavailable |
| SQLite/PostgreSQL | SQLITE ACTIVE | `/api/health` reports `connected (SQLite Dev Fallback)` |
| Real database records | VERIFIED | Live endpoints return persisted SQLite observations/incidents |
| Demo data separation | NOT VERIFIED / FAILED | 12 demo rows exist and incidents 1-12 join both sources |
| Random Forest artifact | NOT VERIFIED / ABSENT | `fire_classifier.joblib` not found |
| Random Forest trained | NO | Runtime `classifier_ready=false` |
| Isolation Forest artifact | VERIFIED PRESENT | `anomaly_model.joblib`, metadata, and dynamic behavior test |
| Real labels | 0 demonstrated | 2 operational labels are unmapped to target classes |
| Dynamic prediction | PARTIAL | Anomaly model responds dynamically; classifier unavailable |
| Hardcoded prediction | NO direct shortcut proven | Static/demo classifications exist, but no direct fake `model.predict()` replacement found |
| Synthetic benchmark | VERIFIED SEPARATE | 15-row in-memory test fixture; no production accuracy result |
| Production model evaluation | NO | No evaluation artifact or classifier metrics |

## 14. Current Limitations

1. The checked-in NASA key is not a valid-live-access proof.
2. The active database mixes demo and NASA-marked observations in the same incidents.
3. Startup automatically seeds demo records.
4. The Random Forest artifact is absent, so classification and classifier probabilities are unavailable.
5. The two persisted labels are not valid declared target classes and have no demonstrated FIRMS provenance chain.
6. The processed feature CSV has no labels.
7. No production evaluation report exists.
8. The anomaly artifact was trained on only 14 rows and has missing-feature/imputation concerns.
9. Incident-derived aggregate features create potential temporal leakage.
10. The frontend contains hardcoded demo datasets and a duplicate legacy app tree.
11. GET intelligence/prediction paths persist calculated fields, so read requests are not strictly side-effect free.
12. Weather and population factors are structurally supported but unavailable in the current risk path.

## 15. Recommended Next Step

Before claiming production ML performance, establish a source-pure real dataset and a documented label chain. Separate or remove seeded demo records from the operational database, preserve source identifiers and ingestion evidence, map only approved verified labels to the declared target classes, and produce a reproducible incident-grouped evaluation artifact. Do not report the 15-row test fixture or the metric unit test as production accuracy.

## Final Verdict

```text
REAL DATA:
PARTIAL

REAL ML MODEL:
PARTIAL

MODEL CURRENTLY TRAINED:
NO (Random Forest); YES (Isolation Forest anomaly artifact)

REAL GROUND-TRUTH LABELS:
0 demonstrated valid classifier labels (2 unmapped operational labels)

PRODUCTION MODEL EVALUATION:
NO

HARDCODED/FORGED PREDICTION DETECTED:
NO direct forged model.predict shortcut proven; hardcoded/demo predictions and fields exist

DEMO DATA MIXED WITH PRODUCTION:
YES

OVERALL TRUST LEVEL:
LOW
```

In simple terms: AgniDrishti currently demonstrates a working prototype pipeline with a real-shaped FIRMS ingestion path, mixed persisted telemetry, dynamic anomaly detection, deterministic risk scoring, and a live dashboard. It does **not** currently justify the claim that a trained Random Forest is classifying live industrial fires, or that any reported classifier accuracy represents real production performance.