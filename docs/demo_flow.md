# AgniDrishti - 60 to 90-Second Technical Presentation Demo Flow

This document details the step-by-step presentation script and technical demonstration flow for SIH judges.

---

## ⏱️ Demo Timeline (90 Seconds)

### 0:00 - 0:15 | Command-Center Overview & India Map
1. Open the AgniDrishti Dashboard at `http://localhost:5173/`.
2. Point out the live system status indicator (**LIVE BACKEND DATA**).
3. Direct attention to the interactive Leaflet map rendering active satellite thermal observations across Indian industrial sectors (Gujarat, Odisha, Chhattisgarh, Tamil Nadu).

### 0:15 - 0:35 | Marker Selection & Incident Intelligence
1. Click on a **CRITICAL Risk** incident marker on the map (e.g., `AG-1042` near Hazira Industrial Complex).
2. Observe automatic `flyTo` animation, marker highlighting, and synchronization with the **Incident Intelligence Panel**.
3. Highlight the clear distinction between:
   - **AI Confidence** (Random Forest Classifier)
   - **Anomaly Score** (Isolation Forest Anomaly Detector)
   - **Risk Score** (Multi-Factor Dynamic Risk Engine)

### 0:35 - 0:50 | Explainable AI (XAI) & Factor Visualization
1. Scroll down the Intelligence Panel to the **Why This Event is High Risk** section.
2. Show the natural-language XAI explanation output generated dynamically by the backend.
3. Review the normalized factor contribution bars:
   - Thermal Intensity (FRP & Brightness)
   - Temporal Persistence (Duration & Observation Count)
   - Industrial Proximity (Distance to Chemical Plants / Refineries)
   - Weather & Population Exposure (honestly flagged as `N/A` if telemetry is offline)

### 0:50 - 1:10 | System Alerts & Human-in-the-Loop Review
1. Open the **System Notifications** drawer (`GET /api/alerts`).
2. Show real-time automated alerts (`CRITICAL_RISK`, `HIGH_RISK`).
3. Click **Acknowledge** on an active alert and show immediate UI update (`POST /api/alerts/{id}/acknowledge`).
4. In the Incident Intelligence drawer, select **VERIFIED** or **NEEDS_REVIEW** status to demonstrate Human-in-the-Loop decision support (`POST /api/incidents/{id}/review`).

### 1:10 - 1:30 | Live Monitoring, Analytics & Architecture Summary
1. Click **Live Monitoring** (`/live`) to show periodic satellite pass updates.
2. Click **Analytics** (`/analytics`) to display state-level distribution and classification statistics.
3. Conclude with a brief overview of the 6-stage backend pipeline:
   `NASA FIRMS -> PostgreSQL/PostGIS -> Spatial Feature Engineering -> Incident Grouping -> ML Classification & Anomaly Detection -> Risk Engine -> React Dashboard`.

---

## 🛠️ Offline & Backup Demo Instructions

If internet access or backend services are unavailable during presentation:
- Set `VITE_DEMO_MODE=true` in `.env` or click the toggle.
- The UI will display clearly labeled **DEMO DATA** telemetry without breaking or showing empty screens.
