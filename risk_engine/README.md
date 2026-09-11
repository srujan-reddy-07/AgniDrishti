# AgniDrishti Interpretable Risk Engine Subsystem

The AgniDrishti Risk Engine calculates operational danger levels for satellite thermal anomalies using an interpretable, multi-factor risk formulation with dynamic missing-data re-weighting.

---

## 1. Fundamental Concepts & Distinctions

AgniDrishti explicitly distinguishes three distinct intelligence signals:

| Signal | Subsystem | Core Question | Range / Output |
|---|---|---|---|
| **AI Confidence** | Machine Learning Classifier | *"What type of event is this?"* | $0.0 - 1.0$ (Classification Probability) |
| **Anomaly Score** | Isolation Forest Model | *"How unusual is this thermal signal?"* | $0.0 - 1.0$ (Outlier Index & `NORMAL` / `UNUSUAL` / `HIGHLY_UNUSUAL`) |
| **Risk Score** | Risk Engine Calculator | *"How dangerous is this event to human safety & industrial assets?"* | $0 - 100$ (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) |

> **Crucial System Rule**: AI confidence is **never** used directly as the operational risk score. High model certainty that a thermal signal is a routine gas flare does **not** mean it is a critical emergency fire.

---

## 2. Risk Score Formulation

The initial risk score uses an interpretable, weighted additive formulation:

$$\text{Risk Score} = 0.30 \times \text{Intensity} + 0.20 \times \text{Persistence} + 0.20 \times \text{Industrial Proximity} + 0.15 \times \text{Weather Risk} + 0.15 \times \text{Population Exposure}$$

### Risk Level Boundaries
* **`LOW`** ($0 - 29$): Routine or low-intensity thermal activity.
* **`MEDIUM`** ($30 - 59$): Moderate thermal hotspot requiring ongoing monitoring.
* **`HIGH`** ($60 - 79$): High-consequence hotspot in proximity to industrial assets.
* **`CRITICAL`** ($80 - 100$): Severe industrial emergency or high-intensity persistent thermal threat.

> **Calibration Note**: The initial $30/20/20/15/15$ weights are expert-designed interpretable parameters. They are designed to be calibrated against verified historical industrial fire incident logs as data accumulates.

---

## 3. Missing Factor Handling & Dynamic Weight Re-normalization

If telemetry parameters are unavailable (e.g., live weather API or high-resolution population density rasters are not connected):

1. Missing factors are marked with `available: false` and `score: null`.
2. The risk engine extracts the weights of available factors (e.g., Intensity $0.30$, Persistence $0.20$, Industrial Proximity $0.20$, total $= 0.70$).
3. Available weights are dynamically re-normalized over $1.0$:
   * Intensity Effective Weight: $0.30 / 0.70 = 0.4286$
   * Persistence Effective Weight: $0.20 / 0.70 = 0.2857$
   * Industrial Proximity Effective Weight: $0.20 / 0.70 = 0.2857$
4. The composite score is computed using effective weights, ensuring full transparency without inserting fake zero risk values.

---

## 4. Human-in-the-Loop Review Workflow

Incidents transition through defined review states:
* **`AUTO_FLAGGED`**: High-confidence + high-risk events automatically flagged for immediate emergency dispatch.
* **`NEEDS_REVIEW`**: Low-confidence or unusual events requiring human analyst verification.
* **`VERIFIED`**: Human analyst confirms genuine industrial emergency.
* **`DISMISSED`**: Human analyst confirms false alert or routine controlled flare.

---

## 5. API Transparency & Endpoints

* `GET /api/incidents/{incident_id}/intelligence`: Complete unified incident intelligence payload.
* `GET /api/incidents/{incident_id}/risk`: Detailed factor score breakdown & effective weights.
* `GET /api/incidents/{incident_id}/explanation`: Deterministic XAI summary & ranked factor impact.
* `GET /api/alerts`: Active system alerts.
* `POST /api/alerts/{alert_id}/acknowledge`: Acknowledge system alert.
* `POST /api/incidents/{incident_id}/review`: Human reviewer updates incident status (`VERIFIED`, `DISMISSED`, `NEEDS_REVIEW`).
