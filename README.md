# AgniDrishti: AI-Powered Industrial Fire Intelligence Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-green.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18+-blue.svg)](https://react.dev/)
[![PostgreSQL/PostGIS](https://img.shields.io/badge/Database-PostgreSQL%2FPostGIS-blue.svg)](https://postgis.net/)

> **AgniDrishti** is an AI-assisted decision-support platform that ingests satellite thermal radiation data (NASA FIRMS MODIS & VIIRS), clusters raw observations into operational incidents, evaluates multi-factor industrial risk, and provides Explainable AI (XAI) insights for early industrial fire hazard mitigation.

---

## 🏗️ System Architecture

```text
NASA FIRMS (MODIS/VIIRS Satellite Telemetry)
    │
    ▼
FIRMS Ingestion Engine & Validation
    │
    ▼
PostgreSQL + PostGIS (Spatial & Temporal Storage)
    │
    ▼
Spatial & Temporal Feature Engineering (Haversine & Proximity Extractor)
    │
    ▼
Incident Grouping Engine (5km Radius / 12hr Time Window Clustering)
    │
    ├──► Random Forest Classifier (Classifies: Industrial Fire, Gas Flare, Biomass/Other)
    ├──► Isolation Forest Anomaly Detector (Detects: Highly Unusual Thermal Telemetry)
    └──► Multi-Factor Risk Engine (Computes: 0-100 Composite Risk & Factor Importances)
            │
            ▼
Explainable AI (XAI) & Alert System (Generates: Plain-language explanations & alerts)
            │
            ▼
FastAPI REST Endpoints (/api/incidents, /api/alerts, /api/ml)
            │
            ▼
React + Leaflet Command-Center Dashboard
```

---

## ✨ Key Features

- **Satellite Telemetry Ingestion**: Automated pipeline consuming NASA FIRMS (VIIRS NOAA-20/21/SNPP and MODIS NRT) thermal data.
- **Spatiotemporal Incident Clustering**: Aggregates scattered thermal hotspots into unified operational fire incidents using configurable spatial radius (`5.0 km`) and temporal window (`12.0 hrs`).
- **Dual ML Pipeline**:
  - **Random Forest Classifier**: Categorizes thermal events into Industrial Fire, Industrial Gas Flare, or Biomass/Other Thermal Anomaly.
  - **Isolation Forest Anomaly Detector**: Flags unusual thermal signatures (unusually high FRP or brightness).
- **Dynamic Multi-Factor Risk Engine**: Calculates a composite 0–100 risk score based on Intensity, Persistence, and Industrial Proximity, dynamically re-normalizing weights when optional weather or population datasets are unavailable.
- **Explainable AI (XAI)**: Generates human-readable risk explanations detailing top contributing factors.
- **Human-in-the-Loop Review**: Enables analysts to verify, flag, or dismiss incidents (`AUTO_FLAGGED`, `NEEDS_REVIEW`, `VERIFIED`, `DISMISSED`).
- **Interactive Command Center**: React dashboard featuring an interactive Leaflet map of India, synchronized intelligence panels, live monitoring feeds, analytics, and historical archives.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, Leaflet, Lucide Icons, Vanilla CSS |
| **Backend API** | FastAPI, Python 3.11/3.14, Pydantic v2, Uvicorn |
| **Database** | PostgreSQL 15 + PostGIS 3.3 (SQLite fallback for dev) |
| **Machine Learning** | Scikit-Learn (Random Forest, Isolation Forest), Joblib, Pandas, NumPy |
| **Ingestion** | Requests, NASA FIRMS REST API |
| **Containerization** | Docker, Docker Compose |

---

## 🚀 Local Setup & Installation

### Prerequisites
- **Python**: 3.10 or higher
- **Node.js**: v18 or higher
- **Git**

### 1. Clone Repository
```bash
git clone https://github.com/AgniDrishti/AgniDrishti.git
cd AgniDrishti
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in `backend/`:
```env
ENVIRONMENT=development
API_V1_STR=/api
PORT=8000
DATABASE_URL=sqlite:///./agnidrishti_dev.db
NASA_FIRMS_MAP_KEY=your_nasa_firms_key_here
FIRMS_SOURCE=VIIRS_NOAA20
FIRMS_COUNTRY=IND
FIRMS_DAYS=1
CORS_ORIGINS=["http://localhost:5173", "http://127.0.0.1:5173"]
```

Initialize the database schema:
```bash
python -m app.database
```

Run FastAPI development server:
```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
Open a new terminal window in the project root:
```bash
npm install
npm run dev
```
Access the dashboard at `http://localhost:5173`.

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | System & Database Health Check |
| `GET` | `/api/incidents` | List active incidents with risk and classification filters |
| `GET` | `/api/incidents/{id}/intelligence` | Unified ML, Risk, XAI, and Review status payload |
| `GET` | `/api/incidents/{id}/risk` | Detailed multi-factor risk score calculation breakdown |
| `GET` | `/api/incidents/{id}/explanation` | Explainable AI impact factors and natural language summary |
| `POST` | `/api/incidents/{id}/review` | Update human review status (`VERIFIED`, `DISMISSED`) |
| `GET` | `/api/alerts` | Active system risk alerts |
| `POST` | `/api/alerts/{id}/acknowledge` | Acknowledge system alert |
| `GET` | `/api/fire-observations` | Satellite observation records |
| `GET` | `/api/fire-observations/quality-report` | Satellite data quality & completeness report |
| `GET` | `/api/ml/status` | ML model readiness status |
| `POST` | `/api/ml/predict` | Run live inference on arbitrary feature record |

Interactive API documentation is available at `http://localhost:8000/docs`.

---

## 🐳 Docker Deployment

To run PostgreSQL + PostGIS, FastAPI backend, and React frontend in Docker:

```bash
docker-compose up --build
```

---

## 🧪 Running Tests

### Backend Unit Tests
```bash
cd backend
python -m unittest discover -s tests -p "test_*.py"
```

---

## 🔬 Data Ingestion & Quality Commands

To trigger a live or sample NASA FIRMS ingestion pass:
```bash
python -m app.ingestion.firms.ingest --country IND --days 1
```

To output the Data Quality Report:
```bash
python -m app.ingestion.firms.quality_report
```

---

## ⚠️ Limitations & Honest Disclaimer

- **AI-Assisted Decision Support**: AgniDrishti provides decision-support intelligence for domain experts. It is not an automated emergency response dispatch system.
- **Satellite Latency**: Satellite thermal observations depend on orbital pass frequencies (MODIS/VIIRS passes occur 2-4 times daily).
- **Labeling Requirements**: ML classification model training requires verified historical ground-truth fire labels. When labels are insufficient, the system explicitly reports `MODEL_NOT_READY` rather than producing unverified outputs.

---

## 📜 License

Distributed under the MIT License.
