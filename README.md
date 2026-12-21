<div align="center">

# PulseRoute

### Emergency coordination, with hospital readiness in view.

An interactive Mumbai emergency-response **prototype** for ambulance-to-hospital coordination. Explore a dispatch workflow, transparent facility matching, an operations map and a hospital pre-alert queue—all backed by synthetic demo data.

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.x-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)

</div>

> [!CAUTION]
> **Demonstration software only.** Hospital names, coordinates, resources, readiness, ambulance locations, estimates and statistics are synthetic. PulseRoute does not diagnose, provide validated triage, offer real navigation or connect to live emergency services. **Do not use it to make real clinical or dispatch decisions.**

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Technology](#technology)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Application workflow](#application-workflow)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Screenshots](#screenshots)
- [Security and limitations](#security-and-limitations)
- [Testing](#testing)
- [Build and deployment](#build-and-deployment)
- [Future work](#future-work)
- [Contributing](#contributing)
- [License and acknowledgements](#license-and-acknowledgements)
- [Contact](#contact)

## Overview

Emergency coordination can depend on more than distance: a receiving facility may not report the capability or resources needed for a case. PulseRoute is a hackathon-style prototype exploring how dispatchers could compare reported hospital readiness, show uncertainty and send an advance alert to a proposed destination.

The interface is intended for demonstration of two roles:

- **Ambulance operators** can choose a unit and pickup coordinates, report an observed concern (or select **Not Sure / Unknown**), review facility recommendations and explicitly choose a destination.
- **Dispatch and hospital operations users** can inspect the facility network, view incoming pre-alerts, record a response and review alternatives after a decline.

The main differentiator is an explainable prototype matching flow: known specialities are checked against listed capabilities and mandatory resources; unknown speciality prioritizes the nearest facility with verified general-emergency capability. Missing, stale or low-confidence information is not silently described as available.

> Readiness rules and scoring are illustrative software logic—not clinical protocols or a clinically validated decision-support system.

## Features

| Area | Implemented behavior |
|---|---|
| 🚑 Dispatch | Select a seeded ambulance, use its simulated coordinates, enter pickup coordinates, or request browser geolocation. Report a concern, optional short note and severity. |
| 🏥 Facility matching | Filter by listed speciality and required resources; expose ineligibility warnings, reported readiness and confidence. |
| ❔ Unknown-speciality fallback | Avoids inferring a diagnosis; prioritizes travel-time estimates for facilities marked as verified for general emergency care. |
| 🗺️ Operations map | Responsive Leaflet map with OpenStreetMap tiles, facility and ambulance markers, pickup/destination markers and a clearly labelled direct-line preview. |
| 📣 Pre-alert workflow | Confirm a proposed destination to create a pre-alert. Hospital operations can accept, request verification or decline. |
| 🔁 Decline handling | Keeps the original destination and emergency record, flags dispatcher review and presents alternative facilities for an explicit operator choice. |
| 📊 Readiness dashboard | Shows backend-backed demo counts and a facility readiness/confidence chart. Statistics are simulated. |
| 🎨 Operator experience | Responsive dark/light contrast themes, persistent local theme/language preferences, animated transitions and reduced-motion support. |
| 🧭 API documentation | FastAPI-generated OpenAPI and Swagger UI at `/docs` while the backend is running. |

**Not implemented:** authentication, authorization, live hospital/ambulance data, real-time traffic, OSRM road routing, resource reservation, translated UI labels, production deployment configuration or clinically validated matching.

## Technology

| Category | Verified technologies | Purpose |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 7 | Single-page application, type checking and development/production bundling. |
| UI and navigation | React Router 7, Framer Motion, Lucide React | Client-side page navigation, small interface transitions and icons. |
| Maps and charts | Leaflet, React Leaflet, OpenStreetMap tiles, Recharts | Interactive map display and facility readiness/confidence chart. |
| Backend | Python, FastAPI, Pydantic, Uvicorn | JSON API, request validation, local API server and interactive API docs. |
| Database | SQLAlchemy 2, SQLite | ORM models and local persistent demo data. |
| Tests | Python `unittest`, FastAPI `TestClient` (used for manual workflow validation) | Focused tests for the matching algorithm; `TestClient` is not a declared project dependency or committed integration-test suite. |
| External services | OpenStreetMap tile server; Google Fonts | Map tiles and optional web fonts. Tile requests reveal the approximate map area being viewed. |
| Security | No authentication provider or production security layer | The prototype is a local demo; see [Security and limitations](#security-and-limitations). |
| DevOps / monitoring | No container, CI, hosting or monitoring configuration | Run and build with the commands below. |

> Package ranges are declared in `frontend/package.json` and `backend/requirements.txt`; the lockfile resolves the frontend dependency tree. Badges identify the frameworks present, not a deployment guarantee or maintained compatibility certification.

## Architecture

### System overview

```mermaid
flowchart LR
  subgraph Browser["Operator browser"]
    SPA["React + TypeScript SPA"]
    Map["Leaflet map"]
    Tiles["OpenStreetMap tiles"]
    SPA --> Map
    Map -->|"map viewport tile requests"| Tiles
  end

  subgraph LocalApp["PulseRoute local application"]
    API["FastAPI REST API"]
    Match["Matching rules"]
    ORM["SQLAlchemy ORM"]
    DB[("SQLite database")]
    API --> Match
    API --> ORM
    ORM --> DB
  end

  SPA <-->|"JSON over HTTP · fetch · 30 s polling"| API

  classDef client fill:#EEF2FF,stroke:#6366F1,color:#111827,stroke-width:1.5px
  classDef service fill:#F5F3FF,stroke:#8B5CF6,color:#111827,stroke-width:1.5px
  classDef data fill:#ECFEFF,stroke:#06B6D4,color:#111827,stroke-width:1.5px
  classDef external fill:#FFFBEB,stroke:#F59E0B,color:#111827,stroke-width:1.5px
  class SPA,Map client
  class API,Match service
  class ORM,DB data
  class Tiles external
```

### Request and matching flow

The browser fetches hospitals, ambulances, overview statistics and alerts on page load and every 30 seconds. A dispatch submission creates an emergency record and computes recommendations within the API request. It does **not** call an external road-routing service.

```mermaid
sequenceDiagram
  actor Operator
  participant UI as React dispatch UI
  participant API as FastAPI
  participant Rules as Matching module
  participant DB as SQLite
  Operator->>UI: Choose unit, pickup and reported concern
  UI->>API: POST /api/matching/recommend
  API->>DB: Verify ambulance; store emergency
  API->>Rules: Rank seeded hospitals
  Rules->>Rules: Check capability, resources, freshness and estimate
  Rules-->>API: Ordered recommendations and warnings
  API->>DB: Store recommendation workflow status
  API-->>UI: Emergency ID and recommendations
  Operator->>UI: Explicitly choose a destination
  UI->>API: POST /api/emergencies/{id}/confirm
  API->>DB: Store destination and create pre-alert
  API-->>UI: Pre-alert ID and awaiting-acknowledgement status
  Operator->>UI: Hospital accepts, verifies or declines
  UI->>API: PATCH /api/alerts/{id}/acknowledge
  API->>DB: Update alert and emergency status
```

### Frontend modules

`src/App.tsx` provides the responsive application shell, routes, API polling, theme preference and shared data. Page components render the overview, dispatch/ambulance flow, map, facility directory, alerts, analytics and settings. `src/lib/api.ts` contains the typed fetch helper and data shapes. `src/components/CityMap.tsx` owns Leaflet layers and the explicitly direct-line route preview.

### Authentication flow

There is **no authentication flow**. The operator identity shown in the UI is decorative demo text; it does not identify a logged-in user.

## Project structure

```text
PulseRoute/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py          # SQLAlchemy engine, session and DB URL
│   │   ├── main.py              # FastAPI app, routes, validation and startup
│   │   ├── matching.py          # Capability/resource filtering and ranking
│   │   ├── models.py            # SQLAlchemy table definitions
│   │   └── seed.py              # Synthetic Mumbai facilities and ambulances
│   ├── tests/
│   │   └── test_matching.py     # unittest cases for matching edge cases
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   └── favicon.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── CityMap.tsx
│   │   │   └── HospitalCard.tsx
│   │   ├── lib/
│   │   │   └── api.ts           # API client and frontend data types
│   │   ├── pages/
│   │   │   ├── AlertsPage.tsx
│   │   │   ├── AnalyticsPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── DispatchPage.tsx
│   │   │   ├── HospitalsPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── styles.css
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

The SQLite database file (`backend/pulseroute.db`) is created on first backend startup and is ignored by Git. `node_modules`, build output and Python virtual environments are generated locally and are also ignored.

## Application workflow

```mermaid
flowchart TD
  Start["Open dispatch or ambulance console"] --> Unit["Select ambulance and pickup coordinates"]
  Unit --> Concern["Select reported concern, severity and optional note"]
  Concern --> Match["POST matching request"]
  Match --> Known{"Speciality known?"}
  Known -->|"Yes"| Clinical["Check listed speciality and mandatory resources"]
  Known -->|"No"| General["Use verified general-emergency capability"]
  Clinical --> Fresh["Mark missing, stale or low-confidence data"]
  General --> Fresh
  Fresh --> Rank["Rank using demo readiness and straight-line estimate"]
  Rank --> Review["Operator reviews candidates, warnings and map preview"]
  Review --> Confirm["Operator explicitly confirms destination"]
  Confirm --> Alert["Create pre-alert; await hospital response"]
  Alert --> Response{"Hospital response"}
  Response -->|"Accept"| Accepted["Mark emergency acknowledged"]
  Response -->|"Request verification"| Verify["Record verification request"]
  Response -->|"Decline"| ReviewQueue["Flag dispatcher review; calculate alternatives"]
  ReviewQueue --> ReviewAlt["Dispatcher explicitly selects an alternative"]

  classDef step fill:#EEF2FF,stroke:#6366F1,color:#111827
  classDef decision fill:#FFFBEB,stroke:#F59E0B,color:#111827
  classDef action fill:#ECFEFF,stroke:#06B6D4,color:#111827
  classDef safe fill:#ECFDF5,stroke:#10B981,color:#111827
  class Start,Unit,Concern,Match,Clinical,General,Fresh,Rank,Review,Confirm,Alert,Verify step
  class Known,Response decision
  class ReviewQueue,ReviewAlt action
  class Accepted safe
```

## Run locally

### Prerequisites

- Node.js **20.19+** or **22.12+**
- Python **3.10+**
- npm (included with Node.js)
- Internet access for OpenStreetMap tiles and optional Google Fonts

From the project root, open **two PowerShell terminals**.

**Terminal 1 — backend**

```powershell
cd .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

If PowerShell prevents virtual-environment activation, either use `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal, or run the backend with `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload` after installing packages with `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`.

The API listens at `http://localhost:8000`. Startup creates the SQLite tables and inserts synthetic seed data if the hospitals table is empty. Interactive API docs are at <http://localhost:8000/docs>.

**Terminal 2 — frontend**

```powershell
cd .\frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite serves the frontend on port `5173`; the API defaults to `http://localhost:8000`.

### Demo

1. Select **Dispatch** or **Ambulance console**.
2. Select a demo unit and pickup location; optionally choose the browser GPS location.
3. Select **Not Sure / Unknown** or a reported speciality and submit.
4. Review eligibility, resource warnings, data freshness and estimated travel time.
5. Explicitly confirm a proposed destination to send the simulated pre-alert.
6. In **Pre-alert centre**, accept, request verification or decline. A decline leaves the destination unchanged and opens a dispatcher-review workflow.

## Configuration

The application does not load `.env` files through a dotenv dependency. Set environment variables in the process that starts the relevant server.

| Variable | Required | Default | Description |
|---|---:|---|---|
| `PULSEROUTE_DATABASE_URL` | No | SQLite file at `backend/pulseroute.db` | SQLAlchemy database URL. SQLite is the database supported out of the box; other engines need a compatible installed driver and have not been tested. |
| `VITE_API_URL` | No | `http://localhost:8000` | Base URL used by the frontend API helper. Vite-exposed variables are bundled into the client and must not contain secrets. |

Example PowerShell overrides:

```powershell
# Backend: use a different local SQLite file
$env:PULSEROUTE_DATABASE_URL = "sqlite:///C:/data/pulseroute-demo.db"

# Frontend: point to an API running at a different URL
$env:VITE_API_URL = "http://localhost:8000"
```

The backend CORS allowlist is currently restricted to `http://localhost:5173` and `http://127.0.0.1:5173` in `backend/app/main.py`. Changing the frontend host for deployment also requires an intentional CORS configuration change.

## API reference

All routes are unauthenticated JSON endpoints under `/api`. Request validation errors use FastAPI/Pydantic responses; missing records return HTTP `404`; unsupported acknowledgement states return HTTP `422`. Swagger UI at `/docs` is the authoritative interactive schema.

### Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health and simulated-data marker. |
| `GET` | `/api/hospitals` | Facility profiles, reported resources and stale-data flag. |
| `GET` | `/api/ambulances` | Seeded ambulance locations and statuses. |
| `GET` | `/api/overview` | Hospital count, available-unit count, active emergencies, pending alerts and average readiness. |
| `POST` | `/api/matching/recommend` | Create an emergency and return ranked facility recommendations. |
| `GET` | `/api/emergencies` | List emergency records. |
| `POST` | `/api/emergencies/{emergency_id}/confirm` | Explicitly assign a destination and create a pre-alert. |
| `GET` | `/api/emergencies/{emergency_id}/alternatives` | Recalculate recommendations after a decline, excluding already-declined facilities. |
| `GET` | `/api/alerts` | List pre-alerts with linked emergency details. |
| `PATCH` | `/api/alerts/{alert_id}/acknowledge` | Record `accepted`, `verification_required` or `declined`. |

There are no implemented routes to create/update hospitals, ambulances, readiness resources or reservations.

### Recommend hospitals

```http
POST /api/matching/recommend
Content-Type: application/json
```

```json
{
  "ambulance_id": "AMB-104",
  "latitude": 19.115,
  "longitude": 72.854,
  "speciality": "Unknown",
  "condition": "Unknown condition",
  "severity": "Unknown"
}
```

`latitude` and `longitude` are range-validated; `condition` is optional and limited to 240 characters. `ambulance_id` must match a seeded unit. Use `Unknown` or `Not Sure / Unknown` for the general-emergency fallback.

Abbreviated response:

```json
{
  "emergency_id": "EM-A1B2C3",
  "data_mode": "SIMULATED",
  "route_note": "Travel times are prototype estimates, not live traffic or navigation.",
  "recommendations": [
    {
      "hospital_id": "H-AND-01",
      "name": "Andheri Response Centre",
      "eligible": true,
      "status": "verified",
      "score": 92,
      "distance_km": 0.9,
      "eta_minutes": 4,
      "readiness": 93,
      "confidence": 96,
      "required_resources": [],
      "warnings": [],
      "reasons": ["Nearest hospital with verified general emergency capability"]
    }
  ]
}
```

Each recommendation also includes coordinates, address, ward, resource counts and last-update time. A non-eligible recommendation has `score: null`.

### Confirm a destination

```http
POST /api/emergencies/EM-A1B2C3/confirm
Content-Type: application/json
```

```json
{ "hospital_id": "H-AND-01" }
```

Returns the pre-alert ID and initial `awaiting_acknowledgement` status.

### Acknowledge a pre-alert

```http
PATCH /api/alerts/PA-D4E5F6/acknowledge
Content-Type: application/json
```

```json
{
  "status": "accepted",
  "message": ""
}
```

`status` must be one of `accepted`, `verification_required`, or `declined`; `message` is optional and limited to 240 characters. A decline changes the emergency state to `dispatcher_review_required`; it does not silently select a replacement destination.

## Data model

SQLAlchemy creates five SQLite tables at application startup. Relationships below are represented by foreign-key columns; there are no SQLAlchemy migration scripts, explicit indexes, authentication tables, reservation tables or persisted recommendation rows.

```mermaid
erDiagram
  HOSPITAL ||--o{ HOSPITAL_RESOURCE : reports
  AMBULANCE ||--o{ EMERGENCY : assigned_to
  HOSPITAL o|--o{ EMERGENCY : destination_for
  EMERGENCY ||--o{ PREALERT : triggers
  HOSPITAL ||--o{ PREALERT : receives

  HOSPITAL {
    string id PK
    string name
    string address
    string ward
    float latitude
    float longitude
    boolean emergency_department
    string operating_status
    text specialities
    boolean general_emergency_verified
    integer readiness
    integer confidence
    datetime updated_at
  }
  HOSPITAL_RESOURCE {
    integer id PK
    string hospital_id FK
    string name
    integer available
    boolean operational
    datetime updated_at
  }
  AMBULANCE {
    string id PK
    string call_sign
    float latitude
    float longitude
    string status
  }
  EMERGENCY {
    string id PK
    string ambulance_id FK
    float latitude
    float longitude
    string speciality
    string condition
    string severity
    string status
    string destination_id FK
    datetime created_at
  }
  PREALERT {
    string id PK
    string emergency_id FK
    string hospital_id FK
    string status
    string message
    datetime created_at
  }
```

`Hospital.resources` is a one-to-many relationship configured with delete-orphan cascading. Foreign keys connect resources to hospitals, emergencies to ambulances and optional hospital destinations, and pre-alerts to emergencies and receiving hospitals. The model uses primary keys and non-null declarations for required fields; additional uniqueness, capacity checks and migrations are not implemented.

### Matching behavior

- Configurable speciality-to-capability/resource mappings are in `backend/app/matching.py`.
- Known-speciality requests check the listed speciality and each mandatory resource. A reported unavailable resource makes the facility ineligible; a missing resource makes it ineligible and requests verification.
- Facility/resource data older than 24 hours or confidence below 60 is marked `verification_required`.
- Eligible known-speciality candidates sort by eligibility, verification status, illustrative score and estimated time. The score combines readiness (40%), estimated travel-time score (35%), a fixed route factor (15%) and confidence (10%); it is not clinically validated.
- Unknown-speciality candidates prioritize verified general-emergency facilities by the prototype's estimated travel time; other facilities may appear as ineligible options.
- Distance is calculated with the haversine formula. The ETA is `max(4, round(distance_km / 0.42))` minutes. This is a simple synthetic estimate—not road distance, OSRM routing or traffic-aware ETA.

## Screenshots

No application screenshots are currently stored in the repository. The `frontend/public/favicon.png` file is the supplied favicon, **not** a screenshot. Add genuine captures under a path such as `docs/images/` and update this section when screenshots are available.

## Security and limitations

### Implemented

- Pydantic validates coordinate bounds, condition/message lengths and allowed acknowledgement status values.
- SQLAlchemy parameterizes ORM queries and models entity relationships with foreign keys.
- Patient names and government identifiers are not collected by the dispatch form.
- Frontend API failures are surfaced to the operator; already-loaded records remain in in-memory UI state while the connection is unavailable.
- Simulated status and data are labelled in the interface.

### Not implemented / required before real deployment

- **No authentication or authorization:** anyone able to reach the API can read data and mutate acknowledgement/workflow state.
- **CORS only allows local development origins.** It is not a complete access-control mechanism.
- No HTTPS termination, CSRF strategy, rate limiting, audit log, secrets manager, security headers, backup policy, privacy review or production monitoring is configured here.
- OSM tile requests expose the approximate map viewport to the public tile provider. Exact pickup coordinates are not sent to an external route service; the drawn route is only a direct line.
- The database and all operational-looking data are a local synthetic demo. Do not enter real patient data.
- This prototype does not replace emergency protocols, dispatcher judgement or clinical advice.

## Testing

The committed automated suite is Python's standard-library `unittest` and covers:

- Cardiology candidates with a confirmed unavailable resource.
- Unknown-speciality ordering for verified general emergency capability.
- Stale facility data.
- Missing mandatory resource data.

Run backend tests from the project root:

```powershell
cd .\backend
python -m unittest discover -s tests -v
```

Type-check and production-build the frontend:

```powershell
cd .\frontend
npm run build
```

`npm run build` runs `tsc -b` before `vite build`. There is no configured frontend unit-test runner, linter, or committed backend integration-test suite.

## Build and deployment

Build the static frontend bundle:

```powershell
cd .\frontend
npm ci
npm run build
npm run preview
```

The build is emitted to `frontend/dist`; `npm run preview` is a local preview server, not a production hosting service. The API can be started without the development reloader using:

```powershell
cd .\backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

There is **no verified deployment configuration** (Docker, cloud host, CI pipeline, production ASGI settings or deployment manifest) in this repository. Before exposing this app beyond a local demo, implement authentication/authorization, configure trusted CORS origins, HTTPS, durable database/backup and migration strategy, operational monitoring and reviewed privacy/security controls. The current frontend build still targets the configured/default API URL; set `VITE_API_URL` at build time for another API origin and update the backend CORS allowlist accordingly.

## Future work

These are proposals, not existing capabilities:

- Add authenticated operator roles, authorization and auditable dispatcher overrides.
- Connect verified facility systems with explicit provenance, freshness guarantees and resource reservation.
- Integrate a maintained road-routing provider and traffic-aware ETA with a safe, clearly indicated fallback.
- Persist status transitions and recommendations, add migrations, and implement production database backups.
- Add genuine translated UI strings and accessibility/language testing.
- Add frontend and API integration tests, CI checks, monitoring and deployment automation.
- Capture and maintain real application screenshots for the documentation.

## Contributing

No contribution policy or automated lint/format workflow is configured yet. For a proposed contribution:

1. Open an issue or discussion describing the change before starting substantial work.
2. Use a short branch name such as `feature/map-controls` or `fix/matching-warning`.
3. Keep changes focused; do not commit secrets, real patient information or real facility-capacity claims.
4. Run `python -m unittest discover -s tests -v` and `npm run build`.
5. Open a pull request with a concise summary, test results and UI screenshots for visual changes.

These are suggested collaboration practices, not a statement that a hosted contribution workflow already exists.

## License and acknowledgements

No `LICENSE` file is present; the project license is **unspecified**. Ask the project owner before redistributing this repository.

- Favicon artwork supplied for this project: [Pulse icons created by IYAHICON - Flaticon](https://www.flaticon.com/free-icons/pulse).
- Map data and displayed tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Frontend and backend libraries are listed in `frontend/package.json` and `backend/requirements.txt`, respectively.

## Contact

No maintainer contact, public repository URL or support channel is configured in the project files. Use the repository owner or project host through the channel where you received this code.