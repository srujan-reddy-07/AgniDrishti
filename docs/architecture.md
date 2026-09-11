# AgniDrishti - Complete System Architecture & Pipeline Specification

## Pipeline Overview

```text
[ NASA FIRMS API / Telemetry ]
               │
               ▼
   [ Ingestion & Validation ] (Parser, Loader, Deduplication)
               │
               ▼
  [ PostgreSQL / PostGIS DB ] (fire_observations, industrial_sites, incidents)
               │
               ▼
[ Spatial & Temporal Extractor ] (Haversine distance to power plants/chemical sites)
               │
               ▼
   [ Incident Grouping Engine ] (5km radius / 12h time window clustering)
               │
       ┌───────┴───────────────────────┐
       ▼                               ▼
[ Random Forest Classifier ]   [ Isolation Forest Anomaly Detector ]
       │                               │
       └───────┬───────────────────────┘
               ▼
  [ Multi-Factor Risk Engine ] (Intensity, Persistence, Proximity, Weather, Population)
               │
               ▼
  [ Explainable AI (XAI) Module ] (Ranked impact factors & summary)
               │
               ▼
   [ Alert Rules Engine ] (CRITICAL_RISK, HIGH_RISK, UNUSUAL_ACTIVITY alerts)
               │
               ▼
   [ FastAPI REST Backend ] (/api/incidents, /api/alerts, /api/ml)
               │
               ▼
[ React + Leaflet Dashboard UI ] (Overview, Live Monitoring, Incidents, Analytics, History)
```

## Data Schema & Traceability

1. **Fire Observation**: Individual satellite thermal hotspot (`latitude`, `longitude`, `frp`, `brightness`, `confidence`, `observed_at`, `satellite`, `source`).
2. **Incident**: Operational incident entity (`incident_code`, `location`, `latitude`, `longitude`, `peak_frp`, `risk_score`, `risk_level`, `classification`, `ai_confidence`, `anomaly_score`, `review_status`).
3. **Alert**: Actionable notification linked to incident (`incident_id`, `alert_type`, `severity`, `message`, `acknowledged`).
4. **Human Review**: Analyst feedback loop (`AUTO_FLAGGED` -> `NEEDS_REVIEW` -> `VERIFIED` / `DISMISSED`).
