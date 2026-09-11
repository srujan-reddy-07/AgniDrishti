# AgniDrishti Backend API Foundation

AI-Powered Industrial Fire Intelligence Platform — Backend Service Architecture.

## Architecture Overview

```text
React Frontend (Port 5173)
        │
        ▼ (HTTP REST API)
FastAPI Backend (Port 8000)
        │
        ▼ (SQLAlchemy / GeoAlchemy2)
PostgreSQL + PostGIS Database (Port 5432)
```

---

## 🚀 Quick Start Guide

### 1. Start PostgreSQL + PostGIS Container (Recommended)

Run Docker Compose from the root workspace directory:

```bash
docker-compose up -d
```

This spins up a PostGIS-enabled PostgreSQL 15 container on port `5432` with database `agnidrishti`.

---

### 2. Install Backend Python Dependencies

From the `backend/` directory:

```bash
cd backend
python -m pip install -r requirements.txt
```

---

### 3. Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Default environment variables (`.env`):
- `DATABASE_URL`: `postgresql://agnidrishti_user:agnidrishti_pass_dev@localhost:5432/agnidrishti`
- `CORS_ORIGINS`: `["http://localhost:5173", "http://127.0.0.1:5173"]`

---

### 4. Run Database Initialization & Demo Data Seed

```bash
python -m app.seed
```

This will:
- Enable PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis;`)
- Create all database schema tables (`fire_observations`, `industrial_sites`, `power_plants`, `incidents`, `weather_observations`, `risk_factors`, `labels`)
- Seed demo industrial corridor records across India.

---

### 5. Launch FastAPI Backend Server

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation will be available at:
- **Swagger Docs**: `http://localhost:8000/api/docs`
- **ReDoc**: `http://localhost:8000/api/redoc`

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service & PostGIS health status |
| `GET` | `/api/incidents` | List industrial fire & anomaly incidents (supports `risk_level`, `classification`, `state` filters) |
| `GET` | `/api/incidents/{id}` | Get detailed incident metrics & risk factors by ID or code (`AG-1042`) |
| `GET` | `/api/fire-observations` | Retrieve raw satellite fire radiative detections (`min_frp`, `satellite`) |
| `GET` | `/api/fire-observations/{id}/nearest-industrial-site` | **Geospatial PostGIS Query**: Calculate nearest industrial facility & distance (km/m) |

---

## 🗺️ Geospatial PostGIS Query Example

```bash
curl http://localhost:8000/api/fire-observations/1/nearest-industrial-site
```

**Sample Response**:
```json
{
  "fire_observation_id": 1,
  "fire_latitude": 21.1147,
  "fire_longitude": 72.6514,
  "nearest_industrial_site": {
    "id": 1,
    "name": "Hazira Petrochemical Complex",
    "type": "Petrochemical & Refining",
    "state": "Gujarat",
    "latitude": 21.1147,
    "longitude": 72.6514
  },
  "distance_km": 0.0,
  "distance_meters": 0.0
}
```
