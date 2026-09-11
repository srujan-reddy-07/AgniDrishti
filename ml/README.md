# AgniDrishti Machine Learning (ML) Subsystem

The AgniDrishti ML subsystem bridges raw satellite thermal observations (NASA FIRMS) and operational risk intelligence by providing supervised thermal anomaly classification and unsupervised anomaly detection.

---

## 1. Core Architecture

```text
NASA FIRMS Observations
        │
        ▼
Geospatial & Temporal Feature Engineering
        │
        ├──────────────────────────┐
        ▼                          ▼
Random Forest Classifier   Isolation Forest Anomaly Detector
(Supervised Classification)  (Unsupervised Outlier Detection)
        │                          │
        └────────────┬─────────────┘
                     ▼
       Combined ML Telemetry Output
 { classification, confidence, anomaly_score }
                     │
                     ▼
         AgniDrishti Risk Engine
  (Integrates ML + Weather + Vulnerability)
```

---

## 2. Classification Model (Random Forest)

### Target Classes
1. **`Industrial Fire`**: High-consequence accidental fire at or adjacent to an industrial site (e.g. chemical plant explosion, refinery fire).
2. **`Gas Flare`**: Routine or operational high-temperature gas flaring at oil/gas refineries, offshore rigs, or petro-chemical processing hubs.
3. **`Other Thermal Anomaly`**: Agricultural crop burning, forest fires, municipal waste burning, or routine non-industrial thermal signatures.

### Why Random Forest?
Random Forest is an ensemble learning method constructed from multiple decision trees. It is robust to missing data, handles non-linear geospatial interactions, and provides non-parametric multi-class probabilities without making Gaussian distribution assumptions.

---

## 3. Anomaly Detection Model (Isolation Forest)

### Purpose
Isolation Forest isolates anomalies by randomly partitioning feature space. Thermal hotspots that require fewer splits to isolate are flagged as unusual.

### Anomaly Status Classification
* **`NORMAL`** (`score < 0.45`): Observed telemetry matches expected historical thermal bounds.
* **`UNUSUAL`** (`0.45 <= score < 0.70`): Telemetry exhibits elevated intensity, persistence, or unusual spatial proximity.
* **`HIGHLY_UNUSUAL`** (`score >= 0.70`): Extreme outlier requiring immediate human analyst investigation.

> **Important**: Anomaly detection measures statistical divergence, **not** fire ground truth. An anomaly score is an additional telemetry signal, not a classification prediction.

---

## 4. Key Distinction: AI Confidence vs. Operational Risk Score

| Telemetry Metric | Source | Definition |
|---|---|---|
| **AI Confidence** | Machine Learning Classifier | Mathematical probability ($0.0 - 1.0$) that a hotspot belongs to a specific class based purely on satellite & spatial features. |
| **Anomaly Score** | Isolation Forest Model | Statistical metric ($0.0 - 1.0$) indicating how far an observation diverges from normal thermal patterns. |
| **Risk Score** | AgniDrishti Risk Engine | Multi-factor composite score ($0 - 100$) integrating ML classification, industrial hazard density, weather conditions, and population exposure. |

---

## 5. Label Safety & Ground Truth Integrity

AgniDrishti strictly enforces ground truth label integrity to prevent deceptive AI claims:
* **`VERIFIED`**: Ground truth confirmed via official government, regulatory, or fire department incident logs.
* **`WEAK`**: Rule-based heuristic or weak-supervision signal.
* **`UNVERIFIED`**: Unconfirmed thermal observation.
* **`DEMO_LABEL`**: Explicit flag for mock testing.

### Training Safety Enforcement
* The training script automatically inspects label counts before fitting models.
* Training is **aborted** if verified ground truth labels fall below minimum thresholds (`MIN_TOTAL_SAMPLES = 10`, `MIN_SAMPLES_PER_CLASS = 3`).
* We do **not** fabricate labels to fake high model accuracy.

---

## 6. How to Run Training & Evaluation

### Train Classifier & Anomaly Models
```powershell
# From backend directory:
python -m app.feature_engineering.pipeline
python -c "from ml.classification.train import train_classifier_pipeline; train_classifier_pipeline('data/processed/fire_features.csv', allow_demo_labels=True)"
```

### Run Model Evaluation
```powershell
python -c "from ml.evaluation.evaluate import evaluate_classifier_performance; evaluate_classifier_performance(['Industrial Fire'], ['Industrial Fire'])"
```

---

## 7. Model Artifacts Directory

Trained artifacts are stored in `ml/artifacts/`:
* `ml/artifacts/fire_classifier.joblib`: Serialized Random Forest model pipeline.
* `ml/artifacts/anomaly_model.joblib`: Serialized Isolation Forest model pipeline.
* `ml/artifacts/model_metadata.json`: Feature list, versioning, timestamp, and training dataset metadata.
* `ml/artifacts/evaluation.json`: Accuracy, precision, recall, F1, and confusion matrix metrics.

---

## 8. Limitations & Future Work

1. **Ground Truth Labels**: Current dataset relies on initial demo data; model accuracy metrics will reflect real operational performance once verified historical fire logs are imported.
2. **Weather Integration**: Weather parameters currently use `NULL` placeholders until live weather API integration.
